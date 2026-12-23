import {domainTitle,titleEarned} from '../src/skills/tuyet-hoc.js';
import {market,marketMail,marketNotice,syncMarketLocks} from './market-store.mjs';
import {saveRank} from './realm-ranking.mjs';
import {readCranePending,recordCraneLanding} from './crane-proof-store.mjs';
import {verifyLootCommit,lootTransactionError,purgeLoot,rewardPvpVictory,putLoot,applyLoot,lootView,persistBossLoot,rewardHuntDefeat,rewardTideScrolls,rewardBatDefeat,settleIceDungeon} from './loot-store.mjs';
import {awardWolf, preserveWolfReward, wolfRewardKey} from './wolf-reward.mjs';
import {applyPlayAction, ownsPlay, protectCultivation} from './play-session.mjs';
import {guardProgress, progressCorrections} from './progress-guard.mjs';
import {readTower,settleTower} from './tower-store.mjs';
import {socialQuery} from './social.mjs';
import {applyDaily,dailyView,recordPlayDaily} from './daily-store.mjs';
import {restorePlayer, snapshotPlayer} from '../src/characters/player-save.js';
import {isCharacterSkin, restoreCharacterAppearance, startingAppearance} from '../src/characters/appearance.js';
import {inventoryRows, readInventory, primaryRootRow, convergenceRootRow, questRows, readQuests, readSkills, readSpiritRoots, scaleStoredLocation, titleList} from './account-store.mjs';
import {addWorldBossDamage,loadWorldBoss,loadWorldBossResult,saveWorldBoss,worldBossContributions} from './world-boss.mjs';
import {leaveDungeonRun,eliminateDungeonRun,enterDungeonRun,findDungeonRun,finishDungeonRun,saveDungeonPosition,managePartyDungeons,runPostgres} from './party-dungeons.mjs';

/* Kho tài khoản trên Postgres (Supabase), cùng giao diện với kho SQLite nhưng trả về Promise.
   `db` là bộ chuyển đổi: {query(text, params) -> rows, transaction(fn(query)) -> kết quả, close()}. */
export function openPostgresAccountStore(db) {
  const lookup = async (username, q = db.query) => (await q(
    'select id, username, salt, password_hash as "passwordHash" from game.accounts where username = $1', [username]))[0];
  const sessionAccount = async (hash, q = db.query, forUpdate = false) => hash ? (await q(
    `select a.id, a.username from game.sessions s join game.accounts a on a.id = s.account_id
     where s.hash = $1 and s.expires > $2${forUpdate ? ' for update of s' : ''}`, [hash, Date.now()]))[0] : undefined;
  const rootsFor = async (q, id, quests) => readSpiritRoots(await q(
    'select root_id from game.spirit_roots where account_id = $1 order by ord', [id]), quests);
  const appearanceFor = async (q, id) => (await q(
    'select name, appearance, skin from game.character_appearances where account_id = $1', [id]))[0];
  const equippedAchievement = async (q, id) => (await q(`select a.id, a.name, a.rarity from game.character_achievements c
    join game.achievements a on a.id = c.achievement_id where c.account_id = $1 and (a.public_equip or ${titleEarned('game.quest_progress','c.account_id')})`, [id]))[0];

  // `state` phải là object. Dòng cũ lưu nhầm thành chuỗi JSON (thư viện postgres mã hóa jsonb hai lần) thì
  // giải mã lại; chuỗi quá dài hoặc không đọc được coi như không có phiên, để máy chủ không bị kéo sập.
  const playFor = async (q,id) => {
    const state=(await q('select state from game.play_sessions where account_id = $1',[id]))[0]?.state;
    if (typeof state!=='string') return state;
    if (state.length>2048) return undefined;
    try {
      const parsed=JSON.parse(state);
      return parsed && typeof parsed==='object' && !Array.isArray(parsed) ? parsed : undefined;
    } catch { return undefined; }
  };
  const allowed = async (q,id,hash,tab) => {
    const state=await playFor(q,id);
    return tab ? ownsPlay(state,hash,tab,Date.now()) : !state;
  };

  async function lockAccountSession(q, hash) {
    const account = await sessionAccount(hash, q);
    if (!account) return;
    // Serialize writes even before a progress row exists.
    await q('select id from game.accounts where id = $1 for update', [account.id]);
    return sessionAccount(hash, q, true);
  }

  async function insertAppearance(q, id, {name, appearance, skin}) {
    const [character] = await q(`insert into game.character_appearances (account_id, name, appearance, skin)
      values ($1,$2,$3,$4) returning name, appearance, skin`, [id, name, appearance, skin]);
    return character;
  }

  // Ghi nhiều bảng trong một câu lệnh: mỗi bảng một insert nhiều dòng (giữ đúng thứ tự dòng cho cột ord), nối bằng with.
  async function insertRows(q, tables) {
    const params = [], statements = [];
    for (const [table, columns, rows] of tables) {
      if (!rows.length) continue;
      const values = rows.map(row => '(' + row.map(value => '$' + params.push(value)).join(',') + ')').join(',');
      statements.push(`insert into game.${table} (${columns}) values ${values}`);
    }
    if (!statements.length) return;
    const last = statements.pop();
    await q((statements.length ? 'with ' + statements.map((statement, index) => `w${index} as (${statement})`).join(', ') + ' ' : '') + last, params);
  }

  async function writeProgress(q, id, revision, incoming, {allowRoots = false, selectedRoot, awaken = false, boundGifts=[]} = {}) {
    const rootChoice = await q('select map, objective from game.quest_progress where account_id = $1 and map in ($2,$3)', [id, primaryRootRow, convergenceRootRow]);
    const savedRoots = await rootsFor(q, id, rootChoice);
    const roots = savedRoots.awakened
      ? {...savedRoots, convergenceAwakened:savedRoots.convergenceAwakened || awaken, primaryId:selectedRoot ?? savedRoots.primaryId,
        rootIds:allowRoots ? [...savedRoots.rootIds, ...incoming.spiritRoots.rootIds] : savedRoots.rootIds}
      : incoming.spiritRoots;
    const {player, location} = restorePlayer({...incoming, spiritRoots:roots});
    const {tier, cultivation, currency, equipment, skills, journeys, spiritRoots, tower} = snapshotPlayer(player, location);
    await runPostgres(q,saveRank(id,player));
    await runPostgres(q,syncMarketLocks(id,player,boundGifts));
    const stored=scaleStoredLocation(location);
    await q(`insert into game.characters (account_id, revision, tier, cultivation, breakthroughs, pills, spirit_stones, map, x, y, updated_at)
      values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10, now())
      on conflict (account_id) do update set revision=excluded.revision, tier=excluded.tier, cultivation=excluded.cultivation,
      breakthroughs=excluded.breakthroughs, pills=excluded.pills, spirit_stones=excluded.spirit_stones,
      map=excluded.map, x=excluded.x, y=excluded.y, updated_at=now()`,
      [id, revision, tier, cultivation.progress, cultivation.breakthroughCount, cultivation.breakthroughPills,
        currency.linhThach, stored?.map ?? null, stored?.x ?? null, stored?.y ?? null]);
    // Xóa rồi ghi lại bốn bảng chỉ trong hai lượt gọi (trước đây mỗi món, mỗi chiêu là một lượt).
    await q(`with d0 as (delete from game.inventory where account_id = $1),
      d1 as (delete from game.equipment where account_id = $1),
      d2 as (delete from game.skills where account_id = $1)
      delete from game.quest_progress where account_id = $1`, [id]);
    const slots = new Map(Object.entries(equipment.equipped).map(([slot, item]) => [item, slot]));
    await insertRows(q, [
      ['inventory', 'account_id, material, quantity',
        [...inventoryRows(equipment)].filter(([, quantity]) => quantity).map(([material, quantity]) => [id, material, quantity])],
      ['equipment', 'account_id, item, enhancement, slot',
        equipment.inventory.map(item => [id, item, equipment.enhancements[item] ?? 0, slots.get(item) ?? null])],
      ['skills', 'account_id, skill, slot', skills.learned.map(skill => {
        const index = skills.slots.indexOf(skill);
        return [id, skill, index === -1 ? null : index + 1];
      })],
      ['quest_progress', 'account_id, map, objective',
        [...questRows(journeys, cultivation.initiation, spiritRoots, skills.sword, tower)].map(([map, objective]) => [id, map, objective])]
    ]);
    if (spiritRoots.awakened && (!savedRoots.awakened || allowRoots)) {
      for (const [index, rootId] of spiritRoots.rootIds.entries()) {
        if (savedRoots.rootIds.includes(rootId)) continue;
        await q('insert into game.spirit_roots (account_id, root_id, ord) values ($1,$2,$3)', [id, rootId, index + 1]);
      }
    }
  }

  async function readAccount(q,{id, username}) {
      const character = (await q('select * from game.characters where account_id = $1', [id]))[0];
      const appearance = await appearanceFor(q, id) ?? (character ? {...startingAppearance, legacy:true} : null);
      if (!character) return {username, character:appearance, revision:0, progress:null};
      const items = await q('select item, enhancement, slot from game.equipment where account_id = $1 order by ord', [id]);
      const skills = await q('select skill, slot from game.skills where account_id = $1 order by ord', [id]);
      const materials = await q('select material, quantity from game.inventory where account_id = $1 order by material', [id]);
      const quests = await q('select map, objective from game.quest_progress where account_id = $1 order by ord', [id]);
      return {username, character:appearance, revision:character.revision, progress:{
        tier:character.tier,
        cultivation:{progress:character.cultivation, breakthroughCount:character.breakthroughs, breakthroughPills:character.pills},
        currency:{linhThach:Number(character.spirit_stones)},
        equipment:{
          inventory:items.map(({item}) => item),
          ...readInventory(materials),
          equipped:Object.fromEntries(items.filter(({slot}) => slot !== null).map(({item, slot}) => [slot, item])),
          enhancements:Object.fromEntries(items.filter(({enhancement}) => enhancement > 0).map(({item, enhancement}) => [item, enhancement]))
        },
        skills:readSkills(skills, quests),
        ...readTower(quests),
        spiritRoots:await rootsFor(q, id, quests),
        journeys:readQuests(quests),
        location:character.map === null ? undefined : scaleStoredLocation({map:character.map,x:character.x,y:character.y},true)
      }};
  }
  const publicAccount = account => db.transaction(q=>readAccount(q,account));

  return {
    lookup:username => lookup(username),
    authenticated:hash => sessionAccount(hash),
    publicAccount,
    social:(id,args)=>db.transaction(q=>runPostgres(q,socialQuery(id,args))),
    async socialAccount(id) {
      const [account]=await db.query('select id,username from game.accounts where id=$1',[id]);
      return account && publicAccount(account);
    },
    play(hash,tab,action,confirmedAt,details) {
      return db.transaction(async q=>{
        const account=await lockAccountSession(q,hash);
        if (!account) return {status:401};
        if (action==='verify') return {status:await allowed(q,account.id,hash,tab)?200:423};
        const previous=await playFor(q,account.id), now=Date.now();
        if (action==='pulse' && previous?.started===undefined && ownsPlay(previous,hash,tab,now)) {
          await q('update game.play_sessions set state=$2::text::jsonb where account_id=$1',[account.id,JSON.stringify({...previous,seen:now})]);
          return {status:200};
        }
        const saved=await readAccount(q,account);
        const [health]=await q('select dead_until as "deadUntil", last_combat_at as "lastCombatAt" from game.character_health where account_id = $1',[account.id]);
        const result=applyPlayAction(previous,saved,{hash,tab,action,now:Date.now(),health,confirmedAt,details});
        if (result.status!==200 || !result.view) return result;
        const revision=saved.revision+(result.progress && ['boost','advance','brew','alchemy-order','alchemy-study','furnace','alchemist-exam','gather','select-root','select-primary-root','awaken-root','unlock-root','awaken-convergence'].includes(action)?1:0);
        if (result.progress) await writeProgress(q,account.id,revision,result.progress,{
          allowRoots:result.view.changed && (action === 'awaken-root' || action === 'unlock-root'),
          awaken:action==='awaken-convergence' && result.view.changed,
          selectedRoot:action === 'select-primary-root' && result.view.changed ? result.progress.spiritRoots.primaryId : undefined
        });
        if (result.state) await q(`insert into game.play_sessions values ($1,$2::text::jsonb)
          on conflict (account_id) do update set state=excluded.state`,[account.id,JSON.stringify(result.state)]);
        else await q('delete from game.play_sessions where account_id = $1',[account.id]);
        await runPostgres(q,recordPlayDaily(account.id,action,result,details,Date.now()));
        return {status:200,revision,view:result.view,previous,account};
      });
    },
    async readHealth(accountId) {
      const [health] = await db.query(`select hp, dead_until, hurt_at, last_combat_at
        from game.character_health where account_id = $1`, [accountId]);
      return health ? {hp:Number(health.hp), deadUntil:Number(health.dead_until),
        hurtAt:Number(health.hurt_at), lastCombatAt:Number(health.last_combat_at)} : null;
    },
    // Máy chủ đưa người gục về Tông Môn: ghi luôn vị trí để tải lại game không đưa họ về chỗ cũ.
    async saveLocation(accountId, location) {
      const {map,x,y}=scaleStoredLocation(location);
      await db.query('update game.characters set map = $2, x = $3, y = $4, updated_at = now() where account_id = $1',
        [accountId, map, x, y]);
    },
    async saveHealth(accountId, {hp, deadUntil, hurtAt, lastCombatAt}) {
      await db.query(`insert into game.character_health (account_id, hp, dead_until, hurt_at, last_combat_at)
        values ($1,$2,$3,$4,$5) on conflict (account_id) do update set
        hp=excluded.hp, dead_until=excluded.dead_until, hurt_at=excluded.hurt_at, last_combat_at=excluded.last_combat_at`,
        [accountId, hp, deadUntil, hurtAt, lastCombatAt]);
    },
    openSession(username, registration, hash, expires) {
      return db.transaction(async q => {
        let account = await lookup(username, q);
        if (registration) {
          if (account) return;
          await q('insert into game.accounts (username, salt, password_hash) values ($1,$2,$3)',
            [username, registration.salt, registration.passwordHash]);
          account = await lookup(username, q);
        }
        await q(`insert into game.sessions (account_id, hash, expires) values ($1,$2,$3)
          on conflict (account_id) do update set hash=excluded.hash, expires=excluded.expires`, [account.id, hash, expires]);
        return {id:Number(account.id), username:account.username, salt:account.salt, passwordHash:account.passwordHash};
      });
    },
    closeSession:hash => db.query('delete from game.sessions where hash = $1', [hash]),
    createCharacter(hash, data, tab) {
      return db.transaction(async q => {
        const account = await lockAccountSession(q, hash);
        if (!account) return {status:401};
        if (!await allowed(q,account.id,hash,tab)) return {status:423};
        const existing = await appearanceFor(q, account.id);
        if (existing?.name === data.name && existing.appearance === data.appearance) return {status:200, character:existing};
        if (existing || (await q('select 1 from game.characters where account_id = $1', [account.id])).length) {
          return {status:409};
        }
        return {status:201, character:await insertAppearance(q, account.id, data)};
      });
    },
    setCharacterSkin(hash, skin, tab) {
      return db.transaction(async q => {
        const account = await lockAccountSession(q, hash);
        if (!account) return {status:401};
        if (!await allowed(q,account.id,hash,tab)) return {status:423};
        let character = await appearanceFor(q, account.id);
        // Tài khoản cũ (có tiến độ từ trước khi có bảng ngoại hình) chưa có dòng ngoại hình: tạo dòng mặc định rồi mới đổi skin.
        if (!character && (await q('select 1 from game.characters where account_id = $1', [account.id])).length) {
          character = await insertAppearance(q, account.id, startingAppearance);
        }
        if (!character || !isCharacterSkin(character.appearance, skin)) return {status:400};
        await q('update game.character_appearances set skin = $1 where account_id = $2', [skin, account.id]);
        return {status:200, character:{...character, skin}};
      });
    },
    purgeLoot:now=>runPostgres(db.query,purgeLoot(now)),
    rewardPvpVictory:(...args)=>db.transaction(q=>runPostgres(q,rewardPvpVictory(...args))),
    rewardHuntDefeat: (...args) => db.transaction(q=>runPostgres(q,rewardHuntDefeat(...args))),
    rewardTideScrolls: (...args) => db.transaction(q=>runPostgres(q,rewardTideScrolls(...args))),
    readCranePending: (id,birdId) => runPostgres(db.query,readCranePending(id,birdId)),
    recordCraneLanding: (...args) => db.transaction(q=>runPostgres(q,recordCraneLanding(...args))),
    rewardBatDefeat: (...args) => db.transaction(q=>runPostgres(q,rewardBatDefeat(...args))),
    settleIceDungeon: (...args) => db.transaction(q=>runPostgres(q,settleIceDungeon(...args))),
    persistBossLoot: (...args) => db.transaction(q=>runPostgres(q,persistBossLoot(...args))),
    loot(hash,tab,command) {
      return db.transaction(async q=>{
        const account=await lockAccountSession(q,hash);
        if (!account) return {status:401};
        if (!await allowed(q,account.id,hash,tab)) return {status:423};
        if (!command) return {status:200,...await runPostgres(q,lootView(account.id))};
        const saved=await readAccount(q,account);
        const result=await runPostgres(q,applyLoot(account.id,saved,command,Date.now()));
        if (result.status!==200) return result;
        const revision=saved.revision+1;
        await writeProgress(q,account.id,revision,result.progress);
        verifyLootCommit(command);
        return {...result,revision};
      }).catch(lootTransactionError);
    },
    market(hash,tab,command,now=Date.now()) {
      return db.transaction(async q=>{
        const account=await lockAccountSession(q,hash);
        if (!account) return {status:401};
        if (!await allowed(q,account.id,hash,tab)) return {status:423};
        if (command?.action==='mail') return await runPostgres(q,marketMail(account.id,now,command.read));
        if (command==='notice') return await runPostgres(q,marketNotice(account.id,now));
        const saved=await readAccount(q,account);
        const result=await runPostgres(q,market(account.id,saved,command,now));
        if (!result.progress) return result;
        const revision=saved.revision+1;
        await writeProgress(q,account.id,revision,result.progress);
        return {...result,revision};
      });
    },
    daily(hash,tab,command,now=Date.now()) {
      return db.transaction(async q=>{
        const account=await lockAccountSession(q,hash);
        if (!account) return {status:401};
        if (!await allowed(q,account.id,hash,tab)) return {status:423};
        const saved=await readAccount(q,account);
        if (!command) return runPostgres(q,dailyView(account.id,saved,now));
        const result=await runPostgres(q,applyDaily(account.id,saved,command,now));
        if (result.status!==200) return result;
        const revision=saved.revision+1;
        await writeProgress(q,account.id,revision,result.progress,{boundGifts:command.action==='checkin'?result.result.gifts:[]});
        return {...result,revision};
      });
    },
    equippedAchievement: id => equippedAchievement(db.query, id),
    tower(id,command,now=Date.now()) {
      return db.transaction(async q=>{
        const [account]=await q('select id, username from game.accounts where id=$1 for update',[id]);
        if(!account) return {ok:false,message:'Không tìm thấy tài khoản.'};
        const saved=await readAccount(q,account);
        const result=await runPostgres(q,settleTower(id,saved,command,now));
        if(result.ok && result.revision>saved.revision) await writeProgress(q,id,result.revision,result.progress);
        return result;
      });
    },
    dungeonRun: (id,dungeonId) => runPostgres(db.query,findDungeonRun(id,dungeonId)),
    enterDungeonRun: (runId,accountId,now) => db.transaction(q=>runPostgres(q,enterDungeonRun(runId,accountId,now))),
    loadWorldBoss: id => runPostgres(db.query,loadWorldBoss(id)),
    saveWorldBoss: (id,state,now) => runPostgres(db.query,saveWorldBoss(id,state,now)),
    addWorldBossDamage: (id,lifeId,entries) => db.transaction(q=>runPostgres(q,addWorldBossDamage(id,lifeId,entries))),
    loadWorldBossResult: id => runPostgres(db.query,loadWorldBossResult(id)),
    worldBossContributions: (id,lifeId,options) => runPostgres(db.query,worldBossContributions(id,lifeId,options)),
    leaveDungeonRun: (runId,accountId,now) => db.transaction(q=>runPostgres(q,leaveDungeonRun(runId,accountId,now))),
    eliminateDungeonRun: (runId,accountId,now) => db.transaction(q=>runPostgres(q,eliminateDungeonRun(runId,accountId,now))),
    finishDungeonRun: (id,now) => runPostgres(db.query,finishDungeonRun(id,now)),
    saveDungeonPosition: (id,accountId,position) => runPostgres(db.query,saveDungeonPosition(id,accountId,position)),
    partyDungeons(hash,tab,command) {
      return db.transaction(async q=>{
        let account=await sessionAccount(hash,q);
        if (!account) return {status:401};
        // This also serializes party creation. Foreign keys for roster members can still acquire KEY SHARE.
        await q('select id from game.accounts where id=$1 for no key update',[account.id]);
        account=await sessionAccount(hash,q,true);
        if (!account) return {status:401};
        if (!await allowed(q,account.id,hash,tab)) return {status:423};
        if (!await appearanceFor(q,account.id) && !(await q('select 1 from game.characters where account_id=$1',[account.id])).length) {
          return {status:409};
        }
        return runPostgres(q,managePartyDungeons(account.id,command));
      });
    },
    achievements(hash, tab, id) {
      return db.transaction(async q => {
        const account = await lockAccountSession(q, hash);
        if (!account) return {status:401};
        if (!await allowed(q, account.id, hash, tab)) return {status:423};
        if (!await appearanceFor(q, account.id) && !(await q('select 1 from game.characters where account_id = $1', [account.id])).length) {
          return {status:409};
        }
        if (id === undefined) return {status:200,
          items:titleList(await q(`select a.id, a.name, a.rarity, (a.public_equip or ${titleEarned('game.quest_progress','$1')}) as usable
            from game.achievements a where a.public_equip or a.id='${domainTitle.id}' order by a.display_order`, [account.id])),
          equipped:await equippedAchievement(q, account.id) ?? null};
        const equipped = id === null ? null :
          (await q(`select a.id, a.name, a.rarity from game.achievements a where a.id = $1
            and (a.public_equip or ${titleEarned('game.quest_progress','$2')})`, [id, account.id]))[0];
        if (id !== null && !equipped) return {status:400};
        if (equipped) {
          await q(`insert into game.character_achievements values ($1, $2)
            on conflict (account_id) do update set achievement_id = excluded.achievement_id`, [account.id, equipped.id]);
        } else await q('delete from game.character_achievements where account_id = $1', [account.id]);
        return {status:200, equipped, username:account.username};
      });
    },
    awardWolf(id, encounter,now=Date.now(),rank=0) {
      return db.transaction(async q => {
        const [account] = await q('select id, username from game.accounts where id = $1 for update',[id]);
        if (!account) return;
        const saved = await readAccount(q,account);
        if (!saved.progress) return;
        const [win] = await q('insert into game.wolf_victories values ($1,$2) on conflict do nothing returning encounter',
          [id,encounter]);
        if (!win) return saved.progress.journeys[wolfRewardKey];
        if (!await runPostgres(q,putLoot(id,'wolf:'+encounter,'tuyet-lang',now,undefined,{markerOnly:true}))) return;
        const result = awardWolf(saved, encounter,rank);
        if (result?.progress) await writeProgress(q,id,saved.revision,result.progress);
        return result?.receipt;
      });
    },
    save(hash, expectedRevision, progress, tab, {trusted = false, swordLocked = false} = {}) {
      return db.transaction(async q => {
        const account = await lockAccountSession(q, hash);
        if (!account) return {status:401};
        if (!await allowed(q,account.id,hash,tab)) return {status:423};
        const row = (await q('select revision from game.characters where account_id = $1', [account.id]))[0];
        const revision = row?.revision ?? 0;
        if (revision !== expectedRevision) return {status:409};
        const saved = (await readAccount(q,account)).progress;
        const updated = preserveWolfReward(saved,progress);
        // Máy chủ tự tính (chế tạo, bán) thì tin; bản lưu từ trình duyệt phải qua kiểm tra.
        const guarded = trusted ? {progress:updated, notes:[]} : guardProgress(saved, updated, account.id, {swordLocked});
        if (guarded.notes.length) console.warn('Bản lưu bị cắt phần không hợp lệ', account.username, guarded.notes.join(' | '));
        await writeProgress(q, account.id, revision + 1, trusted && !tab ? updated : protectCultivation(saved, guarded.progress));
        return {status:200, revision:revision + 1, ...progressCorrections(guarded)};
      });
    },
    importAccount:record => db.transaction(async q => {
      const [account] = await q(`insert into game.accounts (username, salt, password_hash) values ($1,$2,$3)
        on conflict (username) do nothing returning id`, [record.username, record.salt, record.passwordHash]);
      if (!account) return false;
      const {id} = account;
      const character = !record.character?.legacy && restoreCharacterAppearance(record.character);
      if (character) await insertAppearance(q, id, character);
      if (record.progress) await writeProgress(q, id, record.revision, record.progress);
      return true;
    }),
    close:() => db.close()
  };
}

/* Kết nối Supabase bằng thư viện `postgres`. Dùng chuỗi "Session pooler" hoặc "Transaction pooler". */
export async function connectPostgres(url) {
  const {default: postgres} = await import('postgres');
  // Mỗi lần lưu, nhận đồ hay vận công giữ một kết nối suốt giao dịch. Mặc định 10, dưới giới hạn
  // Supavisor của gói miễn phí; đổi bằng biến môi trường PG_POOL_MAX nếu cần.
  const max = Math.min(40, Math.max(1, Number.parseInt(process.env.PG_POOL_MAX ?? '', 10) || 10));
  const sql = postgres(url, {prepare:false, max, idle_timeout:30, ssl:'require'});
  const wrap = runner => (text, params = []) => runner.unsafe(text, params);
  return {
    query:wrap(sql),
    transaction:fn => sql.begin(tx => fn(wrap(tx))),
    close:() => sql.end()
  };
}
