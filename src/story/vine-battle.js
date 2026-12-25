import {clamp} from '../engine/pixels.js';
import {drainGuard, guardFor} from '../skills/boss-poise.js';
import {bossStart, captive, channelReach, channels, isDry} from './vine-stage.js';

/* Thanh Đằng Yêu Tướng, trấn giữ bãi rễ ở Liên Vụ Đàm.
   Hai đòn, mỗi đòn một dấu báo: rễ sáng mắt là sắp trói, dây co về một bên là sắp quất ngang.
   Chỉ số cố định, không theo tầng người chơi, nên người đã lên cao đánh nhẹ hơn. */
export const vineStats = Object.freeze({hp:2300, attack:58, defense:11, rootHp:58, rootDefense:4});
export const vineMoves = Object.freeze({
  snare:Object.freeze({name:'Rễ Trói', tip:'Rễ sáng mắt: rời vòng, nhảy hoặc lên bãi khô.', windup:1, radius:46, power:.6, cooldown:5.4}),
  sweep:Object.freeze({name:'Quất Ngang', tip:'Dây co lại: nhảy lên hoặc lùi ra xa.', windup:.98, radius:214, half:1.75, travel:.46, power:1.25, cooldown:7})
});
export const holdSeconds = 2.2, rootSeconds = 6, plankCount = 4;
// Cửa lạch: rút hết then thì nước đổ dọc lòng lạch, cuốn sạch rễ và làm Thanh Đằng choáng. Then đã rút thì nằm ngoài, bị cắt ngang vẫn rút tiếp được.
export const sluice = Object.freeze({open:1.2, run:.8, flow:2.6, rest:16, reach:100, stun:4.2, force:.06, lure:66});
// Dẹp xong ổ yêu trùng ở Lạch sen cũ thì rễ mất nguồn nuôi: Thanh Đằng ít máu và ít thế thủ hơn.
export const starved = .82;
export const vineIntro = 2.6;
const walkSpeed = 66, chaseSpeed = 104, squeezeEvery = .7;
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const wrap = angle => Math.atan2(Math.sin(angle), Math.cos(angle));

// Đầu dây đang quét tới đâu, tính từ hướng ngắm. Dùng chung cho luật trúng đòn và hình vẽ.
export function sweepFront({side, age, windup}) {
  const {half, travel} = vineMoves.sweep;
  return side * (-half + 2 * half * clamp((age - windup) / travel, 0, 1));
}

const lanes = channels.map(({path}) => {
  let length = 0;
  return path.map(([x, y], i) => ({x, y, at:length += i ? Math.hypot(x - path[i - 1][0], y - path[i - 1][1]) : 0}));
});
// Khoảng cách từ một điểm tới đoạn lòng lạch mà nước đã chảy tới, part tính từ 0 tới 1.
function fromFlow(points, part, x, y) {
  const front = points.at(-1).at * part;
  let best = Infinity;
  for (let i = 1; i < points.length && points[i - 1].at < front; i++) {
    const a = points[i - 1], b = points[i], dx = b.x - a.x, dy = b.y - a.y, length = dx * dx + dy * dy;
    const wet = Math.min(1, (front - a.at) / (b.at - a.at));
    const t = clamp(((x - a.x) * dx + (y - a.y) * dy) / length, 0, wet);
    best = Math.min(best, Math.hypot(x - a.x - dx * t, y - a.y - dy * t));
  }
  return best;
}

/* rescue: trận cứu người, có Mạc Tầm đứng bên cọc. Không có thì là trận đánh lại để kiếm nguyên liệu.
   weakened: đã dẹp ổ yêu trùng ở Lạch sen cũ. */
export function createVineBattle({onDamage, rescue = true, weakened = false} = {}) {
  const {attack, defense, rootHp, rootDefense} = vineStats;
  const hp = Math.round(vineStats.hp * (weakened ? starved : 1));
  const boss = {id:'thanh-dang', name:'Thanh Đằng Yêu Tướng', kind:'vine', ...bossStart, hp, maxHp:hp, boss:true, defense,
    radius:34, phase:1, facing:1, hidden:false, shield:false, moving:false, lift:0, hurt:0, windup:0, skill:'', side:0, bound:0, ...guardFor(hp)};
  const enemies = [boss], attacks = [], events = [];
  const status = {stun:0, root:0, armorBreak:0};
  const gates = channels.map(({id, x, y}) => ({id, x, y, progress:0, flood:0, rest:0}));
  const cooldowns = {snare:1.4, sweep:4.6};
  let serial = 0, elapsed = 0, won = false, wait = .9, cast, holder, squeeze = 0, opening;
  const told = new Set();

  function notify(type, enemy, skill, text, point = enemy, extra = {}) {
    events.push({id:++serial, at:elapsed, type, enemyId:enemy.id, x:point.x, y:point.y, skill, text, ...extra});
  }
  // Lời Mạc Tầm gọi từ cọc lũ, mỗi câu một lần.
  function call(key, text) {
    if (!rescue || told.has(key)) return;
    told.add(key);
    notify('say', boss, '', text, captive, {speaker:'Mạc Tầm'});
  }

  function cancel() {
    cast = undefined;
    boss.windup = 0;
    boss.skill = '';
    boss.side = 0;
    for (const a of attacks) if (!a.resolved) a.cancelled = true;
  }
  function release() {
    holder = undefined;
    status.root = 0;
  }

  function finish() {
    won = true;
    release();
    opening = undefined;
    attacks.length = 0;
    for (const enemy of enemies) if (!enemy.boss) enemy.hp = 0;
  }

  function hit(id, amount, critical = false) {
    const enemy = enemies.find(entry => entry.id === id);
    if (!enemy?.hp || enemy.changing || won || !Number.isFinite(amount) || amount <= 0) return 0;
    if (!critical && enemy.boss && !enemy.poise && enemy.stun > 0) {
      critical = true;
      amount *= 1.5;
    }
    // Một cú mạnh không bỏ qua được lúc nổi giận.
    const floor = enemy.boss && enemy.phase === 1 ? Math.floor(enemy.maxHp / 2) : 0;
    const dealt = Math.min(Math.round(amount), enemy.hp - floor);
    if (dealt <= 0) return 0;
    enemy.hp -= dealt;
    enemy.hurt = .15;
    notify('damage', enemy, '', String(dealt), enemy, {amount:dealt, critical});
    if (!enemy.boss) {
      if (!enemy.hp) cut(enemy);
      return dealt;
    }
    if (!enemy.hp) {
      cancel();
      notify('death', enemy, '', '');
      finish();
    } else if (floor && enemy.hp <= floor) {
      cancel();
      Object.assign(enemy, {phase:2, changing:1.25, moving:false});
      wait = .5;
      notify('phase', enemy, 'snare', 'Thanh Đằng nổi giận · Mỗi lần trồi ba rễ, dây quất hai lượt');
    } else if (drainGuard(enemy, dealt)) breakGuard();
    return dealt;
  }

  function breakGuard() {
    cancel();
    boss.stun = 2.4;
    boss.moving = false;
    notify('phase', boss, '', 'Phá thế');
  }
  // Chém đứt rễ đang nổi: thoát trói và làm Thanh Đằng lung lay.
  function cut(root) {
    notify('death', root, 'cut', '');
    if (holder === root) release();
    if (!boss.hp || boss.changing || boss.stun > 0) return;
    if ([0, 1].some(() => drainGuard(boss, boss.guard))) breakGuard();
  }

  function bind(id, seconds) {
    if (id !== boss.id || !boss.hp || boss.changing || !Number.isFinite(seconds)) return false;
    boss.bound = Math.max(boss.bound, Math.min(seconds, .85));
    return true;
  }

  function mark(skill, action) {
    const {windup, power, radius} = vineMoves[skill];
    const entry = {id:++serial, owner:boss.id, skill, x:boss.x, y:boss.y, radius, power, windup, age:0, resolved:false, ...action};
    attacks.push(entry);
    return entry;
  }
  function prepare(skill, hero) {
    const move = vineMoves[skill];
    const aim = Math.atan2(hero.y - boss.y, hero.x - boss.x);
    if (skill === 'snare') {
      cast = mark('snare', {tx:hero.x, ty:hero.y});
      if (boss.phase > 1) for (const side of [-1, 1]) {
        mark('snare', {tx:clamp(hero.x - Math.sin(aim) * 78 * side, 118, 842), ty:clamp(hero.y + Math.cos(aim) * 78 * side, 96, 544), age:-.14, secondary:true});
      }
    } else {
      // Dây luôn co về phía lưng, tức phía xa người chơi hơn theo chiều ngang.
      const side = hero.x >= boss.x ? 1 : -1;
      cast = mark('sweep', {tx:hero.x, ty:hero.y, aim, side, travel:move.travel, again:boss.phase > 1});
      boss.side = -side;
    }
    cooldowns[skill] = move.cooldown * (boss.phase > 1 ? .84 : 1);
    boss.skill = skill;
    boss.moving = false;
    notify('warning', boss, skill, `${move.name} · ${skill === 'snare' ? 'rời vòng sáng' : 'nhảy qua dây'}`);
  }

  function strike(a, hero, extra) {
    const raw = Math.round(attack * a.power);
    const received = onDamage?.(raw, a) ?? raw;
    if (received <= 0) return false;
    notify('hurt', boss, a.skill, String(received), hero, {amount:received});
    if (opening) stopOpening();
    extra?.();
    return true;
  }

  function sprout(a, hero) {
    if (isDry(a.tx, a.ty)) return;                    // rễ không đâm qua được cát khô
    const caught = gap(hero, {x:a.tx, y:a.ty}) <= a.radius && !isDry(hero.x, hero.y) && !hero.dashing && !(hero.jumpHeight >= 11) && !holder;
    const at = caught ? {x:hero.x, y:hero.y + 3} : {x:a.tx, y:a.ty};
    const root = {id:'re-' + (++serial), name:'Rễ Trói', kind:'root', boss:false, ...at, hp:rootHp, maxHp:rootHp, defense:rootDefense, radius:15,
      phase:1, facing:1, hidden:false, shield:false, moving:false, lift:0, hurt:0, windup:0, skill:'', bound:0, left:rootSeconds, born:elapsed};
    enemies.push(root);
    if (caught) strike(a, hero, () => {
      holder = root;
      root.hold = true;
      root.left = holdSeconds;
      status.root = holdSeconds;
      squeeze = squeezeEvery;
      wait = Math.max(wait, 1.35);
    });
  }

  function advance(a, hero, dt) {
    if (a.cancelled) return;
    const before = a.age;
    a.age += dt;
    if (cast === a) boss.windup = clamp(a.age / a.windup, 0, 1);
    if (a.age < a.windup) return;
    if (a.skill === 'snare') {
      if (a.resolved) return;
      a.resolved = true;
      if (!a.secondary) notify('impact', boss, 'snare', '', {x:a.tx, y:a.ty});
      sprout(a, hero);
    } else {
      if (before < a.windup) notify('impact', boss, 'sweep', '', boss);
      const from = sweepFront({...a, age:Math.max(before, a.windup)}), to = sweepFront(a);
      const angle = wrap(Math.atan2(hero.y - a.y, hero.x - a.x) - a.aim);
      const passed = angle >= Math.min(from, to) - .06 && angle <= Math.max(from, to) + .06;
      if (!a.struck && passed && gap(hero, a) <= a.radius && !hero.dashing && !(hero.jumpHeight >= 11)) a.struck = strike(a, hero);
      if (a.age < a.windup + a.travel) return;
      a.resolved = true;
      if (a.again && !boss.stun && boss.hp) {
        const back = mark('sweep', {tx:a.tx, ty:a.ty, x:a.x, y:a.y, aim:a.aim, side:-a.side, travel:a.travel, windup:.62, second:true});
        a.again = false;
        cast = back;
        boss.side = a.side;
        return;
      }
    }
    if (cast === a) {
      cast = undefined;
      boss.windup = 0;
      boss.skill = '';
      boss.side = 0;
      wait = Math.max(wait, a.skill === 'snare' ? .95 : 1.45);
    }
  }

  function walk(target, speed, stop, dt) {
    const far = gap(boss, target);
    if (far <= stop) return true;
    const step = Math.min(far - stop, speed * dt);
    boss.x += (target.x - boss.x) / far * step;
    boss.y += (target.y - boss.y) / far * step;
    boss.moving = true;
    return far - step <= stop;
  }

  function decide(hero, dt) {
    boss.hurt = Math.max(0, boss.hurt - dt);
    boss.bound = Math.max(0, boss.bound - dt);
    boss.moving = false;
    for (const id in cooldowns) cooldowns[id] = Math.max(0, cooldowns[id] - dt);
    if (boss.stun > 0) {
      boss.stun = Math.max(0, boss.stun - dt);
      if (!boss.stun) boss.poise = boss.guard;
      return;
    }
    if (boss.changing > 0) {
      boss.changing = Math.max(0, boss.changing - dt);
      return;
    }
    if (cast) return;
    if (Math.abs(hero.x - boss.x) > 6) boss.facing = hero.x < boss.x ? -1 : 1;
    wait -= dt;
    const far = gap(boss, hero), dry = isDry(hero.x, hero.y);
    const skill = !cooldowns.snare && !dry && !holder ? 'snare' : !cooldowns.sweep ? 'sweep' : undefined;
    const reach = skill === 'snare' ? 330 : skill === 'sweep' ? 168 : 122;
    // Động tới cửa lạch của nó thì nó bò sát lại để chặn, đúng chỗ nước sắp đổ qua.
    if (opening && !skill) {
      if (!boss.bound) walk(opening.gate, chaseSpeed, sluice.lure, dt);
    } else if (far > reach) {
      if (wait < .6 && !boss.bound) walk(hero, far > 300 ? chaseSpeed : walkSpeed, reach, dt);
    } else if (skill && wait <= 0) prepare(skill, hero);
  }

  // Đứng yên cạnh cửa lạch để rút then. Trúng đòn hoặc bước đi thì ngừng tay.
  function gateNear(hero) {
    return gates.find(gate => gap(gate, hero) <= channelReach);
  }
  function stopOpening() {
    if (opening) opening.gate.progress = Math.floor(opening.gate.progress * plankCount) / plankCount;
    opening = undefined;
  }
  function interact(hero) {
    const gate = gateNear(hero);
    if (!gate || gate.rest > 0 || won || !(hero.hp > 0) || opening?.gate === gate) return false;
    opening = {gate, x:hero.x, y:hero.y};
    return true;
  }
  function pull(hero, dt) {
    if (!opening) return;
    const {gate, x, y} = opening, before = Math.floor(gate.progress * plankCount);
    if (Math.hypot(hero.x - x, hero.y - y) > 4 || hero.dashing || hero.jumpHeight > 0 || status.stun) return stopOpening();
    gate.progress = Math.min(1, gate.progress + dt / sluice.open);
    if (Math.floor(gate.progress * plankCount) > before) notify('plank', boss, 'plank', '', gate);
    if (gate.progress < 1) return;
    Object.assign(gate, {progress:0, rest:sluice.rest, flood:sluice.flow, caught:false});
    opening = undefined;
    notify('flood', boss, 'lure', '', gate);
  }
  // Nước đi tới đâu, rễ bị cuốn tới đó. Thanh Đằng đứng gần lòng lạch thì mất thế và choáng.
  function flow(dt) {
    gates.forEach((gate, i) => {
      gate.rest = Math.max(0, gate.rest - dt);
      if (!gate.flood) return;
      gate.flood = Math.max(0, gate.flood - dt);
      const part = clamp((sluice.flow - gate.flood) / sluice.run, 0, 1);
      const swept = target => fromFlow(lanes[i], part, target.x, target.y) <= sluice.reach;
      for (const enemy of enemies) if (!enemy.boss && enemy.hp > 0 && swept(enemy)) enemy.left = 0;
      for (const a of attacks) if (a.skill === 'snare' && !a.resolved && swept({x:a.tx, y:a.ty})) a.cancelled = true;
      if (cast?.cancelled) cancel();
      if (gate.caught || !boss.hp || boss.changing || !swept(boss)) return;
      gate.caught = true;
      cancel();
      Object.assign(boss, {poise:0, stun:Math.max(boss.stun ?? 0, sluice.stun), moving:false});
      notify('phase', boss, 'lure', 'Nước xả trúng · Thanh Đằng choáng, đánh ngay!');
      hit(boss.id, boss.maxHp * sluice.force);
    });
  }

  function update(dt, hero) {
    if (!(dt > 0 && Number.isFinite(dt))) return;
    while (dt > 0 && !won && hero.hp !== 0) {
      const step = Math.min(1 / 30, dt);
      dt -= step;
      elapsed += step;
      for (const key of Object.keys(status)) status[key] = Math.max(0, status[key] - step);
      while (events.length && elapsed - events[0].at > .36) events.shift();
      if (elapsed > 1.2) call('chao', 'Đừng lại gần ta! Rễ ở đây bám theo dòng nước. Ra khỏi vòng ngay khi thấy rễ sáng mắt!');
      if (elapsed > 14 || boss.phase > 1) call('lach', 'Hai cửa lạch còn dùng được! Kéo nó lại gần rồi rút then, nước xả trúng là nó choáng!');
      decide(hero, step);
      pull(hero, step);
      flow(step);
      if (holder) {
        squeeze -= step;
        if (squeeze <= 0) {
          squeeze = squeezeEvery;
          strike({owner:boss.id, skill:'snare', power:.24, x:holder.x, y:holder.y}, hero);
        }
      }
      for (let i = enemies.length - 1; i > 0; i--) {
        const root = enemies[i];
        root.hurt = Math.max(0, root.hurt - step);
        root.left -= step;
        if (root.hp > 0 && root.left > 0) continue;
        if (holder === root) release();
        enemies.splice(i, 1);
      }
      for (let i = attacks.length - 1; i >= 0; i--) {
        const a = attacks[i];
        advance(a, hero, step);
        if (a.cancelled || a.age > a.windup + (a.travel ?? 0) + .35) attacks.splice(i, 1);
      }
    }
  }

  function snapshot() {
    return {enemies:enemies.map(enemy => ({...enemy})), attacks:attacks.filter(a => !a.cancelled).map(a => ({...a})), elapsed, status:{...status},
      won, events:events.slice(), gates:gates.map(gate => ({...gate, busy:opening?.gate === gate}))};
  }
  return {enemies, attacks, events, status, gates, hit, bind, stun() {}, slow() {}, update, snapshot, interact, gateNear,
    artifactHeal(hero, amount) { notify('heal', hero, 'artifact', '+' + amount, hero, {amount}); },
    get opening() { return opening; }, get won() { return won; }, get elapsed() { return elapsed; }};
}
