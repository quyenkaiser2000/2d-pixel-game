import {isMounted} from '../src/characters/mounts.js';
import {maps} from '../src/maps/index.js';
import {randomBytes} from 'node:crypto';
import {WebSocketServer} from 'ws';
import {techniques} from '../src/skills/sword-combo.js';
import {directionFromVector, directions} from '../src/characters/directions.js';
import {comboKnockdownMs, dashDodgeSeconds, dashLanding, inStrikeArea, meditationHpFractionPerSecond, respawnPoint, respawnSeconds, safeMaps} from '../src/net/pvp-rules.js';
import {calculateCombatPower, calculateCombatHit} from '../src/skills/combat-stats.js';
import {getSpiritRootSkill} from '../src/skills/spirit-root-skills.js';
import {flyingSwordEffect, flyingSwordSkillId, flyingSwordTiming} from '../src/skills/flying-sword.js';
import {moonSwordSkill, advanceMoonSword} from '../src/skills/moon-sword.js';
import {heavenSwordSkill, getHeavenSwordProfile, advanceHeavenSword, heavenSwordSeed} from '../src/skills/heaven-sword.js';
import {guardianSwordSkill, getGuardianSwordProfileForTier, createGuardianSwordCast, advanceGuardianSword} from '../src/skills/guardian-sword.js';
import {phaPhongKiemEffect, phaPhongKiemSkill, swordLungeHits} from '../src/skills/pha-phong-kiem.js';
import {getSkillCatalog} from '../src/skills/skill-catalog.js';
import {swordDomainContains, swordDomainEffect, swordDomainPvpControl, swordDomainSkillId, swordDomainTiming} from '../src/skills/sword-domain.js';
import {heavenBladeLockEnd, heavenBladeMultiplier, heavenBladeSkillId, heavenBladeTiming} from '../src/skills/heaven-blade.js';
import {createGuardState, guardAgainst, raiseGuard, swordGuardSkillId} from '../src/skills/sword-guard.js';
import {restorePlayer} from '../src/characters/player-save.js';
import {createPresenceHealth} from './presence-health.mjs';
import {createWolfBattle, snowCanWalk, wolfMap} from './pve-wolf.mjs';
import {canWalk as lakeCanWalk, spawn as lakeSpawn} from '../src/maps/lien-vu/layout.js';
import {canWalk as desertCanWalk} from '../src/maps/sa-mac/layout.js';
import {traceWalk} from '../src/engine/walk-collision.js';
import {arenaTargetAt, dodgesDomainControl, meleeTargetAt, observeGroundDash} from './pvp-dash.mjs';
import {arenaMap, arenaPosition} from '../src/net/arena-motion.js';

/* Máy chủ "thấy nhau": mỗi người gửi vị trí/động tác, server gom theo map và phát lại 15 lần/giây.
   Mỗi tiến trình giữ danh sách kết nối của chính nó. */
const tickMs = 66;
const arenaCastLeadMs = 120;
// Giới hạn di chuyển ngoài trường đấu: tốc độ đi khi cưỡi thú (136.5 × 1.5) có dư, cộng một khoản bộc phát cho lướt và Phá Phong Kiếm.
const moveRate = 280, moveBurst = 260;
// Tuyết Lang đã bị hạ sẽ xuất hiện lại sau chừng này (tính từ lúc thưởng đã được ghi xong).
const wolfRespawnMs = 30_000;
const arenaImpactGraceMs = 125;
const combatDisconnectMs = 10_000;
const jumpPoseTimeoutMs = 3 * tickMs;
const swordLungeDurationMs = phaPhongKiemEffect.duration * 1000;
const swordLungeSampleWindowMs = swordLungeDurationMs + 3 * tickMs;
const basePlayer = restorePlayer(null).player;
const baseStats = basePlayer.stats;
const baseProfile = {stats:baseStats, realm:basePlayer.tier.label, realmId:basePlayer.tier.realmId, power:calculateCombatPower(baseStats)};
const respawnMs = respawnSeconds * 1000, protectMs = 2500, regenDelayMs = 5000, regenActiveMs = 3000;
const meditationCombatDelayMs = 5000;
const spiritHealSkill = getSpiritRootSkill('moc');
const spiritHealIntervalMs = spiritHealSkill.effect.interval * 1000;
const spiritHealPvpLockMs = 8000;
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
const walkableByMap = new Map([['lien-vu',lakeCanWalk],['sa-mac',desertCanWalk],[wolfMap,snowCanWalk]]);
const newCombatInputs = new Set(['hit','melee','pve-cast','fsc','sdc','tkc','grc','spirit-heal',
  'moon-sword','heaven-sword','sword-lunge']);

const direction = value => Number.isInteger(value) && Object.hasOwn(directions, value);
const guardianTargetId = value => typeof value === 'string' && (/^[0-9a-f]{8}$/.test(value) || value === 'wolf') ? value : null;

function clean(input, previous) {
  if (!input || typeof input !== 'object') return previous;
  const state = {...previous};
  if (finite(input.x, 0, 20000) && finite(input.y, 0, 20000)) {
    state.x = Math.round(input.x);
    state.y = Math.round(input.y);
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
  state.w = typeof input.w === 'string' && input.w.length <= 64 ? input.w : null;
  return state;
}

export function attachPresence(server, identify, persistence, {movementLimit = true} = {}) {
  // identify(req) -> {accountId, name, stats} | undefined (khách dùng chỉ số cơ bản)
  const wss = new WebSocketServer({noServer:true, maxPayload:1024});
  const players = new Map();          // socket -> {id, name, map, state, budget}
  const healthStore = createPresenceHealth(persistence);
  const spiritHealLocks = new Map();  // shared by sockets authenticated as the same account
  const heavenSwordLocks = new Map();
  const guardianSwordLocks = new Map();
  const swordLungeLocks = new Map();
  const pendingMelee = [];
  let closing;

  server.on('upgrade', async (req, socket, head) => {
    if (closing || new URL(req.url, 'http://x').pathname !== '/ws') return socket.destroy();
    const origin = req.headers.origin;
    if (origin && new URL(origin).host !== req.headers.host) return socket.destroy();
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
      players.set(ws, {id, accountId:profile?.accountId, account:profile?.username ?? profile?.name, name:profile?.name ?? 'Khách ' + id.slice(0, 3),
        appearance:profile?.appearance, skin:profile?.skin, achievement:profile?.achievement, map:null, state:null, stateAt:0, budget:40,
        play:profile?.play, lastReceivedAt:Date.now(), stats, realm, realmId:profile?.realmId ?? baseProfile.realmId, power, health, safeUntil:Date.now() + protectMs, lastHits:new Map(), technique:null,
        spiritRootIds:profile?.spiritRootIds ?? [], spiritHeal:null, spiritHealPending:false,
        learnedSkills:profile?.learnedSkills ?? [], flyingSwords:new Map(), flyingSwordReadyAt:0, trail:[],
        swordDomainReadyAt:0, heavenBladeReadyAt:0, stunUntil:0, guard:createGuardState(), guardReadyAt:0});
      if (profile?.accountId != null) {
        const previous = [...players].find(([old, actor]) => old !== ws && actor.disconnectUntil &&
          actor.accountId === profile.accountId);
        if (previous) {
          const [old, actor] = previous;
          players.delete(old);
          actor.disconnectUntil = undefined;
          actor.play = profile.play;
          actor.achievement = profile.achievement;
          actor.lastReceivedAt = Date.now();
          players.set(ws, actor);
          void healthStore.release(health);
        }
        const current = players.get(ws);
        current.wolfReward ??= profile.wolfReward;
      }
      ws.on('message', async raw => {
        const player = players.get(ws);
        if (!player || --player.budget < 0) return;      // tối đa ~40 tin mỗi giây
        let input;
        try { input = JSON.parse(raw); } catch { return; }
        if (!input || typeof input !== 'object') return;
        if (input.t === 'arena-clock' && player.map === arenaMap && input.m === arenaMap && finite(input.sent, 0, 1e12)) {
          send(ws, {t:'arena-clock', m:arenaMap, sent:input.sent, at:Date.now()});
          return;
        }
        // Giữ mẫu đi kèm lúc nhận đòn. Một gói vị trí mới có thể đến khi đang xác minh phiên.
        const melee = input.t === 'melee' && {
          state:player.state, swing:player.technique, receivedAt:Date.now(), stateAt:player.stateAt,
          at:player.arenaSequence ? player.trail.at(-1)?.at : undefined, map:player.map, arena:Boolean(player.arenaSequence)
        };
        const lungeOrigin = input.t === 'sword-lunge' ? player.state : undefined;
        const bladeOrigin = input.t === 'tkc' ? player.state : undefined;
        if (player.play && input.t!=='s' && input.t!=='map') {
          const valid=await checkPlay(ws,player,'verify');
          if (!valid || players.get(ws)!==player) return;
        }
        const now = Date.now();
        player.lastReceivedAt=now;
        // Vừa hồi sinh: máy chủ đã chuyển người này về Tông Môn. Tin vị trí cũ (tab bị khuất, nối lại mạng) bị bỏ qua
        // và nhắc lại lệnh truyền tống, cho tới khi trình duyệt báo đã ở Tông Môn.
        if (health.respawnTo && (input.t === 'map' || input.t === 's')) {
          if (input.m === health.respawnTo.map) health.respawnTo = null;
          else {
            if (now - (player.respawnSentAt ?? 0) > 1000) sendRespawn(ws, player, now);
            return;
          }
        }
        if ((input.t === 'map' || input.t === 's') && typeof input.m === 'string' && mapPattern.test(input.m) && input.m !== player.map) {
          endGuardianSword(player);
          player.moonSword = null;
          player.heavenSword = null;
          player.swordLunge = null;
          player.bladeLock = null;
          player.domainPose = null;
          if (player.map === wolfMap) { player.wolfBattle = undefined; player.wolfRespawnAt = 0; }
          player.map = input.m;
          player.state = null;
          player.arenaSequence = 0;
          player.trail.length = 0;
          player.groundDash = undefined;
          player.technique = null;
          player.knockdownUntil = 0;
          stopMeditation(player,now);
          player.spiritHeal = null;
        }
        if (input.t === 's' && input.m === player.map) {
          const previous = player.state;
          const arena = player.map === arenaMap && Number.isSafeInteger(input.q) && input.q > 0;
          if (player.arenaSequence && (!arena || input.q <= player.arenaSequence)) return;
          const down = previous && player.knockdownUntil > now;
          player.state = clean(input, previous ?? {});
          if (down) Object.assign(player.state, {x:previous.x, y:previous.y, f:0, da:0, j:undefined, jl:undefined, st:0, mt:undefined});
          if (arena && finite(input.x, 0, 20000) && finite(input.y, 0, 20000)) {
            player.arenaSequence = input.q;
            Object.assign(player.state, arenaPosition(lakeCanWalk, previous, down ? previous : {x:input.x, y:input.y}, lakeSpawn));
          }
          if (movementLimit && !arena && previous && Number.isFinite(previous.x) && Number.isFinite(player.state.x)) {
            const dt = Math.min(1, Math.max(0, now - player.stateAt) / 1000);
            const budget = Math.min(moveBurst, (player.moveBudget ?? moveBurst) + moveRate * dt);
            const dx = player.state.x - previous.x, dy = player.state.y - previous.y, distance = Math.hypot(dx, dy);
            if (distance > budget) {
              // Nhảy xa quá sức: máy chủ chỉ cho đi tới mức tối đa, phần còn lại đuổi dần theo các gói sau.
              player.state.x = Math.round(previous.x + dx * budget / distance);
              player.state.y = Math.round(previous.y + dy * budget / distance);
              player.moveBudget = 0;
            } else player.moveBudget = budget - distance;
          }
          player.stateAt = now;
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
              player.technique = {index:pose[0], resolved:false, previousSwing, comboHits:new Set()};
            }
            player.technique.at = now;
          } else player.technique = null;
          if (health.meditator && (player.state.f || player.state.da || player.state.j || player.state.st ||
              (previous && (player.state.x !== previous.x || player.state.y !== previous.y)))) {
            if (endMeditation(health,now)) void healthStore.flush(health);
          }
          sweepSwordLunge(ws, player, now, !down && input.sl === true);
        }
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
        if (input.t === 'hurt' && !(player.accountId != null && player.map === wolfMap && input.n === 'Tuyết Lang')) hurt(player, input.dmg);
        // Đang choáng vì Kiếm Vực: máy chủ bỏ qua mọi đòn đánh, chiêu và ngồi thiền của người này.
        const startsCombat = newCombatInputs.has(input.t) || (input.t === 'guardian-sword' && input.phase === 'start');
        if (player.stunUntil > now && (startsCombat || input.t === 'fsh' || input.t === 'fsx')) return;
        if (startsCombat && player.bladeLock?.until > now + 40) return;
        if (input.t === 'pve-cast' && input.m === wolfMap && player.map === wolfMap &&
            player.wolfBattle?.cast(input,now)) markWolfCombat(player,now);
        if (input.t === 'spirit-heal' && input.m === player.map) void startSpiritHeal(ws, player, req);
        if (input.t === 'hit' && typeof input.v === 'string' && Number.isInteger(input.i)) {
          if (input.v === 'wolf' && player.map === wolfMap && player.wolfBattle?.strike(input.i, now)) {
            markWolfCombat(player,now);
          } else if (input.v !== 'wolf') strike(ws, player, input.v, input.i);
        }
        if (melee && input.m === player.map && melee.map === player.map) {
          melee.at ??= melee.receivedAt;
          if (melee.arena) pendingMelee.push({ws, player, melee});
          else resolveMelee(ws, player, melee, now);
        }
        if (input.t === 'moon-sword' && input.m === player.map) startMoonSword(ws, player, now);
        if (input.t === 'heaven-sword' && input.m === player.map) startHeavenSword(ws, player, input, now);
        if (input.t === 'sword-lunge' && input.m === player.map) startSwordLunge(player, input, lungeOrigin, now);
        if (input.t === 'guardian-sword' && input.m === player.map) {
          if (input.phase === 'start') startGuardianSword(player, input.target, now);
          if (input.phase === 'target' && player.guardianSword) player.guardianSword.targetId = guardianTargetId(input.target);
        }
        if (input.t === 'fsc' && input.m === player.map) castFlyingSword(ws, player, input, now);
        if (input.t === 'sdc' && input.m === player.map) castSwordDomain(ws, player, input, now);
        if (input.t === 'tkc' && input.m === player.map) castHeavenBlade(ws, player, input, bladeOrigin, now);
        if (input.t === 'grc' && input.m === player.map) castGuard(ws, player, now, input.at);
        if (input.t === 'fsh' && typeof input.v === 'string') flyingSwordHit(ws, player, input, now);
        if (input.t === 'fsx' && typeof input.v === 'string') flyingSwordBlast(ws, player, input, now);
      });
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
        const battle = player?.wolfBattle?.snapshot();
        if (!closing && player?.accountId != null && (battle?.tracking || player.wolfVictory || player.health.deadUntil > Date.now())) {
          player.disconnectUntil = Date.now() + combatDisconnectMs;
          player.cleanClose = code === 1000 || code === 1001;
          return;
        }
        void disconnect(ws,code===1000 || code===1001);
      });
      ws.on('error', () => ws.terminate());
    });
  });

  const send = (ws, data) => ws.readyState === ws.OPEN && ws.send(JSON.stringify(data));
  const inMap = map => [...players].filter(([, other]) => other.map === map);

  function canMeditate(player, now) {
    return !player.health.deadUntil && Number.isFinite(player.state?.x)
      && (now - player.stateAt >= jumpPoseTimeoutMs || !(player.state.f || player.state.da || player.state.j));
  }

  function healLockFor(account) {
    let lock = spiritHealLocks.get(account);
    if (!lock) {
      lock = {cooldownUntil:0, pvpUntil:0};
      spiritHealLocks.set(account, lock);
    }
    return lock;
  }

  function canSpiritHeal(player, now) {
    const lock = spiritHealLocks.get(player.account);
    return Boolean(player.account && player.spiritRootIds.includes(spiritHealSkill.requiredSpiritRoot) && player.learnedSkills.includes(spiritHealSkill.id)
      && !player.health.deadUntil && !player.spiritHealPending && Number.isFinite(player.state?.x)
      && Math.ceil(player.health.hp) < player.stats.maxHp
      && (!lock || (lock.cooldownUntil <= now && lock.pvpUntil <= now)));
  }

  async function startSpiritHeal(ws, player, req) {
    if (!canSpiritHeal(player, Date.now())) return;
    const map = player.map;
    player.spiritHealPending = true;
    let profile;
    try { profile = await identify(req); } catch { return; }
    finally { player.spiritHealPending = false; }

    const now = Date.now();
    if (players.get(ws) !== player || map !== player.map || (profile?.username ?? profile?.name) !== player.account
        || !profile?.spiritRootIds?.includes(spiritHealSkill.requiredSpiritRoot) || !profile?.learnedSkills?.includes(spiritHealSkill.id) || !canSpiritHeal(player, now)) return;
    const {fraction, ticks} = spiritHealSkill.effect;
    player.spiritHeal = {ticks, amount:player.stats.maxHp * fraction, next:now + spiritHealIntervalMs};
    healLockFor(player.account).cooldownUntil = now + spiritHealSkill.cooldown * 1000;
  }

  function cancelSpiritHeal(ws, player) {
    if (!player.spiritHeal) return;
    player.spiritHeal = null;
    send(ws, {t:'spirit-heal-effect', m:player.map, phase:'heal-end'});
  }

  function tickMeditation(health,now) {
    const meditating=health.meditator;
    if (!meditating) return;
    const elapsed=Math.max(0,now-meditating.at)/1000;
    health.hp=Math.min(meditating.player.stats.maxHp,health.hp+elapsed*meditating.player.stats.maxHp*meditationHpFractionPerSecond);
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

  function moveToRespawn(player, now) {
    endGuardianSword(player);
    player.moonSword = null;
    player.heavenSword = null;
    player.swordLunge = null;
    player.bladeLock = null;
    player.domainPose = null;
    stopMeditation(player, now);
    player.spiritHeal = null;
    player.wolfBattle = undefined;
    player.wolfRespawnAt = 0;
    player.map = respawnPoint.map;
    player.state = null;              // hiện lại khi trình duyệt gửi vị trí ở Tông Môn
    player.arenaSequence = 0;
    player.groundDash = undefined;
    player.technique = null;
    player.trail = [];
    player.stunUntil = 0;
    player.knockdownUntil = 0;
  }

  function sendRespawn(ws, player, now) {
    player.respawnSentAt = now;
    send(ws, {t:'respawn', m:respawnPoint.map, x:respawnPoint.x, y:respawnPoint.y});
  }

  function stopMeditation(player,now) {
    if (player.health.meditator?.player === player && endMeditation(player.health,now)) {
      void healthStore.flush(player.health);
    }
  }

  async function checkPlay(ws,player,action) {
    const {hash,tab}=player.play;
    try {
      const {status,view,revision}=await persistence.play(hash,tab,action,player.lastReceivedAt);
      if (status!==200) { ws.close(status===401?4001:4002); return false; }
      if (view) send(ws,{t:'cultivation-state',view,revision});
      return true;
    } catch (error) {
      console.error('Không kiểm tra được phiên vận công',error);
      return false;
    }
  }

  function revokePlay(hash,tab,code) {
    for (const [ws,player] of players) {
      if (player.play?.hash===hash && (!tab || player.play.tab===tab)) {
        void disconnect(ws);
        ws.close(code);
      }
    }
  }

  function disconnect(ws,cleanClose=false) {
    const player=players.get(ws);
    if (!player) return;
    players.delete(ws);
    endGuardianSword(player);
    if (player.health.meditator?.player === player) endMeditation(player.health,Date.now(),false);
    const release=healthStore.release(player.health);
    if (!player.play) return release;
    return Promise.all([release,checkPlay(ws,player,cleanClose?'release':'disconnect')]);
  }

  function markWolfCombat(player, now) {
    endMeditation(player.health,now);
    player.health.lastCombatAt = now;
  }

  function markPvpCombat(ws, player, now) {
    endMeditation(player.health,now);
    player.health.lastCombatAt = now;
    cancelSpiritHeal(ws, player);
    if (player.account) healLockFor(player.account).pvpUntil = now + spiritHealPvpLockMs;
  }

  function tickSpiritHeal(ws, player, now) {
    const heal = player.spiritHeal;
    if (!heal) return;
    if (player.health.deadUntil || spiritHealLocks.get(player.account)?.pvpUntil > now) {
      cancelSpiritHeal(ws, player);
      return;
    }
    while (heal.ticks > 0 && heal.next <= now) {
      const previousHp = player.health.hp;
      player.health.hp = Math.min(player.stats.maxHp, player.health.hp + heal.amount);
      if (player.health.hp > previousHp) send(ws, {t:'spirit-heal-effect', m:player.map, phase:'heal'});
      heal.ticks--;
      heal.next += spiritHealIntervalMs;
    }
    if (!heal.ticks) player.spiritHeal = null;
  }

  /* Đòn đánh do người chơi báo, server kiểm tra lại rồi mới trừ máu (chống sửa code ở máy người chơi). */
  function strike(attackerSocket, attacker, targetId, index) {
    const now = Date.now(), technique = techniques[index];
    const [targetSocket, target] = [...players].find(([, other]) => other.id === targetId) ?? [];
    if (!technique || !target || target === attacker || target.map !== attacker.map || safeMaps.has(attacker.map)) return;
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
    dealDamage(attackerSocket, attacker, targetSocket, target, technique.damageMultiplier, {i:index}, now);
  }

  function arenaImpactReady(player, at, now) {
    if (now < at) return false;
    if (now >= at + arenaImpactGraceMs) return true;
    for (const [, target] of inMap(player.map)) {
      if (target.health !== player.health && target.state && !target.health.deadUntil && target.safeUntil <= at &&
          !(target.trail.at(-1)?.at >= at)) return false;
    }
    return true;
  }

  function resolveMelee(ws, attacker, {state, swing, at, receivedAt, stateAt, arena}, now) {
    const {map} = attacker;
    if (!swing || swing.resolved || !state?.f || safeMaps.has(map) ||
        attacker.health.deadUntil || attacker.knockdownUntil > receivedAt || receivedAt - stateAt > tickMs * 2) return;
    const [index, facing, age] = state.f;
    const technique = techniques[index];
    if (!technique || age < technique.strike || age > technique.strike + .06) return;
    swing.resolved = true;
    swing.hitAt = at;
    const axis = directions[facing], canWalk = walkableByMap.get(map);
    let contacted = false;
    for (const [peer, target] of inMap(map)) {
      if (target.health === attacker.health || !target.state || target.health.deadUntil || target.safeUntil > at ||
          now - (attacker.lastHits.get(target.id + ':' + index) ?? 0) < 250) continue;
      const movement = arena ? arenaTargetAt(target.trail, at, canWalk) : meleeTargetAt(target.trail,at);
      if (!movement) continue;
      const {point, position, origin = position, dodging} = movement;
      if (!inStrikeArea(state, axis, technique, point.x, point.y, 4)) {
        if (dodging && inStrikeArea(state, axis, technique, origin.x, origin.y, 4)) {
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
      dealDamage(ws, attacker, peer, target, technique.damageMultiplier, {i:index,d:facing,down},
        now, arena ? {point, at} : undefined);
    }
    if (!contacted) send(ws, {t:'melee-result', m:map, result:'miss', i:index});
  }

  function dealDamage(attackerSocket, attacker, targetSocket, target, multiplier, detail, now, contact) {
    markPvpCombat(attackerSocket, attacker, now);
    markPvpCombat(targetSocket, target, now);
    const damage = calculateCombatHit(multiplier, attacker.stats, target.stats, detail.i === -1);
    target.health.hp = Math.max(0, target.health.hp - damage);
    target.health.hurtAt = now;
    const ko = target.health.hp === 0;
    if (ko) target.health.deadUntil = now + respawnMs;
    if (detail.down && !ko && !(target.knockdownUntil > now)) {
      target.knockdownUntil = now + detail.down;
      target.stunUntil = Math.max(target.stunUntil, target.knockdownUntil);
      target.technique = null;
      target.groundDash = undefined;
      target.swordLunge = null;
      target.bladeLock = null;
      Object.assign(target.state, {f:0, da:0, j:undefined, jl:undefined, st:0, mt:undefined});
    } else if (detail.down) detail = {...detail, down:undefined};
    for (const [ws] of inMap(attacker.map)) {
      send(ws, {t:'hit', m:attacker.map, a:attacker.id, an:attacker.name, v:target.id, vn:target.name, ...detail,
        x:contact?.point.x ?? target.state?.x, y:contact?.point.y ?? target.state?.y, at:contact?.at,
        dmg:damage, hp:target.health.hp, mh:target.stats.maxHp, ko});
    }
    void healthStore.flush(attacker.health);
    void healthStore.flush(target.health);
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
    player.moonSword = {x,y,at:now,stage:0};
    endMeditation(player.health,now);
    player.health.lastCombatAt = now;
    for (const [peer] of inMap(player.map)) {
      if (peer !== ws) send(peer,{t:'moon-sword',m:player.map,x,y});
    }
  }

  function* areaSkillTargets(player, now) {
    if (safeMaps.has(player.map)) return;
    const wolf = player.wolfBattle?.target();
    if (wolf) yield {...wolf,key:player.wolfBattle,hitWolf:wolf.hit};
    for (const [peer,target] of inMap(player.map)) {
      if (target.health === player.health || target.health.deadUntil || target.safeUntil > now || !target.state) continue;
      yield {key:target.health, x:target.state.x, y:target.state.y, peer, target};
    }
  }

  function startSwordLunge(player, {d,ax,ay}, position, now) {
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
    player.swordLunge = {at:now, direction:d, axis, origin:{x,y}, from:{x,y}, distance:0, hit:new Set()};
    endMeditation(player.health,now);
    player.health.lastCombatAt = now;
  }

  function sweepSwordLunge(ws, player, now, active) {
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
    const maxDistance = phaPhongKiemEffect.distance + phaPhongKiemEffect.passDistance;
    const distance = Math.min(maxDistance,dx*axis.x+dy*axis.y);
    if (distance > cast.distance && Math.abs(dx*axis.y-dy*axis.x) <= 3 && age + tickMs >= phaPhongKiemEffect.windup * 1000) {
      const canWalk = walkableByMap.get(player.map);
      const advance = distance - cast.distance;
      const dx = axis.x*advance, dy = axis.y*advance;
      const to = canWalk ? traceWalk(canWalk,cast.from.x,cast.from.y,dx,dy) : {x:cast.from.x+dx, y:cast.from.y+dy};
      for (const candidate of areaSkillTargets(player,now)) {
        if (cast.hit.has(candidate.key) || !swordLungeHits(cast.from,to,axis,candidate,3)) continue;
        if (canWalk && traceWalk(canWalk,cast.from.x,cast.from.y,candidate.x-cast.from.x,candidate.y-cast.from.y).blocked) continue;
        cast.hit.add(candidate.key);
        if (candidate.hitWolf) { candidate.hitWolf(phaPhongKiemEffect.damageMultiplier); continue; }
        if (guarded(player,candidate.target,`sl:${player.id}:${cast.at}`,now)) continue;
        dealDamage(ws,player,candidate.peer,candidate.target,phaPhongKiemEffect.damageMultiplier,{i:-1,s:'sword-lunge',d:cast.direction},now);
      }
      cast.distance += Math.hypot(to.x-cast.from.x,to.y-cast.from.y);
      cast.from = to;
    }
    if (!active) player.swordLunge = null;
  }

  function tickMoonSword(ws, player, now) {
    const cast = player.moonSword;
    if (!cast) return;
    if (player.health.deadUntil) { player.moonSword = null; return; }
    const done = advanceMoonSword(cast,(now-cast.at)/1000,() => areaSkillTargets(player,now),({peer,target,hitWolf},stage) => {
      if (hitWolf) { hitWolf(stage.damageMultiplier); return; }
      if (guarded(player, target, `ms:${player.id}:${cast.at}`, now)) return;
      dealDamage(ws,player,peer,target,stage.damageMultiplier,{i:-1,s:'moon-sword'},now);
    });
    if (done) player.moonSword = null;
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
    player.heavenSword = {x,y,at:now,profile};
    endMeditation(player.health,now);
    player.health.lastCombatAt = now;
    const seed = heavenSwordSeed(x,y);
    for (const [peer] of inMap(player.map)) {
      if (peer !== ws) send(peer,{t:'heaven-sword',m:player.map,x,y,seed,rank:profile.rank});
    }
  }

  function tickHeavenSword(ws, player, now) {
    const cast = player.heavenSword;
    if (!cast) return;
    if (player.health.deadUntil) { player.heavenSword = null; return; }
    const done = advanceHeavenSword(cast,(now-cast.at)/1000,() => areaSkillTargets(player,now),({peer,target,hitWolf},stage) => {
      if (hitWolf) { hitWolf(stage.damageMultiplier); return; }
      if (guarded(player, target, `hs:${player.id}:${cast.at}`, now)) return;
      dealDamage(ws,player,peer,target,stage.damageMultiplier,{i:-1,s:'heaven-sword'},now);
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
    guardianSwordLocks.set(key,now+guardianSwordSkill.cooldown*1000);
    endMeditation(player.health,now);
    player.health.lastCombatAt = now;
    for (const [peer,other] of inMap(player.map)) {
      if (other!==player) send(peer,{t:'guardian-sword',phase:'start',m:player.map,a:player.id,x,y,d:owner.direction,rank:profile.rank});
    }
  }

  function endGuardianSword(player) {
    if (!player.guardianSword) return;
    player.guardianSword = null;
    for (const [peer,other] of inMap(player.map)) {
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
        const wolf = player.wolfBattle?.target();
        if (wolf) return [{...wolf,hitWolf:wolf.hit}];
      }
      if (!key) return [];
      for (const candidate of areaSkillTargets(player,now)) {
        if ((candidate.hitWolf ? 'wolf' : candidate.target.id) === key) return [{...candidate,key}];
      }
      return [];
    }
    const done = advanceGuardianSword(cast,dt,targets,({peer,target,hitWolf}) => {
      if (hitWolf) { hitWolf(cast.profile.damageMultiplier); return; }
      // Mỗi lượt linh kiếm phóng trúng là một chiêu riêng với Hộ Thể.
      active.hits = (active.hits ?? 0) + 1;
      if (guarded(player, target, `gs:${player.id}:${active.hits}`, now)) return;
      dealDamage(ws,player,peer,target,cast.profile.damageMultiplier,{i:-1,s:'guardian-sword'},now);
    },blade => {
      const {x,y,key:target} = blade.goal;
      for (const [peer,other] of inMap(player.map)) {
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
    if (now < player.flyingSwordReadyAt) return;
    player.flyingSwordReadyAt = now + flyingSwordCooldownMs;
    endMeditation(player.health, now);
    player.health.lastCombatAt = now;
    const direction = Object.hasOwn(directions, input.d) ? input.d : player.state.d;
    const targetId = typeof input.tg === 'string' ? input.tg : null;
    player.flyingSwords.set(c, {at:now, x:player.state.x, y:player.state.y, target:targetId, blades:new Set(), blasted:new Set()});
    for (const key of player.flyingSwords.keys()) if (player.flyingSwords.size > 3) player.flyingSwords.delete(key);
    for (const [other, watcher] of inMap(player.map)) {
      if (other === ws) continue;
      send(other, {t:'fsc', m:player.map, a:player.id, c, x:player.state.x, y:player.state.y, d:direction,
        pvp:input.pvp === true && targetId !== 'wolf', tg:targetId, mine:targetId === watcher.id});
    }
  }

  function flyingSwordVictim(player, input, now) {
    const [targetSocket, target] = [...players].find(([, other]) => other.id === input.v) ?? [];
    if (!target || target === player || target.map !== player.map || safeMaps.has(player.map)) return [];
    if (!player.state || !target.state || player.health.deadUntil > now || target.health.deadUntil > now || target.safeUntil > now) return [];
    return [targetSocket, target];
  }

  function flyingSwordHit(ws, player, input, now) {
    const cast = player.flyingSwords.get(input.c), blade = input.b;
    if (!cast || !Number.isInteger(blade) || blade < 0 || blade >= flyingSwordEffect.blades || cast.blades.has(blade)) return;
    const impactAt = cast.at + flyingSwordTiming.impact(blade) * 1000;
    if (now < impactAt - 150 || now > impactAt + flyingSwordLagMs) return;
    if (input.v === 'wolf') {
      const wolf = player.wolfBattle?.target();
      const point = player.wolfBattle?.targetAt(cast.at + flyingSwordTiming.launch(blade) * 1000);
      if (!wolf || !point || Math.hypot(point.x-cast.x,point.y-cast.y) > flyingSwordEffect.range + flyingSwordReachSlack ||
          Math.hypot(wolf.x-point.x,wolf.y-point.y) > flyingSwordEffect.hitRadius + 14) return;
      cast.blades.add(blade);
      wolf.hit(flyingSwordEffect.bladeMultiplier);
      return;
    }
    const [targetSocket, target] = flyingSwordVictim(player, input, now);
    if (!target) return;
    const point = positionAt(target, cast.at + flyingSwordTiming.launch(blade) * 1000);
    if (!point || Math.hypot(point.x - cast.x, point.y - cast.y) > flyingSwordEffect.range * 1.3 + flyingSwordReachSlack) return;
    if (Math.hypot(target.state.x - point.x, target.state.y - point.y) > flyingSwordEffect.hitRadius + 14) return;
    cast.blades.add(blade);
    if (guarded(player, target, `fs:${player.id}:${input.c}`, now)) return;
    dealDamage(ws, player, targetSocket, target, flyingSwordEffect.bladeMultiplier, {i:-1, s:'fs', b:blade}, now);
  }

  function flyingSwordBlast(ws, player, input, now) {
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
      const wolf = player.wolfBattle?.target();
      if (!wolf || Math.hypot(wolf.x-input.x,wolf.y-input.y) > flyingSwordEffect.explosionRadius + 12) return;
      cast.blasted.add(input.v);
      wolf.hit(flyingSwordEffect.explosionMultiplier);
      return;
    }
    const [targetSocket, target] = flyingSwordVictim(player, input, now);
    if (!target || Math.hypot(target.state.x - input.x, target.state.y - input.y) > flyingSwordEffect.explosionRadius + 12) return;
    cast.blasted.add(input.v);
    if (guarded(player, target, `fs:${player.id}:${input.c}`, now)) return;
    dealDamage(ws, player, targetSocket, target, flyingSwordEffect.explosionMultiplier, {i:-1, s:'fs', b:'x'}, now);
  }

  /* Kiếm Khí Hộ Thể: bật hộ thể 4 giây; kỹ năng đầu tiên trúng thì chặn trọn lần thi triển đó rồi vỡ. */
  function castGuard(ws, player, now, inputAt) {
    if (!player.learnedSkills.includes(swordGuardSkillId) || player.health.deadUntil > now || now < player.guardReadyAt || !player.state) return;
    player.guardReadyAt = now + swordGuardCooldownMs;
    raiseGuard(player.guard, player.arenaSequence ? arenaSampleTime(inputAt, now) : now);
    for (const [other] of inMap(player.map)) if (other !== ws) send(other, {t:'grd', m:player.map, a:player.id, on:true});
  }

  // Nhát kỹ năng castKey của attacker trúng victim: đã bị hộ thể đỡ thì không trừ máu, không gắn trạng thái.
  function guarded(attacker, victim, castKey, now) {
    const {blocked, broke} = guardAgainst(victim.guard, castKey, now);
    if (broke) {
      for (const [ws] of inMap(victim.map)) {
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
    if (!player.learnedSkills.includes(swordDomainSkillId) || player.health.deadUntil > now || now < player.swordDomainReadyAt) return;
    const {x,y,d=2} = player.state;
    player.swordDomainReadyAt = now + swordDomainCooldownMs;
    player.domainPose = {direction:d, at:now};
    endMeditation(player.health, now);
    player.health.lastCombatAt = now;
    domains.push({ws, player, map:player.map, c, at:now, x, y, pulsed:0, struck:new Set(), exploded:false});
    for (const [other] of inMap(player.map)) {
      if (other === ws) continue;
      send(other, {t:'sdc', m:player.map, a:player.id, c, x, y, d, px:x, py:y,pvp:input.pvp === true});
    }
  }

  function domainVictims(domain, now) {
    if (safeMaps.has(domain.map)) return [];
    return [...players].filter(([socket, other]) => socket !== domain.ws && other.map === domain.map && other.state &&
      other.health.deadUntil <= now && other.safeUntil <= now &&
      swordDomainContains(domain,other.state));
  }

  function tickSwordDomains(now) {
    for (let index = domains.length - 1; index >= 0; index--) {
      const domain = domains[index];
      const elapsed = (now - domain.at) / 1000;
      const alive = players.has(domain.ws) && domain.player.map === domain.map;
      while (domain.pulsed < swordDomainTiming.pulses && elapsed >= swordDomainTiming.pulseAt(domain.pulsed)) {
        const pulse = domain.pulsed++;
        if (!alive) continue;
        const wolf = domain.player.wolfBattle?.domain();
        if (wolf && swordDomainContains(domain,wolf)) {
          wolf.hit(swordDomainEffect.pulseMultiplier,!domain.wolfStruck);
          domain.wolfStruck = true;
        }
        for (const [socket, victim] of domainVictims(domain, now)) {
          if (guarded(domain.player, victim, `kv:${domain.player.id}:${domain.c}`, now)) continue;
          const first = !domain.struck.has(victim.id);
          domain.struck.add(victim.id);
          const pulseAt = domain.at + swordDomainTiming.pulseAt(pulse)*1000;
          const dash = first && meleeTargetAt(victim.trail,pulseAt)?.position.dash;
          const dodged = first && dodgesDomainControl(dash,pulseAt);
          const {stunMs, slowMs, fraction} = swordDomainPvpControl;
          const down = first && !dodged && !(victim.knockdownUntil > now) ? stunMs : undefined;
          dealDamage(domain.ws, domain.player, socket, victim, swordDomainEffect.pulseMultiplier,
            {i:-1, s:'kv', b:pulse, down, d:directionFromVector(victim.state.x-domain.x,victim.state.y-domain.y)}, now);
          if (!first || victim.health.deadUntil > now) continue;
          if (dodged) send(socket, {t:'status', m:domain.map, dodged:true});
          else {
            victim.stunUntil = Math.max(victim.stunUntil, now + stunMs);
            send(socket, {t:'status', m:domain.map, stun:stunMs, slow:slowMs, fraction, down:Boolean(down)});
          }
        }
      }
      if (!domain.exploded && elapsed >= swordDomainTiming.explosion) {
        domain.exploded = true;
        const wolf = alive && domain.player.wolfBattle?.domain();
        if (wolf && swordDomainContains(domain,wolf)) wolf.hit(swordDomainEffect.explosionMultiplier,!domain.wolfStruck);
        if (alive) for (const [socket, victim] of domainVictims(domain, now)) {
          if (guarded(domain.player, victim, `kv:${domain.player.id}:${domain.c}`, now)) continue;
          dealDamage(domain.ws, domain.player, socket, victim, swordDomainEffect.explosionMultiplier, {i:-1, s:'kv', b:'x'}, now);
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
    if (!player.learnedSkills.includes(heavenBladeSkillId) || player.health.deadUntil > now || now < player.heavenBladeReadyAt) return;
    if (!finite(input.ax, -1000, 1000) || !finite(input.ay, -1000, 1000)) return;
    const length = Math.hypot(input.ax, input.ay);
    if (length < 500) return;
    const aim = {x:input.ax / length, y:input.ay / length};
    player.heavenBladeReadyAt = now + heavenBladeCooldownMs;
    endMeditation(player.health, now);
    player.health.lastCombatAt = now;
    const {x,y} = origin;
    const arena = player.map === arenaMap && Boolean(player.arenaSequence);
    const at = now + (arena ? arenaCastLeadMs : 0);
    const blade = {ws, player, map:player.map, c, at, arena, x, y, aim,pvp:arena || input.pvp === true && !safeMaps.has(player.map)};
    heavenBlades.push(blade);
    if (blade.pvp) player.bladeLock = {cast:blade, until:at + heavenBladeLockEnd(blade)*1000};
    for (const [other] of inMap(player.map)) {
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
      if (!players.has(blade.ws) || blade.player.map !== blade.map || blade.player.health.deadUntil > now || safeMaps.has(blade.map)) continue;
      const wolf = blade.player.wolfBattle?.target();
      const wolfMultiplier = wolf && heavenBladeMultiplier(blade, blade.aim, wolf, 6);
      if (wolfMultiplier) wolf.hit(wolfMultiplier);
      let result = 'miss';
      for (const [socket, victim] of players) {
        if (socket === blade.ws || victim.health === blade.player.health || victim.map !== blade.map ||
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
        dealDamage(blade.ws, blade.player, socket, victim, multiplier,
          {i:-1, s:'tk', d:blade.arena ? directionFromVector(blade.aim.x,blade.aim.y) : undefined}, now,
          blade.arena ? {point:motion.point, at:impactAt} : undefined);
      }
      if (blade.pvp) {
        blade.result = result;
        if (blade.player.bladeLock?.cast === blade) blade.player.bladeLock.until = blade.at+heavenBladeLockEnd(blade)*1000;
        for (const [socket] of inMap(blade.map)) send(socket, {t:'tkc-result', m:blade.map, a:blade.player.id, c:blade.c, result,
          at:blade.arena ? impactAt : undefined});
      }
    }
  }

  /* Quái đánh trúng mình: người chơi chỉ tự trừ máu của chính mình nên không cần kiểm tra thêm. */
  function hurt(player, damage) {
    const now = Date.now();
    if (!Number.isInteger(damage) || damage < 1 || damage > 1e6 || player.health.deadUntil > now || !player.state) return false;
    endMeditation(player.health,now);
    player.health.lastCombatAt = now;
    player.health.hp = Math.max(0, player.health.hp - damage);
    player.health.hurtAt = now;
    if (player.health.hp === 0) player.health.deadUntil = now + respawnMs;
    void healthStore.flush(player.health);
    return true;
  }

  // Bản lưu mới của tài khoản (thay đồ, cường hoá...): áp chỉ số mới, máu tăng/giảm theo phần máu tối đa thay đổi.
  function updateStats(account, {stats, realm, realmId, power, spiritRootIds, learnedSkills, preserveCurrentHp}) {
    const updated = new Set();
    for (const player of players.values()) {
      if (player.account !== account) continue;
      player.realm = realm;
      if (realmId) player.realmId = realmId;
      player.power = power;
      if (spiritRootIds) player.spiritRootIds = spiritRootIds;
      if (learnedSkills) player.learnedSkills = learnedSkills;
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

  let budgetClock = 0;
  const timer = setInterval(() => {
    if ((budgetClock += tickMs) >= 1000) {
      budgetClock = 0;
      for (const player of players.values()) player.budget = 40;
    }
    const now = Date.now();
    // Wait one sample for movement to bracket the strike, then resolve at its original time.
    for (const entry of pendingMelee.splice(0)) {
      const {ws, player, melee} = entry;
      if (!players.has(ws) || player.map !== melee.map) continue;
      if (!arenaImpactReady(player, melee.at, now)) pendingMelee.push(entry);
      else resolveMelee(ws, player, melee, now);
    }
    tickSwordDomains(now);
    tickHeavenBlades(now);
    for (const [account, lock] of spiritHealLocks) {
      if (lock.cooldownUntil <= now && lock.pvpUntil <= now) spiritHealLocks.delete(account);
    }
    for (const [account, time] of heavenSwordLocks) {
      if (time <= now) heavenSwordLocks.delete(account);
    }
    for (const [account, time] of guardianSwordLocks) {
      if (time <= now) guardianSwordLocks.delete(account);
    }
    for (const [account, time] of swordLungeLocks) {
      if (time <= now) swordLungeLocks.delete(account);
    }
    const updated=new Set();
    for (const [ws, player] of players) {
      if (player.disconnectUntil <= now) {
        void disconnect(ws, player.cleanClose);
        continue;
      }
      if (player.accountId != null && player.map === wolfMap && player.state?.x !== undefined && player.state.y !== undefined) {
        if (!player.wolfBattle && !player.wolfVictory) player.wolfBattle = createWolfBattle(player, {
          hurt(damage) {
            if (player.safeUntil > Date.now() || !hurt(player,damage)) return false;
            player.wolfHurtAt = player.health.hurtAt;
            return true;
          },
          defeated() { player.wolfVictory = randomBytes(16).toString('hex'); player.wolfRespawnAt = 0; }
        });
        player.wolfBattle?.tick(tickMs/1000,now);
      }
      // Thưởng đã ghi xong thì bắt đầu đếm; hết giờ thì dựng trận mới ngay tại bãi sói.
      if (player.wolfBattle && !player.wolfVictory && !player.wolfAwardPending && player.wolfBattle.snapshot().outcome === 'won') {
        player.wolfRespawnAt ||= now + wolfRespawnMs;
        if (now >= player.wolfRespawnAt) { player.wolfBattle = undefined; player.wolfRespawnAt = 0; }
      }
      if (player.wolfVictory && !player.wolfAwardPending &&
          player.accountId != null && persistence?.awardWolf && now >= (player.wolfAwardRetryAt ?? 0)) {
        player.wolfAwardRetryAt = now + 1000;
        const encounter = player.wolfVictory;
        player.wolfAwardPending = Promise.resolve().then(() => persistence.awardWolf(player.accountId,encounter))
          .then(receipt => {
            if (!receipt) return;
            player.wolfReward = receipt;
            if (player.wolfVictory === encounter) player.wolfVictory = undefined;
          })
          .catch(error => console.error('Không lưu được thưởng Tuyết Lang',error))
          .finally(() => { player.wolfAwardPending = undefined; });
      }
      tickMoonSword(ws, player, now);
      tickHeavenSword(ws, player, now);
      tickGuardianSword(ws, player, now);
      tickSpiritHeal(ws, player, now);
      const {health}=player;
      if (updated.has(health)) continue;
      updated.add(health);
      if (health.deadUntil && health.deadUntil<=now) {
        health.deadUntil=0;
        health.hp=player.stats.maxHp;
        // Hồi sinh ở Tông Môn do máy chủ quyết định: rời map đang đứng ngay lúc này, người khác thấy biến mất,
        // không phụ thuộc trình duyệt của người đó có đang chạy game hay không.
        health.respawnTo = {...respawnPoint};
        let accountId;
        for (const [socket, connection] of players) {
          if (connection.health!==health) continue;
          accountId ??= connection.accountId;
          connection.safeUntil=now+protectMs;
          moveToRespawn(connection, now);
          sendRespawn(socket, connection, now);
        }
        // Ghi vị trí mới xuống kho: tải lại game (hoặc tab bị khuất) không đưa họ về nơi vừa gục.
        if (accountId!=null && persistence?.saveLocation) {
          void Promise.resolve().then(()=>persistence.saveLocation(accountId,respawnPoint))
            .catch(error=>console.error('Không lưu được vị trí hồi sinh',error));
        }
        void healthStore.flush(health);
      } else if (health.meditator) {
        tickMeditation(health,now);
      } else if (!health.deadUntil && health.hp<player.stats.maxHp && now-health.hurtAt>regenDelayMs && now-player.stateAt<regenActiveMs) {
        health.hp=Math.min(player.stats.maxHp,health.hp+player.stats.maxHp*.03*tickMs/1000);
      }
    }
    healthStore.tick(now);
    const byMap = new Map();
    for (const player of players.values()) {
      if (!player.map || !player.state || player.state.x === undefined) continue;
      if (!byMap.has(player.map)) byMap.set(player.map, []);
      const {f, da, j, jl, mt, ...state} = player.state;
      const age = now - (player.arenaSequence ? player.trail.at(-1)?.at ?? player.stateAt : player.stateAt);
      const fightAge = f ? f[2] + age / 1000 : 0;
      const dashAge = da ? da[1] + age / 1000 : 0;
      const guardRemaining = player.guard.until - now;
      const lungeAge = player.swordLunge ? now - player.swordLunge.at : swordLungeSampleWindowMs;
      if (lungeAge >= swordLungeSampleWindowMs) player.swordLunge = null;
      const domainPose = player.domainPose;
      const domainAge = domainPose ? (now - domainPose.at) / 1000 : swordDomainTiming.busy;
      if (domainAge >= swordDomainTiming.busy) player.domainPose = null;
      byMap.get(player.map).push({id:player.id, n:player.name, appearance:player.appearance, skin:player.skin,
        r:player.realm, cp:player.power, h:Math.ceil(player.health.hp), mh:player.stats.maxHp,
        ko:player.health.deadUntil > now ? 1 : 0, ...state, achievement:player.achievement ?? undefined,
        f:f && fightAge < techniques[f[0]]?.end ? [f[0],f[1],fightAge] : 0,
        da:da && dashAge < dashDodgeSeconds ? [da[0],dashAge] : 0,
        meditating:player.health.meditator?.player === player,
        mt:player.health.deadUntil <= now && player.stunUntil <= now &&
          player.health.meditator?.player !== player ? mt : undefined,
        gd:guardRemaining > 0 ? 1 : undefined, gr:guardRemaining > 0 ? guardRemaining : undefined,
        sn:player.stunUntil > now ? 1 : undefined,
        sl:lungeAge < swordLungeDurationMs && player.stunUntil <= now && !player.health.deadUntil
          ? [player.swordLunge.direction,lungeAge/1000,player.swordLunge.axis.x,player.swordLunge.axis.y] : undefined,
        sd:domainAge < swordDomainTiming.busy && player.stunUntil <= now && !player.health.deadUntil
          ? [domainPose.direction,domainAge] : undefined,
        j:age < jumpPoseTimeoutMs ? j : undefined,
        jl:jl ? Math.max(0, jl - age / 1000) : undefined});
    }
    for (const [ws, player] of players) {
      if (ws.readyState !== ws.OPEN || !player.map) continue;
      const others = (byMap.get(player.map) ?? []).filter(other => other.id !== player.id);
      ws.send(JSON.stringify({t:'w', m:player.map, at:now, p:others,
        wolf:player.map === wolfMap && player.wolfBattle ? {...player.wolfBattle.snapshot(),
          ...(player.wolfRespawnAt > now && {respawnMs:player.wolfRespawnAt - now})} : undefined,
        wolfReward:player.wolfReward,
        me:{id:player.id, achievement:player.achievement ?? undefined, wolfHurtAt:player.wolfHurtAt,
          motion:player.arenaSequence ? [player.arenaSequence, player.state.x, player.state.y] : undefined,
          h:Math.ceil(player.health.hp), mh:player.stats.maxHp, ko:player.health.deadUntil > now ? 1 : 0, safe:player.safeUntil > now ? 1 : 0,
          spiritHeal:canSpiritHeal(player, now), meditating:player.health.meditator?.player === player,
          guard:player.guard.until > now ? 1 : 0}}));
    }
  }, tickMs);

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
    for (const ws of players.keys()) send(ws, {t:'forge-news', username, item});
  }

  function close() {
    if (!closing) {
      clearInterval(timer);
      clearInterval(heartbeat);
      const writes=[];
      for (const ws of players.keys()) {
        writes.push(players.get(ws)?.wolfAwardPending, disconnect(ws));
        ws.terminate();
      }
      wss.close();
      writes.push(healthStore.flushAll());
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
  function pendingRespawn(accountId) {
    for (const player of players.values()) {
      if (player.accountId!=null && String(player.accountId)===String(accountId) && player.health.respawnTo) return {...player.health.respawnTo};
    }
  }
  return {updateStats, updateCharacter, updateAchievement, announceForge, revokePlay, pendingRespawn, livePosition, close};
}
