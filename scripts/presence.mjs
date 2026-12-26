import {createInvasion} from './tran-uyen.mjs';
import {loadGround} from './tran-uyen-ground.mjs';
import {tideId,battlefield,rallySpawn,tideRespawnMs,tideProtectionMs,tideSchedule as tideHours} from '../src/maps/tran-uyen/event.js';
import {roster as tideRoster} from '../src/maps/tran-uyen/enemies.js';
import {createPetBattle} from '../src/characters/pet-battle.js';
import {createSocial} from './social.mjs';
import {recordImpact} from '../src/effects/battle-readout.js';
import {artifactStatus} from '../src/skills/artifact-combat.js';
import {activateCombatArtifact,artifactStrike,artifactProtection,equipCombatArtifact} from './artifact-combat.mjs';
import {kunBranch,kunMountIds} from '../src/characters/kun.js';
import {kunHit,tickKunRecovery,companion,rememberRide,createMountCombat,absorbCraneShield,mountBoost,pruneEffects,returnMark} from './mount-combat.mjs';
import {tigerBranch,tigerMountIds} from '../src/characters/tiger.js';
import {rankWorldBossDamage} from './world-boss.mjs';
import {dungeonResult,resultMs,resultReady,roomFailed} from './dungeon-result.mjs';
import {mapLandings,mapLanding,atTravelPoint} from '../src/maps/travel.js';
import {createSectWalkability} from '../src/maps/tong-mon/map.js';
import {kheTrucCanWalk} from '../src/maps/khe-truc-layout.js';
import {canWalk as retreatWalk} from '../src/maps/tieu-vu/layout.js';
import {walkable as marketWalk} from '../src/maps/vong-trieu/layout.js';
import {advanceKheDrill,counterKheDrill,startKheDrill} from './khe-truc-drill.mjs';
import {kheDrillMap} from '../src/maps/khe-truc-drill.js';
import {fieldPeaceMs,fieldSpeedActive,supplyEffectBase,supplyRestoreShare} from '../src/characters/field-supplies.js';
import {insideSpiritPool} from '../src/maps/cultivation-retreat.js';
import {createTrialRoom} from './trial-room.mjs';
import {trialById,trialSpawns} from '../src/maps/trials.js';
import {createRegionalHunts} from './regional-hunts.mjs';
import {huntSpecies} from '../src/maps/regional-hunts.js';
import {absorbElementShield, clearElements, duringElementCast, elementHit, elementSnapshot, tickElements} from './five-elements.mjs';
import {creditSwordHit, pendingSwordXP} from './sword-ledger.mjs';
import {createServerDao,resetDao,swordAreaScale,swordOffense} from './sword-dao.mjs';
import {daoSkills} from '../src/skills/dao-catalog.js';
import {swordForm} from '../src/skills/sword-forms.js';
import {swordIntentGain,swordIntentMax} from '../src/skills/sword-intent.js';
import {convergence} from '../src/skills/five-elements.js';
import {swordSweepContains, swordSweepEffect, swordSweepSkill} from '../src/skills/sword-sweep.js';
import {advanceSwordArt,artContains,pullPoint,riftContains,swordArts} from '../src/skills/sword-arts.js';
import {advanceRift,pullPlayer,reconcilePull,resolveSwordArt} from './sword-arts.mjs';
import {isCrane,isDeer,isTiger,isMounted,craneMounts} from '../src/characters/mounts.js';
import {deerBranch,deerMountIds} from '../src/characters/deer.js';
import {craneMap,craneRouteById,craneFlightMs,craneFlightCooldown,craneFlightPosition,craneElite,craneEscortGuard,
  craneEscortLanding,craneAptitudeFactor,legacyCraneId} from '../src/characters/crane.js';
import {maps} from '../src/maps/index.js';
import {randomBytes,randomUUID} from 'node:crypto';
import {WebSocketServer} from 'ws';
import {techniques} from '../src/skills/sword-combo.js';
import {castLockDuration,swordInputWindow} from '../src/skills/sword-motion.js';
import {castPoseDuration} from '../src/skills/sword-poses.js';
import {directionFromVector, directions} from '../src/characters/directions.js';
import {comboKnockdownMs, dashDodgeSeconds, dashLanding, areaSamples, inStrikeArea, nearestInArea, pvpMeleeContactRadius, meditationHpFractionPerSecond, respawnPoint, respawnSeconds, safeMaps} from '../src/net/pvp-rules.js';
import {calculateCombatPower, calculateHitDamage} from '../src/skills/combat-stats.js';
import {spiritRootModifiers} from '../src/characters/spirit-root-passives.js';
import {createFlyingSwordCast, flyingSwordEffect, flyingSwordSkillId, flyingSwordTiming} from '../src/skills/flying-sword.js';
import {moonSwordSkill, advanceMoonSword} from '../src/skills/moon-sword.js';
import {heavenSwordSkill, getHeavenSwordProfile, advanceHeavenSword, heavenSwordSeed} from '../src/skills/heaven-sword.js';
import {guardianSwordSkill, getGuardianSwordProfileForTier, createGuardianSwordCast, advanceGuardianSword} from '../src/skills/guardian-sword.js';
import {phaPhongKiemEffect, phaPhongKiemSkill, swordLungeHits} from '../src/skills/pha-phong-kiem.js';
import {getSkillCatalog} from '../src/skills/skill-catalog.js';
import {domainGrade} from '../src/skills/tuyet-hoc.js';
import {elementBurstContains, swordDomainContains, swordDomainEffect, swordDomainSkillId, swordDomainTiming} from '../src/skills/sword-domain.js';
import {heavenBladeEffect, heavenBladeLockEnd, heavenBladeMultiplier, heavenBladeSkillId, heavenBladeTiming} from '../src/skills/heaven-blade.js';
import {createGuardState, guardAgainst, raiseGuard, swordGuardSkillId} from '../src/skills/sword-guard.js';
import {restorePlayer} from '../src/characters/player-save.js';
import {swordSkillPower} from '../src/skills/sword-study.js';
import {createPresenceHealth} from './presence-health.mjs';
import {createSharedWolf, snowCanWalk, wolfMap} from './pve-wolf.mjs';
import {canWalk as lakeCanWalk, spawn as lakeSpawn} from '../src/maps/lien-vu/layout.js';
import {canWalk as desertCanWalk} from '../src/maps/sa-mac/layout.js';
import {canWalk as lavaCanWalk, lavaMapId} from '../src/maps/dung-nham/expedition-layout.js';
import {clearAxisTurn, traceWalk} from '../src/engine/walk-collision.js';
import {arenaTargetAt, dodgesDomainControl, meleeTargetAt, observeGroundDash} from './pvp-dash.mjs';
import {arenaMap, arenaPosition} from '../src/net/arena-motion.js';
import {iceVeinMapId} from '../src/maps/dong-bang-mach/layout.js';
import {createIcePassage} from './pve-ice-passage.mjs';
import {createIcePacks,iceTrialProgress} from './pve-ice-packs.mjs';
import {seaMapId} from '../src/maps/bac-minh/layout.js';
import {sharedPveMaps} from '../src/maps/shared-pve.js';
import {absorbFoundationShield, castFoundationEffect, clearFoundation, foundationSkills, foundationSwift, foundationValues, interruptFoundationHeal, tickFoundation} from '../src/skills/foundation-skills.js';
import {iceBoss} from '../src/maps/dong-bang-mach/boss-rules.js';
import {iceBatIds,iceBatName,inIceBatCamp} from '../src/maps/dong-bang-mach/bat-rules.js';
import {createIceBoss} from './pve-ice-boss.mjs';
import {advanceIceBatBleed,applyIceBatBleed,createIceBatCamp,iceBatBleedSnapshot} from './pve-ice-bats.mjs';
import {createKunBoss} from './pve-kun-boss.mjs';
import {createBossSkills} from './pve-boss-skills.mjs';
import {worldBossSchedule} from '../src/maps/bac-minh/boss-schedule.js';
import {createPveMotion} from './pve-motion.mjs';
import {dungeons,difficultyModes} from '../src/maps/dungeons.js';
import {createCraneCapture} from './crane-capture.mjs';

/* Máy chủ "thấy nhau": mỗi người gửi vị trí/động tác, server gom theo map và phát lại 15 lần/giây.
   Mỗi tiến trình giữ danh sách kết nối của chính nó. */
const tickMs = 66;
// Phiên vận công: tin trong playTrustMs (dài hơn nhịp ping 20 giây), quá playRecheckMs thì xác minh lại ở nền.
const playRecheckMs = 5000, playTrustMs = 30_000;
// Khi một map có đông người, mỗi người chỉ nhận người khác trong tầm nhìn (khung nhìn xa nhất khoảng 1830 x 515).
// Vào tầm ở khung nhỏ, ra tầm ở khung lớn hơn để người đứng sát mép không nhấp nháy.
const round3 = value => Math.round(value*1000)/1000;
const aoiMinPlayers = 16, aoiEnter = {x:1000, y:420}, aoiExit = {x:1150, y:560};
const arenaCastLeadMs = 120;
// Giới hạn di chuyển ngoài trường đấu: tốc độ đi khi cưỡi thú (136.5 × 1.5) có dư, cộng một khoản bộc phát cho lướt và Phá Phong Kiếm.
const moveRate = 280, moveBurst = 260;
// Tuyết Lang đã bị hạ sẽ xuất hiện lại sau chừng này (tính từ lúc thưởng đã được ghi xong).
const arenaImpactGraceMs = 125;
const combatDisconnectMs = 10_000;
const jumpPoseTimeoutMs = 3 * tickMs;
const batHitWindowMs = 900;
const swordLungeDurationMs = phaPhongKiemEffect.duration * 1000;
const swordLungeSampleWindowMs = swordLungeDurationMs + 3 * tickMs;
const basePlayer = restorePlayer(null).player;
const baseStats = basePlayer.stats;
const baseProfile = {stats:baseStats, realm:basePlayer.tier.label, realmId:basePlayer.tier.realmId, power:calculateCombatPower(baseStats)};
const respawnMs = respawnSeconds * 1000, protectMs = 2500, regenDelayMs = 5000, regenActiveMs = 3000;
const meditationCombatDelayMs = 5000;
const flyingSwordSkill = getSkillCatalog('kiem-tu').find(skill => skill.id === flyingSwordSkillId);
const flyingSwordCooldownMs = (flyingSwordSkill.cooldown - .5) * 1000;    // chừa nửa giây cho trễ mạng
const flyingSwordReachSlack = 40, flyingSwordLagMs = 800;
const swordDomainSkill = getSkillCatalog('kiem-tu').find(skill => skill.id === swordDomainSkillId);
const swordDomainCooldownMs = (swordDomainSkill.cooldown - .5) * 1000;
const swordGuardSkill = getSkillCatalog('kiem-tu').find(skill => skill.id === swordGuardSkillId);
const swordGuardCooldownMs = (swordGuardSkill.cooldown - .5) * 1000;
const heavenBladeSkill = getSkillCatalog('kiem-tu').find(skill => skill.id === heavenBladeSkillId);
const heavenBladeCooldownMs = (heavenBladeSkill.cooldown - .5) * 1000;
const heavenSwordReachSlack = 12;
const mapPattern = /^[a-z][a-z-]{1,23}$/;
const finite = (value, min, max) => typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
const arenaSampleTime = (reported, now) => finite(reported, 0, now + arenaImpactGraceMs)
  ? Math.max(now - arenaImpactGraceMs, Math.min(now, reported)) : now;
const walkableByMap = new Map([['lien-vu',lakeCanWalk],['sa-mac',desertCanWalk],[wolfMap,snowCanWalk],
  [lavaMapId,lavaCanWalk], ...[...sharedPveMaps].map(([map,{canWalk}])=>[map,canWalk])]);
const newCombatInputs = new Set(['hit','melee','pve-cast','fsc','sdc','tkc','grc',
  'moon-sword','heaven-sword','sword-lunge','sword-sweep','sword-art','dao']);
const swordActions = new Set(['fsc','sdc','tkc','moon-sword','heaven-sword','sword-lunge','sword-sweep','sword-art','dao']);

// Derive the pose from a skill accepted by the server, never from a client
// snapshot. Instant shields may overlap a channel but must not replace it.
function startSwordPose(player, action, at, facing=player.state.d) {
  const current=player.swordPose;
  if ((action==='sword-guard' || action==='guardian-sword') && current?.until>at) return;
  const until=at+1000*Math.max(castPoseDuration[action],castLockDuration[action]??0);
  player.swordPose={action,at,until,direction:facing??2};
}

const direction = value => Number.isInteger(value) && Object.hasOwn(directions, value);
const worldBossIds=new Set([...iceBatIds,...[...sharedPveMaps.values()].map(({boss})=>boss.id)]);
const guardianTargetId = value => typeof value === 'string' &&
  (/^[0-9a-f]{8}$/.test(value) || value === 'wolf' || /^uyen:\d+$/.test(value) || worldBossIds.has(value) || huntSpecies.has(value.split(':')[0])) ? value : null;

function firstDirectHit(cast, target) {
  const hits = cast.directHits ??= new Set();
  if (hits.has(target)) return false;
  hits.add(target);
  return true;
}

function clean(input, previous, precise=false) {
  if (!input || typeof input !== 'object') return previous;
  const state = {...previous};
  if (finite(input.x, 0, 20000) && finite(input.y, 0, 20000)) {
    state.x = precise ? +input.x.toFixed(3) : Math.round(input.x);
    state.y = precise ? +input.y.toFixed(3) : Math.round(input.y);
  }
  if (direction(input.d)) state.d = input.d;
  if (finite(input.st, 0, 1e9)) state.st = Math.round(input.st);
  state.f = Array.isArray(input.f) && Number.isInteger(input.f[0]) && input.f[0] >= 0 && input.f[0] < 8 &&
    direction(input.f[1]) && finite(input.f[2], 0, 5) ? [input.f[0], input.f[1], input.f[2]] : 0;
  state.da = Array.isArray(input.da) && direction(input.da[0]) && finite(input.da[1], 0, 2)
    ? [input.da[0], input.da[1]] : 0;
  state.j = Array.isArray(input.j) && finite(input.j[0], 0, 28) && finite(input.j[1], 0, 1)
    ? [input.j[0], input.j[1], input.j[2] === true && Boolean(state.da)] : undefined;
  state.jl = !state.j && finite(input.jl, 0, .12) ? input.jl : undefined;
  state.mt = isMounted(input.mt) && !state.f && !state.da && !state.j && !input.sl ? input.mt : undefined;
  state.cf=undefined;
  state.w = typeof input.w === 'string' && input.w.length <= 64 ? input.w : null;
  return state;
}

// Giờ thật của mẫu vị trí, quy từ đồng hồ người gửi về đồng hồ máy chủ. Chỉ dùng để người khác vẽ chuyển động đều;
// tính trúng đòn vẫn theo giờ máy chủ nhận. Lệch đồng hồ lấy theo gói đến nhanh nhất, nới rất chậm khi đường mạng đổi.
const maxSampleLagMs = 250;
function stampSample(player, ts, now) {
  if (!finite(ts, 0, 1e12)) { player.sample = undefined; return; }
  const offset = now-ts;
  player.clockOffset = Math.min((player.clockOffset ?? offset)+.05, offset);
  const {x, y} = player.state;
  player.sample = {x, y, at:Math.max(now-maxSampleLagMs, ts+player.clockOffset)};
}

import {createTowerRooms} from './tower-room.mjs';
import {splitPresenceLook} from '../src/net/presence-look.js';

export function attachPresence(server, identify, persistence, {movementLimit = true, bossSchedule = worldBossSchedule, tideSchedule = tideHours,
  localDungeonPreview = false, strictTravel=Boolean(persistence?.saveLocation)} = {}) {
  // identify(req) -> {accountId, name, stats} | undefined (khách dùng chỉ số cơ bản)
  // Nén gói tin (WS_DEFLATE=1): gói nhỏ đi khoảng 6 lần nhưng tốn CPU máy chủ. Mặc định tắt.
  const wss = new WebSocketServer({noServer:true, maxPayload:1024,
    // Mỗi gói nén riêng (không giữ ngữ cảnh) để mỗi kết nối không giữ thêm bộ nhớ nén trên máy 256 MB.
    perMessageDeflate:process.env.WS_DEFLATE==='1' && {threshold:512, serverNoContextTakeover:true, clientNoContextTakeover:true,
      zlibDeflateOptions:{level:1, memLevel:7}}});
  const players = new Map();          // socket -> {id, name, map, state, budget}
  // Máy chủ giữ mọi phòng bí cảnh trong bộ nhớ, sập là cả đội phải đánh lại từ đầu. Một lỗi lẻ chỉ được bỏ dở đúng
  // việc đang làm (một người, một phòng, một tin), phần còn lại chạy tiếp. Cùng một lỗi ghi log mỗi 10 giây một lần.
  const faults=new Map();
  function fault(part,error,who) {
    const key=part+' '+(error?.stack??error), now=Date.now(), seen=faults.get(key);
    if (seen && now-seen.at<10_000) { seen.skipped++; return; }
    if (faults.size>=200) faults.clear();
    faults.set(key,{at:now,skipped:0});
    console.error('Lỗi khi chạy '+part+(who?' của '+who:'')+(seen?.skipped?` (lặp thêm ${seen.skipped} lần)`:''),error);
  }
  function safely(part,work) {
    try { return work(); } catch (error) { fault(part,error); }
  }
  const craneCapture=createCraneCapture({includeDeer:true,includeTiger:true,includeKun:true});
  const healthStore = createPresenceHealth(persistence);
  const heavenSwordLocks = new Map();
  const guardianSwordLocks = new Map();
  const swordLungeLocks = new Map();
  const swordArtLocks = new Map();
  // Chỉ giữ Kiếm Ý trong phiên chơi và khi nối lại sau đứt mạng ngắn.
  const reconnectIntent = new Map();
  const artLockKey=(player,action)=>action+':'+(player.accountId??player.account??player.id);
  const elementCooldowns = new Map();
  const artifactCooldowns = new Map();
  const mountCombat=createMountCombat();
  const pets=createPetBattle({
    *allies(player){
      for(const ally of players.values()) if(ally!==player&&ally.state&&ally.map===player.map&&
        ally.dungeonRoom===player.dungeonRoom&&allied(player,ally)) yield ally;
    },
    cleanse(player){
      player.cranePveSlowUntil=player.tideUntil=0;
      send(player.ws,{t:'status',m:player.map,cleanseSlow:true});
    }
  });
  const pendingMelee = [];
  const dungeonRooms=new Map();
  const sectorWalk=new Map([...walkableByMap,['tong-mon',createSectWalkability()],['tieu-vu',retreatWalk],
    [kheDrillMap,kheTrucCanWalk]]);
  const terrainFor=player=>player.dungeonRoom?.canWalk??normalTerrain(player);
  const normalTerrain=player=>player.map==='vong-trieu'
    ? (x,y)=>marketWalk(x,y,player.marketOpen)
    : [wolfMap,'sa-mac','lien-vu'].includes(player.map)
      ? (x,y)=>sectorWalk.get(player.map)(x,y,player.flightLevel>0) : sectorWalk.get(player.map);
  const strict=player=>strictTravel && player.accountId!=null;


  const retiredDungeonRewards=new Map();
  function createIceEncounter(preview=false,mode=0,size=1,tell=()=>{}) {
    const damageByRoom=new Map();
    const ice=createIcePassage({requiresClear:!preview});
    const encounter={ice,packs:createIcePacks({mode,size,cleared:preview,canWalk:ice.canWalk,hitPlayer:huntOptions.hitPlayer,
      multiplier:huntOptions.playerMultiplier,onCleared() { ice.enableRitual(); tell('Đã dọn sạch quái · Đứng lên bệ Tinh Trụ để truyền lực!'); }})};
    encounter.boss=createIceBoss({mode,size,
      onHitPlayer(player,damage,now,_kind,attackId) {
        if (player.safeUntil>now) return 'protected';
        if (guarded({id:iceBoss.id,name:iceBoss.name},player,iceBoss.id+':'+attackId,now)) return 'block';
        const dealt=hurt(player,damage,'cold',iceBoss.id);
        if (dealt===false) return 'protected';
        player.worldBossHurtAt=now;
        return dealt>0 ? {damage:dealt} : 'block';
      },
      onResult(player,result) {
        for (const [socket,watcher] of inPlayerRoom(player)) if (watcher===player) {
          send(socket,{t:'ice-boss-result',m:iceVeinMapId,...result});
        }
      },
      onDamage(player,dealt,now,critical) {
        recordImpact(player,now,dealt,critical);
        kunHit(player,dealt,now);
        const room=player.dungeonRoom;
        if (!room || room.preview || room.defeatedAt || player.accountId==null) return;
        const damage=damageByRoom.get(room)??new Map();
        const id=Number(player.accountId);
        damage.set(id,(damage.get(id)??0)+dealt);
        damageByRoom.set(room,damage);
      },
      onReset() { damageByRoom.clear(); },
      onDefeat(now) {
        if (damageByRoom.size) social.news('Các đạo hữu vừa hạ '+iceBoss.name+' trong bí cảnh!');
        for (const [room,damage] of damageByRoom) {
          if (room.expiresAt<=now || room.defeatedAt || room.outcome) continue;
          const minimum=Math.min(50,iceBoss.maxHp*.02);
          const qualified=[...damage].filter(([,amount])=>amount>=minimum).map(([id])=>id);
          if (qualified.length) { room.attackers=new Set(qualified);room.defeatedAt=now;tell(iceBoss.name+' đã bị tiêu diệt!'); }
        }
        damageByRoom.clear();
      },
      respawns:false
    });
    const batLife=randomUUID();
    const batPending=encounter.batPending=new Set();
    encounter.bats=createIceBatCamp((player,damage,now,id,attack)=>{
      if(player.safeUntil>now || guarded({id,name:iceBatName},player,`bat:${id}:${attack.id}`,now)) return;
      damage=hurt(player,damage,'cold',id);
      if (!damage) return;
      player.iceBatHit={at:now,x:player.state.x,y:player.state.y,dx:attack.dx,dy:attack.dy,damage};
      if(!player.health.deadUntil) {
        // A fresh wound refreshes a single bleed; a pair of bats cannot stack it.
        player.iceBatBleed=applyIceBatBleed(player.iceBatBleed,damage,now);
      }
    },(bat,generation,killer,now)=>{
      const room=killer.dungeonRoom;
      if (room?.ice!==ice) return;
      ice.defeat(bat);
      if (!room.preview && persistence?.rewardBatDefeat) {
        batPending.add(bat);
        room.batRewards.push({bat,encounter:`${batLife}:${bat}:${generation}`,ids:[Number(killer.accountId)],at:now});
      }
    },bat=>preview || !batPending.has(bat),difficultyModes[mode]);
    return encounter;
  }
  function openDungeonRoom(run,map) {
    const existing=dungeonRooms.get(run.id);
    if (existing) return existing;
    // Mỗi lượt bí cảnh (một tổ đội) có boss và dơi riêng.
    const plan=trialById.get(map);
    const {boss,bats,batPending,ice,packs}=plan?{bats:[]}:createIceEncounter(run.preview===true,run.mode,run.size,message=>tell(message));
    const room={id:run.id,revives:run.revives,mode:run.mode,preview:run.preview===true,expiresAt:run.expiresAt,positions:new Map(),
      map,openedAt:run.enteredAt??Date.now(),roster:new Map(),
      attackers:new Set(),batRewards:[],boss,bats,batPending,ice,packs};
    function tell(message){for(const [ws,p] of players)if(p.dungeonRoom===room)send(ws,{t:'social',lobbyNotice:message});}
    if(plan)room.trial=createTrialRoom(plan,room,run.size??1,huntOptions.hitPlayer,huntOptions.playerMultiplier,tell);
    room.canWalk=(room.trial??ice).canWalk;
    dungeonRooms.set(run.id,room);
    return room;
  }

  const {boss:kunRules}=sharedPveMaps.get(seaMapId);
  // Sát thương mới chưa ghi, theo từng đời boss: Map<lifeId, Map<accountId, damage>>.
  const kunPending=new Map(), kunDefeats=[];
  const kunContribution=new Map();
  let kunContributionLife, kunRanking, kunFinal, kunRankingAt=0;
  let kunResultLoaded=!persistence?.loadWorldBossResult;
  const emptyKunRanking=rankWorldBossDamage([]);
  let kunSaved={lifeId:'',hp:-1}, kunSaving, kunNextSave=0, kunWindow, kunInfoAt=0, kunLoaded=!persistence?.loadWorldBoss;
  const kunEncounter=createKunBoss({
    onDamage(player,dealt,now,critical) {
      recordImpact(player,now,dealt,critical);
      kunHit(player,dealt,now);
      if (player.accountId==null || !(dealt>0)) return;
      const life=kunEncounter.life();
      if (kunContributionLife!==life) {
        kunContribution.clear();
        kunContributionLife=life;
      }
      const accountId=Number(player.accountId);
      const damage=(kunContribution.get(accountId)?.damage??0)+dealt;
      kunContribution.set(accountId,{accountId,name:player.name,damage});
      kunRanking=undefined;
      const byAccount=kunPending.get(life) ?? new Map();
      kunPending.set(life,byAccount);
      byAccount.set(player.accountId,(byAccount.get(player.accountId) ?? 0)+dealt);
    },
    onDefeat(at) {
      social.news('Các đạo hữu vừa hạ '+kunRules.name+' tại Bắc Minh!');
      const lifeId=kunEncounter.life();
      if (persistence?.persistBossLoot) kunDefeats.push({lifeId,at});
      else cacheKunResult({lifeId,at,entries:kunContribution.values()});
      kunRankingAt=kunNextSave=0;
    },
    // Mở theo lịch: bị hạ thì nằm yên đến hết khung giờ. Mở 24/24 thì hồi sinh sau 3 phút.
    respawnAt:now=>bossSchedule(now).closesAt ?? now+180_000,
    onHitPlayer(player,damage,now,_kind,attackId) {
      if (player.safeUntil>now) return 'protected';
      if (player.state.da) return 'dodge';
      if (guarded(kunRules,player,kunRules.id+':'+attackId,now)) return 'block';
      const dealt=hurt(player,damage,undefined,kunRules.id,_kind==='tide' || _kind==='surge');
      if (dealt===false) return 'protected';
      player.worldBossHurtAt=now;
      return dealt>0 ? {damage:dealt} : 'block';
    },
    onResult(player,result) {
      for (const [socket,watcher] of inPlayerRoom(player)) if (watcher===player) {
        send(socket,{t:'kun-boss-result',m:seaMapId,...result});
      }
    }
  });
  function cacheKunResult({lifeId,at,entries}) {
    if (kunFinal && kunFinal.at>=at) return;
    kunFinal={lifeId,at,...rankWorldBossDamage(entries)};
    kunRankingAt=0;
  }

  function sendKunRanking(ws,player,now) {
    const view=player.kunRankingView;
    if (!view) return;
    const lifeId=kunEncounter.life(), {phase}=kunEncounter.snapshot(now);
    const final=view==='last' ? kunFinal : kunFinal?.lifeId===lifeId ? kunFinal : undefined;
    let ranking=final??emptyKunRanking;
    let status;
    if (view==='last') status=final?'final':kunResultLoaded?'empty':'loading';
    else if (!kunLoaded) status='loading';
    else if (final) status='final';
    else if (!bossSchedule(now).open) status='closed';
    else {
      status=phase==='defeated'?'settling':'live';
      if (kunContributionLife===lifeId) ranking=kunRanking??=rankWorldBossDamage(kunContribution.values());
    }
    if (player.kunSentRanking===ranking && player.kunSentStatus===status && player.kunSentView===view &&
        player.kunSentLife===lifeId && player.kunSentFinal===kunFinal) return;
    player.kunSentRanking=ranking;
    player.kunSentStatus=status;
    player.kunSentView=view;
    player.kunSentLife=lifeId;
    player.kunSentFinal=kunFinal;
    send(ws,{t:'kun-ranking',view,status,at:final?.at,rows:ranking.rows,
      ownIndex:ranking.positions.get(Number(player.accountId)),hasFinal:Boolean(kunFinal)});
  }

  // Ghi máu boss và sát thương từng người định kỳ để deploy lại không làm mất tiến độ.
  function persistKun(now=Date.now()) {
    // Chưa nạp xong thì không ghi, để trạng thái mới khởi tạo không đè lên bản đã lưu.
    if (!persistence?.saveWorldBoss || !kunLoaded) return Promise.resolve();
    if (kunSaving) return kunSaving;
    const lifeId=kunEncounter.life(), {hp,phase,respawnMs}=kunEncounter.snapshot(now);
    if (!kunPending.size && !kunDefeats.length && kunSaved.lifeId===lifeId && kunSaved.hp===hp) return Promise.resolve();
    const batch=[...kunPending];
    const defeats=kunDefeats.splice(0);
    kunPending.clear();
    kunSaving=(async()=>{
      try {
        const state={lifeId,hp,respawnAt:phase==='defeated'?now+(respawnMs??0):0};
        const batches=batch.map(([lifeId,byAccount])=>({lifeId,entries:[...byAccount].map(([accountId,damage])=>({accountId,damage}))}));
        if (persistence.persistBossLoot) {
          const {rewards,result}=await persistence.persistBossLoot(kunRules.id,state,batches,defeats,now);
          if (result) cacheKunResult(result);
          for (const reward of rewards) deliverLoot(reward);
        } else {
          for (const {lifeId,entries} of batches) await persistence.addWorldBossDamage?.(kunRules.id,lifeId,entries);
          await persistence.saveWorldBoss(kunRules.id,state,now);
        }
        kunSaved={lifeId,hp};
      } catch (error) {
        kunDefeats.unshift(...defeats);
        // Trả lại phần chưa ghi để lần sau thử tiếp.
        for (const [life,byAccount] of batch) {
          const current=kunPending.get(life) ?? new Map();
          kunPending.set(life,current);
          for (const [accountId,damage] of byAccount) current.set(accountId,(current.get(accountId) ?? 0)+damage);
        }
        console.error('Không lưu được trạng thái boss thế giới',error);
      } finally { kunSaving=undefined; }
    })();
    return kunSaving;
  }
  const loadKunResult=Promise.resolve(persistence?.loadWorldBossResult?.(kunRules.id))
    .then(result=>{ if (result) cacheKunResult(result); })
    .catch(error=>console.error('Không nạp được kết quả Côn Tổ',error))
    .finally(()=>{ kunResultLoaded=true; kunRankingAt=0; });
  void Promise.resolve(persistence?.loadWorldBoss?.(kunRules.id)).then(async row=>{
    const now=Date.now(), schedule=bossSchedule(now);
    // Chỉ khôi phục bản lưu thuộc khung giờ đang mở; khung cũ thì boss bắt đầu lại đầy máu.
    if (row && schedule.open && row.updatedAt>=schedule.windowStart && kunEncounter.restore(row,now)) {
      kunSaved={lifeId:row.lifeId,hp:row.hp};
      kunWindow=schedule.windowStart;
      const contributions=await persistence.worldBossContributions?.(kunRules.id,row.lifeId,{names:true});
      if (kunEncounter.life()!==row.lifeId) return;
      kunContributionLife=row.lifeId;
      for (const {accountId,name,damage} of contributions??[]) {
        const live=kunContribution.get(accountId);
        kunContribution.set(accountId,{accountId,name:live?.name??name??'Kiếm tu',damage:(live?.damage??0)+damage});
      }
      kunRanking=undefined;
      if (row.hp===0) {
        await loadKunResult;
        if (!kunFinal || kunFinal.lifeId!==row.lifeId && kunFinal.at<row.updatedAt) {
          cacheKunResult({lifeId:row.lifeId,at:row.updatedAt,entries:kunContribution.values()});
        }
      }
    }
  }).catch(error=>console.error('Không nạp được trạng thái boss thế giới',error)).finally(()=>{ kunLoaded=true; });
  function persistDungeonLoot(room,now) {
    if (room.preview || room.saving || now<(room.nextCompletionWrite??0)) return room.saving;
    if (!room.batRewards.length && (!room.defeatedAt || room.completed)) return;
    room.saving=(async()=>{
      try {
        while (room.batRewards.length) {
          const {bat,encounter,ids,at}=room.batRewards[0];
          for (const result of await persistence.rewardBatDefeat(room.id,encounter,ids,at) ?? []) {
            deliverLoot(result);
            room.roster.get(Number(result.accountId))?.loot.push(...result.gifts??[]);
          }
          room.batRewards.shift();
          room.batPending?.delete(bat);
        }
        if (room.defeatedAt && !room.completed) {
          if (persistence?.settleIceDungeon) for (const result of await persistence.settleIceDungeon(room.id,[...room.attackers],room.defeatedAt) ?? []) {
            deliverLoot(result);
            const seat=room.roster.get(Number(result.accountId));
            if (!seat) continue;
            Object.assign(seat,{chest:result.gifts?'given':'limited',left:result.left,first:result.first});
            seat.loot.push(...result.gifts??[]);
          }
          else await persistence?.finishDungeonRun?.(room.id,room.defeatedAt);
          room.completed=true;
        }
      } catch (error) {
        room.nextCompletionWrite=Date.now()+1000;
        console.error('Không lưu được phần thưởng bí cảnh',error);
      } finally {
        room.saving=undefined;
      }
    })();
    return room.saving;
  }

  let closing;

  function acceptable({url,headers:{origin,host}}) {
    try { return new URL(url,'http://x').pathname==='/ws' && (!origin || new URL(origin).host===host); }
    catch { return false; }
  }
  server.on('upgrade', (req, socket, head) => {
    // Mạng của khách có thể đứt trong lúc chờ xác minh tài khoản, khi chưa có ai khác nghe lỗi của kết nối này.
    socket.on('error',()=>socket.destroy());
    upgrade(req,socket,head).catch(error=>{ fault('kết nối mới',error); socket.destroy(); });
  });
  async function upgrade(req, socket, head) {
    if (closing || !acceptable(req)) return socket.destroy();
    let profile, stats, health;
    try {
      profile = await identify(req);
      stats = profile?.stats ?? baseStats;
      health = await healthStore.acquire(profile?.accountId,stats.maxHp);
    } catch (error) {
      if (error.status===401 || error.status===423) {
        return wss.handleUpgrade(req,socket,head,ws=>ws.close(error.status===401?4001:4002));
      }
      console.error('Không tải được HP nhân vật',error);
      socket.end('HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\nContent-Length: 0\r\n\r\n');
      return;
    }
    if (socket.destroyed || closing) {
      void healthStore.release(health);
      socket.destroy();
      return;
    }
    wss.handleUpgrade(req, socket, head, ws => {
      const id = randomBytes(4).toString('hex');
      const realm = profile?.realm ?? baseProfile.realm, power = profile?.power ?? baseProfile.power;
      players.set(ws, {id, ws, accountId:profile?.accountId, account:profile?.username ?? profile?.name, name:profile?.name ?? 'Khách ' + id.slice(0, 3),
        appearance:profile?.appearance, skin:profile?.skin, achievement:profile?.achievement, huntLooks:profile?.huntLooks, artifact:profile?.artifact, flightLevel:profile?.flightLevel, flightId:profile?.flightId,flightLook:profile?.flightLook, crane:profile?.crane,otherCompanion:profile?.otherCompanion,
        mountSlotFree:profile?.mountSlotFree,deer:profile?.deer,
        kun:profile?.kun,legacyCon:profile?.legacyCon,tiger:profile?.tiger,map:null, state:null, stateAt:0, budget:40,
        initialLocation:profile?.location,realmAccess:profile?.realmAccess, retreatReady:profile?.retreatReady,marketOpen:profile?.marketOpen,
        play:profile?.play, playCheckedAt:profile?.play ? Date.now() : undefined, lastReceivedAt:Date.now(), stats, realm, realmId:profile?.realmId ?? baseProfile.realmId, points:profile?.cultivationPoints ?? 0, earlySkills:profile?.earlySkills ?? [], domainRank:profile?.domainRank ?? 3, power, health, safeUntil:Date.now() + protectMs, lastHits:new Map(), technique:null,
        spiritRoots:profile?.spiritRoots, elementCooldowns, onArtifactCast,
        learnedSkills:profile?.learnedSkills ?? [], sword:profile?.sword, swordIntent:0, flyingSwords:new Map(), flyingSwordReadyAt:0, trail:[],
        swordDomainReadyAt:0, heavenBladeReadyAt:0, stunUntil:0, guard:createGuardState(), guardReadyAt:0});
      if (profile?.accountId != null) {
        // Mạng chập chờn: cùng một tab nối lại trong bí cảnh trước khi máy chủ biết kết nối cũ đã chết thì nhận lại đúng
        // nhân vật đang đánh, không về chỗ đã lưu và không để lại một bóng của chính mình.
        const resumes = actor => actor.dungeonRoom && profile.play && actor.play?.tab === profile.play.tab;
        const previous = [...players].find(([old, actor]) => old !== ws && (actor.disconnectUntil || resumes(actor)) &&
          actor.accountId === profile.accountId);
        if (previous) {
          const [old, actor] = previous;
          players.delete(old);
          actor.disconnectUntil = undefined;
          actor.play = profile.play;
          actor.playCheckedAt = Date.now();
          actor.lean = false;
          actor.looks = undefined;
          actor.aoi = undefined;
          actor.realmAccess=profile.realmAccess;
          actor.achievement = profile.achievement;
          actor.flightLevel=profile.flightLevel;
          actor.flightId=profile.flightId;
          actor.flightLook=profile.flightLook;
          equipCombatArtifact(actor,profile.artifact);
          actor.spiritRoots = profile.spiritRoots;
          actor.learnedSkills = profile.learnedSkills ?? [];
          actor.sword = profile.sword;
          actor.mountSlotFree=profile.mountSlotFree;
          actor.deer=profile.deer;
          actor.kun=profile.kun;
          actor.legacyCon=profile.legacyCon;
          actor.tiger=profile.tiger;
          actor.caveMotion?.resetSequence();
          actor.kunRankingView=actor.kunSentView=undefined;
          actor.lastReceivedAt = Date.now();
          actor.ws=ws;
          players.set(ws, actor);
          old.terminate();
          void healthStore.release(health);
          // Trang có thể vừa tải lại: gửi lại bảng kết toán của phòng đang đứng.
          if (actor.dungeonRoom?.announced) announceResult(actor.dungeonRoom,actor);
        }
        const current = players.get(ws);
        const lock=artifactCooldowns.get(current.accountId);
        if (lock>Date.now()) (current.health.artifactState??={}).readyAt=lock;
        const savedIntent = reconnectIntent.get(current.accountId);
        if (!previous && !current.health.deadUntil && savedIntent?.until > Date.now()) current.swordIntent = savedIntent.points;
        reconnectIntent.delete(current.accountId);
        current.wolfReward ??= profile.wolfReward;
        if (persistence?.social && current.play) void social.field.refresh(current).catch(error=>console.error('party',error));
        if (current.crane) void refreshCranePending(profile.accountId);
      }
      ws.on('message', raw => { receive(raw).catch(error=>fault('tin nhắn',error,players.get(ws)?.name)); });
      async function receive(raw) {
        const player = players.get(ws);
        if (!player || --player.budget < 0) return;      // tối đa ~40 tin mỗi giây
        let input;
        try { input = JSON.parse(raw); } catch { return; }
        if (!input || typeof input !== 'object') return;
        if (input.t==='tower-input') {towerRooms.input(ws,input,Date.now());return;}
        if (towerRooms.active(ws) && input.t!=='tower') return;
        if (input.t==='caps') {
          player.lean=input.lean===1;
          player.looks=new Map();
          return;
        }
        if (input.t==='kun-ranking') {
          player.kunRankingView=['current','last'].includes(input.view) ? input.view : undefined;
          player.kunSentView=undefined;
          sendKunRanking(ws,player,Date.now());
          return;
        }
        if (input.t === 'arena-clock' && player.map === arenaMap && input.m === arenaMap && finite(input.sent, 0, 1e12)) {
          send(ws, {t:'arena-clock', m:arenaMap, sent:input.sent, at:Date.now()});
          return;
        }
        // Giữ mẫu đi kèm lúc nhận đòn. Một gói vị trí mới có thể đến khi đang xác minh phiên.
        const melee = input.t === 'melee' && {
          huntOnly:input.huntOnly===true,
          state:player.state && {...player.state}, swing:player.technique, receivedAt:Date.now(), stateAt:player.stateAt,
          at:player.arenaSequence ? player.trail.at(-1)?.at : undefined, map:player.map, arena:Boolean(player.arenaSequence)
        };
        const wolfSwing = input.t === 'hit' && input.v === 'wolf' ? player.technique : undefined;
        const lungeOrigin = input.t === 'sword-lunge' ? player.state : undefined;
        const bladeOrigin = input.t === 'tkc' ? player.state : undefined;
        const sweepOrigin = input.t === 'sword-sweep' && player.state ? {...player.state} : undefined;
        const skillSample=(input.t==='sword-art' || input.t==='dao') && {state:{...player.state},at:Date.now(),map:player.map,room:player.dungeonRoom};
        // Phiên vận công đã được xác minh lúc kết nối và tự gia hạn: đòn đánh, chiêu không phải chờ cơ sở dữ liệu.
        // Chỉ khi lần xác minh gần nhất đã quá cũ (ví dụ cơ sở dữ liệu lỗi kéo dài) mới chờ như trước.
        if (player.play && input.t!=='s' && input.t!=='map' && !trustPlay(ws,player,Date.now())) {
          const valid=await checkPlay(ws,player,'verify');
          if (!valid || players.get(ws)!==player) return;
        }
        const now = Date.now();
        player.lastReceivedAt=now;
        if (input.t==='social') {
          try { await social.receive(player,input,now); }
          catch (error) {
            console.error('social',error);
            send(ws,{t:'social',error:'Không thể kết nối truyền âm.'});
          }
          return;
        }
        if (input.t==='tower') return towerRooms.request(ws,player,input,now);
        if (towerRooms.active(ws)) return;
        // Vừa hồi sinh: máy chủ đã chuyển người này về Tông Môn. Tin vị trí cũ (tab bị khuất, nối lại mạng) bị bỏ qua
        // và nhắc lại lệnh truyền tống, cho tới khi trình duyệt báo đã ở Tông Môn.
        if (health.respawnTo && (input.t === 'map' || input.t === 's')) {
          if (input.m === health.respawnTo.map) health.respawnTo = null;
          else {
            if (now - (player.respawnSentAt ?? 0) > 1000) sendRespawn(ws, player, now, health.respawnTo);
            return;
          }
        }
        const mapRequest=input.t==='map' ? Symbol() : undefined;
        if (mapRequest && !player.mapChanging) player.mapRequest=mapRequest;
        if (input.t==='crane-flight') {
          const state=player.state, bird=player.crane;
          const route=craneRouteById(input.route??'hac-luong-gio');
          if (!strict(player) || player.map!==craneMap || player.mapChanging || !route ||
              (bird?.tier??0)<route.tier || !isCrane(state?.mt) || health.deadUntil || health.meditator ||
              player.stunUntil>now || player.craneFlight || Math.hypot(state.x-route.x,state.y-route.y)>22) {
            send(ws,{t:'crane-flight',m:player.map,message:'Đã ngừng cưỡi Hạc. Hãy mở Linh thú để xuất chiến.'});
            return;
          }
          if (route.escort && bird.escort!==route.escort) {
            send(ws,{t:'crane-flight',m:player.map,message:'Hãy đi theo thứ tự hộ tống.'});
            return;
          }
          if (now<(player.craneReadyAt??0)) {
            const seconds=Math.ceil((player.craneReadyAt-now)/1000);
            send(ws,{t:'crane-flight',m:player.map,message:'Đạp Gió hồi sau '+seconds+' giây.'});
            return;
          }
          const to=bird.talent===1?route.long:route.to;
          if (!kheTrucCanWalk(to.x,to.y)) return;
          const flight=player.craneFlight={at:now,from:{x:state.x,y:state.y},to,ms:route.ms??craneFlightMs,route:route.id,birdId:bird.id??legacyCraneId,
            direction:directionFromVector(to.x-state.x,to.y-state.y)};
          player.craneReadyAt=now+(bird.talent===2?9000:craneFlightCooldown)-(bird.trait===2?1500:0);
          player.trail.length=0;
          send(ws,{t:'crane-flight',m:player.map,from:flight.from,to,ms:flight.ms,direction:flight.direction});
          return;
        }
        if (input.t==='artifact-cast') {
          if (input.m!==player.map) return;
          const result=activateCombatArtifact(player,now);
          send(ws,{t:'artifact-cast',m:player.map,status:result.status,remaining:result.remaining});
          return;
        }
        if (input.t==='crane-support') {
          if (input.m!==player.map || !returnMark(player,now)) return;
          const message=returnToMark(player,now);
          send(ws,{t:'crane-support',m:player.map,message});
          return;
        }
        const travelRequest=input.t==='map' && Number.isSafeInteger(input.request);
        const bossPreview=profile?.localAdmin===true && req.socket.remoteAddress==='127.0.0.1' &&
          input.preview==='boss' && dungeons.has(input.m);
        const reportTravel=(position,message)=>send(ws,{t:'travel-result',m:input.m,request:input.request,position,message,
          iceProgress:position ? player.dungeonRoom?.ice?.progress : undefined,
          trial:bossPreview && position ? player.dungeonRoom?.trial?.snapshot(now).progress : undefined});
        if (player.craneFlight) {
          if (travelRequest) reportTravel(undefined,'Hãy đợi Linh Hạc đáp xuống.');
          return;
        }
        if (input.t==='map' && input.m===player.map) {
          if (travelRequest) reportTravel(player.state && {x:player.state.x,y:player.state.y});
          return;
        }
        if ((input.t === 'map' || input.t === 's') && typeof input.m === 'string' && mapPattern.test(input.m) && input.m !== player.map) {
          let landing;
          if (strict(player)) {
            if (input.t!=='map') return;
            const deny=message=>reportTravel(undefined,message);
            if (!mapLandings.has(input.m)) return deny('Bản đồ không hợp lệ.');
            if (player.lootUse || player.mapChanging) return deny('Đang xử lý thao tác trước. Hãy thử lại.');
            const from=player.map;
            const saved=player.initialLocation;
            const permit=player.travelPermit;
            const [x,y]=mapLanding(from,input.m);
            landing={x,y};
            if (permit?.map===input.m) landing=permit;
            else if (!from) {
              const expected=saved?.map??'tong-mon';
              if (input.m!==expected) return deny('Hãy vào lại bản đồ đã lưu trước.');
              if (saved) landing=saved;
            } else {
              // Lượt bí cảnh đã kết toán: rời được ngay, kể cả đang gục.
              if (!player.dungeonRoom?.outcome && (health.deadUntil || now-health.lastCombatAt<fieldPeaceMs && !player.dungeonRoom?.defeatedAt)) {
                return deny('Hãy rời giao tranh trước khi chuyển bản đồ.');
              }
              const entry=sharedPveMaps.has(from) ? returnPointFor(player) : undefined;
              if (sharedPveMaps.has(from) && input.m!==(player.returnTravel??entry?.map??(from===seaMapId?'vong-trieu':'tong-mon')) &&
                  !(player.dungeonRoom?.outcome && input.m===respawnPoint.map)) {
                return deny('Hãy trở lại bản đồ lúc vào.');
              }
              // Rời biển hoặc bí cảnh: về đúng chỗ đứng lúc vào thay vì điểm xuất hiện của bản đồ.
              if (entry?.map===input.m && Number.isFinite(entry.x) && Number.isFinite(entry.y)) landing={x:entry.x,y:entry.y};
              // Bí cảnh và Biển Bắc Minh (boss thế giới) vào và ra qua bảng giao diện, không qua cổng trên bản đồ:
              // không bắt đứng ở điểm xuất phát. Biển vào được từ mọi bản đồ thường; lượt vào bí cảnh,
              // lịch mở biển và trạng thái giao tranh vẫn được kiểm.
              const panelEntry=from===tideId || input.m===tideId || dungeons.has(input.m) || input.m===seaMapId || from===seaMapId || dungeons.has(from);
              if (!panelEntry && !atTravelPoint(from,input.m,player.state) &&
                  !atTravelPoint(from,input.m,player.state,{iceCleared:Boolean(player.dungeonRoom?.defeatedAt)})) {
                return deny('Hãy đi tới điểm xuất phát hoặc cổng trên bản đồ.');
              }
            }
            if (input.m==='tieu-vu' && !player.retreatReady && from) return deny('Hãy hoàn thành bài Nhập Môn Đan trước.');
          } else if (input.t==='s' && (input.m===tideId || player.map===tideId || dungeons.has(input.m) || dungeons.has(player.map) || input.m===seaMapId || player.map===seaMapId)) return;
          const tideClosed=input.m===tideId ? invasion.refusal(now) : undefined;
          if(tideClosed){
            if(travelRequest)reportTravel(undefined,tideClosed);
            return;
          }
          if(input.m===tideId&&(player.accountId==null||player.realmAccess?.dungeon===false)){
            if(travelRequest)reportTravel(undefined,'Thú Triều yêu cầu đăng nhập và Luyện Khí 5.');
            return;
          }
          if ((input.m===seaMapId && player.realmAccess?.boss===false) ||
              (!bossPreview && dungeons.has(input.m) && player.realmAccess?.dungeon===false)) {
            if (travelRequest) reportTravel(undefined,input.m===seaMapId?'Boss thế giới mở từ Luyện Khí 7.':'Bí cảnh mở từ Luyện Khí 5.');
            else send(ws,{t:'dungeon-denied',m:input.m});
            return;
          }
          if (!bossPreview && trialById.has(input.m) && player.points<trialById.get(input.m).level) {
            if(travelRequest)reportTravel(undefined,'Cảnh giới chưa đủ để vào bí cảnh.');
            else send(ws,{t:'dungeon-denied',m:input.m});
            return;
          }
          if (input.m===seaMapId && !bossSchedule(now).open) {
            if (travelRequest) reportTravel(undefined,'Biển Bắc Minh đang đóng.');
            else send(ws,{t:'dungeon-denied',m:input.m});
            return;
          }
          let room;
          if (dungeons.has(input.m)) {
            if (!player.dungeonRoom && dungeonRooms.size+retiredDungeonRewards.size>=256) {
              if (travelRequest) reportTravel(undefined,'Bí cảnh đang bận. Hãy thử lại sau.');
              else send(ws,{t:'dungeon-denied',m:input.m});
              return;
            }
            player.mapChanging=true;
            let run;
            try {
              if (player.accountId!=null && player.play && !health.deadUntil) {
                if (bossPreview) {
                  const plan=trialById.get(input.m);
                  const {x,y}=plan?trialSpawns(plan).at(-1):iceBoss.home;
                  run={id:'local-boss:'+input.m+':'+player.accountId,preview:true,mode:0,revives:5,
                    position:{x,y:y+170},enteredAt:now,expiresAt:now+2*60*60*1000};
                } else if (localDungeonPreview && req.socket.remoteAddress==='127.0.0.1' &&
                    input.preview===true && input.m===iceVeinMapId) {
                  const id='local-preview:'+player.accountId;
                  run={id,preview:true,enteredAt:now,expiresAt:now+2*60*60*1000};
                } else run=await persistence?.dungeonRun?.(player.accountId,input.m) ?? finishedRun(player,input.m);
              }
            } catch (error) {
              console.error('Không đọc được phòng bí cảnh',error);
            }
            if (players.get(ws)!==player || player.mapRequest!==mapRequest) return;
            let charged=Boolean(run?.enteredAt);
            try {
              if (run && !charged && !health.deadUntil) charged=Boolean(await persistence?.enterDungeonRun?.(run.id,player.accountId,Date.now()));
            } catch (error) {
              console.error('Không ghi nhận lượt bí cảnh',error);
            }
            player.mapChanging=false;
            if (players.get(ws)!==player || player.mapRequest!==mapRequest) return;
            if (!run || !charged || run.expiresAt<=Date.now() || health.deadUntil) {
              if (travelRequest) reportTravel(undefined,bossPreview
                ? (health.deadUntil?'Hãy chờ hồi sinh trước khi thử boss.':'Không mở được phòng thử. Hãy đăng nhập lại tài khoản admin local.')
                : 'Lượt vào bí cảnh không còn hiệu lực.');
              else send(ws,{t:'dungeon-denied',m:input.m});
              return;
            }
            room=openDungeonRoom(run,input.m);
            if (!room.roster.has(Number(player.accountId))) room.roster.set(Number(player.accountId),{loot:[]});
            // A just-saved checkpoint can precede the persistence write on reconnect.
            const last=room.positions.get(player.accountId)??run.position;
            const saved=room.ice ? room.ice.restore(last) : last;
            const valid=saved && room.canWalk(saved.x,saved.y);
            if (strict(player)) {
              const [x,y]=mapLandings.get(input.m);
              landing=valid ? saved : {x,y};
            }
            if (valid && !room.positions.has(player.accountId)) room.positions.set(player.accountId,saved);
          }
          // Only an accepted map exit forfeits the seat. Socket disconnects
          // still save the position and permit reconnecting to the same run.
          const leaving=player.dungeonRoom;
          if(leaving && !room && !leaving.preview && !leaving.outcome && persistence?.leaveDungeonRun){
            player.mapChanging=true;
            try {
              if(leaving.batRewards.length || leaving.defeatedAt && !leaving.completed){
                await persistDungeonLoot(leaving,now);
                if(leaving.batRewards.length || leaving.defeatedAt && !leaving.completed)
                  throw new Error('Chưa ghi xong thưởng bí cảnh.');
              }
              const closed=await persistence.leaveDungeonRun(leaving.id,player.accountId,now);
              leaving.positions.delete(player.accountId);
              leaving.roster.delete(Number(player.accountId));
              if(closed){
                // Người cuối cùng tự bỏ: những ai đã bị loại trước đó vẫn được báo lượt này thất bại.
                concludeRoom(leaving,'wiped',now);
                announceResult(leaving);
                dungeonRooms.delete(leaving.id);
              }
              social.lobby.invalidate(player.accountId);
              if(persistence.social)void social.field.changed(player.accountId).catch(error=>console.error('party refresh',error));
            } catch(error){
              console.error('Không ghi nhận rời bí cảnh',error);
              reportTravel(undefined,'Chưa thể rời bí cảnh. Hãy thử lại.');
              return;
            } finally { player.mapChanging=false; }
            if(players.get(ws)!==player || player.mapRequest!==mapRequest)return;
          } else saveRoomPosition(player);
          if (player.dungeonRoom?.preview) dungeonRooms.delete(player.dungeonRoom.id);
          if (leaving?.outcome && leaving!==room) {
            leaving.roster.delete(Number(player.accountId));
            if (health.deadUntil) revive(player,now);
          }
          endGuardianSword(player);
          player.dungeonRoom=room;
          player.dungeonEliminated=undefined;
          player.iceBatHit=player.iceBatBleed=undefined;
          player.moonSword = null;
          player.heavenSword = null;
          player.swordLunge = null;
          player.riftStart=player.riftDash=player.pulls=undefined;
          resetDao(player);
          player.swordArts=undefined;
          player.bladeLock = null;
          player.swordPose = null;
          player.worldBossFlyingSword = undefined;
          player.bossSkills = undefined;
          clearElements(player);
          if (player.map===wolfMap) player.wolfBattle=undefined;
          const kept=returnPointFor(player);
          if (sharedPveMaps.has(input.m) && player.map && player.map!==input.m) {
            // Gục rồi vào lại cùng lượt, hoặc đi thẳng từ phòng này sang phòng khác: vẫn nhớ chỗ đứng lúc mở bí cảnh.
            if (kept && (sharedPveMaps.has(player.map) || room && kept.run===room.id)) {
              kept.run=room?.id;
              player.returnTravel=kept.map;
            } else {
              player.returnTravel=player.map;
              if (player.accountId!=null && !sharedPveMaps.has(player.map)) {
                returnPoints.set(player.accountId,{map:player.map,run:room?.id,
                  ...(player.state && Number.isFinite(player.state.x) && Number.isFinite(player.state.y) && {x:player.state.x,y:player.state.y})});
              }
            }
          } else if (!sharedPveMaps.has(input.m) && player.accountId!=null) {
            const waiting=dungeonRooms.get(kept?.run);
            if (!waiting || waiting.outcome || !waiting.roster.has(Number(player.accountId))) returnPoints.delete(player.accountId);
          }
          player.tideSlowUntil=0;
          player.map = input.m;
          const terrain=terrainFor(player);
          if (landing && terrain && !terrain(landing.x,landing.y)) {
            const [x,y]=mapLandings.get(player.map);
            landing={x,y};
          }
          player.state = landing ? {x:landing.x,y:landing.y,d:2,f:0,da:0,st:0} : null;
          if (landing) { player.stateAt=now;player.moveBudget=0; }
          if (player.travelPermit?.map===input.m) player.travelPermit=undefined;
          player.arenaSequence = 0;
          player.trail.length = 0;
          player.groundDash = undefined;
          player.technique = null;
          player.kheDrill=undefined;
          player.combatRide=player.supportPending=undefined;
          player.mountEffects=player.craneReturnedAt=undefined;
          player.cranePveSlowUntil=0;
          player.knockdownUntil = 0;
          player.caveMotion = undefined;
          if (player.map!==seaMapId || landing) player.initialLocation=undefined;
          if (landing && sharedPveMaps.has(player.map)) {
            player.caveMotion=createPveMotion(player,{origin:landing,canWalk:terrain,now});
          }
          stopMeditation(player,now);
          if (travelRequest || strict(player)) reportTravel(landing);
          if (room?.announced) announceResult(room,player);
        }
        if (input.t === 's' && input.m === player.map) {
          if (strict(player) && ((dungeons.has(player.map) && !player.dungeonRoom) ||
              (player.map===seaMapId && !bossSchedule(now).open))) return;
          // Bỏ mẫu di chuyển gửi từ vị trí cũ trước khi máy khách nhận điểm về Dẫn Phong.
          // Giới hạn thời gian chờ cho máy khách cũ chưa gửi xác nhận.
          if (player.craneReturnedAt) {
            if (input.teleport!==player.craneReturnedAt && now-player.craneReturnedAt<1000) return;
            player.craneReturnedAt=undefined;
          }
          if (player.riftDash || player.daoMoveUntil) return;
          reconcilePull(player,input,now);
          input.mt=input.cm=undefined;
          const previous = player.state;
          const arena = player.map === arenaMap && Number.isSafeInteger(input.q) && input.q > 0;
          const cave=sharedPveMaps.get(player.map);
          if (player.arenaSequence && (!arena || input.q <= player.arenaSequence)) return;
          const levitating=player.swordPose?.action==='myriad-swords' && player.swordPose.until>now;
          const down = previous && (player.knockdownUntil > now || levitating);
          if (cave) {
            if (!player.caveMotion) {
              const saved=player.dungeonRoom ? player.dungeonRoom.positions.get(player.accountId) :
                player.initialLocation?.map===seaMapId ? player.initialLocation : undefined;
              player.initialLocation=undefined;
              const {spawn}=cave;
              const canWalk=player.dungeonRoom?.canWalk??cave.canWalk;
              const origin=saved && canWalk(saved.x,saved.y) ? saved : {x:spawn[0],y:spawn[1]};
              player.caveMotion=createPveMotion(player,{origin,canWalk,now});
            }
            if (!player.caveMotion.input(input,now)) return;
          }
          player.state = clean(input, previous ?? {}, player.map==='tong-mon');
          if (down) Object.assign(player.state, {x:previous.x, y:previous.y, f:0, da:0, j:undefined, jl:undefined, st:0, mt:undefined});
          if (arena && finite(input.x, 0, 20000) && finite(input.y, 0, 20000)) {
            player.arenaSequence = input.q;
            Object.assign(player.state, arenaPosition(lakeCanWalk, previous, down ? previous : {x:input.x, y:input.y}, lakeSpawn));
          }
          // Attacks dismount before the first hit. Retain only a previously validated ride.
          rememberRide(player,previous,input,now+meditationCombatDelayMs);
          if (movementLimit && !cave && !arena && previous && Number.isFinite(previous.x) && Number.isFinite(player.state.x)) {
            const dt = Math.min(1, Math.max(0, now - player.stateAt) / 1000);
            const boost=mountBoost(player,'deer',now)*mountBoost(player,'tiger',now)*mountBoost(player,'crane',now)*pets.speed(player,now);
            const swift=foundationSwift(player,health.lastCombatAt,now)?foundationValues.swiftSpeed:1;
            const scale=(fieldSpeedActive(player.lootSpeedUntil,health.lastCombatAt,now)?1.12:1)*boost*swift*(player.tideUntil>now ? .8 : 1);
            const cap=moveBurst*scale;
            const budget=Math.min(cap,(player.moveBudget??cap)+moveRate*scale*dt);
            const dx = player.state.x - previous.x, dy = player.state.y - previous.y, distance = Math.hypot(dx, dy);
            if (distance > budget) {
              // Nhảy xa quá sức: máy chủ chỉ cho đi tới mức tối đa, phần còn lại đuổi dần theo các gói sau.
              const x = previous.x + dx * budget / distance, y = previous.y + dy * budget / distance;
              player.state.x = player.map==='tong-mon' ? x : Math.round(x);
              player.state.y = player.map==='tong-mon' ? y : Math.round(y);
              player.moveBudget = 0;
            } else player.moveBudget = budget - distance;
          }
          if (strict(player) && !cave && previous) {
            const canWalk=terrainFor(player);
            if (canWalk && Number.isFinite(player.state.x) && Number.isFinite(player.state.y)) {
              const dx=player.state.x-previous.x,dy=player.state.y-previous.y;
              const {x,y,blocked}=traceWalk(canWalk,previous.x,previous.y,dx,dy,1);
              if (blocked) {
                // Several client frames may form a legal turn around a post.
                // Check both legs and charge the extra distance, never skip a wall.
                const distance=Math.abs(dx)+Math.abs(dy);
                const extra=distance-Math.hypot(dx,dy);
                const canTurn=player.map==='tong-mon' && dx!==0 && dy!==0 && distance<=24 &&
                  (!movementLimit || extra<=player.moveBudget) && canWalk(player.state.x,player.state.y);
                if (canTurn && clearAxisTurn(canWalk,previous,dx,dy)) {
                  if(movementLimit) player.moveBudget-=extra;
                } else Object.assign(player.state,{x,y});
              }
            }
            if (Math.hypot(input.x-player.state.x,input.y-player.state.y)>5 &&
                now-(player.correctionAt??0)>=120) {
              player.correctionAt=now;
              send(ws,{t:'position-correction',m:player.map,x:player.state.x,y:player.state.y});
            }
          }
          if (cave) Object.assign(player.state,player.caveMotion.snapshot(),{jl:undefined});
          player.stateAt = now;
          stampSample(player,cave ? undefined : input.ts,now);
          if (Number.isFinite(player.state.x) && Number.isFinite(player.state.y)) {
            const {x,y,j,da} = player.state, canWalk = walkableByMap.get(player.map);
            const at = arena ? Math.max(player.trail.at(-1)?.at ?? 0, arenaSampleTime(input.at, now)) : now;
            player.groundDash = observeGroundDash(player.state,previous,player.groundDash,at,canWalk);
            const airDash = j && (!arena || j[2]) && da && {endsAt:at+(dashDodgeSeconds-da[1])*1000,
              origin:previous?.j?.[2] ? player.trail.at(-1)?.airDash?.origin : {x,y},
              landing:dashLanding(x,y,directions[da[0]],da[1],canWalk)};
            player.trail.push({at, x,y, dash:player.groundDash, airDash});
          }
          while (player.trail.length > 2 && now - player.trail[0].at > 3000) player.trail.shift();
          const pose = player.state.f, prior = previous?.f;
          if (pose) {
            if (!prior || prior[0] !== pose[0] || prior[2] > pose[2] + .08) {
              const priorSwing = player.technique;
              const previousSwing = priorSwing?.index === pose[0] - 1 && prior && prior[2] <= techniques[prior[0]]?.end
                ? priorSwing : undefined;
              player.technique = {swordId:'kiem-khi', index:pose[0], resolved:false, previousSwing, comboHits:new Set(), startedAt:now, initialAge:pose[2]};
              if (cave && techniques[pose[0]] && pose[2]<=.105) {
                player.caveMotion.beginMelee(pose[0],pose[2],now);
              }
            }
            // The sender may stall before flushing several old frames. Use a
            // monotone visual clock for spectators only. Hit checks continue
            // to use the original state and the server's reception time.
            const sampleAt=arena ? player.trail.at(-1)?.at ?? now : now;
            player.technique.visualAt=Math.min(player.technique.visualAt ?? Infinity,sampleAt-pose[2]*1000);
            player.technique.at = now;
          } else player.technique = null;
          if (health.meditator && (player.state.f || player.state.da || player.state.j || player.state.st ||
              (previous && (player.state.x !== previous.x || player.state.y !== previous.y)))) {
            if (endMeditation(health,now)) void healthStore.flush(health);
          }
          if (!cave) sweepSwordLunge(player, now, !down && input.sl === true);
        }
        if (input.t==='cave-action' && input.m===player.map && sharedPveMaps.has(player.map) && player.caveMotion && !player.health.deadUntil) {
          // A queued dash/jump may arrive between the end of Phá Phong Kiếm
          // and the next world tick. Resolve its actual final segment first.
          if (player.swordLunge) {
            player.caveMotion.advance(now);
            Object.assign(player.state,player.caveMotion.snapshot());
            if (player.swordLunge.blocked || now+40>=player.swordLunge.at+swordLungeDurationMs) {
              sweepSwordLunge(player,now,false);
            }
          }
          if (player.caveMotion.action(input.a,input.d,now)) Object.assign(player.state,player.caveMotion.snapshot());
        }
        if (input.t==='khe-drill' && player.map===kheDrillMap) startKheDrill(player,now);
        if (input.t === 'meditate') {
          let wait = 0;
          if (player.map && input.m === player.map) {
            if (input.active === false) stopMeditation(player,now);
            if (input.active === true && !health.meditator && player.stunUntil <= now) {
              wait = Math.max(0,health.lastCombatAt + meditationCombatDelayMs - now);
              if (!wait && canMeditate(player,now)) health.meditator={player,ws,at:now};
            }
          }
          const request = Number.isSafeInteger(input.request) && input.request >= 0 ? input.request : undefined;
          send(ws, {t:'meditation-state', m:player.map, active:health.meditator?.player === player, request,
            reason:wait ? 'combat' : undefined, wait:wait || undefined});
        }
        if (skillSample && (input.m!==player.map || skillSample.map!==player.map || skillSample.room!==player.dungeonRoom)) return;
        const artSample=input.t==='sword-art' && skillSample;
        if (input.t==='dao' && input.phase==='release') return dao.start(player,input,skillSample,now);
        if (artSample && input.phase!==undefined) {
          if (input.action!=='rift-slash') return;
          if (input.phase==='cancel') player.riftStart=undefined;
          const readyAt=swordArtLocks.get(artLockKey(player,input.action))??0;
          if (input.phase==='begin' && !health.deadUntil && player.stunUntil<=now &&
              artSample.at+swordInputWindow*1000>=readyAt &&
              player.learnedSkills.includes(swordArts['rift-slash'].id)) player.riftStart=artSample.at;
          return;
        }
        // Máy chủ bỏ qua các đòn đánh và kỹ năng khi người chơi đang choáng.
        const startsCombat = newCombatInputs.has(input.t) || (input.t === 'guardian-sword' && input.phase === 'start');
        const needsFreeSword=newCombatInputs.has(input.t) && input.t!=='grc';
        const riftStart=player.riftStart;
        if (needsFreeSword) player.riftStart=undefined;
        if (startsCombat && sharedPveMaps.has(player.map) && !inWorldBossFight(player) && !hunts.nearby(player.map,player.state).length) return;
        if (player.stunUntil > now && (startsCombat || input.t === 'fsh' || input.t === 'fsx')) return;
        if (needsFreeSword && player.daoBusyUntil>now) return;
        if (startsCombat && player.bladeLock?.until > now + 40) return;
        if (needsFreeSword && player.swordPose?.until>now+40 && Object.hasOwn(swordArts,player.swordPose.action)) return;
        if (player.caveMotion && swordActions.has(input.t) && !player.caveMotion.canInterrupt(now)) return;
        if (input.t === 'pve-cast' && input.m === wolfMap && player.map === wolfMap &&
            player.wolfBattle?.cast(input,now)) markCombat(player,now);
        // Thể Tu và Phù Tu đánh boss thế giới: máy chủ dựng bộ chiêu riêng cho người này ở bản đồ boss.
        if (input.t === 'pve-cast' && input.m === player.map && sharedPveMaps.has(player.map) && inWorldBossFight(player)) {
          bossSkillsOf(player,now).cast(input,now) && markCombat(player,now);
        }
        if (input.t === 'hit' && typeof input.v === 'string' && Number.isInteger(input.i)) {
          if (wolfSwing && wolfSwing === player.technique && wolfSwing.index === input.i && !wolfSwing.wolfHit &&
              player.map === wolfMap && player.wolfBattle &&
              duringElementCast(player,wolfSwing,now,()=>player.wolfBattle.strike(input.i,now),{accumulates:false})) {
            wolfSwing.wolfHit = true;
            markCombat(player,now);
            practiceSword(player,wolfSwing,'wolf');
          } else if (input.v !== 'wolf') strike(player, input.v, input.i);
        }
        if (melee && input.m === player.map && melee.map === player.map) {
          melee.at ??= melee.receivedAt;
          if (melee.arena) pendingMelee.push({ws, player, melee});
          else resolveMelee(ws, player, melee, now);
        }
        if (input.t === 'moon-sword' && input.m === player.map) startMoonSword(ws, player, now);
        if (input.t === 'heaven-sword' && input.m === player.map) startHeavenSword(ws, player, input, now);
        if (input.t === 'sword-sweep' && input.m === player.map) castSwordSweep(ws,player,input,sweepOrigin,now);
        if (input.t==='dao') dao.start(player,input,skillSample,now);
        if (artSample) castSwordArt(player,input,artSample,riftStart,now);
        if (input.t === 'sword-lunge' && input.m === player.map) startSwordLunge(player, input, lungeOrigin, now);
        if (input.t === 'guardian-sword' && input.m === player.map) {
          if (input.phase === 'start') startGuardianSword(player, input.target, now);
          if (input.phase === 'target' && player.guardianSword) player.guardianSword.targetId = guardianTargetId(input.target);
        }
        if (input.t === 'fsc' && input.m === player.map) castFlyingSword(ws, player, input, now);
        if (input.t === 'sdc' && input.m === player.map) castSwordDomain(ws, player, input, now);
        if (input.t === 'tkc' && input.m === player.map) castHeavenBlade(ws, player, input, bladeOrigin, now);
        if (input.t === 'grc' && input.m === player.map) castGuard(ws, player, now, input.at);
        if (input.t === 'cca' && input.m === player.map) castFoundation(player, input, now);
        if (input.t === 'fsh' && typeof input.v === 'string') flyingSwordHit(player, input, now);
        if (input.t === 'fsx' && typeof input.v === 'string') flyingSwordBlast(player, input, now);
      }
      ws.isAlive = true;
      ws.on('pong', () => {
        ws.isAlive = true;
        const player=players.get(ws);
        if (player?.play) {
          player.lastReceivedAt=Date.now();
          void checkPlay(ws,player,'pulse');
        }
      });
      ws.on('close', code => {
        const player = players.get(ws);
        const battle = player?.map===wolfMap && snowWolf.snapshot(Date.now());
        if (!closing && player?.accountId != null && (player.craneFlight || battle?.tracking || wolfPending?.winners.includes(player) ||
            (inWorldBossFight(player) && Date.now()-player.health.lastCombatAt<combatDisconnectMs) || player.health.deadUntil > Date.now())) {
          player.disconnectUntil = Date.now() + combatDisconnectMs;
          player.cleanClose = code === 1000 || code === 1001;
          return;
        }
        void disconnect(ws,code===1000 || code===1001);
      });
      ws.on('error', () => ws.terminate());
    });
  }

  const send = (ws, data) => ws.readyState === ws.OPEN && ws.send(JSON.stringify(data));
  const towerRooms=createTowerRooms({players,send,store:persistence?.tower,resetWorldSkills});

  // Only an accepted tower transition may reset world timers. Some skills
  // store their deadlines on shared PvE health, others on a connection.
  function resetWorldSkills(player) {
    for(const key of ['flyingSwordReadyAt','swordDomainReadyAt','heavenBladeReadyAt',
      'swordSweepReadyAt','guardReadyAt','moonSwordReadyAt']) {
      delete player[key];
      delete player.health[key];
    }
    const account=player.account??player.id;
    for(const locks of [heavenSwordLocks,guardianSwordLocks,swordLungeLocks]) locks.delete(account);
    for(const action of [...Object.keys(swordArts),...daoSkills.map(skill=>skill.id)]) swordArtLocks.delete(artLockKey(player,action));
    resetDao(player);
    mountCombat.reset(player);
    player.craneReadyAt=0;
    player.combatRide=undefined;
    // A cast left at the gate must not fire again after a quick exit.
    endGuardianSword(player);
    player.guard=createGuardState();
    player.flyingSwords.clear();
    player.moonSword=player.heavenSword=player.swordLunge=undefined;
    player.swordArts=player.swordPose=player.bladeLock=undefined;
    player.riftStart=player.riftDash=player.groundDash=player.technique=undefined;
    for(const casts of [domains,heavenBlades,swordSweeps]) {
      for(let i=casts.length-1;i>=0;i--) if(casts[i].player===player) casts.splice(i,1);
    }
  }
  // Báo người nhận đồ vừa rơi (quái vùng, dơi, rương bí cảnh, Côn Tổ); client tự nhận vào túi.
  // gifts null nghĩa là đã hết lượt thưởng của nguồn này trong khung giờ hoặc ngày.
  function deliverLoot({source,event,accountId,gifts,damage,ineligible}) {
    for (const [ws,player] of players) if (Number(player.accountId)===Number(accountId)) {
      send(ws,{t:'hunt-loot',kind:source,event,gifts:gifts && gifts.map(({id,name,count})=>({id,name,count})),limited:gifts===null,damage,ineligible});
    }
  }
  const craneReads=new Map();
  function refreshCranePending(accountId) {
    if (!persistence?.readCranePending) return;
    const previous=craneReads.get(accountId);
    const read=Promise.resolve(previous).then(async()=>{
      const actor=[...players.values()].find(player=>player.accountId===accountId && player.crane);
      if (!actor) return;
      const birdId=actor.crane.id??legacyCraneId;
      const pending=await persistence.readCranePending(accountId,birdId);
      for (const player of players.values()) {
        if (player.accountId===accountId && player.crane && (player.crane.id??legacyCraneId)===birdId) player.cranePending=pending;
      }
    }).catch(error=>console.error('Không cập nhật được tiến độ Hạc đang chờ',error)).finally(()=>{
      if (craneReads.get(accountId)===read) craneReads.delete(accountId);
    });
    craneReads.set(accountId,read);
    return read;
  }

  const pendingCraneLandings=new Map();
  let savingCraneLandings,nextCraneWrite=0;
  function saveCraneLanding(player,{route,birdId},now) {
    const bird=player.crane, site=craneRouteById(route);
    if (!persistence?.recordCraneLanding || player.accountId==null || !bird || !site ||
        (bird.id??legacyCraneId)!==birdId || bird.routes?.includes(route) || site.escort && bird.escort!==site.escort) return;
    const key=player.accountId+':'+birdId+':'+route;
    pendingCraneLandings.set(key,{accountId:player.accountId,route,now,birdId});
    void flushCraneLandings(now);
  }

  function flushCraneLandings(now) {
    if (savingCraneLandings || !pendingCraneLandings.size || now<nextCraneWrite) return savingCraneLandings;
    savingCraneLandings=(async()=>{
      try {
        for (const [key,landing] of pendingCraneLandings) {
          await persistence.recordCraneLanding(landing.accountId,landing.route,landing.now,landing.birdId);
          pendingCraneLandings.delete(key);
          await refreshCranePending(landing.accountId);
          for (const [ws,player] of players) if (player.accountId===landing.accountId && player.map===craneMap &&
              player.crane && (player.crane.id??legacyCraneId)===landing.birdId) {
            send(ws,{t:'crane-flight',m:player.map,landed:landing.route,birdId:landing.birdId});
          }
        }
      } catch (error) {
        nextCraneWrite=Date.now()+1000;
        console.error('Không lưu được tuyến Đạp Gió',error);
      } finally { savingCraneLandings=undefined; }
    })();
    return savingCraneLandings;
  }

  const huntWalkability=new Map(walkableByMap);
  huntWalkability.set(craneMap,kheTrucCanWalk);
  huntWalkability.set('vong-trieu',(x,y)=>marketWalk(x,y,false));
  const huntOptions={
    store:persistence?.rewardHuntDefeat && (async(source,event,recipients,now,crane,mutant)=>{
      const result=await persistence.rewardHuntDefeat(source,event,recipients,now,crane,mutant);
      if (crane) await refreshCranePending(crane.accountId);
      return result;
    }),
    delivered:deliverLoot,
    playerMultiplier(player) {
      const now=Date.now();
      markCombat(player,now);
      const pet=pets.view(player,now)?.wait?undefined:companion(player);
      if (pet?.kind==='crane' && pveSupportAllowed(player,now)) return 1+(pet.animal.attributes.power??0)*.004+craneAptitudeFactor(pet.animal)*.04;
      if (pet?.kind==='deer') return 1+deerBranch.huntBonus(pet.animal);
      if (pet?.kind==='kun') return 1+kunBranch.huntBonus(pet.animal);
      if (pet?.kind==='tiger') return 1+tigerBranch.huntBonus(pet.animal);
      return 1;
    },
    craneProof(species,player,now) {
      if (species.area!==craneMap || player.map!==craneMap || companion(player)?.animal!==player.crane || !player.crane || !pveSupportAllowed(player,now)) return;
      const trial=species.id===craneElite && !player.crane.elite?'hac-tran-gio'
        : species.id===craneEscortGuard && nearCraneEscort(player) && player.craneLandingWatch?.hp>0?'hac-bao-ve-bai-dap'
        : undefined;
      return {accountId:player.accountId,birdId:player.crane.id,trial};
    },
    notify(species,key,ids) {
      for (const [ws,player] of players) if (ids.includes(Number(player.accountId)) && player.map===species.area) {
        send(ws,{t:'hunt-defeat',m:species.area,kind:species.id,key});
      }
    },
    hitPlayer(player,species,multiplier=1,key,projectile,castId) {
      if (player.safeUntil>Date.now() || player.state.da || player.state.j?.[0]>7) return;
      // Kiếm Khí Hộ Thể đỡ trọn một lần ra đòn của quái và boss bí cảnh, như ở Động Băng Mạch.
      if (species.trial && guarded({id:key,name:species.name},player,`trial:${key}:${castId}`,Date.now())) return false;
      const damage=calculateHitDamage(multiplier,species.attack,player.stats.defense,{defenderRoots:player.spiritRoots});
      const element=species.trial?({'van-moc':'poison','xich-diem':'heat',[iceVeinMapId]:'cold'})[species.trial]:species.area===lavaMapId?'heat':species.area===wolfMap?'cold':
        ['sa-giap-hat','nguyet-anh-chu'].includes(species.id)?'poison':undefined;
      if (!hurt(player,damage,element,key,projectile)) return false;
      player.huntHurt={name:species.name,at:Date.now()};
      if (species.id===craneElite) player.cranePveSlowUntil=Date.now()+2200;
      if (species.id===craneEscortGuard && nearCraneEscort(player) && player.craneLandingWatch?.hp>0) {
        player.craneLandingWatch.hp--;
        if (!player.craneLandingWatch.hp) player.craneLandingWatch.retryAt=Date.now()+5000;
      }
      return true;
    }
  };
  loadGround();
  const invasion=createInvasion({
    schedule:tideSchedule,
    announce:message=>social.news(message),
    multiplier:huntOptions.playerMultiplier,
    hurt(player,amount,key,kind,type,now){
      if(player.safeUntil>now||player.state.da||player.state.j?.[0]>7)return 0;
      const damage=calculateHitDamage(1,amount,player.stats.defense,{defenderRoots:player.spiritRoots});
      const dealt=hurt(player,damage,type==='burn'?'heat':undefined,key,kind==='nhiep-hon'||kind==='ma-quan');
      if(dealt)player.huntHurt={name:tideRoster[kind].name,at:now};
      return dealt;
    },
    reward:(event,ids,now)=>awardTide(tideId,event,ids,now),
    bonus:awardTide,
    async scrolls(event,ids,now){
      if(!persistence?.rewardTideScrolls)return;
      try{
        const gifts=await persistence.rewardTideScrolls(event,ids,now);
        for(const gift of gifts)if(gift.gifts?.length){
          deliverLoot(gift);
          const name=[...players.values()].find(p=>Number(p.accountId)===gift.accountId)?.name;
          if(name)social.news(name+' nhận được Tàn Quyển Kiếm Vực từ Ma Uyên!');
        }
        return gifts;
      }catch(error){console.error('Không lưu được tàn quyển Ma Uyên',error);throw error;}
    }
  });
  async function awardTide(source,event,ids,now){
    if(!persistence?.rewardHuntDefeat)return;
    try{
      const gifts=await persistence.rewardHuntDefeat(source,event,ids,now);
      for(const gift of gifts)deliverLoot(gift);
      return gifts;
    }catch(error){console.error('Không lưu được thưởng Thú Triều',error);throw error;}
  }

  const hunts=createRegionalHunts(huntWalkability,huntOptions);
  let wolfPending,wolfWriting=false,wolfRetryAt=0;
  const snowWolf=createSharedWolf({
    roar(player,now) {
      player.stunUntil=Math.max(player.stunUntil,now+650);
      send(player.ws,{t:'status',m:wolfMap,stun:650,slow:0});
    },
    dodge(player,age) {
      send(player.ws,{t:'status',m:wolfMap,stun:0,slow:0,wolfDodge:age<=.08?'perfect':'normal'});
    },
    hurt(player,damage,now) {
      if (player.safeUntil>now || !hurt(player,damage,'cold','wolf')) return false;
      player.wolfHurtAt=player.health.hurtAt;
      return true;
    },
    onCombat:markCombat,
    defeated(player,at,rank,winners) {
      social.news(player.name+' vừa hạ Tuyết Lang Vương!');
      if (persistence?.awardWolf) wolfPending={winners,rank,at,id:randomUUID()};
    }
  },()=>!wolfPending);
  function flushWolf(now) {
    if (!wolfPending || wolfWriting || now<wolfRetryAt) return;
    wolfWriting=true;
    const {winners,rank,at,id}=wolfPending;
    wolfRetryAt=now+1000;
    wolfWrite=Promise.all(winners.map(async player=>{
      const receipt=await persistence.awardWolf(player.accountId,id,at,rank);
      if (receipt) {
        for (const actor of players.values()) if (actor.accountId===player.accountId) actor.wolfReward=receipt;
      }
    })).then(()=>{
      wolfPending=undefined;
    }).catch(error=>console.error('Không lưu được thưởng Tuyết Lang',error)).finally(()=>{wolfWriting=false;});
  }
  let wolfWrite;
  const roomKey = player => player.dungeonRoom?.id ?? player.map;
  const social=createSocial(players,send,roomKey,persistence);
  const inPlayerRoom = player => [...players].filter(([,other]) => roomKey(other)===roomKey(player));

  const dao=createServerDao({locks:swordArtLocks,lockKey:artLockKey,swordLungeLocks,send,inPlayerRoom,terrainFor,artTargets,
    guarded,dealDamage,markCombat,practiceSword,firstDirectHit});

  function bossEncounter(player) {
    return player.map===seaMapId ? kunEncounter : player.dungeonRoom?.boss;
  }

  function inWorldBossFight(player,position=player.state) {
    const map=sharedPveMaps.get(player.map);
    if(player.map===tideId)return !!position&&player.accountId!=null&&!player.health.deadUntil&&invasion.running;
    if(player.dungeonRoom?.trial)return !!position && player.accountId!=null && !player.health.deadUntil;
    return map && bossEncounter(player) && player.accountId!=null && !player.health.deadUntil && position &&
      (map.arena(position.x,position.y) || player.dungeonRoom && (inIceBatCamp(position.x,position.y) || player.dungeonRoom.packs.near(position)));
  }

  function* pveEncounters(player,position=player.state) {
    if (roomFailed(player.dungeonRoom)) return;
    for (const encounter of hunts.nearby(player.map,position)) yield {key:encounter.key,encounter};
    if (!inWorldBossFight(player,position)) return;
    if(player.map===tideId){
      for(const encounter of invasion.nearby(position))yield {key:encounter.key,encounter};
      return;
    }
    if(player.dungeonRoom?.trial){
      for(const encounter of player.dungeonRoom.trial.nearby(position))yield {key:encounter.key,encounter};
      return;
    }
    const {arena,boss}=sharedPveMaps.get(player.map), room=player.dungeonRoom;
    if (room) for (const encounter of room.packs.nearby(position)) yield {key:encounter.key,encounter};
    if (arena(position.x,position.y)) yield {key:boss.id,encounter:bossEncounter(player)};
    else if (inIceBatCamp(position.x,position.y)) for (const encounter of room.bats) yield {key:encounter.id,encounter};
  }

  function startSkillCooldown(player,key,duration,now) {
    const timer=sharedPveMaps.has(player.map) ? player.health : player;
    if (now<(timer[key]??0)) return false;
    timer[key]=now+duration;
    return true;
  }

  function bossSkillsOf(player,now) {
    player.bossNow=now;
    player.bossSkills ??= createBossSkills(player,{
      world:{canWalk:terrainFor(player),mapWidth:sharedPveMaps.get(player.map).mapWidth,
        mapHeight:sharedPveMaps.get(player.map).mapHeight},
      pveTargets:()=>worldBossTargets(player,player.bossNow),
      strikeCast:(cast,action)=>duringElementCast(player,cast,player.bossNow,action)
    });
    return player.bossSkills;
  }

  // Chỉ ghi Kiếm Phổ sau khi máy chủ xác nhận đòn trúng. Dùng chung lần thi triển
  // cho mọi nhịp và mục tiêu, kể cả khi một chiêu chạm cả quái lẫn người chơi.
  function practiceSword(player, cast, targetKey, multiplier, direct) {
    if (cast?.rain) cast=cast.source;
    const skill = cast?.swordId;
    if (!skill) return;
    const finisher = skill === 'kiem-khi' && cast.index === techniques.length - 1;
    const precision = (skill === heavenSwordSkill.id && direct === true) ||
      (skill === heavenBladeSkillId && multiplier > heavenBladeEffect.multiplier);
    // Cấp dùng khi trúng tính trước điểm của nhát này, bao gồm cả điểm chưa tự lưu.
    const pending = player.caveMotion ? pendingSwordXP(player,skill) : 0;
    const message = creditSwordHit(player, skill, cast, {targetKey,finisher,precision});
    if (!message) return;
    player.caveMotion?.recoverSwordStamina(message,Date.now(),pending);
    // Mỗi đòn chỉ tích Kiếm Ý trên lần trúng đã xác nhận. Tuyệt kỹ tiêu
    // Kiếm Ý vẫn nhận thông thạo nhưng không tự nạp lại thanh.
    if (!cast.empowered && !player.health.deadUntil) {
      player.swordIntent = Math.min(swordIntentMax,player.swordIntent+swordIntentGain(player.sword,message));
    }
    send(player.ws, {m:player.map,...message, intent:player.swordIntent, empowered:cast.empowered});
  }

  function onArtifactCast(player,target,cast,now) {
    if (player.accountId!=null) artifactCooldowns.set(player.accountId,player.health.artifactState.readyAt);
    const event={t:'artifact-skill',m:player.map,a:player.id,...cast,
      x:player.state.x,y:player.state.y,tx:target.x,ty:target.y,at:now};
    for (const [socket] of inPlayerRoom(player)) send(socket,event);
    if (cast.heal) void healthStore.flush(player.health);
  }

  // over: chỗ chiêu giáng xuống hoặc nổ, khi nó không đánh thẳng từ người ra.
  function* worldBossTargets(player,now,cast,from=player.state,over) {
    for(const {key,encounter} of pveEncounters(player,from)) {
      const target=encounter.target(from);
      if (!target) continue;
      function hit(multiplier,direct=false,opening=direct,center=over) {
        const strike=()=>encounter.hit(player,multiplier,now,{direct,opening,from,over:center});
        if (cast ? duringElementCast(player,cast,now,strike) : strike()) {
          markCombat(player,now);
          practiceSword(player,cast,key,multiplier,direct);
          return true;
        }
        return false;
      }
      yield {...target,key,pull:encounter.pull,stun:encounter.stun && (ms=>encounter.stun(now,ms)),
        slow:encounter.slow && ((ms,fraction)=>encounter.slow(now,ms,fraction)),generation:encounter.generation?.(),
        hitWolf:hit,hitDirect:(multiplier,opening)=>hit(multiplier,true,opening),blast:(multiplier,center)=>hit(multiplier,false,false,center)};
    }
  }

  function wolfElementTarget(player,target,cast,now) {
    if (!target || !cast) return target;
    const hit = (action, direct) => (...args) => {
      const result = duringElementCast(player,cast,now,()=>action(...args));
      if (result !== false) practiceSword(player,cast,'wolf',args[0],direct);
      return result;
    };
    return {...target,hit:hit(target.hit,false),hitDirect:hit(target.hitDirect,true)};
  }

  function explodeElements(player,center,now) {
    for (const {key,encounter} of pveEncounters(player,center)) {
      const target=encounter.target(center);
      if (!target || !areaSamples(center,target,target.radius).some(point=>elementBurstContains(center,point))) continue;
      if (encounter.hit(player,convergence.damage,now,{direct:false,from:center})) {
        if (player.dungeonRoom) encounter.stun?.(now,convergence.stunMs);
        markCombat(player,now);
      }
    }
    const wolf=player.wolfBattle?.target();
    if (wolf && elementBurstContains(center,wolf)) {
      wolf.hit(convergence.damage);
      player.wolfBattle.stun(convergence.stunMs/1000);
    }
    // Trúng người như trúng quái: cùng sát thương, cùng thời gian choáng. Hộ Thể đỡ được như mọi chiêu.
    if (safeMaps.has(player.map)) return;
    for (const [,victim] of inPlayerRoom(player)) {
      if (allied(player,victim) || victim.health===player.health || !victim.state || victim.health.deadUntil>now || victim.safeUntil>now ||
          !elementBurstContains(center,victim.state) || guarded(player,victim,`nh:${player.id}:${center.at}`,now)) continue;
      dealDamage(player,victim,convergence.damage,{i:-1,s:'ngu-hanh',down:convergence.stunMs,
        d:directionFromVector(victim.state.x-center.x,victim.state.y-center.y)},now);
    }
  }

  // Hành Hỏa thiêu người trúng đòn. Máu là số nguyên nên phần lẻ dồn sang nhịp sau.
  function burnPlayer(attacker,target) {
    let owed=0;
    return (amount,now)=>{
      owed+=amount;
      const tick=Math.round(owed);
      owed-=tick;
      if (tick<1 || !target.state || target.map!==attacker.map || target.dungeonRoom!==attacker.dungeonRoom || safeMaps.has(target.map) ||
          target.health.deadUntil || target.safeUntil>now || players.get(target.ws)!==target) return;
      dealDamage(attacker,target,0,{i:-1,s:'ngu-hanh',b:'chay',reflected:tick},now);
    };
  }

  function batEffectsSnapshot(player,now) {
    if (!player.dungeonRoom) return;
    const {iceBatHit,iceBatBleed}=player;
    const ageMs=iceBatHit ? now-iceBatHit.at : Infinity;
    return {iceBatHit:ageMs<batHitWindowMs ? {...iceBatHit,ageMs} : undefined,
      iceBatBleed:iceBatBleedSnapshot(iceBatBleed,now)};
  }

  function canMeditate(player, now) {
    return !player.health.deadUntil && Number.isFinite(player.state?.x)
      && (now - player.stateAt >= jumpPoseTimeoutMs || !(player.state.f || player.state.da || player.state.j));
  }

  function tickMeditation(health,now) {
    const meditating=health.meditator;
    if (!meditating) return;
    const elapsed=Math.max(0,now-meditating.at)/1000;
    const {stats,spiritRoots}=meditating.player;
    const {healingBonus}=spiritRootModifiers(spiritRoots);
    const guard=pets.view(meditating.player,now);
    const recovery=stats.maxHp*meditationHpFractionPerSecond*(1+healingBonus+(guard?.hp?.05:0));
    health.hp=Math.min(stats.maxHp,health.hp+elapsed*recovery);
    meditating.at=now;
  }

  function endMeditation(health,now,stopPractice=true) {
    const meditation=health.meditator;
    if (!meditation) return false;
    tickMeditation(health,now);
    health.meditator=null;
    if (stopPractice && meditation.player.play) void checkPlay(meditation.ws,meditation.player,'stop');
    return true;
  }

  function knockOut(player,now){
    const event=player.map===tideId && invasion.running ? invasion.summary(now).event : undefined;
    player.health.tideEvent=event;
    player.health.deadUntil=now+(event?tideRespawnMs:respawnMs);
    player.swordIntent=0;
  }

  function moveToRespawn(player, now, destination) {
    player.swordIntent=0;
    clearFoundation(player);
    endGuardianSword(player);
    if (player.dungeonRoom) {
      const {id,positions}=player.dungeonRoom;
      const [x,y]=sharedPveMaps.get(player.map).spawn;
      const position=player.dungeonRoom.ice?.reentry()??{x,y};
      positions.set(player.accountId,position);
      if (!player.dungeonRoom.preview) void Promise.resolve().then(()=>persistence?.saveDungeonPosition?.(id,player.accountId,position))
        .catch(error=>console.error('Không lưu được vị trí hồi sinh trong bí cảnh',error));
    }
    player.dungeonRoom=undefined;
    player.iceBatHit=player.iceBatBleed=undefined;
    player.moonSword = null;
    player.heavenSword = null;
    player.swordLunge = null;
    player.riftStart=player.riftDash=player.pulls=undefined;
    resetDao(player);
    player.swordArts=undefined;
    player.bladeLock = null;
    player.swordPose = null;
    stopMeditation(player, now);
    player.wolfBattle = undefined;
    player.caveMotion = undefined;
    clearElements(player);
    player.combatRide=player.supportPending=undefined;
    player.mountEffects=player.craneReturnedAt=undefined;
    player.cranePveSlowUntil=0;
    player.map = destination.map;
    player.tideSlowUntil=0;
    if(destination.map===tideId){
      player.caveMotion=createPveMotion(player,{origin:destination,canWalk:battlefield.canWalk,now});
    }
    player.state = {x:destination.x,y:destination.y,d:2,f:0,da:0,st:0};
    player.stateAt=now;
    player.moveBudget=0;
    player.arenaSequence = 0;
    player.groundDash = undefined;
    player.technique = null;
    player.trail = [];
    player.stunUntil = 0;
    player.knockdownUntil = 0;
  }

  function sendRespawn(ws, player, now, destination=respawnPoint) {
    player.respawnSentAt = now;
    const {map,x,y}=destination;
    send(ws, {t:'respawn', m:map, x, y});
  }

  function stopMeditation(player,now) {
    if (player.health.meditator?.player === player && endMeditation(player.health,now)) {
      void healthStore.flush(player.health);
    }
  }

  async function checkPlay(ws,player,action) {
    const {hash,tab}=player.play;
    const startedAt=Date.now();
    try {
      const {status,view,revision}=await persistence.play(hash,tab,action,player.lastReceivedAt);
      if (status!==200) { ws.close(status===401?4001:4002); return false; }
      if (action==='verify' || action==='pulse') player.playCheckedAt=Math.max(player.playCheckedAt??0,startedAt);
      if (view) send(ws,{t:'cultivation-state',view,revision});
      return true;
    } catch (error) {
      console.error('Không kiểm tra được phiên vận công',error);
      return false;
    }
  }

  // Tin phiên trong playTrustMs kể từ lần xác minh gần nhất; quá playRecheckMs thì xác minh lại ở nền.
  // Tab khác giành quyền hay đăng xuất vẫn đóng kết nối ngay qua revokePlay.
  function trustPlay(ws,player,now) {
    const age=now-(player.playCheckedAt??-Infinity);
    if (!(age<playTrustMs)) return false;
    if (age>=playRecheckMs && !player.playChecking) {
      player.playChecking=checkPlay(ws,player,'verify').finally(()=>{ player.playChecking=undefined; });
    }
    return true;
  }

  // Danh sách người khác gửi cho một người: lọc theo tầm nhìn khi map đông, gửi bản gọn khi khách đã nhớ ngoại hình.
  function visibleOthers(player, room) {
    const crowded = room.length > aoiMinPlayers && Number.isFinite(player.state?.x);
    if (!crowded) player.aoi = undefined;
    const seen = crowded ? (player.aoi ??= new Set()) : undefined;
    const others = [];
    for (const other of room) {
      if (other.id === player.id) continue;
      if (seen) {
        const dx = Math.abs(other.x - player.state.x), dy = Math.abs(other.y - player.state.y);
        const range = seen.has(other.id) ? aoiExit : aoiEnter;
        if (!(dx <= range.x && dy <= range.y)) { seen.delete(other.id); continue; }
        seen.add(other.id);
      }
      if (player.lean) {
        player.looks ??= new Map();
        if (player.looks.get(other.id) === other.look) { others.push(other.lean); continue; }
        player.looks.set(other.id, other.look);
      }
      others.push(other.full);
    }
    return others;
  }

  function revokePlay(hash,tab,code) {
    for (const [ws,player] of players) {
      if (player.play?.hash===hash && (!tab || player.play.tab===tab)) {
        void disconnect(ws);
        ws.close(code);
      }
    }
  }

  // Where each account entered Biển Bắc Minh or a dungeon from a regular map. Leaving puts the
  // hero back on that spot. Kept by account, like room positions, so it survives a reload.
  const returnPoints=new Map();
  const returnPointFor=player=>player.accountId==null ? undefined : returnPoints.get(player.accountId);

  // Chỗ đứng lúc mở bí cảnh. Không còn nhớ (máy chủ vừa khởi động lại) thì về Tông Môn.
  function entryPoint(player) {
    const {map,x,y}=returnPointFor(player)??{};
    if (!map || sharedPveMaps.has(map) || !mapLandings.has(map)) return {...respawnPoint};
    if (Number.isFinite(x) && Number.isFinite(y)) return {map,x,y};
    const [left,top]=mapLandings.get(map);
    return {map,x:left,y:top};
  }

  function revive(player,now) {
    const {health}=player;
    health.deadUntil=0;
    health.hp=player.stats.maxHp;
    health.respawnTo=null;
    player.safeUntil=now+protectMs;
    void healthStore.flush(health);
  }

  // Lượt đã kết toán nhưng người chơi vừa nối lại mạng: cho vào lại phòng để xem bảng và rời đúng chỗ.
  function finishedRun(player,map) {
    const room=[...dungeonRooms.values()].find(room=>room.outcome && room.map===map && room.roster.has(Number(player.accountId)) && room.closesAt>Date.now());
    return room && {id:room.id,mode:room.mode,revives:room.revives,enteredAt:room.openedAt,expiresAt:room.closesAt};
  }

  function concludeRoom(room,outcome,now) {
    if (room.outcome) return;
    // Hạ boss thì phòng vẫn mở tới hết giờ. Thất bại thì còn resultMs để xem kết toán rồi rời.
    Object.assign(room,{outcome,endedAt:now,closesAt:Math.max(outcome==='cleared'?room.expiresAt:0,now+resultMs)});
    if (outcome==='cleared') return;
    // Người đang gục nằm lại trong phòng tới lúc rời, không bị đưa về Tông Môn giữa chừng.
    for (const player of players.values()) if (player.dungeonRoom===room && player.health.deadUntil>now) player.health.deadUntil=room.closesAt+5000;
  }

  function announceResult(room,only) {
    const now=Date.now();
    for (const [ws,player] of players) {
      if (only && player!==only) continue;
      const result=dungeonResult(room,Number(player.accountId),{inside:player.dungeonRoom===room,returnMap:entryPoint(player).map,exact:Number.isFinite(returnPointFor(player)?.x),now});
      if (result) send(ws,result);
    }
  }

  function saveRoomPosition(player) {
    const {dungeonRoom,state,health,accountId}=player;
    if (dungeonRoom && state && !health.deadUntil && dungeonRoom.canWalk(state.x,state.y)) {
      const position={x:state.x,y:state.y};
      dungeonRoom.positions.set(accountId,position);
      if (!dungeonRoom.preview) void Promise.resolve().then(()=>persistence?.saveDungeonPosition?.(dungeonRoom.id,accountId,position))
        .catch(error=>console.error('Không lưu được vị trí trong bí cảnh',error));
    }
  }

  function disconnect(ws,cleanClose=false) {
    const player=players.get(ws);
    if (!player) return;
    saveRoomPosition(player);
    towerRooms.drop(ws);
    players.delete(ws);
    player.fieldDisconnected=true;
    if (!closing && !player.disconnectUntil && player.accountId!=null && player.swordIntent && !player.health.deadUntil) {
      reconnectIntent.set(player.accountId, {points:player.swordIntent, until:Date.now()+combatDisconnectMs});
    }
    endGuardianSword(player);
    if (player.health.meditator?.player === player) endMeditation(player.health,Date.now(),false);
    const release=healthStore.release(player.health);
    if (!player.play) return release;
    // Mạng chớp: tab đã nối lại bằng kết nối khác rồi kết nối cũ mới bị phát hiện là chết.
    // Phiên vận công thuộc về tab, nên đóng kết nối cũ không được chốt phiên đang chạy.
    const {hash,tab}=player.play;
    if ([...players.values()].some(other=>other.play?.hash===hash && other.play.tab===tab)) return release;
    return Promise.all([release,checkPlay(ws,player,cleanClose?'release':'disconnect')]);
  }

  function markCombat(player, now) {
    endMeditation(player.health,now);
    player.health.lastCombatAt = now;
    player.supportPending=now;
    if (player.combatRide) player.combatRide.until=Math.max(player.combatRide.until,now+meditationCombatDelayMs);
  }

  // Resolve after damage and crowd control, once per combat event, never on idle ticks.
  function tickMountSupport(player,now) {
    if (player.combatRide && (now>=Math.max(player.combatRide.until,player.mountEffects?.ride?.until??0) || player.health.deadUntil || player.health.meditator)) {
      player.combatRide=undefined;
    }
    tickKunRecovery(player,now);
    pruneEffects(player,now);
    if (player.supportPending==null) return;
    if (player.stunUntil>now && now-player.supportPending<meditationCombatDelayMs) return;
    player.supportPending=undefined;
    if (!strict(player) || player.stunUntil>now) return;
    if (mountCombat.cast(player,now)) {
      player.cranePveSlowUntil=0;
      player.tideUntil=0;
      send(player.ws,{t:'status',m:player.map,cleanseSlow:true});
    }
  }

  /* Đòn đánh do người chơi báo, server kiểm tra lại rồi mới trừ máu (chống sửa code ở máy người chơi). */
  const allied=(a,b)=>a.map!==arenaMap && a.fieldTeam && a.fieldTeam.id===b.fieldTeam?.id;
  function strike(attacker, targetId, index) {
    const now = Date.now(), technique = techniques[index];
    const target = [...players.values()].find(other => other.id === targetId);
    if (!technique || !target || target === attacker || allied(attacker,target) || target.map !== attacker.map || safeMaps.has(attacker.map)) return;
    if (!attacker.state || !target.state || attacker.health.deadUntil > now || target.health.deadUntil > now || target.safeUntil > now) return;
    if (!attacker.technique || attacker.technique.resolved || attacker.technique.index !== index || now - attacker.technique.at > 600) return;
    const key = targetId + ':' + index;
    if (now - (attacker.lastHits.get(key) ?? 0) < 250) return;
    const distance = Math.hypot(target.state.x - attacker.state.x, target.state.y - attacker.state.y);
    if (distance > technique.reach * 1.4 + 24) return;
    attacker.lastHits.set(key, now);
    // Đang lướt: chỉ né được khi cú lướt đưa người đó ra khỏi vùng chém. Lướt vào trong tầm thì vẫn trúng.
    const dashAge = target.state.da ? target.state.da[1] + (now - target.stateAt) / 1000 : Infinity;
    let dodging = false;
    if (dashAge < dashDodgeSeconds + .05 && attacker.state.f) {
      const landing = dashLanding(target.state.x, target.state.y, directions[target.state.da[0]], target.state.da[1],
        walkableByMap.get(attacker.map));
      dodging = !inStrikeArea(attacker.state, directions[attacker.state.f[1]], technique, landing.x, landing.y, 8);
    }
    if (dodging) return;                          // đang lướt: đòn trượt, không báo gì
    dealDamage(attacker, target, technique.damageMultiplier, {cast:attacker.technique,i:index,direct:true}, now);
  }

  function arenaImpactReady(player, at, now) {
    if (now < at) return false;
    if (now >= at + arenaImpactGraceMs) return true;
    for (const [, target] of inPlayerRoom(player)) {
      if (target.health !== player.health && target.state && !target.health.deadUntil && target.safeUntil <= at &&
          !(target.trail.at(-1)?.at >= at)) return false;
    }
    return true;
  }

  function resolveMelee(ws, attacker, {state, swing, at, receivedAt, stateAt, arena, huntOnly}, now) {
    const {map} = attacker;
    if (!swing || swing.resolved || !state?.f || (safeMaps.has(map) && !sharedPveMaps.has(map) && !hunts.nearby(map,state).length) ||
        attacker.health.deadUntil || attacker.knockdownUntil > receivedAt || receivedAt - stateAt > tickMs * 2) return;
    const [index, facing, age] = state.f;
    const technique = techniques[index];
    if (!technique || age < technique.strike || age > technique.strike + .06) return;
    swing.resolved = true;
    swing.hitAt = at;
    const axis = directions[facing], canWalk = walkableByMap.get(map);
    if (sharedPveMaps.has(map)) {
      if ((!inWorldBossFight(attacker) && !hunts.nearby(map,state).length) || state.mt || state.da || state.j || swing.index!==index || swing.initialAge>.105 ||
          at-swing.startedAt<Math.max(55,technique.strike*1000-120) || at-(attacker.health.lastWorldBossStrikeAt??0)<225) return;
      attacker.health.lastWorldBossStrikeAt=at;
      for(const {key,encounter} of pveEncounters(attacker,state)) {
        if (duringElementCast(attacker,swing,now,()=>encounter.melee(attacker,state,axis,technique,now), {accumulates:false})) {
          markCombat(attacker,now);
          practiceSword(attacker,swing,key);
        }
      }
      return;
    }
    if (!state.mt && !state.da && !state.j && swing.initialAge<=.105 &&
        at-swing.startedAt>=Math.max(55,technique.strike*1000-120) && at-(attacker.health.lastHuntStrikeAt??0)>=225) {
      attacker.health.lastHuntStrikeAt=at;
      for (const encounter of hunts.nearby(map,state)) {
        if (duringElementCast(attacker,swing,now,()=>encounter.melee(attacker,state,axis,technique,now),{accumulates:false})) {
          markCombat(attacker,now);
          practiceSword(attacker,swing,encounter.key);
        }
      }
    }
    if (map===kheDrillMap && !state.da && !state.j && !state.mt && swing.initialAge<=.105 &&
        at-swing.startedAt>=Math.max(55,technique.strike*1000-120) && counterKheDrill(attacker,state,axis,technique,at)) return;
    if (huntOnly || safeMaps.has(map)) return;
    let contacted = false;
    for (const [peer, target] of inPlayerRoom(attacker)) {
      if (allied(attacker,target) || target.health === attacker.health || !target.state || target.health.deadUntil || target.safeUntil > at ||
          now - (attacker.lastHits.get(target.id + ':' + index) ?? 0) < 250) continue;
      const movement = arena ? arenaTargetAt(target.trail, at, canWalk) : meleeTargetAt(target.trail,at);
      if (!movement) continue;
      const {point, position, origin = position, dodging} = movement;
      if (!inStrikeArea(state, axis, technique, point.x, point.y, pvpMeleeContactRadius)) {
        if (dodging && inStrikeArea(state, axis, technique, origin.x, origin.y, pvpMeleeContactRadius)) {
          send(peer, {t:'melee-result', m:map, result:'dodge', i:index, at});
        }
        continue;
      }
      if (canWalk && traceWalk(canWalk, state.x, state.y, point.x - state.x, point.y - state.y).blocked) continue;
      contacted = true;
      attacker.lastHits.set(target.id + ':' + index, now);
      const previous = swing.previousSwing;
      const chained = previous?.comboHits.has(target.id) && at >= previous.hitAt && at - previous.hitAt <= 750;
      if (index === 0 || chained) swing.comboHits.add(target.id);
      const down = index === techniques.length - 1 && chained ? comboKnockdownMs : undefined;
      dealDamage(attacker, target, technique.damageMultiplier, {cast:swing,i:index,d:facing,down,direct:true},
        now, arena ? {point, at} : undefined);
    }
    if (!contacted) send(ws, {t:'melee-result', m:map, result:'miss', i:index});
  }

  function dealDamage(attacker, target, multiplier, {cast, direct=false, opening=direct, critical, reflected, ...detail}, now, contact) {
    if (allied(attacker,target)) return;
    attacker.health.lastPvpAt=target.health.lastPvpAt=now;
    markCombat(attacker, now);
    markCombat(target, now);
    // Lực bất tòng tâm: chiêu học trước mốc phát huy đủ chỉ ra một phần uy lực.
    const hit=swordOffense(attacker,cast,{id:target.id,x:target.state.x,y:target.state.y,
      hp:target.health.hp,maxHp:target.stats.maxHp},multiplier,now,critical);
    const scaled = hit.multiplier * swordSkillPower(attacker.points ?? 0, cast?.swordId, attacker.earlySkills);
    const strike = pierce => calculateHitDamage(scaled, attacker.stats.attack, target.stats.defense*(1-pierce), {
      attackerRoots:attacker.spiritRoots, defenderRoots:target.spiritRoots,
      targetHp:target.health.hp, targetMaxHp:target.stats.maxHp, direct, opening
    });
    // Ngũ Hành tích theo chiêu trúng người như trúng quái, chém thường không tích.
    const incoming = reflected ?? (cast && attacker.health!==target.health
      ? duringElementCast(attacker,cast,now,()=>elementHit(attacker,burnPlayer(attacker,target),strike),{accumulates:detail.i<0})
      : strike(0));
    let absorbed,deflected,warded,defense;
    function mitigate(strike) {
      defense=dao.defense(target,strike,now,{cast,attackerId:attacker.id,attacker:attacker.state,reflected});
      const shielded=absorbFoundationShield(target,absorbElementShield(target,defense.damage,now),now);
      warded=defense.damage-shielded;
      absorbed=absorbCraneShield(target,shielded,contact?.at ?? now);
      absorbed+=pets.absorb(target,shielded-absorbed,now,true);
      const net=artifactProtection(target,now,shielded-absorbed,true);
      deflected=shielded-absorbed-net;
      return net;
    }
    const damage=!reflected && attacker.artifact && attacker.health!==target.health
      ? artifactStrike(attacker,{...target.state,hp:target.health.hp,spiritRoots:target.spiritRoots,mitigate},
          now,incoming,target.stats.defense,target.stats.maxHp,true) : mitigate(incoming);
    if (damage > 0 && attacker.health !== target.health) practiceSword(attacker,cast,'p:'+target.id,multiplier,direct);
    const slow=!reflected && kunHit(attacker,Math.min(target.health.hp,damage),now);
    if (slow) {
      target.tideUntil=Math.max(target.tideUntil??0,now+slow);
      send(target.ws,{t:'status',m:target.map,stun:0,slow,fraction:.2});
    }
    target.health.hp = Math.max(0, target.health.hp - damage);
    target.health.hurtAt = now;
    if (damage > 0) interruptFoundationHeal(target);
    const ko = target.health.hp === 0;
    if (ko && attacker.map===arenaMap && persistence?.rewardPvpVictory && attacker.accountId!=null && target.accountId!=null &&
        attacker.accountId!==target.accountId && attacker.realmId===target.realmId &&
        Math.min(attacker.power,target.power)*2>=Math.max(attacker.power,target.power)) {
      void persistence.rewardPvpVictory(Number(attacker.accountId),Number(target.accountId),now)
        .catch(error=>console.error('Không lưu được Ấn Kiếm Đấu',error));
    }
    if (ko) {
      knockOut(target,now);
    }
    if (detail.down && !ko && !(target.knockdownUntil > now)) {
      target.knockdownUntil = now + detail.down;
      target.stunUntil = Math.max(target.stunUntil, target.knockdownUntil);
      target.technique = null;
      target.groundDash = undefined;
      target.swordLunge = null;
      target.riftStart=target.riftDash=undefined;
      target.bladeLock = null;
      target.swordPose = null;
      Object.assign(target.state, {f:0, da:0, j:undefined, jl:undefined, st:0, mt:undefined});
    } else if (detail.down) detail = {...detail, down:undefined};
    for (const [ws] of inPlayerRoom(attacker)) {
      send(ws, {t:'hit', m:attacker.map, a:attacker.id, an:attacker.name, v:target.id, vn:target.name, ...detail,
        x:contact?.point.x ?? target.state?.x, y:contact?.point.y ?? target.state?.y, at:contact?.at,
        critical:hit.critical||undefined,dmg:damage, craneAbsorbed:absorbed || undefined, artifactAbsorbed:deflected || undefined, shieldAbsorbed:warded || undefined, hp:target.health.hp, mh:target.stats.maxHp, ko});
    }
    void healthStore.flush(attacker.health);
    void healthStore.flush(target.health);
    if (defense?.reflect && !attacker.health.deadUntil) {
      dealDamage(target,attacker,0,{i:-1,s:'dao-reflect',reflected:defense.reflect},now);
    }
    return damage>0;
  }

  /* Ngự Kiếm Phi Hồng. Khách báo lúc thi triển: máy chủ kiểm đã học, hồi chiêu, còn sống, rồi báo người cùng map
     để họ thấy kiếm luân. Mỗi thanh chốt vị trí mục tiêu lúc rời vòng và cắm thẳng xuống đó, nên máy chủ kiểm theo
     lịch sử vị trí: người bị trúng phải còn đứng gần chỗ mình đứng lúc thanh ấy rời vòng. Chạy hay lướt đi thì trượt. */
  function positionAt(player, time) {
    let found = player.trail[0];
    for (const sample of player.trail) {
      if (sample.at > time) break;
      found = sample;
    }
    return found ?? (player.state ? {x:player.state.x, y:player.state.y} : undefined);
  }

  function startMoonSword(ws, player, now) {
    if (!player.state || player.health.deadUntil || !player.learnedSkills.includes(moonSwordSkill.id)
        || now < (player.moonSwordReadyAt ?? 0)) return;
    const {x,y} = player.state;
    player.moonSwordReadyAt = now + moonSwordSkill.cooldown * 1000;
    player.moonSword = {swordId:moonSwordSkill.id,x,y,at:now,stage:0};
    startSwordPose(player,'moon-sword',now);
    markCombat(player,now);
    for (const [peer] of inPlayerRoom(player)) {
      if (peer !== ws) send(peer,{t:'moon-sword',m:player.map,x,y});
    }
  }

  function* areaSkillTargets(player, now, cast, over) {
    for(const boss of worldBossTargets(player,now,cast,player.state,over)) {
      for(const point of areaSamples(player.state,boss,boss.radius)) yield {...boss,...point};
    }
    if (safeMaps.has(player.map)) return;
    const wolf=wolfElementTarget(player,player.wolfBattle?.target(),cast,now);
    if (wolf) yield {...wolf,key:player.wolfBattle,hitWolf:wolf.hit};
    for (const [,target] of inPlayerRoom(player)) {
      if (allied(player,target) || target.health === player.health || target.health.deadUntil || target.safeUntil > now || !target.state) continue;
      yield {key:target.health, x:target.state.x, y:target.state.y, target};
    }
  }

  function startSwordLunge(player, {d,ax,ay,manual}, position, now) {
    if (!player.map || !Number.isFinite(position?.x) || !Number.isFinite(position?.y)
        || player.health.deadUntil || position.j || position.da || position.f
        || !direction(d) || !player.learnedSkills.includes(phaPhongKiemSkill.id)) return;
    let axis = directions[d];
    if (ax !== undefined || ay !== undefined) {
      if (!finite(ax,-1,1) || !finite(ay,-1,1)) return;
      const length = Math.hypot(ax,ay);
      if (length < .95 || length > 1.05 || directionFromVector(ax,ay) !== d) return;
      axis = {x:ax/length,y:ay/length};
    }
    const key = player.account ?? player.id;
    if (now < (swordLungeLocks.get(key) ?? 0)) return;
    swordLungeLocks.set(key, now + phaPhongKiemSkill.cooldown * 1000);
    const {x,y} = position;
    const {distance,passDistance}=phaPhongKiemEffect;
    // A dragged direction has a fixed endpoint even beside a boss. Only
    // automatic casts get the extra distance to pass through a target.
    let travel=distance;
    if (manual!==true) {
      let aimDistance=Infinity;
      for (const boss of worldBossTargets(player,now)) aimDistance=Math.min(aimDistance,Math.hypot(boss.x-x,boss.y-y));
      if (aimDistance<=distance) travel=Math.max(distance,aimDistance+passDistance);
    }
    player.swordLunge = {swordId:phaPhongKiemSkill.id,at:now, direction:d, axis, origin:{x,y}, from:{x,y}, distance:0, hit:new Set(),travel,manual:manual===true};
    markCombat(player,now);
  }

  function sweepSwordLunge(player, now, active) {
    const cast = player.swordLunge;
    if (!cast) return;
    const age = now - cast.at;
    if (player.health.deadUntil || player.stunUntil > now || age > swordLungeSampleWindowMs) {
      player.swordLunge = null;
      return;
    }
    // Dùng vị trí thực sự đã đi qua để dừng dải sát thương khi gặp vật cản.
    const {axis} = cast;
    const dx = player.state.x - cast.origin.x, dy = player.state.y - cast.origin.y;
    const maxDistance = phaPhongKiemEffect.distance + (cast.manual ? 0 : phaPhongKiemEffect.passDistance);
    const distance = Math.min(maxDistance,dx*axis.x+dy*axis.y);
    if (distance > cast.distance && Math.abs(dx*axis.y-dy*axis.x) <= 3 && age + tickMs >= phaPhongKiemEffect.windup * 1000) {
      const canWalk = walkableByMap.get(player.map);
      const advance = distance - cast.distance;
      const dx = axis.x*advance, dy = axis.y*advance;
      const to = canWalk ? traceWalk(canWalk,cast.from.x,cast.from.y,dx,dy) : {x:cast.from.x+dx, y:cast.from.y+dy};
      for (const candidate of areaSkillTargets(player,now,cast)) {
        if (cast.hit.has(candidate.key) || !swordLungeHits(cast.from,to,axis,candidate,3)) continue;
        if (canWalk && traceWalk(canWalk,cast.from.x,cast.from.y,candidate.x-cast.from.x,candidate.y-cast.from.y).blocked) continue;
        cast.hit.add(candidate.key);
        if (candidate.hitWolf) { candidate.hitDirect(phaPhongKiemEffect.damageMultiplier); continue; }
        if (guarded(player,candidate.target,`sl:${player.id}:${cast.at}`,now)) continue;
        dealDamage(player,candidate.target,phaPhongKiemEffect.damageMultiplier,{cast,i:-1,s:'sword-lunge',d:cast.direction,direct:true},now);
      }
      cast.distance += Math.hypot(to.x-cast.from.x,to.y-cast.from.y);
      cast.from = to;
    }
    if (!active) player.swordLunge = null;
  }

  function tickMoonSword(player, now) {
    const cast = player.moonSword;
    if (!cast) return;
    if (player.health.deadUntil) { player.moonSword = null; return; }
    const done = advanceMoonSword(cast,(now-cast.at)/1000,() => areaSkillTargets(player,now,cast),({key,target,hitWolf,hitDirect},stage) => {
      if (hitWolf) { hitDirect(stage.damageMultiplier,firstDirectHit(cast,key)); return; }
      if (guarded(player, target, `ms:${player.id}:${cast.at}`, now)) return;
      dealDamage(player,target,stage.damageMultiplier,{cast,i:-1,s:'moon-sword',direct:true,opening:firstDirectHit(cast,key)},now);
    });
    if (done) player.moonSword = null;
  }

  const swordSweeps = [];

  /* Hoành Tảo Thiên Quân. Khách báo hướng quét; gốc quạt là chỗ người thi triển lúc ra chiêu.
     Trúng thì choáng, trừ boss. */
  function castSwordSweep(ws, player, {c,ax,ay}, origin, now) {
    if (!origin || player.health.deadUntil || !player.learnedSkills.includes(swordSweepSkill.id) ||
        !Number.isSafeInteger(c) || c <= 0 || !finite(ax,-1000,1000) || !finite(ay,-1000,1000)) return;
    const length = Math.hypot(ax,ay);
    if (length < 500 || sharedPveMaps.has(player.map) && !inWorldBossFight(player,origin)) return;
    if (!startSkillCooldown(player,'swordSweepReadyAt',swordSweepSkill.cooldown*1000,now)) return;
    markCombat(player,now);
    const {x,y} = origin, axis = {x:ax/length,y:ay/length};
    const arena = player.map === arenaMap && Boolean(player.arenaSequence);
    const at = now+(arena ? arenaCastLeadMs : 0);
    const d = directionFromVector(axis.x,axis.y) || origin.d || 2;
    startSwordPose(player,'sword-sweep',at,d);
    swordSweeps.push({swordId:swordSweepSkill.id,ws,player,map:player.map,room:player.dungeonRoom,c,x,y,axis,d,at,arena});
    for (const [peer] of inPlayerRoom(player)) {
      if (peer === ws && !arena) continue;
      send(peer,{t:'sword-sweep',m:player.map,a:player.id,c,x,y,ax,ay,d,at:arena ? at : undefined});
    }
  }

  function tickSwordSweeps(now) {
    const {strikeAt,damageMultiplier,stunMs} = swordSweepEffect;
    for (let index=swordSweeps.length-1;index>=0;index--) {
      const cast=swordSweeps[index], {player,axis}=cast;
      if (!players.has(cast.ws) || player.map !== cast.map || player.dungeonRoom !== cast.room || player.health.deadUntil) {
        swordSweeps.splice(index,1);
        continue;
      }
      const impactAt=cast.at + strikeAt*1000;
      if (cast.arena ? !arenaImpactReady(player,impactAt,now) : now < impactAt) continue;
      swordSweeps.splice(index,1);
      for (const mob of worldBossTargets(player,now,cast)) {
        if (swordSweepContains(cast,axis,mob,mob.radius) && mob.hitDirect(damageMultiplier)) mob.stun?.(stunMs);
      }
      if (safeMaps.has(cast.map)) continue;
      const wolf=wolfElementTarget(player,player.wolfBattle?.target(),cast,now);
      if (wolf && swordSweepContains(cast,axis,wolf,12) && wolf.hitDirect(damageMultiplier) !== false && !player.wolfBattle.boss()) {
        player.wolfBattle.stun(stunMs/1000);
      }
      for (const [,victim] of inPlayerRoom(player)) {
        if (allied(player,victim) || victim.health === player.health || !victim.state || victim.health.deadUntil ||
            victim.safeUntil > (cast.arena ? impactAt : now)) continue;
        const point=cast.arena ? arenaTargetAt(victim.trail,impactAt,lakeCanWalk)?.point : victim.state;
        if (!point || !swordSweepContains(cast,axis,point)) continue;
        if (guarded(player,victim,`hq:${player.id}:${cast.at}`,cast.arena ? impactAt : now)) continue;
        const d=directionFromVector(point.x-cast.x,point.y-cast.y) || cast.d;
        dealDamage(player,victim,damageMultiplier,{cast,i:-1,s:'sword-sweep',d,down:stunMs,direct:true},now,
          {point,at:cast.arena ? impactAt : undefined});
      }
    }
  }

  function castSwordArt(player,input,sample,riftStart,now) {
    if (!player.map || player.health.deadUntil || player.mapChanging || player.swordLunge || player.riftDash) return;
    const aim=resolveSwordArt(input,sample.state,riftStart,sample.at,terrainFor(player));
    if (!aim) return;
    const {action,direction}=aim, skill=swordArts[action];
    if (!player.learnedSkills.includes(skill.id)) return;
    const key=artLockKey(player,action);
    if ((swordArtLocks.get(key)??0)>now) return;
    swordArtLocks.set(key,now+skill.cooldown*1000);
    const arena=player.map===arenaMap && Boolean(player.arenaSequence);
    // Chốt biến thức và Kiếm Ý sau khi qua kiểm tra tầm, điều kiện và hồi chiêu.
    const form=swordForm(player.sword,skill.id);
    const empowered=input.empowered===true && player.swordIntent===swordIntentMax;
    if (empowered) player.swordIntent=0;
    const cast={...aim,swordId:skill.id,form,empowered,scale:swordAreaScale(player),at:now,arena,room:player.dungeonRoom,map:player.map,
      guardKey:action+':'+player.id+':'+now};
    if (action==='rift-slash') {
      player.riftDash=cast;
      cast.marks=new Map();
    }
    (player.swordArts??=[]).push(cast);
    startSwordPose(player,action,now,direction);
    markCombat(player,now);
    send(player.ws,{t:'sword-intent',m:player.map,intent:player.swordIntent,c:aim.c,action});
    for (const [peer] of inPlayerRoom(player)) {
      send(peer,{t:'sword-art',m:player.map,a:player.id,...aim,form,empowered,age:0,at:arena?now:undefined});
    }
  }

  function* artTargets(player,cast,now,at=now,from=cast.origin) {
    yield* worldBossTargets(player,now,cast,from,cast.marks ? undefined : cast);
    if (safeMaps.has(player.map)) return;
    const wolf=wolfElementTarget(player,player.wolfBattle?.target(),cast,now);
    if (wolf) yield wolf;
    for (const [,victim] of inPlayerRoom(player)) {
      if (allied(player,victim) || victim.health===player.health || victim.health.deadUntil || victim.safeUntil>at || !victim.state) continue;
      const point=cast.arena ? arenaTargetAt(victim.trail,at,lakeCanWalk)?.point??victim.state : victim.state;
      yield {x:point.x,y:point.y,key:victim.health,victim};
    }
  }

  function pullVortex(player,cast,dt,now) {
    for (const target of artTargets(player,cast,now)) {
      if (!artContains(cast,target,target.radius)) continue;
      const {victim}=target;
      if (!victim) {
        // Only hunts and bats expose displacement. Bosses still take the final blow.
        target.pull?.(pullPoint(cast,target,dt));
        continue;
      }
      if (guarded(player,victim,cast.guardKey,now)) continue;
      const pull=pullPlayer(cast,victim,dt,terrainFor(victim),now);
      if (pull) {
        markCombat(victim,now);
        send(victim.ws,pull);
      }
    }
  }

  function tickSwordArts(player,now) {
    const casts=player.swordArts;
    if (!casts?.length) return;
    for (let i=casts.length-1;i>=0;i--) {
      const cast=casts[i], timing=swordArts[cast.action].effect;
      if (player.health.deadUntil || !player.state || cast.room!==player.dungeonRoom || cast.map!==player.map) {
        if (player.riftDash===cast) player.riftDash=undefined;
        casts.splice(i,1);
        continue;
      }
      const age=(now-cast.at)/1000;
      if (player.riftDash===cast) {
        const segment=advanceRift(player,cast,age,now);
        if (segment) for (const target of artTargets(player,cast,now)) {
          if (cast.marks.has(target.key) || !riftContains(segment,target,target.radius)) continue;
          const {x,y}=segment.origin;
          if ((target.victim || target.pull) && traceWalk(terrainFor(player),x,y,target.x-x,target.y-y,1).blocked) continue;
          cast.marks.set(target.key,target.generation);
        }
      }
      if (timing.pullAt!==undefined && age>timing.pullAt) {
        const until=Math.min(age,timing.impactAt), dt=until-(cast.lastPull??timing.pullAt);
        if (dt>0) pullVortex(player,cast,dt,now);
        cast.lastPull=until;
      }
      const beat=timing.waveTimes?.[cast.waveIndex??0]??timing.impactAt;
      if (age<beat || (cast.arena && !arenaImpactReady(player,cast.at+beat*1000,now))) continue;
      advanceSwordArt(cast,age,(multiplier,final)=>{
        const time=final ? timing.impactAt : timing.waveTimes[cast.waveIndex-1];
        const at=cast.arena ? cast.at+time*1000 : now;
        for (const target of artTargets(player,cast,now,at)) {
          const {key,victim}=target;
          const hit=cast.marks ? cast.marks.has(key) && cast.marks.get(key)===target.generation
            : artContains(cast,target,target.radius);
          if (!hit || (victim && guarded(player,victim,cast.guardKey,at))) continue;
          const opening=firstDirectHit(cast,key);
          if (victim) dealDamage(player,victim,multiplier,
            {cast,i:-1,s:cast.action,b:final?'x':cast.waveIndex,d:cast.direction,direct:true,opening},now,{point:target,at});
          else target.hitDirect(multiplier,opening);
        }
      });
      if (cast.impacted) casts.splice(i,1);
    }
  }

  function startHeavenSword(ws, player, input, now) {
    if (!player.map || !Number.isFinite(player.state?.x) || !Number.isFinite(player.state?.y)
        || player.health.deadUntil || !player.learnedSkills.includes(heavenSwordSkill.id)) return;
    const key = player.account ?? player.id;
    if (now < (heavenSwordLocks.get(key) ?? 0)) return;
    const profile = getHeavenSwordProfile();
    const {x,y} = input;
    if (!finite(x,0,20000) || !finite(y,0,20000)) return;
    if (Math.hypot(x-player.state.x,y-player.state.y) > profile.range + heavenSwordReachSlack) return;

    heavenSwordLocks.set(key, now + heavenSwordSkill.cooldown * 1000);
    player.heavenSword = {swordId:heavenSwordSkill.id,x,y,at:now,profile};
    startSwordPose(player,'heaven-sword',now,directionFromVector(x-player.state.x,y-player.state.y) || player.state.d);
    markCombat(player,now);
    const seed = heavenSwordSeed(x,y);
    for (const [peer] of inPlayerRoom(player)) {
      if (peer !== ws) send(peer,{t:'heaven-sword',m:player.map,x,y,seed,rank:profile.rank});
    }
  }

  function tickHeavenSword(player, now) {
    const cast = player.heavenSword;
    if (!cast) return;
    if (player.health.deadUntil) { player.heavenSword = null; return; }
    const done = advanceHeavenSword(cast,(now-cast.at)/1000,() => areaSkillTargets(player,now,cast,cast),({target,hitWolf,hitDirect},stage) => {
      const {damageMultiplier,isShock} = stage;
      if (hitWolf) {
        (isShock ? hitWolf : hitDirect)(damageMultiplier);
        return;
      }
      if (guarded(player, target, `hs:${player.id}:${cast.at}`, now)) return;
      dealDamage(player,target,damageMultiplier,{cast,i:-1,s:'heaven-sword',direct:!isShock},now);
    });
    if (done) player.heavenSword = null;
  }

  function startGuardianSword(player, targetId, now) {
    if (!player.map || !Number.isFinite(player.state?.x) || !Number.isFinite(player.state?.y)
        || player.health.deadUntil || !player.learnedSkills.includes(guardianSwordSkill.id)) return;
    const key = player.account ?? player.id;
    if (now < (guardianSwordLocks.get(key) ?? 0)) return;
    const {x,y,d} = player.state;
    const owner = {x,y,direction:d ?? 2};
    const profile = getGuardianSwordProfileForTier({realmId:player.realmId});
    player.guardianSword = {cast:createGuardianSwordCast(owner,profile),owner,targetId:guardianTargetId(targetId),at:now};
    player.guardianSword.cast.swordId = guardianSwordSkill.id;
    startSwordPose(player,'guardian-sword',now);
    guardianSwordLocks.set(key,now+guardianSwordSkill.cooldown*1000);
    markCombat(player,now);
    for (const [peer,other] of inPlayerRoom(player)) {
      if (other!==player) send(peer,{t:'guardian-sword',phase:'start',m:player.map,a:player.id,x,y,d:owner.direction,rank:profile.rank});
    }
  }

  function endGuardianSword(player) {
    if (!player.guardianSword) return;
    player.guardianSword = null;
    for (const [peer,other] of inPlayerRoom(player)) {
      if (other!==player) send(peer,{t:'guardian-sword',phase:'end',m:player.map,a:player.id});
    }
  }

  function tickGuardianSword(ws, player, now) {
    const active = player.guardianSword;
    if (!active) return;
    if (player.health.deadUntil) { endGuardianSword(player); return; }
    const {cast,owner} = active;
    const dt = Math.max(0,(now-active.at)/1000);
    active.at = now;
    Object.assign(owner,{x:player.state.x,y:player.state.y,direction:player.state.d ?? owner.direction});
    function targets(blade) {
      // Khi kiếm đang bay, chỉ kiểm tra người mà kiếm đã nhắm lúc phóng.
      const inFlight = blade.phase === 'out';
      if (!inFlight && player.health.meditator) return [];
      const key = inFlight ? blade.goal?.key : active.targetId;
      if (key === 'wolf' || (!key && !inFlight)) {
        const wolf=wolfElementTarget(player,player.wolfBattle?.target(),cast,now);
        if (wolf) return [{...wolf,hitWolf:wolf.hit}];
      }
      if (!key) return [];
      for (const candidate of areaSkillTargets(player,now,cast)) {
        if ((candidate.hitWolf ? (guardianTargetId(candidate.key)?candidate.key:'wolf') : candidate.target.id) === key) return [{...candidate,key}];
      }
      return [];
    }
    const done = advanceGuardianSword(cast,dt,targets,({target,hitWolf}) => {
      if (hitWolf) { hitWolf(cast.profile.damageMultiplier); return; }
      // Mỗi lượt linh kiếm phóng trúng là một chiêu riêng với Hộ Thể.
      active.hits = (active.hits ?? 0) + 1;
      if (guarded(player, target, `gs:${player.id}:${active.hits}`, now)) return;
      dealDamage(player,target,cast.profile.damageMultiplier,{cast,i:-1,s:'guardian-sword'},now);
    },blade => {
      const {x,y,key:target} = blade.goal;
      for (const [peer,other] of inPlayerRoom(player)) {
        send(peer,{t:'guardian-sword',phase:'launch',m:player.map,a:player.id,b:blade.index,x,y,target,
          mine:peer===ws,targetMine:other.id===target});
      }
    });
    if (done) endGuardianSword(player);
  }

  function castFlyingSword(ws, player, input, now) {
    const c = input.c;
    if (!Number.isSafeInteger(c) || c < 1 || player.flyingSwords.has(c) || !player.state) return;
    if (!player.learnedSkills.includes(flyingSwordSkillId) || player.health.deadUntil > now) return;
    if (!startSkillCooldown(player,'flyingSwordReadyAt',flyingSwordCooldownMs,now)) return;
    markCombat(player,now);
    const direction = Number.isInteger(input.d) && Object.hasOwn(directions, input.d) ? input.d : player.state.d;
    startSwordPose(player,'flying-sword',now,direction);
    const targetId = typeof input.tg === 'string' ? input.tg : null;
    const cast = {swordId:flyingSwordSkillId,at:now, x:player.state.x, y:player.state.y, target:targetId, blades:new Set(), blasted:new Set()};
    if (inWorldBossFight(player) || targetId && huntSpecies.has(targetId.split(':')[0])) {
      const {x,y}=player.state;
      const selected=[...pveEncounters(player)].find(({key})=>key===targetId)?.encounter;
      const generation=selected?.generation?.();
      player.worldBossFlyingSword=createFlyingSwordCast({x,y,axis:directions[direction]??directions[2],direction,
        target:()=>{
          const found=selected?.generation?.()===generation ? selected?.target(player.state) : undefined;
          return found && {...found,...nearestInArea({x,y},found,found.radius)};
        }});
      player.worldBossFlyingSword.sourceCast = cast;
    }
    player.flyingSwords.set(c, cast);
    for (const key of player.flyingSwords.keys()) if (player.flyingSwords.size > 3) player.flyingSwords.delete(key);
    for (const [other, watcher] of inPlayerRoom(player)) {
      if (other === ws) continue;
      send(other, {t:'fsc', m:player.map, a:player.id, c, x:player.state.x, y:player.state.y, d:direction,
        pvp:input.pvp === true && !sharedPveMaps.has(player.map) && targetId !== 'wolf', tg:targetId, mine:targetId === watcher.id});
    }
  }

  function tickWorldBossFlyingSword(player,now) {
    const cast=player.worldBossFlyingSword;
    if (!cast) return;
    if ((!inWorldBossFight(player) && !hunts.nearby(player.map,player.state).length) || cast.done()) { player.worldBossFlyingSword=undefined; return; }
    const targets=[...worldBossTargets(player,now,cast.sourceCast)].map(target=>({...target,
      ...nearestInArea({x:cast.x,y:cast.y},target,target.radius)}));
    cast.update(tickMs/1000,targets,{
      hit:(_blade,target)=>target.hitDirect(flyingSwordEffect.bladeMultiplier,firstDirectHit(cast,target.key)),
      explode:(center,caught)=>{ for (const target of caught) target.blast(flyingSwordEffect.explosionMultiplier,center); }
    });
  }

  function flyingSwordVictim(player, input, now) {
    const target = [...players.values()].find(other => other.id === input.v);
    if (!target || target === player || allied(player,target) || target.map !== player.map || safeMaps.has(player.map)) return;
    if (!player.state || !target.state || player.health.deadUntil > now || target.health.deadUntil > now || target.safeUntil > now) return;
    return target;
  }

  function flyingSwordHit(player, input, now) {
    const cast = player.flyingSwords.get(input.c), blade = input.b;
    if (!cast || !Number.isInteger(blade) || blade < 0 || blade >= flyingSwordEffect.blades || cast.blades.has(blade)) return;
    const impactAt = cast.at + flyingSwordTiming.impact(blade) * 1000;
    if (now < impactAt - 150 || now > impactAt + flyingSwordLagMs) return;
    if (input.v === 'wolf') {
      const wolf=wolfElementTarget(player,player.wolfBattle?.target(),cast,now);
      const point = player.wolfBattle?.targetAt(cast.at + flyingSwordTiming.launch(blade) * 1000);
      if (!wolf || !point || Math.hypot(point.x-cast.x,point.y-cast.y) > flyingSwordEffect.range + flyingSwordReachSlack ||
          Math.hypot(wolf.x-point.x,wolf.y-point.y) > flyingSwordEffect.hitRadius + 14) return;
      cast.blades.add(blade);
      wolf.hitDirect(flyingSwordEffect.bladeMultiplier,firstDirectHit(cast,'wolf'));
      return;
    }
    const target = flyingSwordVictim(player, input, now);
    if (!target) return;
    const point = positionAt(target, cast.at + flyingSwordTiming.launch(blade) * 1000);
    if (!point || Math.hypot(point.x - cast.x, point.y - cast.y) > flyingSwordEffect.range * 1.3 + flyingSwordReachSlack) return;
    if (Math.hypot(target.state.x - point.x, target.state.y - point.y) > flyingSwordEffect.hitRadius + 14) return;
    cast.blades.add(blade);
    if (guarded(player, target, `fs:${player.id}:${input.c}`, now)) return;
    dealDamage(player,target,flyingSwordEffect.bladeMultiplier,
      {cast,i:-1,s:'fs',b:blade,direct:true,opening:firstDirectHit(cast,target.health)},now);
  }

  function flyingSwordBlast(player, input, now) {
    const cast = player.flyingSwords.get(input.c);
    if (!cast || cast.blasted.has(input.v) || !Number.isFinite(input.x) || !Number.isFinite(input.y)) return;
    const blastAt = cast.at + flyingSwordTiming.explosion * 1000;
    if (now < blastAt - 150 || now > blastAt + flyingSwordLagMs) return;
    if (Math.hypot(input.x - cast.x, input.y - cast.y) > flyingSwordEffect.range * 1.3 + flyingSwordReachSlack) return;
    // Đã khóa ai thì kiếm trận phải nổ đúng chỗ người đó đứng lúc thanh cuối rời vòng.
    if (cast.target) {
      const locked = [...players.values()].find(other => other.id === cast.target);
      const launchAt = cast.at + flyingSwordTiming.launch(flyingSwordEffect.blades - 1) * 1000;
      const anchor = cast.target === 'wolf' ? player.wolfBattle?.targetAt(launchAt) : locked && positionAt(locked,launchAt);
      if (anchor && Math.hypot(anchor.x - input.x, anchor.y - input.y) > 30) return;
    }
    if (input.v === 'wolf') {
      const wolf=wolfElementTarget(player,player.wolfBattle?.target(),cast,now);
      if (!wolf || Math.hypot(wolf.x-input.x,wolf.y-input.y) > flyingSwordEffect.explosionRadius + 12) return;
      cast.blasted.add(input.v);
      wolf.hit(flyingSwordEffect.explosionMultiplier);
      return;
    }
    const target = flyingSwordVictim(player, input, now);
    if (!target || Math.hypot(target.state.x - input.x, target.state.y - input.y) > flyingSwordEffect.explosionRadius + 12) return;
    cast.blasted.add(input.v);
    if (guarded(player, target, `fs:${player.id}:${input.c}`, now)) return;
    dealDamage(player,target,flyingSwordEffect.explosionMultiplier,{cast,i:-1,s:'fs',b:'x'},now);
  }

  /* Căn Cơ: Linh Khí Hộ Thuẫn và Hồi Xuân Thuật do máy chủ tính. Thần Thức chỉ cần khớp hồi chiêu. */
  const foundationArts=new Map(foundationSkills.filter(skill=>skill.kind==='active').map(skill=>[skill.id,skill]));
  function castFoundation(player, input, now) {
    const skill=foundationArts.get(input.s);
    if (!skill || !player.learnedSkills.includes(skill.id) || player.health.deadUntil > now || !player.state) return;
    if (!startSkillCooldown(player,'foundation:'+skill.id,(skill.cooldown-.5)*1000,now)) return;
    castFoundationEffect(player,skill.id,player.stats.maxHp,now);
  }

  /* Kiếm Khí Hộ Thể: bật hộ thể 4 giây; kỹ năng đầu tiên trúng thì chặn trọn lần thi triển đó rồi vỡ. */
  function castGuard(ws, player, now, inputAt) {
    if (!player.learnedSkills.includes(swordGuardSkillId) || player.health.deadUntil > now || !player.state) return;
    if (!startSkillCooldown(player,'guardReadyAt',swordGuardCooldownMs,now)) return;
    raiseGuard(player.guard, player.arenaSequence ? arenaSampleTime(inputAt, now) : now);
    startSwordPose(player,'sword-guard',now);
    for (const [other] of inPlayerRoom(player)) if (other !== ws) send(other, {t:'grd', m:player.map, a:player.id, on:true});
  }

  // Nhát kỹ năng castKey của attacker trúng victim: đã bị hộ thể đỡ thì không trừ máu, không gắn trạng thái.
  function guarded(attacker, victim, castKey, now) {
    const {blocked, broke} = guardAgainst(victim.guard, castKey, now);
    if (broke) {
      dao.defense(victim,0,now,{attackerId:attacker.id,castKey,blocked:true});
      practiceSword(victim,{swordId:swordGuardSkillId},'guard');
      for (const [ws] of inPlayerRoom(victim)) {
        send(ws, {t:'grd', m:victim.map, a:victim.id, by:attacker.id, broke:true, an:attacker.name, fx:attacker.state?.x, fy:attacker.state?.y});
      }
    }
    return blocked;
  }

  /* Kiếm Vực đặt tâm tại vị trí người thi triển lúc máy chủ nhận lệnh. Máy chủ tính các nhịp chém và vụ nổ. */
  const domains = [];

  function castSwordDomain(ws, player, input, now) {
    const c = input.c;
    if (!Number.isSafeInteger(c) || c < 1 || !player.map ||
        !Number.isFinite(player.state?.x) || !Number.isFinite(player.state?.y)) return;
    if (!player.learnedSkills.includes(swordDomainSkillId) || player.health.deadUntil > now) return;
    const {x,y,d=2} = player.state;
    if (!startSkillCooldown(player,'swordDomainReadyAt',swordDomainCooldownMs,now)) return;
    startSwordPose(player,'sword-domain',now,d);
    markCombat(player,now);
    const grade = domainGrade(player.domainRank), scale = swordAreaScale(player)*grade.scale;
    domains.push({swordId:swordDomainSkillId,scale,grade,ws, player, map:player.map, room:player.dungeonRoom, c, at:now, x, y, pulsed:0, struck:new Set(), exploded:false});
    for (const [other] of inPlayerRoom(player)) {
      if (other === ws) continue;
      send(other, {t:'sdc', m:player.map, a:player.id, c, x, y, d, px:x, py:y,sc:scale,pvp:input.pvp === true});
    }
  }

  function domainVictims(domain, now) {
    if (safeMaps.has(domain.map)) return [];
    return [...players].filter(([socket, other]) => socket !== domain.ws && !allied(domain.player,other) && other.map === domain.map && other.state &&
      other.health.deadUntil <= now && other.safeUntil <= now &&
      swordDomainContains(domain,other.state));
  }

  function tickSwordDomains(now) {
    for (let index = domains.length - 1; index >= 0; index--) {
      const domain = domains[index], {grade} = domain;
      const pulseMultiplier = swordDomainEffect.pulseMultiplier*grade.damage, explosionMultiplier = swordDomainEffect.explosionMultiplier*grade.damage;
      const elapsed = (now - domain.at) / 1000;
      const alive = players.has(domain.ws) && domain.player.map === domain.map && domain.player.dungeonRoom===domain.room;
      while (domain.pulsed < swordDomainTiming.pulses && elapsed >= swordDomainTiming.pulseAt(domain.pulsed)) {
        const pulse = domain.pulsed++;
        if (!alive) continue;
        for (const boss of worldBossTargets(domain.player,now,domain,domain.player.state,domain)) {
          if (!areaSamples(domain,boss,boss.radius).some(point => swordDomainContains(domain,point))) continue;
          if (firstDirectHit(domain,boss.key)) {
            if (!boss.hitDirect(pulseMultiplier)) continue;
            // Boss tự miễn choáng và chậm.
            const {slowSeconds,slowFraction} = swordDomainEffect, {stunSeconds} = grade;
            if (stunSeconds) boss.stun?.(stunSeconds*1000);
            boss.slow?.((stunSeconds+slowSeconds)*1000,slowFraction);
          } else boss.hitWolf(pulseMultiplier);
        }
        const wolf=wolfElementTarget(domain.player,domain.player.wolfBattle?.domain(),domain,now);
        if (wolf && swordDomainContains(domain,wolf)) {
          wolf.hit(pulseMultiplier,!domain.wolfStruck,true,grade.stunSeconds);
          domain.wolfStruck = true;
        }
        for (const [socket, victim] of domainVictims(domain, now)) {
          if (guarded(domain.player, victim, `kv:${domain.player.id}:${domain.c}`, now)) continue;
          const first = !domain.struck.has(victim.id);
          domain.struck.add(victim.id);
          const pulseAt = domain.at + swordDomainTiming.pulseAt(pulse)*1000;
          const dash = first && meleeTargetAt(victim.trail,pulseAt)?.position.dash;
          const dodged = first && dodgesDomainControl(dash,pulseAt);
          const stunMs = grade.stunSeconds*1000, slowMs = stunMs+swordDomainEffect.slowSeconds*1000, fraction = swordDomainEffect.slowFraction;
          const down = first && !dodged && stunMs && !(victim.knockdownUntil > now) ? stunMs : undefined;
          dealDamage(domain.player,victim,pulseMultiplier,
            {cast:domain,i:-1,s:'kv',b:pulse,down,d:directionFromVector(victim.state.x-domain.x,victim.state.y-domain.y),direct:first},now);
          if (!first || victim.health.deadUntil > now) continue;
          if (dodged) send(socket, {t:'status', m:domain.map, dodged:true});
          else {
            if (stunMs) victim.stunUntil = Math.max(victim.stunUntil, now + stunMs);
            send(socket, {t:'status', m:domain.map, stun:stunMs, slow:slowMs, fraction, down:Boolean(down)});
          }
        }
      }
      if (!domain.exploded && elapsed >= swordDomainTiming.explosion) {
        domain.exploded = true;
        if (alive) for (const boss of worldBossTargets(domain.player,now,domain,domain.player.state,domain)) {
          if (swordDomainContains(domain,boss)) boss.hitWolf(explosionMultiplier);
        }
        const wolf=alive && wolfElementTarget(domain.player,domain.player.wolfBattle?.domain(),domain,now);
        if (wolf && swordDomainContains(domain,wolf)) wolf.hit(explosionMultiplier,!domain.wolfStruck,false,grade.stunSeconds);
        if (alive) for (const [, victim] of domainVictims(domain, now)) {
          if (guarded(domain.player, victim, `kv:${domain.player.id}:${domain.c}`, now)) continue;
          dealDamage(domain.player,victim,explosionMultiplier,{cast:domain,i:-1,s:'kv',b:'x'},now);
        }
      }
      if (domain.exploded) domains.splice(index, 1);
    }
  }

  /* Thiên Kiếm Trảm. Khách báo hướng chém; máy chủ kiểm đã học, hồi chiêu, còn sống, rồi tự chém đúng lúc cự kiếm chạm đất
     theo vị trí hiện tại của mọi người trong map (dải dài 170, rộng 30, gốc là chỗ người thi triển lúc ra chiêu). */
  const heavenBlades = [];

  function castHeavenBlade(ws, player, input, origin, now) {
    const c = input.c;
    if (!Number.isSafeInteger(c) || c < 1 || !Number.isFinite(origin?.x) || !Number.isFinite(origin?.y) || !player.map) return;
    if (!player.learnedSkills.includes(heavenBladeSkillId) || player.health.deadUntil > now ||
        (sharedPveMaps.has(player.map) && !inWorldBossFight(player,origin))) return;
    if (!finite(input.ax, -1000, 1000) || !finite(input.ay, -1000, 1000)) return;
    const length = Math.hypot(input.ax, input.ay);
    if (length < 500) return;
    const aim = {x:input.ax / length, y:input.ay / length};
    if (!startSkillCooldown(player,'heavenBladeReadyAt',heavenBladeCooldownMs,now)) return;
    markCombat(player,now);
    const {x,y} = origin;
    const arena = player.map === arenaMap && Boolean(player.arenaSequence);
    const at = now + (arena ? arenaCastLeadMs : 0);
    const blade = {swordId:heavenBladeSkillId,ws, player, map:player.map, room:player.dungeonRoom, c, at, arena, x, y, aim,pvp:arena || input.pvp === true && !safeMaps.has(player.map)};
    startSwordPose(player,'heaven-blade',at,directionFromVector(aim.x,aim.y));
    heavenBlades.push(blade);
    if (blade.pvp) player.bladeLock = {cast:blade, until:at + heavenBladeLockEnd(blade)*1000};
    for (const [other] of inPlayerRoom(player)) {
      if (other === ws && !arena) continue;
      send(other, {t:'tkc', m:player.map, a:player.id, c, x, y, pvp:blade.pvp, at:arena ? at : undefined,
        ax:Math.round(aim.x * 1000), ay:Math.round(aim.y * 1000)});
    }
  }

  function tickHeavenBlades(now) {
    for (let index = heavenBlades.length - 1; index >= 0; index--) {
      const blade = heavenBlades[index];
      const impactAt = blade.at + heavenBladeTiming.strike * 1000;
      if (blade.arena ? !arenaImpactReady(blade.player, impactAt, now) : now < impactAt) continue;
      heavenBlades.splice(index, 1);
      if (!players.has(blade.ws) || blade.player.map !== blade.map || blade.player.dungeonRoom!==blade.room || blade.player.health.deadUntil > now) continue;
      for (const boss of worldBossTargets(blade.player,now,blade)) {
        const multiplier=heavenBladeMultiplier(blade,blade.aim,boss,boss.radius);
        if (multiplier) boss.hitDirect(multiplier);
      }
      if (safeMaps.has(blade.map)) continue;
      const wolf=wolfElementTarget(blade.player,blade.player.wolfBattle?.target(),blade,now);
      const wolfMultiplier = wolf && heavenBladeMultiplier(blade, blade.aim, wolf, 6);
      if (wolfMultiplier) wolf.hitDirect(wolfMultiplier);
      let result = 'miss';
      for (const [socket, victim] of players) {
        if (socket === blade.ws || allied(blade.player,victim) || victim.health === blade.player.health || victim.map !== blade.map ||
            !victim.state || victim.health.deadUntil > now || victim.safeUntil > (blade.arena ? impactAt : now)) continue;
        const motion = blade.arena ? arenaTargetAt(victim.trail, impactAt, lakeCanWalk) : {point:victim.state};
        if (!motion) continue;
        const multiplier = heavenBladeMultiplier(blade, blade.aim, motion.point, blade.pvp ? 0 : 6);
        if (!multiplier) {
          if (motion.dodging && heavenBladeMultiplier(blade, blade.aim, motion.origin ?? motion.position)) {
            send(socket, {t:'melee-result', m:blade.map, result:'dodge', skill:'tk', at:impactAt});
          }
          continue;
        }
        if (blade.arena && traceWalk(lakeCanWalk, blade.x, blade.y, motion.point.x-blade.x, motion.point.y-blade.y).blocked) continue;
        if (guarded(blade.player, victim, `tk:${blade.player.id}:${blade.c}`, blade.arena ? impactAt : now)) {
          if (result !== 'hit') result = 'blocked';
          continue;
        }
        result = 'hit';
        dealDamage(blade.player,victim,multiplier,
          {cast:blade,i:-1,s:'tk',d:blade.arena ? directionFromVector(blade.aim.x,blade.aim.y) : undefined,direct:true},now,
          blade.arena ? {point:motion.point, at:impactAt} : undefined);
      }
      if (blade.pvp) {
        blade.result = result;
        if (blade.player.bladeLock?.cast === blade) blade.player.bladeLock.until = blade.at+heavenBladeLockEnd(blade)*1000;
        for (const [socket] of inPlayerRoom(blade.player)) send(socket, {t:'tkc-result', m:blade.map, a:blade.player.id, c:blade.c, result,
          at:blade.arena ? impactAt : undefined});
      }
    }
  }

  /* Quái đánh trúng mình: người chơi chỉ tự trừ máu của chính mình nên không cần kiểm tra thêm. */
  function nearCraneEscort(player) {
    const state=player.state;
    return player.map===craneMap && player.crane?.escort===3 && !player.cranePending?.craneEscort &&
      state && Math.hypot(state.x-craneEscortLanding.x,state.y-craneEscortLanding.y)<craneEscortLanding.radius;
  }

  // Phần cộng chỉ số khi săn quái và tiến độ luyện Hạc có điều kiện riêng.
  function pveSupportAllowed(player,now) {
    return (player.map===craneMap || safeMaps.has(player.map)) && now-(player.health.lastPvpAt??0)>=12_000;
  }

  function mountView(player,now) {
    const spiritPet=pets.view(player,now);
    const pet=spiritPet?.wait?undefined:companion(player);
    const crane=pets.speed(player,now)*mountBoost(player,'crane',now);
    const deer=mountBoost(player,'deer',now);
    const tiger=mountBoost(player,'tiger',now);
    return {spiritPet,hc:pet?.kind==='crane'?pet.animal.tier:undefined,lc:pet?.kind==='deer'?pet.animal.tier:undefined,
      kc:pet?.kind==='kun'?pet.animal.tier:undefined,tc:pet?.kind==='tiger'?pet.animal.tier:undefined,craneBoost:crane>1 || undefined,
      craneRate:crane>1.15?crane:undefined,deerBoost:deer>1?deer:undefined,tigerBoost:tiger>1?tiger:undefined};
  }

  function returnToMark(player,now) {
    if (player.stunUntil>now) return 'Đang choáng, chưa thể dùng kỹ năng Hạc.';
    const last=returnMark(player,now);
    const state=player.state;
    const canWalk=terrainFor(player);
    if (player.caveMotion || !canWalk || Math.hypot(last.x-state.x,last.y-state.y)>100 ||
        traceWalk(canWalk,state.x,state.y,last.x-state.x,last.y-state.y,1).blocked) return 'Điểm về nằm quá xa hoặc bị chắn.';
    for (const slot of ['ride','companion']) {
      if (player.mountEffects[slot]?.id==='dan-phong') delete player.mountEffects[slot];
    }
    Object.assign(player.state,{x:last.x,y:last.y,st:0,da:0,j:undefined,jl:undefined});
    player.groundDash=undefined;
    player.trail.push({at:now,x:last.x,y:last.y,teleport:true});
    player.stateAt=now;
    player.craneReturnedAt=now;
    send(player.ws,{t:'position-correction',m:player.map,x:last.x,y:last.y,teleport:now});
    return 'Dẫn Phong · Đã về điểm đánh dấu.';
  }

  // A counter can kill the monster. Resolve after its attack loop, so it cannot
  // overwrite its own defeated state or hit the next player with a cleared attack.
  const counters=[];
  function hurt(player, damage, element, attackerId, projectile=false) {
    const now = Date.now();
    if (!Number.isInteger(damage) || damage < 1 || damage > 1e6 || player.health.deadUntil > now || !player.state) return false;
    markCombat(player,now);
    if (attackerId) {
      const defense=dao.defense(player,damage,now,{attackerId,projectile});
      damage=defense.damage;
      if (defense.reflect) counters.push({player,attackerId,amount:defense.reflect});
      if (!damage) return 0;
    }
    const ward=element && player.lootWard?.kind===element && player.lootWard.expires>now;
    let remaining=absorbElementShield(player,ward?Math.max(1,Math.round(damage*.8)):damage,now);
    remaining=absorbFoundationShield(player,remaining,now);
    const pet=pets.view(player,now)?.wait?undefined:companion(player);
    if (pet?.kind==='crane' && pveSupportAllowed(player,now)) {
      remaining=Math.max(0,Math.ceil(remaining*(1-(pet.animal.attributes.guard??0)*.003)));
    }
    remaining-=absorbCraneShield(player,remaining,now);
    remaining-=pets.absorb(player,remaining,now);
    remaining=artifactProtection(player,now,remaining);
    if (remaining > 0) interruptFoundationHeal(player);
    player.health.hp = Math.max(0, player.health.hp - remaining);
    player.health.hurtAt = now;
    if (player.health.hp === 0) {
      knockOut(player,now);
      // Gục thì ghi ngay. Máu bị trừ thường ghi theo nhịp mỗi giây (healthStore.tick).
      void healthStore.flush(player.health);
    }
    return remaining;
  }

  // Bản lưu mới của tài khoản (thay đồ, cường hoá...): áp chỉ số mới, máu tăng/giảm theo phần máu tối đa thay đổi.
  function updateStats(account, {stats, realmAccess, realm, realmId, cultivationPoints:points, earlySkills, domainRank, power, spiritRoots, learnedSkills, sword, huntLooks, artifact, flightLevel, flightId, flightLook, otherCompanion, crane, mountSlotFree, deer, tiger, kun, legacyCon, retreatReady,marketOpen,preserveCurrentHp}) {
    const updated = new Set();
    for (const player of players.values()) {
      if (player.account !== account) continue;
      player.realm = realm;
      if (realmAccess) player.realmAccess=realmAccess;
      if (retreatReady!==undefined) player.retreatReady=retreatReady;
      if (marketOpen!==undefined) player.marketOpen=marketOpen;
      if (realmId) player.realmId = realmId;
      if (Number.isSafeInteger(points)) player.points = points;
      if (Array.isArray(earlySkills)) player.earlySkills = earlySkills;
      if (domainRank) player.domainRank = domainRank;
      player.power = power;
      if (huntLooks) player.huntLooks=huntLooks;
      if (flightLevel!==undefined) { player.flightLevel=flightLevel; player.flightId=flightId; player.flightLook=flightLook; }
      if (artifact!==undefined) equipCombatArtifact(player,artifact);
      if (mountSlotFree!==undefined) player.mountSlotFree=mountSlotFree;
      if (legacyCon!==undefined) player.legacyCon=legacyCon;
      if (kun!==undefined) {
        player.kun=kun;
        if (kunMountIds.includes(player.state?.mt) && player.state.mt!==kunMountIds[(kun?.tier??0)-1]) player.state.mt=undefined;
      }
      if (tiger!==undefined) {
        player.tiger=tiger;
        if (isTiger(player.state?.mt) && player.state.mt!==tigerMountIds[(tiger?.tier??0)-1]) player.state.mt=undefined;
      }
      if (deer!==undefined) {
        player.deer=deer;
        if (isDeer(player.state?.mt) && player.state.mt!==deerMountIds[(deer?.tier??0)-1]) player.state.mt=undefined;
      }
      if (crane!==undefined) {
        const changed=player.crane?.id!==crane?.id;
        player.crane=crane;
        if (changed) {
          if (isCrane(player.state?.mt)) player.state.mt=undefined;
          player.cranePending=undefined;
          player.craneLandingWatch=undefined;
          if (crane) void refreshCranePending(player.accountId);
        }
      }
      if (otherCompanion!==undefined) player.otherCompanion=otherCompanion;
      pruneEffects(player);
      if (spiritRoots) player.spiritRoots = spiritRoots;
      if (learnedSkills) {
        player.learnedSkills = learnedSkills;
        if (player.sword?.dao!==sword?.dao) resetDao(player);
        player.sword = sword;
      }
      const gained = stats.maxHp - player.stats.maxHp;
      player.stats = stats;
      if (!updated.has(player.health)) {
        updated.add(player.health);
        if (!player.health.deadUntil) player.health.hp = Math.max(1, Math.min(stats.maxHp, player.health.hp + (preserveCurrentHp ? 0 : Math.max(0, gained))));
        void healthStore.flush(player.health);
      }
    }
  }

  function updateCharacter(account, {name, appearance, skin}) {
    for (const player of players.values()) {
      if (player.account === account) Object.assign(player, {name, appearance, skin});
    }
  }

  function updateAchievement(account, achievement) {
    for (const player of players.values()) {
      if (player.account === account) player.achievement = achievement;
    }
  }

  // Bỏ mọi chiêu đang dở của một người, để chiêu hỏng không lặp lại lỗi ở nhịp sau.
  function dropSkills(player) {
    safely('thu Hộ Thân Kiếm',()=>endGuardianSword(player));
    resetDao(player);
    player.swordArts=player.bossSkills=player.worldBossFlyingSword=player.wolfBattle=undefined;
    player.moonSword=player.heavenSword=player.swordLunge=null;
  }

  let budgetClock = 0;
  const timer = setInterval(() => safely('nhịp máy chủ',tick), tickMs);
  function tick() {
    if ((budgetClock += tickMs) >= 1000) {
      budgetClock = 0;
      safely('tổ đội',()=>social.field.tick(Date.now()));
      for (const player of players.values()) player.budget = 40;
    }
    const now = Date.now();
    safely('khiêu chiến',()=>towerRooms.tick(now));
    // Wait one sample for movement to bracket the strike, then resolve at its original time.
    const roomPlayers=new Map();
    for (const room of dungeonRooms.values()) {
      if (room.defeatedAt) concludeRoom(room,'cleared',room.defeatedAt);
      else if (room.expiresAt<=now) concludeRoom(room,'timeout',now);
      if (!room.announced && resultReady(room)) {
        room.announced=true;
        announceResult(room);
      }
    }
    for (const [ws,player] of players) try {
      const room=player.dungeonRoom;
      if (!room) continue;
      if (room.closesAt<=now) {
        // Hết giờ xem kết toán mà chưa bấm rời: tự về chỗ đứng lúc mở bí cảnh.
        const to=entryPoint(player);
        if (player.health.deadUntil) revive(player,now);
        endGuardianSword(player);
        player.dungeonRoom=undefined;
        player.iceBatHit=player.iceBatBleed=undefined;
        clearElements(player);
        if (strict(player)) player.travelPermit=to;
        else { player.map=null;player.state=null; }
        player.caveMotion=undefined;
        send(ws,{t:'dungeon-denied',m:room.map,to:to.map});
        continue;
      }
      // Deduct one shared revive per death. moveToRespawn saves the re-entry point.
      if (!room.preview && !room.outcome && player.health.deadUntil>now && player.accountId!=null && player.dungeonEliminated!==room.id) {
        player.dungeonEliminated=room.id;
        if (room.ice) room.positions.set(player.accountId,room.ice.reentry());
        void Promise.resolve().then(()=>persistence?.eliminateDungeonRun?.(room.id,player.accountId,now)).then(left=>{
          if (typeof left==='number') room.revives=Math.min(room.revives,left);
          else if (left) {
            const seat=room.roster.get(Number(player.accountId));
            if (seat) seat.out=true;
            if (left.closed) concludeRoom(room,'wiped',Date.now());
          }
        }).catch(error=>{
          if (player.dungeonEliminated===room.id) player.dungeonEliminated=undefined;
          console.error('Không ghi nhận người rời bí cảnh',error);
        });
      }
      if (!roomPlayers.has(room)) roomPlayers.set(room,[]);
      if (!player.caveMotion || !player.state) {
        // A member who has entered but is still loading also needs a pad.
        if (room.ice) roomPlayers.get(room).push(player);
        continue;
      }
      roomPlayers.get(room).push(player);
      player.caveMotion.advance(now);
      Object.assign(player.state,player.caveMotion.snapshot());
      player.iceBatBleed=player.health.deadUntil ? undefined :
        advanceIceBatBleed(player.iceBatBleed,now,damage=>hurt(player,damage) && !player.health.deadUntil);
      const lunge=player.swordLunge;
      if (lunge) sweepSwordLunge(player,now,!lunge.blocked && now-lunge.at<swordLungeDurationMs);
    } catch (error) { fault('bước đi trong bí cảnh',error,player.name); }
    const tickIce=(encounter,members)=>{
      const arena=sharedPveMaps.get(iceVeinMapId).arena;
      const living=members.filter(player=>player.caveMotion && player.state && !player.health.deadUntil);
      if(encounter.trial)return encounter.trial.tick(tickMs/1000,now,living);
      for (const player of living) encounter.ice.advance(player.state);
      encounter.boss.tick(tickMs/1000,now,living.filter(({state})=>arena(state.x,state.y)));
      const camp=living.filter(({state})=>inIceBatCamp(state.x,state.y));
      encounter.packs.tick(tickMs/1000,now,living);
      for(const bat of encounter.bats) bat.tick(tickMs/1000,now,camp);
    };
    for (const [id,room] of dungeonRooms) {
      if (room.closesAt<=now) {
        dungeonRooms.delete(id);
        if (!room.preview && (room.batRewards.length || room.defeatedAt && !room.completed)) {
          room.positions.clear();
          delete room.boss;
          delete room.bats;
          retiredDungeonRewards.set(id,room);
        }
        continue;
      }
      const members=roomPlayers.get(room)??[];
      if (!roomFailed(room)) safely('phòng bí cảnh',()=>{
        // An empty room must also cancel any in-progress channel.
        room.ice?.channel(members,now);
        if (members.length) tickIce(room,members);
      });
      void persistDungeonLoot(room,now);
    }
    for (const [id,room] of retiredDungeonRewards) {
      if (!room.saving && !room.batRewards.length && (!room.defeatedAt || room.completed)) retiredDungeonRewards.delete(id);
      else void persistDungeonLoot(room,now);
    }
    const schedule=bossSchedule(now);
    // Sang khung giờ mới: boss quay lại đầy máu và bắt đầu một đời mới.
    if (schedule.open && kunWindow!==schedule.windowStart) {
      kunWindow=schedule.windowStart;
      kunEncounter.renew(now);
    }
    for (const player of players.values()) if (player.map===kheDrillMap && !player.health.deadUntil) advanceKheDrill(player,now);
    const snowVisitors=[...players.values()].filter(player=>player.map===wolfMap && player.accountId!=null && player.state);
    for (const player of snowVisitors) player.wolfBattle??=snowWolf.forPlayer(player);
    safely('Tuyết Lang',()=>snowWolf.tick(snowVisitors,tickMs/1000,now));
    flushWolf(now);
    // Người đang ở phòng riêng (tháp, cảnh truyện) không còn đứng ngoài đồng.
    safely('quái ngoài đồng',()=>hunts.tick([...players.values()].filter(player=>!towerRooms.active(player.ws)),now,tickMs/1000));
    const defenders=new Map();
    for(const [socket,player] of players) try {
      if(player.map!==tideId||!player.state||!player.caveMotion||player.disconnectUntil||player.accountId==null)continue;
      if(invasion.expired(now)){
        endGuardianSword(player);
        clearElements(player);
        if(strict(player))player.travelPermit={...respawnPoint};
        else {player.map=null;player.state=null;}
        player.caveMotion=undefined;
        send(socket,{t:'dungeon-denied',m:tideId});
        continue;
      }
      player.caveMotion.advance(now);
      Object.assign(player.state,player.caveMotion.snapshot());
      const lunge=player.swordLunge;
      if(lunge)sweepSwordLunge(player,now,!lunge.blocked&&now-lunge.at<swordLungeDurationMs);
      defenders.set(player.accountId,player);
    } catch (error) { fault('bước đi trong Trấn Uyên',error,player.name); }
    safely('Trấn Uyên',()=>invasion.tick(tickMs/1000,now,[...defenders.values()]));
    const seaVisitors=[];
    for (const [ws,player] of players) try {
      if (player.map===seaMapId && !schedule.open) {
        if (player.travelPermit?.map==='tong-mon') continue;
        // Hết khung giờ: mời mọi người ra khỏi biển Bắc Minh.
        endGuardianSword(player);
        clearElements(player);
        if (strict(player)) player.travelPermit={...respawnPoint};
        else { player.map=null;player.state=null; }
        player.caveMotion=undefined;
        send(ws,{t:'dungeon-denied',m:seaMapId});
        continue;
      }
      if (player.map!==seaMapId || !player.caveMotion || !player.state) continue;
      player.caveMotion.advance(now);
      Object.assign(player.state,player.caveMotion.snapshot());
      const lunge=player.swordLunge;
      if (lunge) sweepSwordLunge(player,now,!lunge.blocked && now-lunge.at<swordLungeDurationMs);
      if (inWorldBossFight(player)) seaVisitors.push(player);
    } catch (error) { fault('bước đi ở Bắc Minh',error,player.name); }
    if (schedule.open) safely('boss thế giới',()=>kunEncounter.tick(tickMs/1000,now,seaVisitors));
    for (const {player,attackerId,amount} of counters) try {
      if (attackerId==='wolf') player.wolfBattle?.reflect(amount,now);
      else for (const {key,encounter} of pveEncounters(player)) {
        if (key===attackerId) encounter.hit(player,0,now,{reflected:amount});
      }
    } catch (error) { fault('phản đòn',error,player.name); }
    counters.length=0;
    if (now>=kunRankingAt) {
      kunRankingAt=now+1000;
      for (const [ws,player] of players) sendKunRanking(ws,player,now);
    }
    if (now>=kunInfoAt) {
      kunInfoAt=now+2000;
      const {hp,phase,respawnMs}=kunEncounter.snapshot(now);
      const info={t:'world-boss',now,open:schedule.open,opensAt:schedule.opensAt,closesAt:schedule.closesAt,nextStart:schedule.nextStart,
        hp:schedule.open?hp:kunRules.maxHp,maxHp:kunRules.maxHp,defeated:schedule.open && phase==='defeated',
        respawnAt:phase==='defeated' && respawnMs!==undefined ? now+respawnMs : undefined,
        fighters:schedule.open?seaVisitors.length:0};
      for (const [ws,player] of players) {
        const damage=kunContributionLife===kunEncounter.life() ? kunContribution.get(Number(player.accountId))?.damage??0 : 0;
        send(ws,{...info,tide:invasion.summary(now),damage:Math.floor(damage)});
      }
    }
    const kunSnapshot=kunEncounter.snapshot(now);
    if (now>=kunNextSave) { kunNextSave=now+5000; void persistKun(now); }
    for (const entry of pendingMelee.splice(0)) try {
      const {ws, player, melee} = entry;
      if (!players.has(ws) || player.map !== melee.map) continue;
      if (!arenaImpactReady(player, melee.at, now)) pendingMelee.push(entry);
      else resolveMelee(ws, player, melee, now);
    } catch (error) { fault('đòn đánh',error,entry.player.name); }
    safely('kiếm vực',()=>tickSwordDomains(now));
    safely('Thiên Kiếm',()=>tickHeavenBlades(now));
    safely('kiếm quét',()=>tickSwordSweeps(now));
    for (const [key,time] of swordArtLocks) if (time<=now) swordArtLocks.delete(key);
    for (const [id,{until}] of reconnectIntent) if (until<=now) reconnectIntent.delete(id);
    for (const [account, time] of heavenSwordLocks) {
      if (time <= now) heavenSwordLocks.delete(account);
    }
    for (const [account, time] of guardianSwordLocks) {
      if (time <= now) guardianSwordLocks.delete(account);
    }
    for (const [account, time] of swordLungeLocks) {
      if (time <= now) swordLungeLocks.delete(account);
    }
    for (const [account,time] of artifactCooldowns) if (time<=now) artifactCooldowns.delete(account);
    for (const [account, time] of elementCooldowns) {
      if (time<=now) elementCooldowns.delete(account);
    }
    mountCombat.expire(now);
    pets.expire(now);
    const updated=new Set();
    for (const [ws, player] of players) try {
      if (player.disconnectUntil <= now) {
        void disconnect(ws, player.cleanClose);
        continue;
      }
      try {
        if (player.wolfBattle) player.wolfBattle.tick(tickMs/1000,now);
        tickElements(player,now,center=>explodeElements(player,center,now));
        const foundationHeal=tickFoundation(player,now);
        if (foundationHeal>0 && !player.health.deadUntil) player.health.hp=Math.min(player.stats.maxHp,player.health.hp+foundationHeal);
        tickMoonSword(player,now);
        tickHeavenSword(player,now);
        tickSwordArts(player,now);
        dao.tick(player,now);
        tickGuardianSword(ws,player,now);
        tickWorldBossFlyingSword(player,now);
        if (player.bossSkills) { player.bossNow=now; player.bossSkills.tick(tickMs/1000); }
        tickMountSupport(player,now);
        if(strict(player)&&!towerRooms.active(ws)) pets.tick(player,now);
      } catch (error) {
        fault('chiêu thức',error,player.name);
        dropSkills(player);
      }
      const {health}=player;
      if (updated.has(health)) continue;
      updated.add(health);
      if (health.deadUntil && health.deadUntil<=now) {
        health.deadUntil=0;
        health.hp=player.stats.maxHp;
        // Keep the fighter in this match, including its result screen, never a later match.
        const rally=health.tideEvent && player.map===tideId && player.caveMotion &&
          !invasion.expired(now) && health.tideEvent===invasion.summary(now).event;
        health.tideEvent=undefined;
        // Bí cảnh đã vượt mà đang gục: không vào lại được nữa nên về thẳng chỗ đứng lúc mở bí cảnh.
        const destination=rally?rallySpawn:player.dungeonRoom?.outcome?entryPoint(player):respawnPoint;
        health.respawnTo=rally?null:{...destination};
        let accountId;
        for (const [socket, connection] of players) {
          if (connection.health!==health) continue;
          accountId ??= connection.accountId;
          connection.safeUntil=now+(rally?tideProtectionMs:protectMs);
          moveToRespawn(connection, now, destination);
          sendRespawn(socket, connection, now, destination);
        }
        // The battlefield is temporary. Preserve the saved overworld return point.
        if (!rally && accountId!=null && persistence?.saveLocation) {
          void Promise.resolve().then(()=>persistence.saveLocation(accountId,destination))
            .catch(error=>console.error('Không lưu được vị trí hồi sinh',error));
        }
        void healthStore.flush(health);
      } else if (health.meditator) {
        tickMeditation(health,now);
      } else if (!health.deadUntil && health.hp<player.stats.maxHp && now-player.stateAt<regenActiveMs) {
        let recovery = 0;
        if (now-health.hurtAt>regenDelayMs) recovery = .03;
        else if (now-health.lastCombatAt<meditationCombatDelayMs) {
          recovery = spiritRootModifiers(player.spiritRoots).combatHealingRate;
        }
        health.hp=Math.min(player.stats.maxHp,health.hp+player.stats.maxHp*recovery*tickMs/1000);
      }
    } catch (error) { fault('hồi máu',error,player.name); }
    healthStore.tick(now);
    void flushCraneLandings(now);
    const byMap = new Map();
    const batsByRoom = new Map();
    for (const player of players.values()) try {
      if (towerRooms.active(player.ws) || !player.map || !player.state || player.state.x === undefined) continue;
      if (!byMap.has(roomKey(player))) byMap.set(roomKey(player), []);
      if (player.craneFlight) {
        const flight=player.craneFlight;
        const progress=Math.min(1,(now-flight.at)/flight.ms);
        Object.assign(player.state,craneFlightPosition(flight,progress),{d:flight.direction,st:1,cf:progress,f:0,da:0});
        player.stateAt=now;
        if (progress===1) {
          player.craneFlight=undefined;
          player.state.st=0;
          player.state.cf=undefined;
          if (!player.health.deadUntil) saveCraneLanding(player,flight,now);
        }
      }
      if (nearCraneEscort(player) && !player.health.deadUntil &&
          (!player.craneLandingWatch || player.craneLandingWatch.retryAt<=now)) {
        player.craneLandingWatch={hp:4};
      }
      const escort=player.map===craneMap && player.crane?.escort>=1 && player.crane.escort<=3 && !player.health.deadUntil
        ? {step:player.crane.escort,hp:player.craneLandingWatch?.hp} : undefined;
      player.craneEscortPose=escort;
      const {f, da, j, jl, mt, ...state} = player.state;
      const age = now - (player.arenaSequence ? player.trail.at(-1)?.at ?? player.stateAt : player.stateAt);
      // A relocation can invalidate the swing before its last pose is cleared.
      const visualAt = player.technique?.visualAt;
      const fightAge = f && Number.isFinite(visualAt) ? (now-visualAt)/1000 : Infinity;
      const dashAge = da ? da[1] + (player.caveMotion?0:age/1000) : 0;
      const guardRemaining = player.guard.until - now;
      const lungeAge = player.swordLunge ? now - player.swordLunge.at : swordLungeSampleWindowMs;
      const {sample}=player;
      // Máy chủ vừa tự dời người này (hồi sinh, kéo, cưỡi Hạc…) thì mẫu cũ không còn đúng chỗ.
      const lag=sample && sample.x===state.x && sample.y===state.y ? Math.max(0,Math.round(now-sample.at)) : undefined;
      if (lungeAge >= swordLungeSampleWindowMs) player.swordLunge = null;
      if (player.swordPose?.until<=now) player.swordPose=null;
      const pose=player.stunUntil<=now && !player.health.deadUntil && player.swordPose;
      const poseAge=pose ? (now-pose.at)/1000 : 0;
      const entry = {id:player.id, n:player.name, appearance:player.appearance, skin:player.skin,huntLooks:player.huntLooks,adornment:player.adornment,
        flightLevel:player.flightLevel||undefined,flightId:player.flightId||undefined,flightLook:player.flightLook,
        artifact:player.artifact ?? undefined,
        // Lượng khiên pháp bảo còn lại, để người khác thấy khiên còn, trúng đòn hay vỡ.
        ward:Math.ceil(artifactStatus(player.health.artifactState,now)?.[1] ?? 0) || undefined,
        r:player.realm, cp:player.power, h:Math.ceil(player.health.hp), mh:player.stats.maxHp,
        ko:player.health.deadUntil > now ? 1 : 0, ...state, lg:lag, safe:player.safeUntil>now?1:undefined, achievement:player.achievement ?? undefined,
         ...batEffectsSnapshot(player,now),
        f:f && fightAge < techniques[f[0]]?.end ? [f[0],f[1],round3(fightAge)] : 0,
        da:da && dashAge < dashDodgeSeconds ? [da[0],round3(dashAge)] : 0,
        meditating:player.health.meditator?.player === player,
        ngRoots:player.health.meditator?.player === player ? player.spiritRoots?.rootIds : undefined,
        // Bậc từng hành theo thứ tự ngRoots, để luồng khí của người khác đậm nhạt đúng. Toàn bậc Hạ thì khỏi gửi.
        ngGrades:player.health.meditator?.player === player && player.spiritRoots?.rootGrades
          ? player.spiritRoots.rootIds.map(id=>player.spiritRoots.rootGrades[id] ?? 0) : undefined,
        ...elementSnapshot(player,now),
        he:escort,
        ...mountView(player,now),
        lootSpeed:kunMountIds.includes(mt) && fieldSpeedActive(player.lootSpeedUntil,player.health.lastCombatAt,now) || undefined,
        hw:mt && isCrane(mt) && player.crane?.ribbon || undefined,
        mt:player.health.deadUntil <= now && player.stunUntil <= now &&
          player.health.meditator?.player !== player ? mt : undefined,
        gd:guardRemaining > 0 ? 1 : undefined, gr:guardRemaining > 0 ? guardRemaining : undefined,
        sn:player.stunUntil > now ? 1 : undefined,
        sl:lungeAge < swordLungeDurationMs && player.stunUntil <= now && !player.health.deadUntil
          ? [player.swordLunge.direction,round3(lungeAge/1000),player.swordLunge.axis.x,player.swordLunge.axis.y] : undefined,
        sc:pose && poseAge>=0 && poseAge<castPoseDuration[pose.action]
          ? [pose.action,pose.direction,round3(poseAge)] : undefined,
        sd:pose?.action==='sword-domain' && poseAge<swordDomainTiming.busy
          ? [pose.direction,round3(poseAge)] : undefined,
        j:player.caveMotion || age < jumpPoseTimeoutMs ? j : undefined,
        jl:jl ? round3(Math.max(0, jl - age / 1000)) : undefined};
      // Bớt chữ số thập phân thừa trong gói gửi (vị trí 0,01 px, thời gian 1 ms).
      if (Number.isFinite(entry.x)) entry.x = Math.round(entry.x*100)/100;
      if (Number.isFinite(entry.y)) entry.y = Math.round(entry.y*100)/100;
      const {look, lean} = splitPresenceLook(entry);
      byMap.get(roomKey(player)).push({id:player.id, x:entry.x, y:entry.y, full:entry, lean, look:JSON.stringify(look)});
    } catch (error) { fault('dáng nhân vật',error,player.name); }
    craneCapture.tick(now);
    const wildCranes=craneCapture.snapshot(craneMap),fish=craneCapture.snapshot(kunBranch.map);
    const iceRooms=new Map();
    const iceProgressOf=room=>{ if (!iceRooms.has(room)) iceRooms.set(room,iceTrialProgress(room,now)); return iceRooms.get(room); };
    for (const [ws, player] of players) try {
      if (towerRooms.active(ws) || ws.readyState !== ws.OPEN || !player.map) continue;
      if(player.map===tideId&&ws.bufferedAmount>128*1024)continue;
      const others = visibleOthers(player, byMap.get(roomKey(player)) ?? []);
      const room=player.dungeonRoom;
      if(room?.trial && !batsByRoom.has(room))batsByRoom.set(room,room.trial.snapshot(now));
      const trial=room?.trial && batsByRoom.get(room);
      if (room && !batsByRoom.has(room)) batsByRoom.set(room,room.bats.map(bat=>bat.snapshot(now)));
      ws.send(JSON.stringify({t:'w', m:player.map, at:now, p:others,
         tide:player.map===tideId?invasion.snapshot(player,now,true):undefined,
         trial:trial?.progress ?? (room?.packs && iceProgressOf(room)),
         hunts:trial && player.state?trial.mobs.filter(m=>Math.hypot(m.x-player.state.x,m.y-player.state.y)<700):room?.packs && player.state?room.packs.snapshots(player.state,now):hunts.snapshots(player.map,player.state,now),
         iceBoss:room?.boss && {...room.boss.snapshot(now),mode:room.mode,revives:room.revives},
         iceBats:trial?undefined:batsByRoom.get(room),
        kunBoss:player.map===seaMapId ? kunSnapshot : undefined,
        wolf:player.map===wolfMap && player.accountId!=null ? snowWolf.snapshot(now) : undefined,
        wolfReward:player.wolfReward,
        me:{id:player.id, impact:now-player.lastImpact?.at<300?player.lastImpact:undefined, returnMap:sharedPveMaps.has(player.map) ? player.returnTravel??returnPointFor(player)?.map : undefined, intent:player.health.deadUntil ? 0 : player.swordIntent, ...elementSnapshot(player,now,{self:true}), achievement:player.achievement ?? undefined, wolfHurtAt:player.wolfHurtAt,
          artifactStatus:player.artifact ? artifactStatus(player.health.artifactState,now) : undefined,
          ...batEffectsSnapshot(player,now),
          iceProgress:room?.ice?.progress,
          kheDrill:player.kheDrill, huntHurt:player.huntHurt, worldBossHurtAt:player.worldBossHurtAt,caveMotion:player.caveMotion?.ack(),
          he:player.craneEscortPose,
          ...mountView(player,now),
          ...mountCombat.snapshot(player,now),
          hw:player.state?.mt && isCrane(player.state.mt) && player.crane?.ribbon || undefined,
          wildCranes:player.map===craneMap?wildCranes:player.map===kunBranch.map?fish:undefined,
          craneCapture:craneCapture.progress(player,now),
          craneSlow:player.cranePveSlowUntil>now || undefined,
          ...player.cranePending,
          lootSpeed:fieldSpeedActive(player.lootSpeedUntil,player.health.lastCombatAt,now) || undefined,
          motion:player.arenaSequence && !player.riftDash && !player.pulls?.length ? [player.arenaSequence, player.state.x, player.state.y] : undefined,
          rallyIn:player.health.tideEvent ? Math.min(tideRespawnMs,player.health.deadUntil-now) : undefined,
          h:Math.ceil(player.health.hp), mh:player.stats.maxHp, ko:player.health.deadUntil > now ? 1 : 0, safe:player.safeUntil > now ? 1 : 0,
          meditating:player.health.meditator?.player === player,
          guard:player.guard.until > now ? 1 : 0}}));
    } catch (error) { fault('gói gửi',error,player.name); }
  }

  // Nhịp kiểm tra kết nối: kết nối chết lặng (mạng rớt, proxy cắt) bị đóng hẳn để khách nối lại ngay.
  const heartbeat = setInterval(() => {
    for (const ws of players.keys()) {
      if (players.get(ws)?.disconnectUntil) continue;
      if (ws.isAlive === false) { ws.terminate(); continue; }
      ws.isAlive = false;
      try { ws.ping(); } catch { ws.terminate(); }
    }
  }, 20000);
  heartbeat.unref?.();

  function announceForge(username, item) {
    social.news(username+' vừa luyện thành '+item+'!');
    for (const ws of players.keys()) send(ws, {t:'forge-news', username, item});
  }

  function close() {
    if (!closing) {
      clearInterval(timer);
      clearInterval(heartbeat);
      craneCapture.close();
      const writes=[];
      for (const ws of players.keys()) {
        writes.push(disconnect(ws));
        ws.terminate();
      }
      wss.close();
      writes.push(hunts.flush(Infinity), (async()=>{
        await savingCraneLandings;
        await flushCraneLandings(Infinity);
      })());
      flushWolf(Date.now());
      writes.push(wolfWrite);
      for (const room of [...dungeonRooms.values(),...retiredDungeonRewards.values()]) writes.push((async()=>{
        await room.saving;
        await persistDungeonLoot(room,Infinity);
      })());
      writes.push(healthStore.flushAll(), (async()=>{ await kunSaving; await persistKun(); })());
      closing=Promise.all(writes);
    }
    return closing;
  }
  // Người có lệnh truyền tống về Tông Môn mà trình duyệt chưa xác nhận: bản lưu tiến độ không được ghi đè vị trí.
  // Vị trí máy chủ đang thấy qua kết nối trực tiếp (đã qua giới hạn tốc độ). Bản lưu và thao tác tu luyện dùng vị trí này.
  function livePosition({accountId, hash} = {}) {
    for (const player of players.values()) {
      const match = (accountId != null && String(player.accountId) === String(accountId)) || (hash && player.play?.hash === hash);
      if (!match || player.disconnectUntil || !maps.has(player.map) || !Number.isFinite(player.state?.x) || !Number.isFinite(player.state?.y)) continue;
      return {map:player.map, x:player.state.x, y:player.state.y};
    }
  }
  function swordLocked(accountId) {
    const now = Date.now();
    for (const player of players.values()) {
      if (player.accountId == null || String(player.accountId) !== String(accountId)) continue;
      if (player.health.deadUntil > now || player.stunUntil > now || now - player.health.lastCombatAt < meditationCombatDelayMs) return true;
    }
    return false;
  }
  function pendingRespawn(accountId) {
    for (const player of players.values()) {
      if (player.accountId!=null && String(player.accountId)===String(accountId) && player.health.respawnTo) return {...player.health.respawnTo};
    }
  }
  const activeLootPlayer=hash=>[...players.values()].find(player=>player.play?.hash===hash && player.state && !player.disconnectUntil);
  function beginCraneCapture(hash,tab,site) {
    const player=activeLootPlayer(hash);
    if (player?.play.tab===tab) return craneCapture.begin(player,site,Date.now());
  }
  function canUseLoot(hash,effect) {
    effect=supplyEffectBase(effect);
    const player=activeLootPlayer(hash), now=Date.now();
    if (!player || player.health.deadUntil>now || player.state.mt || player.health.meditator) return false;
    const peaceful=now-player.health.lastCombatAt>=fieldPeaceMs;
    if (effect==='home' || effect==='entrance' || effect==='speed' || effect==='cultivation' || effect==='lure') {
      if (!peaceful) return false;
      if (effect==='entrance') return Boolean(player.caveMotion && (player.dungeonRoom || player.map===seaMapId));
      if (effect==='home' && player.map==='tong-mon') return false;
      if (effect==='cultivation') return insideSpiritPool(player.map,player.state.x,player.state.y);
      if (effect==='lure') return Boolean(hunts.lure(player.map,player.state));
      return true;
    }
    if (effect==='light') return player.map===iceVeinMapId;
    if (effect==='bleed') return Boolean(player.iceBatBleed);
    if (effect==='cold') return [wolfMap,iceVeinMapId].includes(player.map);
    if (effect==='heat') return player.map===lavaMapId;
    if (effect==='poison') return ['sa-mac',seaMapId].includes(player.map);
    if (now-(player.health.lastPvpAt??0)<12_000) return false;
    if (!safeMaps.has(player.map) && !peaceful && !inWorldBossFight(player) &&
        now-(player.huntHurt?.at??0)>5000 && now-(player.wolfHurtAt??0)>5000) return false;
    if (effect==='qi') {
      const qi=player.bossSkills?.qi()??player.wolfBattle?.qi();
      return qi===undefined || qi<player.stats.maxQi;
    }
    if (effect==='stamina') return !player.caveMotion || player.caveMotion.stamina()<player.stats.maxStamina;
    return effect==='hp' && player.health.hp<player.stats.maxHp;
  }
  function beginLootUse(hash,effect) {
    const player=activeLootPlayer(hash);
    if (!player || player.lootUse || !canUseLoot(hash,effect)) return;
    const origin=lootContext(hash);
    if (!origin) return;
    const lease={
      live:{...origin,useAllowed:true},
      validate:()=>activeLootPlayer(hash)===player && player.map===origin.map &&
        player.dungeonRoom?.id===roomId && canUseLoot(hash,effect),
      commit:()=>useLoot(player,effect,origin),
      release:()=>{if (player.lootUse===lease) player.lootUse=undefined;}
    };
    const roomId=player.dungeonRoom?.id;
    player.lootUse=lease;
    return lease;
  }
  function useLoot(player,effect,origin) {
    if (player.map!==origin.map) return {};
    const share=supplyRestoreShare(effect);
    effect=supplyEffectBase(effect);
    if (effect==='qi') {
      const qi=player.bossSkills??player.wolfBattle;
      qi?.restoreQi(player.stats.maxQi*share);
      return qi ? {qi:qi.qi()} : {};
    }
    if (effect==='stamina') {
      player.caveMotion?.recoverStamina(player.stats.maxStamina*share);
      return player.caveMotion ? {stamina:player.caveMotion.stamina()} : {};
    }
    if (effect==='hp') {
      const {maxHp}=player.stats;
      player.health.hp=Math.min(maxHp,player.health.hp+Math.ceil(maxHp*share));
      void healthStore.flush(player.health);
    } else if (effect==='speed') player.lootSpeedUntil=Date.now()+45_000;
    else if (effect==='bleed') player.iceBatBleed=undefined;
    else if (['cold','heat','poison'].includes(effect)) player.lootWard={kind:effect,expires:Date.now()+60_000};
    else if (effect==='lure') hunts.lure(player.map,player.state)?.lure();
    else if (effect==='home') {
      const position={...respawnPoint};
      player.travelPermit=position;
      return {relocation:position};
    } else if (effect==='entrance') {
      if (origin.runId && player.dungeonRoom?.id!==origin.runId) return;
      const spawn=sharedPveMaps.get(player.map)?.spawn;
      if (!spawn) return;
      const position={map:player.map,x:spawn[0],y:spawn[1]};
      // A rejected teleport must keep the current swing and its hit history.
      if (!player.caveMotion?.relocate(position,Date.now())) return;
      endGuardianSword(player);
      player.swordLunge=player.technique=player.groundDash=undefined;
      player.trail.length=0;
      Object.assign(player.state,player.caveMotion.snapshot(),{f:0,jl:undefined});
      player.dungeonRoom?.positions.set(player.accountId,position);
      return {relocation:position};
    }
    return {};
  }
  function lootContext(hash) {
    const position=livePosition({hash});
    if (!position) return;
    const player=activeLootPlayer(hash), room=player?.dungeonRoom;
    if ((dungeons.has(position.map) && !room) ||
        (position.map===seaMapId && !bossSchedule(Date.now()).open)) return;
    if (player?.craneFlight) return;
    return {...position, runId:room && !room.preview ? room.id : undefined,
      restingPet:player&&pets.view(player,Date.now())?.wait?companion(player)?.animal.id:undefined,
      mounted:Boolean(player?.state?.mt),mountId:player?.state?.mt,
      kheDrillPassed:player?.kheDrill?.phase==='complete'};
  }
  return {partyChanged:async(id,action,detail)=>{
    if (detail) {
      const {ids,leaderId,...check}=detail;
      if (check.started) social.lobby.invalidate(leaderId);
      if (action==='enter') return; // Solo entry is handled by its HTTP response.
      for (const [ws,player] of players) {
        const index=ids.indexOf(Number(player.accountId));
        if (index<0) continue;
        send(ws,{t:'social',dungeonCheck:{...check,index,remaining:Math.max(0,check.deadline-Date.now())}});
      }
      return;
    }
    if(['mode','leave'].includes(action))social.lobby.invalidate(id);
    await social.field.changed(id);
  },news:social.news, updateStats, updateCharacter, updateAchievement, announceForge, revokePlay, pendingRespawn, livePosition, swordLocked,
    lootContext, refreshCranePending, beginLootUse, beginCraneCapture, close};
}
