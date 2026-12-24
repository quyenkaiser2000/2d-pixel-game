import {rankings} from './realm-ranking.mjs';
import {kunBranch} from '../src/characters/kun.js';
import {tigerProfile,wildTigerSite} from '../src/characters/tiger.js';
import {isCraneProof} from './crane-proof-store.mjs';
import {dungeons} from '../src/maps/dungeons.js';
import {worldBossSchedule} from '../src/maps/bac-minh/boss-schedule.js';
import {canEnterRetreat} from '../src/maps/cultivation-retreat.js';
import {activeHuntLooks} from '../src/characters/hunt-cosmetics.js';
import {fieldSupplyById} from '../src/characters/field-supplies.js';
import {isPlayTab} from './play-session.mjs';
import {createHash, randomBytes, scrypt as deriveKey, timingSafeEqual} from 'node:crypto';
import {createPasswordSlots, PasswordBusyError} from './password-slots.mjs';
import {promisify} from 'node:util';
import {openAccountStore} from './account-store.mjs';
import {connectPostgres, openPostgresAccountStore} from './pg-account-store.mjs';
import {restorePlayer, snapshotPlayer} from '../src/characters/player-save.js';
import {craftEquipment, craftEquipmentBatch, maxBatchSize, sellForgedItem} from '../src/characters/equipment-crafting.js';
import {equippedFlightLevel, activeArtifact, applyArtifact, canUseArtifact} from '../src/characters/artifacts.js';
import {getEquipmentItem} from '../src/characters/equipment.js';
import {chapterOneKey, chapterOneView, featureUnlocked, recordInitiationLesson} from '../src/quests/chapter-one.js';
import {craneProfile,wildCraneSite} from '../src/characters/crane.js';
import {deerProfile,wildDeerSite} from '../src/characters/deer.js';
import {mountStableSlots,otherCompanion} from '../src/characters/mount-stable.js';
import {trainingForgeRecipe} from '../src/quests/initiation-lessons.js';
import {totalCombatPower} from '../src/characters/character-power.js';
import {trialById} from '../src/maps/trials.js';
import {cultivationPoints} from '../src/skills/skill-grades.js';
import {domainRank} from '../src/skills/tuyet-hoc.js';
import {comprehensionEarly} from '../src/skills/comprehension.js';
import {characterAppearance, startingAppearance} from '../src/characters/appearance.js';


// Hồ sơ máy chủ dùng cho chỉ số giao đấu, nội tại Linh căn và võ kỹ đã học.
export function publicProfile(progress) {
  const {player} = restorePlayer(progress);
  const vacant=mountStableSlots(player).includes(null);
  const equippedArtifact=activeArtifact(player.equipment);
  return {
    stats:player.stats,
    realm:player.tier.label,
    realmId:player.tier.realmId,
    cultivationPoints:cultivationPoints(player.tier),
    earlySkills:comprehensionEarly(player),domainRank:domainRank(player),
    power:totalCombatPower(player),
    realmAccess:{boss:featureUnlocked(player,'world-boss'),mount:featureUnlocked(player,'mounts'),dungeon:featureUnlocked(player,'dungeons')},
    retreatReady:canEnterRetreat(player),
    marketOpen:['bell','done'].includes(player.journeys['vong-trieu']?.stage),
    spiritRoots:player.spiritRoots,
    otherCompanion:otherCompanion(player),
    crane:craneProfile(player)??null,
    deer:deerProfile(player)??null,
    kun:kunBranch.profile(player)??null,legacyCon:player.journeys.kun?.legacy===true,
    tiger:tigerProfile(player)??null,
    mountSlotFree:vacant,
    huntLooks:activeHuntLooks(player.equipment.materials),
    flightLevel:equippedFlightLevel(player),flightId:player.equipment.flightGear.active,
    flightLook:player.equipment.flightGear.looks?.[player.equipment.flightGear.active],
    artifact:equippedArtifact && canUseArtifact(player.tier,equippedArtifact) ? [equippedArtifact.id,equippedArtifact.level] : null,
    learnedSkills:player.skillBook.snapshot().learned,
    sword:player.skillBook.sword.snapshot()
  };
}

const scrypt = promisify(deriveKey);
const cookieName = 'luyen_kiem_session';
const sessionDuration = 14 * 24 * 60 * 60;
const hash = token => createHash('sha256').update(token).digest('hex');
const binding = digest => digest ? hash('play:'+digest) : undefined;
const playActions = new Set(['claim','takeover','sync','start','stop','boost','advance','brew','alchemy-order','alchemy-study','furnace','alchemist-exam','gather','select-root','select-primary-root','awaken-root','unlock-root','fuse-root','carve-pattern','raise-root','awaken-convergence','release']);
const playingElsewhere = 'Nhân vật đang hoạt động ở tab khác.';
const jsonLimit = 32 * 1024;

class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function readJson(req) {
  if (req.headers['content-type']?.split(';')[0] !== 'application/json') {
    throw new RequestError(415, 'Yêu cầu phải dùng JSON.');
  }
  let size = 0;
  const chunks = [];
  // Drain the request even when it exceeds the limit so the server can return 413.
  for await (const chunk of req) {
    size += chunk.length;
    if (size <= jsonLimit) chunks.push(chunk);
  }
  if (size > jsonLimit) throw new RequestError(413, 'Dữ liệu quá lớn.');
  try {
    const input = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (input && typeof input === 'object' && !Array.isArray(input)) return input;
  } catch {}
  throw new RequestError(400, 'Dữ liệu không hợp lệ.');
}

function send(res, status, body) {
  res.writeHead(status, {'Content-Type':'application/json; charset=utf-8', 'Cache-Control':'no-store'});
  res.end(JSON.stringify(body));
}

function sessionCookie(req, token = '') {
  const secure = req.socket.encrypted || req.headers['x-forwarded-proto'] === 'https';
  return [
    cookieName + '=' + token, 'Path=/', 'HttpOnly', 'SameSite=Strict',
    'Max-Age=' + (token ? sessionDuration : 0), ...(secure ? ['Secure'] : [])
  ].join('; ');
}

// Proxy đứng trước server nối IP nó thấy vào cuối X-Forwarded-For,
// nên lấy mục cuối cùng; các mục trước đó do trình duyệt tự gửi và không đáng tin.
function clientAddress(req) {
  const forwarded = req.headers['x-forwarded-for'];
  const last = typeof forwarded === 'string' ? forwarded.split(',').at(-1).trim() : '';
  return /^[0-9a-fA-F:.]{3,45}$/.test(last) ? last : req.socket.remoteAddress;
}

function sessionHash(req) {
  const token = req.headers.cookie?.split(';').map(value => value.trim())
    .find(value => value.startsWith(cookieName + '='))?.slice(cookieName.length + 1);
  return token && /^[a-f0-9]{64}$/.test(token) ? hash(token) : null;
}

export async function createAccountApi(file, legacyFile, {databaseUrl = process.env.DATABASE_URL, store: given, trialName} = {}) {
  // Có DATABASE_URL (Supabase) thì lưu trên Postgres, không thì dùng SQLite cục bộ như cũ.
  const store = given ?? (databaseUrl
    ? openPostgresAccountStore(await connectPostgres(databaseUrl))
    : await openAccountStore(file, legacyFile, trialName));
  const attempts = new Map();
  const passwordSlots = createPasswordSlots();
  const tooManyLogins = () => new RequestError(429, 'Quá nhiều yêu cầu đăng nhập. Vui lòng thử lại sau.');
  function limitPasswords(req) {
    const now = Date.now();
    for (const [address, attempt] of attempts) {
      if (attempt.until <= now) attempts.delete(address);
    }
    const address = clientAddress(req);
    const previous = attempts.get(address);
    if (previous?.count >= 20) throw tooManyLogins();
    attempts.set(address, previous ? {...previous, count:previous.count + 1} : {count:1, until:now + 60_000});
    return address;
  }

  async function credentials(req, body, register) {
    const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
    if (!/^[a-z0-9_]{3,24}$/.test(username) || typeof body.password !== 'string' ||
        body.password.length < 8 || Buffer.byteLength(body.password) > 256) {
      throw new RequestError(400, 'Tên đăng nhập cần 3–24 ký tự a–z, 0–9 hoặc _. Mật khẩu cần ít nhất 8 ký tự.');
    }
    const address = limitPasswords(req);
    const existing = await store.lookup(username);
    const salt = existing?.salt ?? randomBytes(16).toString('hex');
    let key;
    try {
      key = await passwordSlots.run(address, () => scrypt(body.password, salt, 64));
    } catch (error) {
      throw error instanceof PasswordBusyError ? tooManyLogins() : error;
    }
    if (!register && (!existing || !timingSafeEqual(Buffer.from(existing.passwordHash, 'hex'), key))) {
      throw new RequestError(401, 'Sai tên đăng nhập hoặc mật khẩu.');
    }

    const token = randomBytes(32).toString('hex');
    const registration = register ? {salt, passwordHash:key.toString('hex')} : undefined;
    const old = sessionHash(req);
    const previous = old && await store.authenticated(old);
    const replacing = !register && previous?.username === username;
    if (replacing) await revoke(old);
    const account = await store.openSession(username, registration, hash(token), Date.now() + sessionDuration * 1000);
    if (!account) throw new RequestError(409, 'Tên đăng nhập đã được dùng.');
    if (previous && !replacing) await revoke(old);
    return {account:await store.publicAccount(account), token};
  }

  async function revoke(digest) {
    await store.play(digest,undefined,'revoke');
    await store.closeSession(digest);
    accountApi.onPlayRevoked?.(digest,undefined,4001);
  }

  function playError(status) {
    if (status===423) throw new RequestError(423,playingElsewhere);
    if (status===401) throw new RequestError(401,'Tài khoản đã đổi hoặc phiên đã hết. Hãy tải lại game.');
  }

  async function accountApi(req, res, path) {
    try {
      const digest = sessionHash(req);
      const tab=req.headers['x-game-tab'], bound=req.headers['x-game-session'];
      if ((tab || bound) && (!isPlayTab(tab) || !digest || bound!==binding(digest))) playError(401);
      if (req.method === 'GET' && path === '/api/account') {
        const account = await store.authenticated(digest);
        send(res, 200, {account:account ? {...await store.publicAccount(account),...(store.trialId && account.id===store.trialId && {localAdmin:true}),session:binding(digest)} : null});
        return;
      }
      const site = req.headers['sec-fetch-site'];
      if (site && !['same-origin', 'none'].includes(site)) throw new RequestError(403, 'Yêu cầu không cùng nguồn.');
      if (req.method==='POST' && path==='/api/local-admin' && store.trialId) {
        if (!tab || req.socket.remoteAddress!=='127.0.0.1') throw new RequestError(403,'Chỉ dùng ở máy local.');
        const result=store.administer(digest,tab,await readJson(req));
        if (result.status!==200) throw new RequestError(result.status,'Kiểm tra phiên chơi, số lượng và lựa chọn.');
        const account=await store.authenticated(digest);
        accountApi.onProgressSaved?.(account.username,publicProfile(result.progress));
        send(res,200,{revision:result.revision});
        return;
      }
      if (req.method === 'POST' && (path === '/api/login' || path === '/api/register')) {
        const register = path === '/api/register';
        const {account, token} = await credentials(req, await readJson(req), register);
        res.setHeader('Set-Cookie', sessionCookie(req, token));
        send(res, register ? 201 : 200, {account});
        return;
      }
      if (req.method==='POST' && path==='/api/play') {
        const {action, count, recipe, element, furnace, study, order, choice, protect, pattern, index}=await readJson(req);
        if (!tab || !playActions.has(action)) throw new RequestError(400,'Yêu cầu điều khiển không hợp lệ.');
        if (action==='boost' && count!==undefined && (!Number.isSafeInteger(count) || count<1)) throw new RequestError(400,'Số Linh thạch không hợp lệ.');
        const live=accountApi.livePosition?.({hash:digest});
        const result=await store.play(digest,tab,action,undefined,{count,recipe,element,live,furnace,study,order,choice,protect:protect===true,pattern,index});
        playError(result.status);
        const {previous,view,revision,account}=result;
        if (previous && (action==='takeover' || action==='claim') && previous.tab!==tab) {
          accountApi.onPlayRevoked?.(previous.hash,previous.tab,4002);
        }
        if ((['advance','select-primary-root','awaken-root','unlock-root','fuse-root','carve-pattern','raise-root','awaken-convergence'].includes(action) && (view.changed || view.outcome) || view.fused) && accountApi.onProgressSaved) {
          const current=await store.publicAccount(account);
          const news=action==='advance' && view.changed && {'truc-co-1':'đột phá Trúc Cơ tầng 1','truc-co-vien-man':'tu tới Trúc Cơ Đại Viên Mãn','gia-dan':'ngưng thành Giả Đan'}[view.tier];
          if (news) {
            const name=current.character?.legacy?account.username:current.character?.name;
            accountApi.onNews?.((name??'Một đạo hữu')+' vừa '+news+'!');
          }
          accountApi.onProgressSaved(account.username,{...publicProfile(current.progress), preserveCurrentHp:action!=='advance'});
        }
        send(res,200,{view,revision});
        return;
      }
      if (req.method === 'POST' && path === '/api/logout') {
        await readJson(req);
        if (digest) {
          playError((await store.play(digest,tab,'verify')).status);
          await revoke(digest);
        }
        res.setHeader('Set-Cookie', sessionCookie(req));
        send(res, 200, {});
        return;
      }
      if ((['/api/mail','/api/market'].includes(path) && ['GET','POST'].includes(req.method)) ||
          (path==='/api/market/notice' && req.method==='GET')) {
        if (!tab) playError(401);
        const body=req.method==='POST'?await readJson(req):undefined;
        const command=path==='/api/mail'?{action:'mail',read:body?.read}:path.endsWith('/notice')?'notice':body;
        const {status,message,progress,...response}=await store.market(digest,tab,command);
        playError(status);
        if (status!==200) throw new RequestError(status,message);
        send(res,200,progress?{...response,equipment:progress.equipment,currency:progress.currency,cultivation:progress.cultivation}:response);
        return;
      }
      if (path === '/api/loot' && ['GET','POST'].includes(req.method)) {
        if (!tab) playError(401);
        const command=req.method==='POST'?await readJson(req):undefined;
        if (command && (!['claim','exchange','harvest','brew','use','study','comprehend','collection','appearance','smith','salvage','transfer','crane','deer','tiger','kun'].includes(command.action) || !Number.isSafeInteger(command.revision) ||
            typeof command.id!=='string' || !/^[a-z0-9:#-]{1,180}$/i.test(command.id) ||
            (command.ids!==undefined && (command.action!=='claim' || command.id.startsWith('group:') || !Array.isArray(command.ids) ||
              command.ids.length>20 || !command.ids.every(id=>typeof id==='string' && /^[a-z0-9:#-]{1,180}$/i.test(id) && !id.startsWith('group:')))))) {
          throw new RequestError(400,'Yêu cầu nhận thưởng không hợp lệ.');
        }
        let lease, capture, outcome;
        if (command) {
          command.getLive=()=>accountApi.lootContext ? accountApi.lootContext(digest) : accountApi.livePosition?.({hash:digest});
          command.validateUse=undefined;
          if (command.action==='use') {
            lease=accountApi.beginLootUse?.(digest,fieldSupplyById.get(command.id)?.effect);
            command.getLive=undefined;
            command.live=lease?.live;
            command.validateUse=lease?.validate;
          }
          const wild=command.action==='crane'?wildCraneSite(command.id)
            :command.action==='deer'?wildDeerSite(command.id)
            :command.action==='tiger'?wildTigerSite(command.id):command.action==='kun'?kunBranch.wildSite(command.id):undefined;
          if (wild) {
            capture=accountApi.beginCraneCapture?.(digest,tab,wild);
            if (!capture?.ready) throw new RequestError(409,capture?.error??'Hãy đến gần thú hoang để thuần hóa.');
            res.once('close',capture.cancel);
          }
          command.validateCapture=capture?.validate;
          command.captureProfile=capture?.profile;
        }
        try {
          if (capture && !await capture.ready) throw new RequestError(409,'Đã hủy thuần hóa.');
          outcome=await store.loot(digest,tab,command);
          if (outcome.status===200 && lease) Object.assign(outcome.result,lease.commit());
          if (outcome.status===200 && capture) capture.commit();
        } finally {
          lease?.release();
          if (capture) {
            res.off('close',capture.cancel);
            capture.release();
          }
        }
        const {status,message,progress,...response}=outcome;
        playError(status);
        if (status!==200) throw new RequestError(status,message);
        if (progress && ['appearance','exchange','transfer','salvage','comprehend','crane','deer','tiger','kun'].includes(command.action)) {
          const account=await store.authenticated(digest);
          if (account) {
            accountApi.onProgressSaved?.(account.username,{...publicProfile(progress),preserveCurrentHp:true});
            if (command.action==='crane' && isCraneProof(command.id)) accountApi.refreshCranePending?.(account.id);
          }
        }
        send(res,200,progress?{...response,equipment:progress.equipment,currency:progress.currency}:response);
        return;
      }
      if (path === '/api/daily' && ['GET','POST'].includes(req.method)) {
        if (!tab) playError(401);
        const command=req.method==='POST'?await readJson(req):undefined;
        if (command && (!['checkin','claim','reroll','turn-in'].includes(command.action) || !Number.isSafeInteger(command.revision) ||
            (command.id!==undefined && (typeof command.id!=='string' || !/^[a-z0-9-]{1,40}$/.test(command.id))))) {
          throw new RequestError(400,'Yêu cầu Nhật Vụ không hợp lệ.');
        }
        const outcome=await store.daily(digest,tab,command && {action:command.action,id:command.id,revision:command.revision});
        const {status,message,progress,...response}=outcome;
        playError(status);
        if (status!==200) throw new RequestError(status,message);
        send(res,200,progress?{...response,equipment:progress.equipment,currency:progress.currency}:response);
        return;
      }
      if (path === '/api/achievements'  && (req.method === 'GET' || req.method === 'PUT')) {
        if (!tab) playError(401);
        const writing = req.method === 'PUT';
        const id = writing ? (await readJson(req)).id : undefined;
        if (writing && id !== null && (typeof id !== 'string' || !/^[a-z0-9-]{1,48}$/.test(id))) {
          throw new RequestError(400, 'Thành tựu không hợp lệ.');
        }
        const {status, items, equipped, username} = await store.achievements(digest, tab, id);
        playError(status);
        if (status === 409) throw new RequestError(409, 'Hãy tạo nhân vật trước khi dùng thành tựu.');
        if (status === 400) throw new RequestError(400, 'Thành tựu này chưa thể trang bị.');
        if (writing) accountApi.onAchievementSaved?.(username, equipped);
        send(res, 200, {items, equipped});
        return;
      }
      if ((path==='/api/dungeons' && req.method==='GET') ||
          (['/api/dungeons/enter','/api/party'].includes(path) && req.method==='POST')) {
        if (!tab) playError(401);
        const body=req.method==='POST' ? await readJson(req) : {};
        const action=path==='/api/dungeons/enter' ? 'enter' : body.action;
        if (path==='/api/party' && !['create','open','ready','decline','leave','mode'].includes(action)) {
          throw new RequestError(400,'Thao tác tổ đội không hợp lệ.');
        }
        // Kiểm tra cảnh giới trên máy chủ (hồ sơ cũ giữ nguyên quyền vào).
        if (req.method==='POST' && action!=='decline') {
          const account=await store.authenticated(digest);
          const progress=account && (await store.publicAccount(account)).progress;
          const trial=trialById.get(body.id);
          if (trial && action!=='leave' && (!progress || cultivationPoints(restorePlayer(progress).player.tier)<trial.level))
            throw new RequestError(403,'Chưa đủ cảnh giới để vào '+trial.name+'.');
          if (progress && !featureUnlocked(restorePlayer(progress).player,'dungeons')) {
            throw new RequestError(403,'Bí cảnh và tổ đội mở từ Luyện Khí tầng 5.');
          }
        }
        const {status,items,party,message,event}=await store.partyDungeons(digest,tab,
          {action,id:body.id,mode:body.mode,deadline:body.deadline,solo:body.solo===true});
        playError(status);
        if (status===409) throw new RequestError(409,message ?? 'Hãy tạo nhân vật trước khi vào bí cảnh.');
        if (status===400) throw new RequestError(400,message);
        if (status===200 && accountApi.partyChanged) {
          if (event) await accountApi.partyChanged(event.leaderId,action,event);
          else if (['create','leave','mode'].includes(action)) {
            const actor=await store.authenticated(digest);
            if (actor) await accountApi.partyChanged(actor.id,action).catch(error=>console.error('party refresh',error));
          }
        }
        send(res,200,{items,party,deadline:event?.deadline});
        return;
      }
      if ((req.method === 'POST' && path === '/api/character') ||
          (req.method === 'PUT' && path === '/api/character/skin')) {
        const account = await store.authenticated(digest);
        if (!account) throw new RequestError(401, 'Phiên đăng nhập đã hết. Hãy đăng nhập lại.');
        const body = await readJson(req);
        const creating = path === '/api/character';
        const profile = creating ? characterAppearance(body) : null;
        if (creating && !profile) {
          throw new RequestError(400, 'Hãy chọn nhân vật và đặt tên từ 2–24 ký tự, gồm chữ, số, khoảng trắng hoặc dấu gạch nối.');
        }
        const {status, character} = creating ? await store.createCharacter(digest, profile, tab)
          : await store.setCharacterSkin(digest, body.skin, tab);
        playError(status);
        if (status === 409) throw new RequestError(409, 'Tài khoản đã có nhân vật. Hãy tải lại game để tiếp tục.');
        if (status === 400) throw new RequestError(400, 'Ngoại trang này chưa thể dùng cho nhân vật.');
        send(res, status, {character});
        accountApi.onCharacterSaved?.(account.username, character);
        return;
      }
      if (req.method === 'POST' && (path === '/api/forge' || path === '/api/forge/sell' || path === '/api/artifact')) {
        const account = await store.authenticated(digest);
        if (!account) throw new RequestError(401, 'Phiên đăng nhập đã hết. Hãy đăng nhập lại.');
        const body = await readJson(req);
        if (tab) playError((await store.play(digest,tab,'verify')).status);
        const saved = await store.publicAccount(account);
        if (body.revision !== saved.revision) throw new RequestError(409, 'Tiến độ đã được lưu từ nơi khác. Hãy tải lại game.');
        const {player, location} = restorePlayer(saved.progress);
        const artifact = path === '/api/artifact';
        const forging = path === '/api/forge';
        const count = body.count === undefined ? 1 : body.count;
        if (forging && !(Number.isSafeInteger(count) && count >= 1 && count <= maxBatchSize)) {
          throw new RequestError(400, 'Số lần chế không hợp lệ.');
        }
        const trainingRecipe = forging && body.recipeId === trainingForgeRecipe;
        const lesson = trainingRecipe && chapterOneView(player);
        if (lesson?.step === 'lesson-wear-forged' && lesson.forgeItem) {
          const item = getEquipmentItem(lesson.forgeItem);
          send(res, 200, {result:{status:'success', item, consumed:{}}, revision:saved.revision,
            equipment:player.equipment, currency:player.currency, chapter:player.journeys[chapterOneKey]});
          return;
        }
        const training = lesson?.step === 'lesson-craft';
        const options = {mode:body.mode, useBooster:body.useBooster === true,
          useFur:body.useFur === true, useSilk:body.useSilk === true};
        const result = artifact ? applyArtifact(player,{action:body.action,id:body.id,look:body.look})
          : !forging ? sellForgedItem(player, body.itemId)
          : training ? craftEquipment(player, trainingForgeRecipe, {mode:'forge', useBooster:true})
          : count === 1 ? craftEquipment(player, body.recipeId, options)
          : craftEquipmentBatch(player, body.recipeId, {...options, count});
        const advanced = training && result?.status === 'success' &&
          recordInitiationLesson(player, 'lesson-craft', result.item.id);
        if (!result) { send(res, 200, {result:null, revision:saved.revision}); return; }
        const progress = snapshotPlayer(player, location);
        const {revision, status} = await store.save(digest, saved.revision, progress, tab, {trusted:true});
        playError(status);
        if (status === 409) throw new RequestError(409, 'Tiến độ đã được lưu từ nơi khác. Hãy tải lại game.');
        send(res, 200, {result, revision, equipment:progress.equipment, currency:progress.currency,
          ...(forging && {medicine:progress.cultivation.initiation.alchemy.materials}),
          ...(advanced ? {chapter:progress.journeys[chapterOneKey]} : {})});
        accountApi.onProgressSaved?.(account.username,{...publicProfile(progress),preserveCurrentHp:artifact});
        if (forging) {
          for (const item of result.items ?? [result.item]) {
            if (item?.gradeId === 'thuong') {
              const displayName = saved.character?.legacy ? account.username : saved.character?.name ?? account.username;
              accountApi.onUpperGradeCrafted?.(displayName, item.name);
            }
          }
        }
        return;
      }
      if (req.method === 'PUT' && path === '/api/progress') {
        const account = await store.authenticated(digest);
        if (!account) throw new RequestError(401, 'Phiên đăng nhập đã hết. Hãy đăng nhập lại.');
        const body = await readJson(req);
        if (!Number.isSafeInteger(body.revision) || !body.progress || typeof body.progress !== 'object' ||
            Array.isArray(body.progress)) throw new RequestError(400, 'Bản lưu không hợp lệ.');
        // Máy chủ đã đưa người này về Tông Môn mà trình duyệt chưa kịp chuyển: không để bản lưu cũ ghi đè vị trí.
        // Vị trí lấy từ máy chủ (lệnh hồi sinh, hoặc vị trí thấy qua kết nối trực tiếp); không có thì giữ vị trí đã lưu.
        const respawn = accountApi.pendingRespawn?.(account.id);
        const live = accountApi.livePosition?.({accountId:account.id});
        const progress = {...body.progress, location:respawn ? {...respawn} : live ?? null};
        const swordLocked = accountApi.swordLocked?.(account.id);
        const {revision, status, corrected} = await store.save(digest, body.revision, progress, tab, {swordLocked});
        playError(status);
        if (status === 409) throw new RequestError(409, 'Tiến độ đã được lưu từ nơi khác. Hãy tải lại game.');
        send(res, 200, {revision, ...(corrected && {corrected})});
        if (accountApi.onProgressSaved) {
          try {
            const {progress} = await store.publicAccount(account);
            accountApi.onProgressSaved(account.username, publicProfile(progress));
          } catch (error) {
            console.error('Không đồng bộ được hồ sơ chiến đấu sau khi lưu.', error);
          }
        }
        return;
      }
      throw new RequestError(404, 'Không tìm thấy chức năng.');
    } catch (error) {
      if (!error.status) console.error(error);
      if (!res.headersSent) send(res, error.status ?? 500, {error:error.status ? error.message : 'Máy chủ chưa lưu được. Hãy thử lại.'});
    }
  };
  accountApi.close = store.close;
  accountApi.rewardHuntDefeat = (...args) => store.rewardHuntDefeat(...args);
  accountApi.rewardTideScrolls = (...args) => store.rewardTideScrolls(...args);
  accountApi.readCranePending = (...args) => store.readCranePending(...args);
  accountApi.recordCraneLanding = (...args) => store.recordCraneLanding(...args);
  accountApi.rewardBatDefeat = (...args) => store.rewardBatDefeat(...args);
  accountApi.settleIceDungeon = (...args) => store.settleIceDungeon(...args);
  accountApi.persistBossLoot = (...args) => store.persistBossLoot(...args);
  accountApi.awardWolf = (...args) => store.awardWolf(...args);
  accountApi.tower = (...args) => store.tower(...args);
  accountApi.readHealth = accountId => store.readHealth(accountId);
  accountApi.saveHealth = (accountId, health) => store.saveHealth(accountId, health);
  accountApi.purgeLoot = now => store.purgeLoot(now);
  accountApi.rewardPvpVictory = (...args) => store.rewardPvpVictory(...args);
  accountApi.saveLocation = (accountId, location) => store.saveLocation(accountId, location);
  accountApi.dungeonRun = (accountId,id) => store.dungeonRun(accountId,id);
  accountApi.enterDungeonRun = (runId,accountId,now=Date.now()) => store.enterDungeonRun(runId,accountId,now);
  accountApi.loadWorldBoss = id => store.loadWorldBoss(id);
  accountApi.saveWorldBoss = (id,state,now) => store.saveWorldBoss(id,state,now);
  accountApi.addWorldBossDamage = (id,lifeId,entries) => store.addWorldBossDamage(id,lifeId,entries);
  accountApi.loadWorldBossResult = id => store.loadWorldBossResult(id);
  accountApi.worldBossContributions = (id,lifeId,options) => store.worldBossContributions(id,lifeId,options);
  accountApi.leaveDungeonRun = (runId,accountId,now=Date.now()) => store.leaveDungeonRun(runId,accountId,now);
  accountApi.eliminateDungeonRun = (runId,accountId,now=Date.now()) => store.eliminateDungeonRun(runId,accountId,now);
  accountApi.finishDungeonRun = (id,now) => store.finishDungeonRun(id,now);
  accountApi.saveDungeonPosition = (id,accountId,position) => store.saveDungeonPosition(id,accountId,position);
  // Tên người chơi theo cookie đăng nhập (dùng cho kết nối "thấy nhau").
  accountApi.play = (hash,tab,action,confirmedAt) => store.play(hash,tab,action,confirmedAt);
  accountApi.identify = async req => {
    const digest=sessionHash(req);
    const params=new URL(req.url ?? '/', 'http://localhost').searchParams;
    const tab=params.get('tab'), key=params.get('session');
    if (tab || key) {
      if (!isPlayTab(tab) || !digest || key!==binding(digest)) playError(401);
      playError((await store.play(digest,tab,'verify')).status);
    }
    const account = await store.authenticated(digest);
    if (!account) return undefined;
    if (!tab) playError((await store.play(digest,undefined,'verify')).status);
    const {progress, character} = await store.publicAccount(account);
    const {appearance, skin} = character ?? startingAppearance;
    const name = character?.legacy ? account.username : character?.name ?? account.username;
    const achievement = await store.equippedAchievement(account.id);
    let location=progress?.location;
    const guide=progress && restorePlayer(progress).player;
    if ((location?.map==='bac-minh' && (!worldBossSchedule(Date.now()).open || (guide && !featureUnlocked(guide,'world-boss')))) ||
        (dungeons.has(location?.map) && guide && !featureUnlocked(guide,'dungeons')) ||
        (dungeons.has(location?.map) && !await store.dungeonRun(account.id,location.map))) location=undefined;
    return {accountId:account.id, username:account.username, name, appearance, skin, achievement, location,
      localAdmin:!!store.trialId && account.id===store.trialId,
      wolfReward:progress?.journeys?.['tuyet-lang-reward'],
      ...(tab && {play:{hash:digest,tab}}), ...publicProfile(progress)};
  };
  accountApi.ranking=rankings(store);
  accountApi.social=store.social;
  accountApi.socialAccount=async id=>{
    const a=await store.socialAccount(id);
    if (!a?.character) return;
    return {appearance:a.character.appearance,skin:a.character.skin,name:a.character.legacy?a.username:a.character.name,progress:a.progress};
  };
  return accountApi;
}
