import {randomBytes} from 'node:crypto';
import {WebSocketServer} from 'ws';
import {techniques} from '../src/skills/sword-combo.js';
import {directions} from '../src/characters/directions.js';
import {dashDodgeSeconds, dashLanding, inStrikeArea, meditationHpFractionPerSecond, respawnSeconds, safeMaps} from '../src/net/pvp-rules.js';
import {calculateCombatPower, calculateHitDamage} from '../src/skills/combat-stats.js';
import {getSpiritRootSkill} from '../src/skills/spirit-root-skills.js';
import {restorePlayer} from '../src/characters/player-save.js';
import {createPresenceHealth} from './presence-health.mjs';

/* Máy chủ "thấy nhau": mỗi người gửi vị trí/động tác, server gom theo map và phát lại 15 lần/giây.
   Chỉ một máy Fly chạy (fly scale count 1) nên mọi người cùng chung một phòng trong bộ nhớ. */
const tickMs = 66;
const jumpPoseTimeoutMs = 3 * tickMs;
const basePlayer = restorePlayer(null).player;
const baseStats = basePlayer.stats;
const baseProfile = {stats:baseStats, realm:basePlayer.tier.label, power:calculateCombatPower(baseStats)};
const respawnMs = respawnSeconds * 1000, protectMs = 2500, regenDelayMs = 5000;
const meditationCombatDelayMs = 5000;
const spiritHealSkill = getSpiritRootSkill('moc');
const spiritHealIntervalMs = spiritHealSkill.effect.interval * 1000;
const spiritHealPvpLockMs = 8000;
const mapPattern = /^[a-z][a-z-]{1,23}$/;
const finite = (value, min, max) => typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;

const direction = value => Number.isInteger(value) && Object.hasOwn(directions, value);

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
  state.w = typeof input.w === 'string' && input.w.length <= 64 ? input.w : null;
  return state;
}

export function attachPresence(server, identify, persistence) {
  // identify(req) -> {accountId, name, stats} | undefined (khách dùng chỉ số cơ bản)
  const wss = new WebSocketServer({noServer:true, maxPayload:1024});
  const players = new Map();          // socket -> {id, name, map, state, budget}
  const healthStore = createPresenceHealth(persistence);
  const spiritHealLocks = new Map();  // shared by sockets authenticated as the same account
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
      players.set(ws, {id, account:profile?.username ?? profile?.name, name:profile?.name ?? 'Khách ' + id.slice(0, 3),
        appearance:profile?.appearance, skin:profile?.skin, map:null, state:null, stateAt:0, budget:40,
        stats, realm, power, health, safeUntil:Date.now() + protectMs, lastHits:new Map(), technique:null,
        spiritRootIds:profile?.spiritRootIds ?? [], spiritHeal:null, spiritHealPending:false});
      ws.on('message', raw => {
        const player = players.get(ws);
        if (!player || --player.budget < 0) return;      // tối đa ~40 tin mỗi giây
        let input;
        try { input = JSON.parse(raw); } catch { return; }
        if (!input || typeof input !== 'object') return;
        const now = Date.now();
        if ((input.t === 'map' || input.t === 's') && typeof input.m === 'string' && mapPattern.test(input.m) && input.m !== player.map) {
          player.map = input.m;
          player.state = null;
          stopMeditation(player,now);
          player.spiritHeal = null;
        }
        if (input.t === 's' && input.m === player.map) {
          const previous = player.state;
          player.state = clean(input, previous ?? {});
          player.stateAt = now;
          if (player.state.f) player.technique = {index:player.state.f[0], at:now};
          if (health.meditator && (player.state.f || player.state.da || player.state.j || player.state.st ||
              (previous && (player.state.x !== previous.x || player.state.y !== previous.y)))) {
            if (endMeditation(health,now)) void healthStore.flush(health);
          }
        }
        if (input.t === 'meditate') {
          let wait = 0;
          if (player.map && input.m === player.map) {
            if (input.active === false) stopMeditation(player,now);
            if (input.active === true && !health.meditator) {
              wait = Math.max(0,health.lastCombatAt + meditationCombatDelayMs - now);
              if (!wait && canMeditate(player,now)) health.meditator={player,at:now};
            }
          }
          const request = Number.isSafeInteger(input.request) && input.request >= 0 ? input.request : undefined;
          send(ws, {t:'meditation-state', m:player.map, active:health.meditator?.player === player, request,
            reason:wait ? 'combat' : undefined, wait:wait || undefined});
        }
        if (input.t === 'hurt') hurt(player, input.dmg);
        if (input.t === 'spirit-heal' && input.m === player.map) void startSpiritHeal(ws, player, req);
        if (input.t === 'hit' && typeof input.v === 'string' && Number.isInteger(input.i)) strike(ws, player, input.v, input.i);
      });
      ws.on('close', () => { void disconnect(ws); });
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
    return Boolean(player.account && player.spiritRootIds.includes(spiritHealSkill.requiredSpiritRoot)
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
        || !profile?.spiritRootIds?.includes(spiritHealSkill.requiredSpiritRoot) || !canSpiritHeal(player, now)) return;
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

  function endMeditation(health,now) {
    if (!health.meditator) return false;
    tickMeditation(health,now);
    health.meditator=null;
    return true;
  }

  function stopMeditation(player,now) {
    if (player.health.meditator?.player === player && endMeditation(player.health,now)) {
      void healthStore.flush(player.health);
    }
  }

  function disconnect(ws) {
    const player=players.get(ws);
    if (!player) return;
    players.delete(ws);
    if (player.health.meditator?.player === player) endMeditation(player.health,Date.now());
    return healthStore.release(player.health);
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
    if (!attacker.technique || attacker.technique.index !== index || now - attacker.technique.at > 600) return;
    const key = targetId + ':' + index;
    if (now - (attacker.lastHits.get(key) ?? 0) < 250) return;
    const distance = Math.hypot(target.state.x - attacker.state.x, target.state.y - attacker.state.y);
    if (distance > technique.reach * 1.4 + 24) return;
    attacker.lastHits.set(key, now);
    // Đang lướt: chỉ né được khi cú lướt đưa người đó ra khỏi vùng chém. Lướt vào trong tầm thì vẫn trúng.
    const dashAge = target.state.da ? target.state.da[1] + (now - target.stateAt) / 1000 : Infinity;
    let dodging = false;
    if (dashAge < dashDodgeSeconds + .05 && attacker.state.f) {
      const landing = dashLanding(target.state.x, target.state.y, directions[target.state.da[0]], dashAge);
      dodging = !inStrikeArea(attacker.state, directions[attacker.state.f[1]], technique, landing.x, landing.y, 8);
    }
    if (dodging) return;                          // đang lướt: đòn trượt, không báo gì
    markPvpCombat(attackerSocket, attacker, now);
    markPvpCombat(targetSocket, target, now);
    const damage = calculateHitDamage(technique.damageMultiplier, attacker.stats.attack, target.stats.defense);
    target.health.hp = Math.max(0, target.health.hp - damage);
    target.health.hurtAt = now;
    const ko = target.health.hp === 0;
    if (ko) target.health.deadUntil = now + respawnMs;
    for (const [ws] of inMap(attacker.map)) {
      send(ws, {t:'hit', m:attacker.map, a:attacker.id, an:attacker.name, v:target.id, vn:target.name, i:index,
        dmg:damage, hp:target.health.hp, mh:target.stats.maxHp, ko});
    }
    void healthStore.flush(attacker.health);
    void healthStore.flush(target.health);
  }

  /* Quái đánh trúng mình: người chơi chỉ tự trừ máu của chính mình nên không cần kiểm tra thêm. */
  function hurt(player, damage) {
    const now = Date.now();
    if (!Number.isInteger(damage) || damage < 1 || damage > 1e6 || player.health.deadUntil > now || !player.state) return;
    endMeditation(player.health,now);
    player.health.lastCombatAt = now;
    player.health.hp = Math.max(0, player.health.hp - damage);
    player.health.hurtAt = now;
    if (player.health.hp === 0) player.health.deadUntil = now + respawnMs;
    void healthStore.flush(player.health);
  }

  // Bản lưu mới của tài khoản (thay đồ, cường hoá...): áp chỉ số mới, máu tăng/giảm theo phần máu tối đa thay đổi.
  function updateStats(account, {stats, realm, power, spiritRootIds}) {
    const updated = new Set();
    for (const player of players.values()) {
      if (player.account !== account) continue;
      player.realm = realm;
      player.power = power;
      if (spiritRootIds) player.spiritRootIds = spiritRootIds;
      const gained = stats.maxHp - player.stats.maxHp;
      player.stats = stats;
      if (!updated.has(player.health)) {
        updated.add(player.health);
        if (!player.health.deadUntil) player.health.hp = Math.max(1, Math.min(stats.maxHp, player.health.hp + Math.max(0, gained)));
        void healthStore.flush(player.health);
      }
    }
  }

  function updateCharacter(account, {name, appearance, skin}) {
    for (const player of players.values()) {
      if (player.account === account) Object.assign(player, {name, appearance, skin});
    }
  }

  let budgetClock = 0;
  const timer = setInterval(() => {
    if ((budgetClock += tickMs) >= 1000) {
      budgetClock = 0;
      for (const player of players.values()) player.budget = 40;
    }
    const now = Date.now();
    for (const [account, lock] of spiritHealLocks) {
      if (lock.cooldownUntil <= now && lock.pvpUntil <= now) spiritHealLocks.delete(account);
    }
    const updated=new Set();
    for (const [ws, player] of players) {
      tickSpiritHeal(ws, player, now);
      const {health}=player;
      if (updated.has(health)) continue;
      updated.add(health);
      if (health.deadUntil && health.deadUntil<=now) {
        health.deadUntil=0;
        health.hp=player.stats.maxHp;
        for (const connection of players.values()) {
          if (connection.health===health) connection.safeUntil=now+protectMs;
        }
        void healthStore.flush(health);
      } else if (health.meditator) {
        tickMeditation(health,now);
      } else if (!health.deadUntil && health.hp<player.stats.maxHp && now-health.hurtAt>regenDelayMs) {
        health.hp=Math.min(player.stats.maxHp,health.hp+player.stats.maxHp*.03*tickMs/1000);
      }
    }
    healthStore.tick(now);
    const byMap = new Map();
    for (const player of players.values()) {
      if (!player.map || !player.state || player.state.x === undefined) continue;
      if (!byMap.has(player.map)) byMap.set(player.map, []);
      const {j, jl, ...state} = player.state;
      const age = now - player.stateAt;
      byMap.get(player.map).push({id:player.id, n:player.name, appearance:player.appearance, skin:player.skin,
        r:player.realm, cp:player.power, h:Math.ceil(player.health.hp), mh:player.stats.maxHp,
        ko:player.health.deadUntil > now ? 1 : 0, ...state, meditating:player.health.meditator?.player === player,
        j:age < jumpPoseTimeoutMs ? j : undefined,
        jl:jl ? Math.max(0, jl - age / 1000) : undefined});
    }
    for (const [ws, player] of players) {
      if (ws.readyState !== ws.OPEN || !player.map) continue;
      const others = (byMap.get(player.map) ?? []).filter(other => other.id !== player.id);
      ws.send(JSON.stringify({t:'w', m:player.map, p:others,
        me:{h:Math.ceil(player.health.hp), mh:player.stats.maxHp, ko:player.health.deadUntil > now ? 1 : 0, safe:player.safeUntil > now ? 1 : 0,
          spiritHeal:canSpiritHeal(player, now), meditating:player.health.meditator?.player === player}}));
    }
  }, tickMs);

  function announceForge(username, item) {
    for (const ws of players.keys()) send(ws, {t:'forge-news', username, item});
  }

  function close() {
    if (!closing) {
      clearInterval(timer);
      const writes=[];
      for (const ws of players.keys()) {
        writes.push(disconnect(ws));
        ws.terminate();
      }
      wss.close();
      writes.push(healthStore.flushAll());
      closing=Promise.all(writes);
    }
    return closing;
  }
  return {updateStats, updateCharacter, announceForge, close};
}
