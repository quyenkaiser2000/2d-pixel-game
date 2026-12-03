import {randomBytes} from 'node:crypto';
import {WebSocketServer} from 'ws';
import {techniques} from '../src/skills/sword-combo.js';
import {directions} from '../src/characters/directions.js';
import {dashDodgeSeconds, dashLanding, inStrikeArea, respawnSeconds, safeMaps} from '../src/net/pvp-rules.js';
import {calculateCombatPower, calculateHitDamage} from '../src/skills/combat-stats.js';
import {getSpiritRootSkill} from '../src/skills/spirit-root-skills.js';
import {restorePlayer} from '../src/characters/player-save.js';

/* Máy chủ "thấy nhau": mỗi người gửi vị trí/động tác, server gom theo map và phát lại 15 lần/giây.
   Chỉ một máy Fly chạy (fly scale count 1) nên mọi người cùng chung một phòng trong bộ nhớ. */
const tickMs = 66;
const jumpPoseTimeoutMs = 3 * tickMs;
const basePlayer = restorePlayer(null).player;
const baseStats = basePlayer.stats;
const baseProfile = {stats:baseStats, realm:basePlayer.tier.label, power:calculateCombatPower(baseStats)};
const respawnMs = respawnSeconds * 1000, protectMs = 2500, regenDelayMs = 5000;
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

export function attachPresence(server, identify) {
  // identify(req) -> {name, stats} | undefined (khách dùng chỉ số cơ bản)
  const wss = new WebSocketServer({noServer:true, maxPayload:1024});
  const players = new Map();          // socket -> {id, name, map, state, budget}
  const spiritHealLocks = new Map();  // shared by sockets authenticated as the same account

  server.on('upgrade', async (req, socket, head) => {
    if (new URL(req.url, 'http://x').pathname !== '/ws') return socket.destroy();
    const origin = req.headers.origin;
    if (origin && new URL(origin).host !== req.headers.host) return socket.destroy();
    let profile;
    try { profile = await identify(req); } catch { profile = undefined; }
    wss.handleUpgrade(req, socket, head, ws => {
      const id = randomBytes(4).toString('hex');
      const stats = profile?.stats ?? baseStats;
      const realm = profile?.realm ?? baseProfile.realm, power = profile?.power ?? baseProfile.power;
      players.set(ws, {id, account:profile?.name, name:profile?.name ?? 'Khách ' + id.slice(0, 3), map:null, state:null, stateAt:0, budget:40,
        stats, realm, power, hp:stats.maxHp, deadUntil:0, safeUntil:Date.now() + protectMs, hurtAt:0, lastHits:new Map(), technique:null,
        spiritRootIds:profile?.spiritRootIds ?? [], spiritHeal:null, spiritHealPending:false});
      ws.on('message', raw => {
        const player = players.get(ws);
        if (!player || --player.budget < 0) return;      // tối đa ~40 tin mỗi giây
        let input;
        try { input = JSON.parse(raw); } catch { return; }
        if ((input.t === 'map' || input.t === 's') && typeof input.m === 'string' && mapPattern.test(input.m) && input.m !== player.map) {
          player.map = input.m;
          player.state = null;
          player.spiritHeal = null;
        }
        if (input.t === 's' && input.m === player.map) {
          player.state = clean(input, player.state ?? {});
          player.stateAt = Date.now();
          if (player.state.f) player.technique = {index:player.state.f[0], at:Date.now()};
        }
        if (input.t === 'hurt') hurt(player, input.dmg);
        if (input.t === 'spirit-heal' && input.m === player.map) void startSpiritHeal(ws, player, req);
        if (input.t === 'hit' && typeof input.v === 'string' && Number.isInteger(input.i)) strike(ws, player, input.v, input.i);
      });
      ws.on('close', () => players.delete(ws));
      ws.on('error', () => ws.terminate());
    });
  });

  const send = (ws, data) => ws.readyState === ws.OPEN && ws.send(JSON.stringify(data));
  const inMap = map => [...players].filter(([, other]) => other.map === map);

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
      && !player.deadUntil && !player.spiritHealPending && Number.isFinite(player.state?.x)
      && Math.ceil(player.hp) < player.stats.maxHp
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
    if (players.get(ws) !== player || map !== player.map || profile?.name !== player.account
        || !profile.spiritRootIds?.includes(spiritHealSkill.requiredSpiritRoot) || !canSpiritHeal(player, now)) return;
    const {fraction, ticks} = spiritHealSkill.effect;
    player.spiritHeal = {ticks, amount:player.stats.maxHp * fraction, next:now + spiritHealIntervalMs};
    healLockFor(player.account).cooldownUntil = now + spiritHealSkill.cooldown * 1000;
  }

  function cancelSpiritHeal(ws, player) {
    if (!player.spiritHeal) return;
    player.spiritHeal = null;
    send(ws, {t:'spirit-heal-effect', m:player.map, phase:'heal-end'});
  }

  function markPvpCombat(ws, player, now) {
    cancelSpiritHeal(ws, player);
    if (player.account) healLockFor(player.account).pvpUntil = now + spiritHealPvpLockMs;
  }

  function tickSpiritHeal(ws, player, now) {
    const heal = player.spiritHeal;
    if (!heal) return;
    if (player.deadUntil || spiritHealLocks.get(player.account)?.pvpUntil > now) {
      cancelSpiritHeal(ws, player);
      return;
    }
    while (heal.ticks > 0 && heal.next <= now) {
      const previousHp = player.hp;
      player.hp = Math.min(player.stats.maxHp, player.hp + heal.amount);
      if (player.hp > previousHp) send(ws, {t:'spirit-heal-effect', m:player.map, phase:'heal'});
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
    if (!attacker.state || !target.state || attacker.deadUntil > now || target.deadUntil > now || target.safeUntil > now) return;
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
    target.hp = Math.max(0, target.hp - damage);
    target.hurtAt = now;
    const ko = target.hp === 0;
    if (ko) target.deadUntil = now + respawnMs;
    for (const [ws] of inMap(attacker.map)) {
      send(ws, {t:'hit', m:attacker.map, a:attacker.id, an:attacker.name, v:target.id, vn:target.name, i:index,
        dmg:damage, hp:target.hp, mh:target.stats.maxHp, ko});
    }
  }

  /* Quái đánh trúng mình: người chơi chỉ tự trừ máu của chính mình nên không cần kiểm tra thêm. */
  function hurt(player, damage) {
    const now = Date.now();
    if (!Number.isInteger(damage) || damage < 1 || damage > 1e6 || player.deadUntil > now || !player.state) return;
    player.hp = Math.max(0, player.hp - damage);
    player.hurtAt = now;
    if (player.hp === 0) player.deadUntil = now + respawnMs;
  }

  // Bản lưu mới của tài khoản (thay đồ, cường hoá...): áp chỉ số mới, máu tăng/giảm theo phần máu tối đa thay đổi.
  function updateStats(account, {stats, realm, power, spiritRootIds}) {
    for (const player of players.values()) {
      if (player.account !== account) continue;
      player.realm = realm;
      player.power = power;
      if (spiritRootIds) player.spiritRootIds = spiritRootIds;
      const gained = stats.maxHp - player.stats.maxHp;
      player.stats = stats;
      if (!player.deadUntil) player.hp = Math.max(1, Math.min(stats.maxHp, player.hp + Math.max(0, gained)));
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
    for (const [ws, player] of players) {
      tickSpiritHeal(ws, player, now);
      if (player.deadUntil && player.deadUntil <= now) {
        player.deadUntil = 0;
        player.hp = player.stats.maxHp;
        player.safeUntil = now + protectMs;
      } else if (!player.deadUntil && player.hp < player.stats.maxHp && now - player.hurtAt > regenDelayMs) {
        player.hp = Math.min(player.stats.maxHp, player.hp + player.stats.maxHp * .03 * tickMs / 1000);
      }
    }
    const byMap = new Map();
    for (const player of players.values()) {
      if (!player.map || !player.state || player.state.x === undefined) continue;
      if (!byMap.has(player.map)) byMap.set(player.map, []);
      const {j, jl, ...state} = player.state;
      const age = now - player.stateAt;
      byMap.get(player.map).push({id:player.id, n:player.name, r:player.realm, cp:player.power, h:Math.ceil(player.hp), mh:player.stats.maxHp,
        ko:player.deadUntil > now ? 1 : 0, ...state,
        j:age < jumpPoseTimeoutMs ? j : undefined,
        jl:jl ? Math.max(0, jl - age / 1000) : undefined});
    }
    for (const [ws, player] of players) {
      if (ws.readyState !== ws.OPEN || !player.map) continue;
      const others = (byMap.get(player.map) ?? []).filter(other => other.id !== player.id);
      ws.send(JSON.stringify({t:'w', m:player.map, p:others,
        me:{h:Math.ceil(player.hp), mh:player.stats.maxHp, ko:player.deadUntil > now ? 1 : 0, safe:player.safeUntil > now ? 1 : 0,
          spiritHeal:canSpiritHeal(player, now)}}));
    }
  }, tickMs);

  function announceForge(username, item) {
    for (const ws of players.keys()) send(ws, {t:'forge-news', username, item});
  }

  return {updateStats, announceForge, close() { clearInterval(timer); for (const ws of players.keys()) ws.terminate(); wss.close(); }};
}
