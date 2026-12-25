import {trackEnemies} from '../maps/tran-uyen/enemy-motion.js';
import {tideId} from '../maps/tran-uyen/event.js';
import {roster as tideRoster} from '../maps/tran-uyen/enemies.js';
import {mergePresenceLook} from './presence-look.js';
import {drawConvergence,syncFiveElements} from '../effects/five-elements-fx.js';
import {getArtifact,maxArtifactLevel} from '../characters/artifact-catalog.js';
import {isMounted} from '../characters/mounts.js';
import {realmLevelOf} from '../characters/realm.js';
import {createSwordsmanRenderer} from '../characters/render-swordsman.js';
import {phaPhongKiemEffect} from '../skills/pha-phong-kiem.js';
import {swordCastPose} from '../skills/sword-poses.js';
import {techniques} from '../skills/sword-combo.js';
import {createPresenceTimeline} from './presence-timeline.js';
import {directionFromVector} from '../characters/directions.js';
import {socialScene} from '../ui/social-scene.js';
import {arenaMap, createArenaPrediction} from './arena-motion.js';
import {dashProgress} from './pvp-rules.js';
import {traceWalk} from '../engine/walk-collision.js';
import {sharedPveMaps} from '../maps/shared-pve.js';
import {iceBatName} from '../maps/dong-bang-mach/bat-rules.js';

/* Gửi trạng thái nhân vật lên WebSocket khoảng 15 lần/giây và vẽ người chơi trên cùng map.
   Có người khác cùng map thì gửi dày gấp đôi để họ thấy mình đi mượt. */
const sendInterval = 66, companySendInterval = 33;
const dashRecoverySeconds = .14;
let socket, mapId, lastSent = 0, retry = 0, closed = false;
let mapPreview=false,travelSequence=0,pendingTravel,positionCorrection,teleportAck;
let sentSwing=-1, sentSwingAge=0;
const remotes = new Map();             // id -> {state, shown, receivedAt}
const looks = new Map();               // id -> tên, ngoại hình… đã nhận trong kết nối này (gói gọn chỉ gửi phần đổi)
const swordPracticeListeners = new Set();
const swordIntentListeners = new Set();

function receiveIntent(value) {
  if (Number.isInteger(value)) for (const listener of swordIntentListeners) listener(value);
}
const socialListeners=new Set();
const worldListeners = new Set(), hitListeners = new Set(), respawnListeners = new Set(), koListeners = new Set(), forgeListeners = new Set();
const meleeResultListeners = new Set();
const dungeonDeniedListeners = new Set();
const reconnectListeners = new Set();
let connectedBefore = false;
const meditationListeners = new Set(), craneFlightListeners=new Set();
const moonSwordListeners = new Set();
const heavenSwordListeners = new Set();
const guardianSwordListeners = new Set();
const flyingSwordListeners = new Set();
const swordDomainListeners = new Set(), statusListeners = new Set(), guardListeners = new Set(), heavenBladeListeners = new Set();
const artifactListeners = new Set();
const dungeonResultListeners = new Set();
const artifactCastListeners = new Set();
const swordSweepListeners = new Set();
const daoListeners = new Set();
const swordArtListeners = new Set();
let swordArtCast = 0, pendingPull, pullAck;
let swordDomainCast = 0, heavenBladeCast = 0, swordSweepCast = 0;
let flyingSwordCast = 0;
let meditationRequest = 0;
let playIdentity, playState, playBlocked;
// Bấm thiền lúc đang nối lại máy chủ: giữ yêu cầu chờ tối đa vài giây rồi gửi, không báo lỗi ngay.
const meditationGraceMs = 5000;
// Mất kết nối lúc đang thiền: giữ tư thế chừng này rồi mới thôi, đủ cho mạng chập chờn hay máy chủ cập nhật.
const meditationResumeMs = 10 * 60_000;
let pendingMeditation = null;          // {request, active, timer}
let resumeMeditation = null;           // {timer, request?} khi mất kết nối giữa lúc đang thiền
let trialState,tideState;
let reconnectTimer;
let lastKiller = '';                   // ai đánh mình gần nhất (người chơi hoặc quái)
let me = null;                         // máu của mình do server giữ: {h, mh, ko, safe}
let meMap;
let wolfState, wolfReward, worldBossState, worldBossInfo;
let kunRankingView, kunRanking;
let hunts=[];
const huntDefeatListeners=new Set();
let iceBats=[];
const arenaPrediction = createArenaPrediction();
const cavePrediction = createArenaPrediction();
let arenaOffset = Infinity, arenaRtt = Infinity, lastClock = -Infinity;

function resetArena() {
  sentSwing=-1;
  arenaPrediction.reset();
  cavePrediction.reset();
  teleportAck=undefined;
  pendingPull=pullAck=undefined;
  arenaOffset = arenaRtt = Infinity;
  lastClock = -Infinity;
}

function online() {
  return typeof document !== 'undefined' && document.querySelector('meta[name="luyen-kiem-online"]');
}

function connect() {
  if (!online() || closed) return;
  const url=new URL('./ws',document.baseURI);
  url.protocol=location.protocol==='https:'?'wss:':'ws:';
  if (playIdentity) url.search=new URLSearchParams(playIdentity);
  socket = new WebSocket(url);
  const openedAt=Date.now();
  socket.addEventListener('open', () => {
    retry=0;
    looks.clear();
    socket.send(JSON.stringify({t:'caps',lean:1}));
    if (pendingTravel) socket.send(JSON.stringify(pendingTravel.packet));
    else if (mapId) socket.send(JSON.stringify({t:'map',m:mapId,preview:mapPreview || undefined}));
    if (kunRankingView) socket.send(JSON.stringify({t:'kun-ranking',view:kunRankingView}));
    if (connectedBefore) for (const listener of reconnectListeners) listener();
    connectedBefore=true;
  });
  socket.addEventListener('message', event => {
    let data;
    try { data = JSON.parse(event.data); } catch { return; }
    if (typeof data.t==='string' && data.t.startsWith('tower-')) {presence.onTower?.(data);return;}
    if (data.t==='sword-intent') { receiveIntent(data.intent); return; }
    if (data.t==='sword-practice') { for (const listener of swordPracticeListeners) listener(data); return; }
    if (data.t==='travel-result') {
      if (pendingTravel && data.request===pendingTravel.packet.request) {
        const {resolve,reject,timer,packet}=pendingTravel;
        pendingTravel=undefined;
        clearTimeout(timer);
        // An older local server treats a boss preview as a regular ticket.
        if (packet.preview==='boss' && data.message==='Lượt vào bí cảnh không còn hiệu lực.')
          reject(new Error('Máy chủ local chưa hỗ trợ thử boss. Hãy khởi động lại máy chủ admin.'));
        else if (data.message) reject(new Error(data.message));
        else {
          if(data.trial)trialState=data.trial;
          // Gate checks also run while the map is loading, before the first world snapshot.
          if (data.iceProgress) me={...me,iceProgress:data.iceProgress};
          resolve(data.position);
        }
      } else if (data.m===mapId && data.position) positionCorrection=data.position;
      return;
    }
    if (data.t==='position-correction') {
      if (data.m===mapId) positionCorrection=data;
      return;
    }
    if (data.t==='cultivation-state') { playState?.(data); return; }
    // Lịch và trạng thái boss thế giới gửi cho mọi người, ở bất kỳ bản đồ nào.
    if (data.t==='world-boss') { worldBossInfo={...data,offset:data.now-Date.now()}; return; }
    if (data.t==='kun-ranking') {
      if (data.view===kunRankingView) kunRanking=data;
      return;
    }
    // Đồ rơi khi hạ quái vùng: báo cả khi người chơi vừa đổi bản đồ, nên đọc trước bộ lọc map.
    if (data.t==='hunt-loot') { for (const listener of huntDefeatListeners) listener(data); return; }
    if (data.t==='social') { for (const fn of socialListeners) fn(data); return; }
    if (data.t === 'forge-news') {
      for (const listener of forgeListeners) listener(data);
      return;
    }
    // Máy chủ quyết định điểm hồi sinh (gửi kèm map đích nên đọc trước bộ lọc map).
    if (data.t === 'respawn') {
      const wasKo = Boolean(me?.ko);
      if (mapId === data.m && !wasKo && data.m!==tideId) return;          // đã ở Tông Môn rồi: bỏ qua lệnh nhắc lại
      if (me) me = {...me, ko:0, rallyIn:undefined, caveMotion:undefined};
      for (const listener of respawnListeners) listener(data);
      return;
    }
    // Kết toán bí cảnh gửi cho cả người đã bị loại, đang ở bản đồ khác.
    if (data.t==='dungeon-result') { for (const listener of dungeonResultListeners) listener(data); return; }
    if (data.m !== mapId) return;
    if (data.t==='crane-flight' || data.t==='crane-support') { for (const listener of craneFlightListeners) listener(data); return; }
    if (data.t==='dungeon-denied') {
      for (const listener of dungeonDeniedListeners) listener(data.m,data.to);
      return;
    }
    if (data.t === 'arena-clock') {
      const now = performance.now(), rtt = now - data.sent;
      if (data.sent === lastClock && Number.isFinite(data.at) && rtt >= 0 && rtt < 1500 &&
          (rtt <= arenaRtt + 12 || !Number.isFinite(arenaRtt))) {
        const offset = data.at - (now + data.sent) / 2;
        arenaOffset = Number.isFinite(arenaRtt) ? arenaOffset + (offset - arenaOffset) * .25 : offset;
        arenaRtt = rtt;
      }
      return;
    }
    if (data.t === 'meditation-state') {
      if (resumeMeditation && data.request === resumeMeditation.request) {
        // Nối lại xong, máy chủ không cho thiền tiếp: dừng thiền ở máy mình, không báo lỗi.
        resumeMeditation = null;
        if (!data.active) for (const listener of meditationListeners) listener(false, null);
        return;
      }
      for (const listener of meditationListeners) listener(data.active, data.request, data.wait);
      return;
    }
    if (data.t === 'hit') {
      if (me?.id ? me.id === data.v : !remotes.has(data.v)) {
        lastKiller = data.an;
        if (me) me = {...me, h:data.hp};
      }
      for (const listener of hitListeners) listener(data);
      return;
    }
    if (data.t === 'melee-result') {
      for (const listener of meleeResultListeners) listener(data);
      return;
    }
    if (data.t === 'tkc' || data.t === 'tkc-result') {
      for (const listener of heavenBladeListeners) listener(data);
      return;
    }
    if (data.t === 'artifact-skill') {
      for (const listener of artifactListeners) listener(data);
      return;
    }
    if (data.t === 'artifact-cast') {
      for (const listener of artifactCastListeners) listener(data);
      return;
    }
    if (data.t === 'sword-sweep') {
      for (const listener of swordSweepListeners) listener(data);
      return;
    }
    if (data.t === 'dao' || data.t === 'dao-status') {
      if (data.m === mapId) for (const listener of daoListeners) listener(data);
      return;
    }
    if (data.t === 'sword-art') {
      for (const listener of swordArtListeners) listener(data);
      return;
    }
    if (data.t === 'sword-pull') {
      pendingPull={x:(pendingPull?.x??0)+data.dx,y:(pendingPull?.y??0)+data.dy,q:data.q};
      return;
    }
    if (data.t === 'sdc') {
      for (const listener of swordDomainListeners) listener(data);
      return;
    }
    if (data.t === 'grd') {
      const remote = data.broke && remotes.get(data.a);
      if (remote) {
        delete remote.state.gd;
        delete remote.state.gr;
      }
      for (const listener of guardListeners) listener(data);
      return;
    }
    if (data.t === 'status') {
      for (const listener of statusListeners) listener(data);
      return;
    }
    if (data.t === 'moon-sword') {
      for (const listener of moonSwordListeners) listener(data);
      return;
    }
    if (data.t === 'heaven-sword') {
      for (const listener of heavenSwordListeners) listener(data);
      return;
    }
    if (data.t === 'guardian-sword') {
      for (const listener of guardianSwordListeners) listener(data);
      return;
    }
    if (data.t === 'fsc') {
      for (const listener of flyingSwordListeners) listener(data);
      return;
    }
    if (data.t==='ice-boss-result' || data.t==='kun-boss-result') {
      for (const listener of statusListeners) listener({worldBossResult:data});
      return;
    }
    if (data.t==='hunt-defeat') {
      for (const listener of huntDefeatListeners) listener(data);
      return;
    }
    if (data.t !== 'w') return;
    const now = performance.now();
    if (data.wolf) wolfState = {...data.wolf, receivedAt:now};
    const worldBoss=data.iceBoss ?? data.kunBoss;
    worldBossState=worldBoss && {...worldBoss,receivedAt:now};
    trialState=data.trial;
    const previousTide=tideState;
    tideState=data.tide;
    if(tideState){
      tideState.offset=data.at-Date.now();
      if(previousTide&&previousTide.event===tideState.event)tideState.result??=previousTide.result;
      tideState.markers=tideState.markers?.map(([x,y,boss])=>({x,y,kind:boss?'ma-quan':''}))??previousTide?.markers??[];
      tideState.mobs=tideState.mobs.map(row=>{
        if(!Array.isArray(row))return row;
        const [unit,kind,x,y,hp,maxHp,angle,stride,flash]=row;
        return {id:'uyen:'+unit,unit,kind,species:kind,x,y,hp,maxHp,angle:angle/100,stride,
          radius:Math.round(tideRoster[kind].size*.28),flash:flash*.09,state:'move',zones:[],timer:0};
      });
    }
    if(tideState)trackEnemies(tideState,previousTide,now);
    hunts=tideState?.mobs??data.hunts??[];
    iceBats=(data.iceBats ?? []).map(bat=>({...bat,receivedAt:now}));
    wolfReward = data.wolfReward ?? wolfReward;
    if (data.me?.wolfHurtAt && data.me.wolfHurtAt !== me?.wolfHurtAt) lastKiller = 'Tuyết Lang';
    if (data.me?.worldBossHurtAt && data.me.worldBossHurtAt !== me?.worldBossHurtAt) {
      lastKiller=sharedPveMaps.get(data.m)?.boss.name;
    }
    if (data.me?.huntHurt?.at && data.me.huntHurt.at!==me?.huntHurt?.at) lastKiller=data.me.huntHurt.name;
    const batHit=data.me?.iceBatHit;
    const newBatHit=batHit && batHit.at !== me?.iceBatHit?.at && batHit.ageMs<450;
    if (newBatHit) lastKiller=iceBatName;
    const wasKo = Boolean(me?.ko);
    const wasMeditating = Boolean(me?.meditating);
    me = data.me ?? null;
    receiveIntent(me?.intent);
    meMap = data.m;
    if (me?.iceBatHit) me.iceBatHit={...me.iceBatHit,receivedAt:now};
    if (me?.iceBatBleed) me.iceBatBleed={...me.iceBatBleed,receivedAt:now};
    if (newBatHit) for (const listener of statusListeners) listener({iceBatHit:me.iceBatHit});
    if (wasMeditating && !me?.meditating) for (const listener of meditationListeners) listener(false);
    flushMeditation();
    if (!wasKo && me?.ko) for (const listener of koListeners) listener(lastKiller);
    const seen = new Set();
    if (mapId === arenaMap && Number.isFinite(data.at)) {
      if (!Number.isFinite(arenaRtt)) arenaOffset = Math.max(Number.isFinite(arenaOffset) ? arenaOffset : -Infinity, data.at-now);
      if (now - lastClock > (Number.isFinite(arenaRtt) ? 3000 : 750)) {
        lastClock = now;
        socket.send(JSON.stringify({t:'arena-clock', m:arenaMap, sent:now}));
      }
    }
    for (const packed of data.p) {
      const state = mergePresenceLook(looks, packed);
      seen.add(state.id);
      let remote = remotes.get(state.id);
      if (!remote) {
        remote = {timeline:createPresenceTimeline(), shown:{x:state.x, y:state.y}};
        remotes.set(state.id, remote);
      }
      remote.timeline.push(state, data.at, now, state.lg);
      Object.assign(remote, {state, receivedAt:now});
    }
    for (const id of remotes.keys()) if (!seen.has(id)) remotes.delete(id);
    for (const listener of worldListeners) listener();
  });
  socket.addEventListener('close', event => {
    presence.onTower?.({t:'tower-disconnected'});
    const wasMeditating = Boolean(me?.meditating) || Boolean(resumeMeditation);
    socket = undefined;
    resetArena();
    if (pendingTravel) {
      clearTimeout(pendingTravel.timer);
      pendingTravel.reject(new Error('Đã mất kết nối với máy chủ.'));
      pendingTravel=undefined;
    }
    remotes.clear();
    trialState=tideState=undefined;
    hunts=[];
    me = null;
    meMap = undefined;
    worldBossState=undefined;
    kunRanking=undefined;
    iceBats=[];
    // Mất kết nối giữa lúc thiền: giữ tư thế thiền, nối lại được thì xin thiền tiếp; quá lâu mới dừng.
    if (wasMeditating) {
      clearTimeout(resumeMeditation?.timer);
      resumeMeditation = {timer:setTimeout(() => {
        resumeMeditation = null;
        for (const listener of meditationListeners) listener(false, null);
      }, meditationResumeMs)};
    }
    if (event.code===4001 || event.code===4002) {
      closed=true;
      playBlocked?.(event.code===4001?401:423,openedAt);
    }
    if (!closed) scheduleReconnect();
  });
}

function scheduleReconnect(delay = Math.min(3000, 300 * 2 ** retry++)) {
  clearTimeout(reconnectTimer);
  reconnectTimer = setTimeout(() => { reconnectTimer = undefined; if (!socket) connect(); }, delay);
}

function ready() {
  return meMap === mapId && me && socket?.readyState === WebSocket.OPEN;
}

function sendMeditationNow(active, request) {
  socket.send(JSON.stringify({t:'meditate', m:mapId, active, request}));
}

// Gửi yêu cầu thiền đang chờ, hoặc xin thiền tiếp sau khi vừa nối lại.
function flushMeditation() {
  if (!ready()) return;
  if (pendingMeditation) {
    const {active, request, timer} = pendingMeditation;
    clearTimeout(timer);
    pendingMeditation = null;
    sendMeditationNow(active, request);
  }
  if (resumeMeditation && resumeMeditation.request === undefined) {
    clearTimeout(resumeMeditation.timer);
    if (me.meditating) { resumeMeditation = null; return; }
    resumeMeditation.request = ++meditationRequest;
    sendMeditationNow(true, resumeMeditation.request);
  }
}

export const presence = {
  onSocial(fn) { socialListeners.add(fn); },
  social(data) {
    if (!ready()) return false;
    socket.send(JSON.stringify({...data,t:'social'}));
    return true;
  },
  clearTowerEntryEffects() {
    // The gate session resumes before its first new world packet arrives.
    if(!me) return;
    me={...me,ng:0,ngBurst:undefined,ngCooldown:0,ngEffects:undefined,ngQi:undefined,
      craneSupport:undefined,deerSupport:undefined,tigerSupport:undefined,kunSupport:undefined,
      secondSupport:undefined,craneRate:1,deerBoost:1,tigerBoost:1,guard:0};
  },
  sendTower(message){
    if(!ready()) return false;
    socket.send(JSON.stringify(message));
    return true;
  },
  configurePlay(identity,onState,onBlocked) {
    wolfState = wolfReward = worldBossState = undefined;
    iceBats=[];
    closed=false;
    playIdentity=identity;
    playState=onState;
    playBlocked=onBlocked;
  },
  suspend() {
    closed=true;
    clearTimeout(reconnectTimer);
    socket?.close();
  },
  // Nối lại sau khi tab vừa xin lại được quyền điều khiển (máy chủ đã đóng kết nối cũ bằng 4002).
  resume() {
    if (!playIdentity) return;
    closed=false;
    retry=0;
    if (!socket) connect();
  },
  requestMap(id,{preview=false}={}) {
    if (!online() || !playIdentity) return Promise.resolve();
    if (pendingTravel) return Promise.reject(new Error('Đang chuyển bản đồ.'));
    return new Promise((resolve,reject)=>{
      const packet={t:'map',m:id,request:++travelSequence,preview:preview||undefined};
      const timer=setTimeout(()=>{
        pendingTravel=undefined;
        reject(new Error('Máy chủ chưa xác nhận chuyển bản đồ. Hãy thử lại.'));
      },8000);
      pendingTravel={packet,resolve,reject,timer};
      if (socket?.readyState===WebSocket.OPEN) socket.send(JSON.stringify(packet));
      else if (!socket) connect();
    });
  },
  setMap(id,{preview=false}={}) {
    const entryTrial=preview==='boss' && trialState?.id===id ? trialState : undefined;
    if (mapId !== id) {
      trialState=tideState=undefined;
      resetArena();
      positionCorrection=undefined;
      meMap = undefined;
      wolfState = worldBossState = undefined;
      iceBats=[];
    }
    mapId = id;
    mapPreview=preview;
    remotes.clear();
    tideState=undefined;
    trialState=entryTrial;
    hunts=[];
    if (!socket) connect();
    else if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({t:'map',m:id,preview:preview || undefined}));
  },
  publish(hero, combat, now, force = false, walkIntent) {
    if (!socket || socket.readyState !== WebSocket.OPEN) return;
    const {fight, dash} = combat;
    // Send the opening pose before the hit sample, even while changing
    // combo stages. The server validates both the windup and the contact.
    // A fresh J after recovery can reuse the last index before an idle
    // snapshot has gone out. Match the server's age reset threshold.
    const started=fight.index>=0 && (fight.index!==sentSwing || sentSwingAge>fight.age+.08);
    const interval=remotes.size && !sharedPveMaps.has(mapId) ? companySendInterval : sendInterval;
    if (!force && !started && now-lastSent<interval) return;
    lastSent=now;
    sentSwing=fight.index;
    sentSwingAge=fight.age;
    const arena = mapId === arenaMap;
    const cave = sharedPveMaps.has(mapId);
    // Rounding a legal step beside a tapered stair or lamp to an integer can
    // put the reported feet inside the obstacle for several packets in a row.
    const precision=arena?2:mapId==='tong-mon'?3:0;
    const x=precision?+hero.x.toFixed(precision):Math.round(hero.x);
    const y=precision?+hero.y.toFixed(precision):Math.round(hero.y);
    socket.send(JSON.stringify({
      t:'s', m:mapId, x:cave?undefined:x, y:cave?undefined:y,
      ts:Math.round(now), teleport:teleportAck, pull:pullAck,
      q:cave?cavePrediction.sent(hero.x,hero.y):arena?arenaPrediction.sent(x,y):undefined,
      move:cave?walkIntent?.move:undefined, to:cave?walkIntent?.to:undefined,
      ahead:cave?walkIntent?.ahead:undefined,
      at:arena && Number.isFinite(arenaOffset) ? now + arenaOffset : undefined, d:hero.direction, st:Math.round(hero.stride),
      mt:hero.mounted,cm:hero.combatMount,
      f:fight.index >= 0 ? [fight.index, fight.direction, +fight.age.toFixed(3)] : 0,
      da:dash.active && !dash.swordLunge ? [dash.direction, +dash.age.toFixed(3)] : 0,
      sl:dash.active && dash.swordLunge ? true : undefined,
      j:hero.jumpProgress === undefined ? undefined
        : [+hero.jumpHeight.toFixed(2), +hero.jumpProgress.toFixed(3), Boolean(hero.airDashing)],
      jl:hero.jumpLanding > 0 ? +hero.jumpLanding.toFixed(3) : undefined,
      w:hero.player.equipment.equipped.weapon ?? null
    }));
    teleportAck=undefined;
    pullAck=undefined;
  },
  reconcileArena(hero, canWalk, dt) {
    if (positionCorrection) {
      const {x,y,teleport}=positionCorrection;
      positionCorrection=undefined;
      if (canWalk?.(x,y)) {
        Object.assign(hero,{x,y});
        if (teleport) {
          arenaPrediction.reset();
          teleportAck=teleport;
        }
      }
    }
    if (pendingPull) {
      if (canWalk && !me?.ko) {
        const {x,y}=traceWalk(canWalk,hero.x,hero.y,pendingPull.x,pendingPull.y,1);
        Object.assign(hero,{x,y});
        // Pre-pull movement samples predate this displacement.
        arenaPrediction.reset();
      }
      pullAck=pendingPull.q;
      pendingPull=undefined;
    }
    if (sharedPveMaps.has(mapId) && meMap===mapId && !me?.ko && canWalk) {
      // Tự đi bị vướng: về đúng chỗ máy chủ đang giữ rồi mới tìm đường tiếp, để hai bên cùng xuất phát.
      if (hero.runStalled && me?.caveMotion) {
        const [,x,y]=me.caveMotion;
        if (canWalk(x,y)) {
          Object.assign(hero,{x,y});
          cavePrediction.reset();
        }
      }
      cavePrediction.acknowledge(me?.caveMotion);
      cavePrediction.correct(hero,canWalk,dt,Boolean(hero.destination));
    }
    if (mapId !== arenaMap || meMap !== mapId || me?.ko || !canWalk) return;
    arenaPrediction.acknowledge(me?.motion);
    arenaPrediction.correct(hero, canWalk, dt);
  },
  arenaNow:() => performance.now() + arenaOffset,
  startCraneFlight(route) { if (ready()) socket.send(JSON.stringify({t:'crane-flight',m:mapId,route})); },
  castArtifact() {
    if (!ready()) return false;
    socket.send(JSON.stringify({t:'artifact-cast',m:mapId}));
    return true;
  },
  onArtifactCast(listener) { artifactCastListeners.add(listener); return () => artifactCastListeners.delete(listener); },
  useCraneSupport() { if (ready()) socket.send(JSON.stringify({t:'crane-support',m:mapId})); },
  onCraneFlight(listener) { craneFlightListeners.add(listener); },
  startKheDrill() { if (ready()) socket.send(JSON.stringify({t:'khe-drill',m:mapId})); },
  resetPvePrediction:()=>cavePrediction.reset(),
  serverMotion:()=>sharedPveMaps.has(mapId) && Boolean(online()),
  sendMotionAction(action,direction) {
    if (sharedPveMaps.has(mapId) && ready()) socket.send(JSON.stringify({t:'cave-action',m:mapId,a:action,d:direction}));
  },
  sendPveCast(skill, point, lock) {
    if (ready()) socket.send(JSON.stringify({t:'pve-cast',m:mapId,skill,x:point?.x,y:point?.y,lock}));
  },
  sendHit(targetId, index) {
    if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({t:'hit', v:targetId, i:index}));
  },
  sendMelee(huntOnly) {
    if (ready()) socket.send(JSON.stringify({t:'melee', m:mapId, huntOnly:huntOnly || undefined}));
  },
  sendSwordLunge(direction, axis, manual) {
    if (ready()) socket.send(JSON.stringify({t:'sword-lunge', m:mapId, d:direction, ax:axis?.x, ay:axis?.y, manual:manual || undefined}));
  },
  sendMoonSword() {
    if (meMap === mapId && me && socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({t:'moon-sword',m:mapId}));
  },
  onMoonSword(listener) { moonSwordListeners.add(listener); return () => moonSwordListeners.delete(listener); },
  sendHeavenSword({x,y}) {
    if (meMap !== mapId || !me || socket?.readyState !== WebSocket.OPEN) return;
    socket.send(JSON.stringify({t:'heaven-sword',m:mapId,x,y}));
  },
  onHeavenSword(listener) { heavenSwordListeners.add(listener); return () => heavenSwordListeners.delete(listener); },
  sendGuardianSword(phase,target) {
    if (meMap !== mapId || !me || socket?.readyState !== WebSocket.OPEN) return;
    socket.send(JSON.stringify({t:'guardian-sword',phase,m:mapId,target}));
  },
  onGuardianSword(listener) { guardianSwordListeners.add(listener); return () => guardianSwordListeners.delete(listener); },
  // Ngự Kiếm Phi Hồng: báo lúc thi triển rồi báo từng kiếm trúng.
  sendFlyingSwordCast(cast, targetId) {
    if (meMap !== mapId || !me || socket?.readyState !== WebSocket.OPEN) return undefined;
    const c = ++flyingSwordCast;
    socket.send(JSON.stringify({t:'fsc', m:mapId, c, pvp:cast.pvp || undefined,
      x:Math.round(cast.x), y:Math.round(cast.y), d:cast.direction, tg:targetId ?? null}));
    return c;
  },
  sendSwordSweep({axis}) {
    if (!ready()) return undefined;
    const c=++swordSweepCast;
    socket.send(JSON.stringify({t:'sword-sweep',m:mapId,c,ax:Math.round(axis.x*1000),ay:Math.round(axis.y*1000)}));
    return c;
  },
  onArtifactSkill(listener) { artifactListeners.add(listener); return () => artifactListeners.delete(listener); },
  onSwordSweep(listener) { swordSweepListeners.add(listener); return () => swordSweepListeners.delete(listener); },
  sendRiftCharge(phase) {
    if (ready()) socket.send(JSON.stringify({t:'sword-art',m:mapId,action:'rift-slash',phase}));
  },
  onDao(listener) { daoListeners.add(listener); return () => daoListeners.delete(listener); },
  sendDao({action,x,y,targetId,phase}) {
    if (!ready()) return;
    if (action==='phong-loi-bo-kiem' || action==='kinh-hong-nhat-thuan') {
      arenaPrediction.reset();
      cavePrediction.reset();
    }
    const c=++swordArtCast;
    socket.send(JSON.stringify({t:'dao',m:mapId,c,action,x,y,targetId,phase}));
    return c;
  },
  sendSwordArt({action,x,y,direction,charge,empowered}) {
    if (!ready()) return;
    if (action==='rift-slash') {
      // An acknowledgment for the takeoff point must not drag the actor back mid-dash.
      arenaPrediction.reset();
      cavePrediction.reset();
    }
    const c=++swordArtCast;
    socket.send(JSON.stringify({t:'sword-art',m:mapId,c,action,x,y,direction,charge,empowered:empowered || undefined}));
    return c;
  },
  onSwordArt(listener) { swordArtListeners.add(listener); return () => swordArtListeners.delete(listener); },
  sendSwordDomain(cast) {
    if (meMap !== mapId || !me || socket?.readyState !== WebSocket.OPEN) return undefined;
    const c = ++swordDomainCast;
    socket.send(JSON.stringify({t:'sdc', m:mapId, c, pvp:cast.pvp || undefined,x:Math.round(cast.x), y:Math.round(cast.y)}));
    return c;
  },
  // Thiên Kiếm Trảm: hướng chém gửi dạng số nguyên (×1000); máy chủ lấy vị trí của nó làm gốc.
  sendHeavenBlade(cast) {
    if (meMap !== mapId || !me || socket?.readyState !== WebSocket.OPEN) return undefined;
    const c = ++heavenBladeCast;
    socket.send(JSON.stringify({t:'tkc', m:mapId, c, pvp:cast.pvp || undefined,
      ax:Math.round(cast.aim.x * 1000), ay:Math.round(cast.aim.y * 1000)}));
    return c;
  },
  sendGuard() {
    if (socket?.readyState === WebSocket.OPEN && meMap === mapId) {
      socket.send(JSON.stringify({t:'grc', m:mapId, at:mapId === arenaMap && Number.isFinite(arenaOffset)
        ? performance.now() + arenaOffset : undefined}));
    }
  },
  // Căn Cơ: máy chủ kiểm tra đã học và hồi chiêu rồi tự tính khiên, hồi máu.
  sendFoundation(skillId) {
    if (socket?.readyState !== WebSocket.OPEN || meMap !== mapId) return false;
    socket.send(JSON.stringify({t:'cca', m:mapId, s:skillId}));
    return true;
  },
  sendFlyingSwordHit(c, blade, targetId) {
    if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({t:'fsh', c, b:blade, v:targetId}));
  },
  sendFlyingSwordBlast(c, point, targetId) {
    if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({t:'fsx', c, x:Math.round(point.x), y:Math.round(point.y), v:targetId}));
  },

  sendMeditation(active) {
    if (!online()) return;
    const request=++meditationRequest;
    if (!active && resumeMeditation) {
      clearTimeout(resumeMeditation.timer);
      resumeMeditation = null;
    }
    if (ready()) {
      sendMeditationNow(active, request);
      return request;
    }
    // Chưa sẵn sàng (vừa đổi map hoặc đang nối lại): chờ, nối lại ngay nếu đang đứt.
    clearTimeout(pendingMeditation?.timer);
    pendingMeditation = {active, request, timer:setTimeout(() => {
      if (pendingMeditation?.request !== request) return;
      pendingMeditation = null;
      for (const listener of meditationListeners) listener(false, request);
    }, meditationGraceMs)};
    if (!socket) scheduleReconnect(0);
    return request;
  },
  onSwordIntent(listener) { swordIntentListeners.add(listener); return () => swordIntentListeners.delete(listener); },
  onSwordPractice(listener) { swordPracticeListeners.add(listener); return () => swordPracticeListeners.delete(listener); },
  onHit(listener) { hitListeners.add(listener); return () => hitListeners.delete(listener); },
  onWorld(listener) { worldListeners.add(listener); return () => worldListeners.delete(listener); },
  onMeleeResult(listener) { meleeResultListeners.add(listener); return () => meleeResultListeners.delete(listener); },
  onReconnect(listener) { reconnectListeners.add(listener); },
  onForge(listener) { forgeListeners.add(listener); },
  onSwordDomain(listener) { swordDomainListeners.add(listener); return () => swordDomainListeners.delete(listener); },
  onHeavenBlade(listener) { heavenBladeListeners.add(listener); return () => heavenBladeListeners.delete(listener); },
  onGuard(listener) { guardListeners.add(listener); return () => guardListeners.delete(listener); },
  onStatus(listener) { statusListeners.add(listener); return () => statusListeners.delete(listener); },
  onFlyingSword(listener) { flyingSwordListeners.add(listener); return () => flyingSwordListeners.delete(listener); },
  onMeditation(listener) { meditationListeners.add(listener); return () => meditationListeners.delete(listener); },
  onKnockout(listener) { koListeners.add(listener); return () => koListeners.delete(listener); },
  onRespawn(listener) { respawnListeners.add(listener); return () => respawnListeners.delete(listener); },
  onDungeonResult(listener) { dungeonResultListeners.add(listener); return () => dungeonResultListeners.delete(listener); },
  onDungeonDenied(listener) { dungeonDeniedListeners.add(listener); return () => dungeonDeniedListeners.delete(listener); },
  wolf:() => wolfState,
  tide:()=>tideState,
  trial:()=>trialState,
  worldBoss:() => worldBossState,
  iceBats:() => iceBats,
  hunts:()=>hunts,
  onHuntDefeat(listener) { huntDefeatListeners.add(listener); return ()=>huntDefeatListeners.delete(listener); },
  worldBossInfo:() => worldBossInfo,
  kunRanking:()=>kunRanking,
  watchKunRanking(view) {
    if (kunRankingView===view) return;
    kunRankingView=view;
    kunRanking=undefined;
    if (socket?.readyState===WebSocket.OPEN) socket.send(JSON.stringify({t:'kun-ranking',view}));
  },
  wolfReward:() => wolfReward,
  hasPlaySession:() => Boolean(playIdentity),
  map:() => mapId,
  me:() => me,
  remotes:() => remotes
};

/* Bộ vẽ người chơi khác: mỗi người một "hero" và "combat" giả, cập nhật từ trạng thái nhận được. */
export function createRemoteRenderer(ctx, atlases, effects, dashDuration, renderOptions = {}, pvpMotion, remoteCasterPose) {
  const cache = new Map();
  function actorFor(id) {
    let actor = cache.get(id);
    if (actor) return actor;
    const hero = {x:0, y:0, direction:2, stride:0, player:{equipment:{equipped:{weapon:null}}}};
    const combat = {fight:{index:-1, age:0, direction:2}, dash:{active:false, age:0, direction:2},
      dashDuration, afterimages:[], dashGhosts:[], pvpMotion, spiritCasterPose:() => actor.castingPose};
    actor = {hero, combat, renderer:createSwordsmanRenderer(ctx, atlases, hero, combat, effects,
      {...renderOptions,crowded:()=>presence.remotes().size>=8})};
    cache.set(id, actor);
    return actor;
  }

  function update(dt, now) {
    for (const id of cache.keys()) if (!presence.remotes().has(id)) cache.delete(id);
    for (const [id, remote] of presence.remotes()) {
      const {shown, state:latest} = remote, actor = actorFor(id);
      const {state, x, y, age:late} = remote.timeline.sample(now);
      const dx=x-shown.x, dy=y-shown.y;
      const teleported = Math.hypot(dx,dy) > 160;
      shown.x = x;
      shown.y = y;
      const {hero, combat} = actor;
      const ghosts = combat.dashGhosts;
      for (const ghost of ghosts) ghost.age += dt;
      while (ghosts.length && ghosts[0].age>=ghosts[0].life) ghosts.shift();
      const previousStride = hero.stride;
      const moved = teleported ? 0 : Math.hypot(dx,dy);
      if (moved > .05) hero.moveDirection=combat.fight.stepOut=directionFromVector(dx,dy);
      // Keep the planted foot through one missing movement sample, without
      // predicting a position or advancing a walk cycle while standing still.
      if (moved > .05) actor.lastStep=now;
      const holdStep = (state.f || state.sc || state.sl) && state.st>0 && !teleported &&
        !latest.ko && !latest.sn && !latest.mt && latest.cf==null && !latest.meditating && now-actor.lastStep<110;
      if (moved > .05) hero.stride+=moved;
      else if (!holdStep) hero.stride=0;
      hero.x = shown.x;
      hero.y = shown.y;
      hero.direction = state.d ?? 2;
      hero.ngRoots=latest.ngRoots;
      hero.ngGrades=latest.ngGrades;
      syncFiveElements(hero,latest,now);
      hero.player.appearance = state.appearance;
      hero.player.skin = state.skin;
      hero.player.huntLooks=state.huntLooks;
      hero.player.tower=state.adornment?{equipped:state.adornment}:undefined;
      hero.player.equipment.equipped.weapon = state.w;
      hero.player.flightLevel=state.flightLevel??0;
      hero.player.flightLook=state.flightLook;
      hero.player.flightId=state.flightId;
      // Server profile only. A movement packet cannot equip an artifact.
      if (actor.artifact!==state.artifact) {
        actor.artifact=state.artifact;
        const [active,level]=Array.isArray(state.artifact) ? state.artifact : [];
        hero.player.equipment.artifacts=getArtifact(active) && Number.isInteger(level) && level>0 && level<=maxArtifactLevel
          ? {active,levels:{[active]:level}} : undefined;
      }
      hero.artifactWard=state.ward??0;
      hero.actorId=id;
      hero.name = state.n;
      hero.achievement = state.achievement;
      hero.hp = latest.h; hero.maxHp = latest.mh; hero.ko = latest.ko;
      hero.protected = Boolean(latest.safe);
      const cast=state.sc;
      actor.castingPose = !hero.ko && !state.sn && (cast ?
        swordCastPose(cast[0],Math.max(0,cast[2]+late),cast[1]) : state.sd ?
          swordCastPose('sword-domain',Math.max(0,state.sd[1]+late),state.sd[0]) : remoteCasterPose?.(id));
      if (state.meditating) hero.meditationAge=hero.meditating ? (hero.meditationAge ?? 0)+dt : 0;
      hero.meditating=Boolean(state.meditating && !hero.ko);
      hero.mounted = isMounted(state.mt) && !hero.ko && !hero.meditating && !state.sn &&
        !state.f && !state.sl && !state.da && !state.j && !actor.castingPose ? state.mt : undefined;
      hero.craneFlight=Number.isFinite(state.cf)?state.cf:undefined;
      hero.spiritPet=state.spiritPet;
      hero.craneCompanion=state.hc;
      hero.deerCompanion=state.lc;
      hero.kunCompanion=state.kc;
      hero.tigerCompanion=state.tc;
      hero.lootSpeedBoost=state.lootSpeed===true;
      hero.craneRate=state.craneRate??(state.craneBoost?1.15:1);
      hero.tigerBoost=state.tigerBoost??1;
      hero.deerBoost=state.deerBoost??1;
      hero.craneEscort=state.he;
      hero.craneRibbon=state.hw;
      hero.realm = state.r;
      hero.realmLevel=realmLevelOf(state.r);
      hero.power = state.cp;
      const fightAge = state.f ? Math.max(0, state.f[2] + late) : 0;
      const previousAttack = combat.fight.index;
      combat.fight.index = !hero.ko && state.f && fightAge < techniques[state.f[0]]?.end ? state.f[0] : -1;
      if (combat.fight.index >= 0) {
        if (combat.fight.index !== previousAttack) combat.fight.stepIn = previousAttack < 0 ? previousStride : 0;
        combat.fight.direction = state.f[1];
        combat.fight.age = fightAge;
      }
      const wasDashing = combat.dash.active;
      const dashState = state.sl || state.da;
      const dashAge = dashState?.[1];
      const swordLunge = Boolean(state.sl);
      const duration = swordLunge ? phaPhongKiemEffect.duration : dashDuration;
      // The server can send the same sample twice. Keep an expired dash from starting again.
      const elapsed = dashAge === undefined ? duration : Math.max(0,
        dashAge + late, dashAge === actor.dashSampleAge && swordLunge === combat.dash.swordLunge ? combat.dash.age : 0);
      actor.dashSampleAge = dashAge;
      combat.dash.active = !hero.ko && combat.fight.index < 0 && elapsed < duration;
      combat.dash.swordLunge = swordLunge;
      combat.dash.duration = duration;
      const xAim = state.sl?.[2], yAim = state.sl?.[3];
      combat.dash.swordAim = combat.dash.active && Number.isFinite(xAim) && Number.isFinite(yAim)
        ? {x:xAim,y:yAim} : undefined;
      if (dashState) {
        combat.dash.direction = dashState[0];
        combat.dash.age = Math.min(duration, elapsed);
      }
      const jump = !hero.ko && state.j;
      const startingJump = jump && hero.jumpProgress === undefined;
      const height = hero.jumpHeight ?? 0;
      hero.jumpHeight = jump ? height + (jump[0] - height) * Math.min(1, dt * 24) : 0;
      hero.jumpProgress = jump ? jump[1] : undefined;
      hero.airDashing = Boolean(jump && jump[2] && combat.dash.active && !swordLunge);
      if (!effects.reducedEffects.matches && combat.dash.active && (!swordLunge || elapsed>=phaPhongKiemEffect.windup) &&
          moved > 0 && (!ghosts.length || Math.hypot(hero.x-ghosts.at(-1).x,hero.y-ghosts.at(-1).y) >= 8)) {
        const windup=swordLunge ? phaPhongKiemEffect.windup : 0;
        const poseTime=(elapsed-windup)/(duration-windup);
        const progress=swordLunge ? 1-(1-poseTime)**2 : dashProgress(elapsed);
        ghosts.push({x:hero.x, y:hero.y, z:hero.jumpHeight, direction:combat.dash.direction, age:0, life:swordLunge ? .22 : .17,
          swordLunge,swordAim:combat.dash.swordAim,progress,poseTime});
        if (ghosts.length > 9) ghosts.shift();
      }
      if (teleported || hero.ko) ghosts.length = 0;
      // late âm khi đang vẽ khoảnh khắc trước lúc máy chủ phát gói. Không đáp đất thì giữ 0, kẻo đứng yên cũng khuỵu gối.
      hero.jumpLanding = hero.ko || !state.jl ? 0 : Math.max(0, state.jl - Math.max(0, late));
      if (hero.ko || teleported || startingJump || combat.fight.index >= 0 || combat.dash.active) hero.dashRecovery = 0;
      else if (wasDashing) hero.dashRecovery = 1;
      else if (hero.dashRecovery > 0) hero.dashRecovery = Math.max(0, hero.dashRecovery - dt / dashRecoverySeconds);
    }
  }

  const project = renderOptions.project ?? ((x, y, height = 0) => [x, y - height]);
  // Vòng đánh dấu dưới chân người đang bị mình khoá (Q).
  function drawLockRing(hero, now, social=false) {
    const [x, y] = project(hero.x, hero.y), pulse = 1 + .08 * Math.sin(now * 6);
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(pulse, pulse);
    ctx.lineWidth = 2;
    ctx.strokeStyle = social?'#80ffe1':'#ffd27acc';
    ctx.beginPath(); ctx.ellipse(0, 1, 15, 5, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = social?'#d6ffd399':'#ff9a4f88';
    ctx.beginPath(); ctx.ellipse(0, 1, 19, 7, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  function drawOne(id, actor, markedId, selectedId) {
    if (id === markedId || id === selectedId) drawLockRing(actor.hero, effects.reducedEffects.matches?0:performance.now()/1000, id !== markedId);
    ctx.save();
    if (actor.hero.ko) ctx.globalAlpha *= .35;
    drawConvergence(ctx,actor.hero,project,performance.now()/1000,effects.reducedEffects.matches);
    actor.renderer.drawHero(0);
    ctx.restore();
  }
  function draw(filter, markedId = null, selectedId = null, layers) {
    for (const [id, actor] of cache) {
      if (!filter(actor.hero)) continue;
      if(layers)layers.push({x:actor.hero.x,y:actor.hero.y,draw:()=>drawOne(id,actor,markedId,selectedId)});
      else drawOne(id,actor,markedId,selectedId);
    }
  }
  return {update, draw, drawDashGhosts(filter) {
    for (const actor of cache.values()) if (!filter || filter(actor.hero)) actor.renderer.drawDashGhosts();
  },
    actors:() => cache.values(), actor:id => cache.get(id)?.hero,
    near:(x, y, range, projectHit) => [...cache].map(([id,{hero}])=>{
      const [px,py]=projectHit?projectHit(hero.x,hero.y):[hero.x,hero.y];
      return {id,hero,distance:Math.hypot(px-x,py-y)};
    })
      .filter(entry => !entry.hero.ko && entry.distance <= range && (mapId===arenaMap || !socialScene.allies.has(entry.id))).sort((a, b) => a.distance - b.distance)};
}
