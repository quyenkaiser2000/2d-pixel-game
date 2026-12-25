import {clamp} from '../engine/pixels.js';
import {insideThreat, leapPosition} from '../tower/enemies.js';
import {drainGuard, guardFor} from '../skills/boss-poise.js';

/* Trận đánh theo đợt trong cảnh riêng: yêu thú trồi lên từng bầy, mỗi loài một hai chiêu có dấu báo.
   ward: người đang được hộ tống, đi qua các chặng, mỗi chặng một đợt; người đó gục là thua.
   cold: hàn khí tích dần, đầy thì ăn mòn khí huyết, hạ hàn linh thì tan bớt.
   Chỉ số cố định, không theo tầng người chơi, nên người đã lên cao đánh nhẹ hơn. */
export const beastMoves = Object.freeze({
  bite:{windup:.62, radius:35, power:.8, reach:52, rest:1.5},
  leap:{windup:.98, radius:45, power:1, reach:215, rest:2.1},
  rush:{windup:.78, radius:21, power:.95, reach:240, speed:640, rest:1.9},
  spit:{windup:.9, radius:16, power:.85, reach:285, rest:2.3},
  slam:{windup:1.08, radius:96, power:1.3, reach:78, rest:1.8}
});
export const beastKinds = Object.freeze({
  'thuy-tuc-oa':{name:'Thủy Tức Oa', hp:150, defense:10, speed:92, radius:16, moves:['leap']},
  'vu-lan-ngu':{name:'Vụ Lân Ngư', hp:125, defense:9, speed:124, radius:14, moves:['rush']},
  'thanh-dang-trung':{name:'Thanh Đằng Trùng', hp:140, defense:12, speed:86, radius:15, moves:['spit', 'bite']},
  'trung-chua':{name:'Thanh Đằng Trùng Chúa', boss:true, hp:820, defense:14, speed:78, radius:26, moves:['slam', 'spit', 'bite']},
  'han-linh':{name:'Hàn Linh', hp:120, defense:10, speed:112, radius:14, moves:['rush', 'bite']},
  'bang-linh':{name:'Băng Linh', hp:100, defense:8, speed:84, radius:14, moves:['spit']},
  'han-linh-tuong':{name:'Hàn Linh Tướng', boss:true, hp:1050, defense:15, speed:96, radius:26, moves:['slam', 'spit', 'rush']}
});
export const markSeconds = 1.05;
// Hàn khí: tăng mỗi giây, tan khi hạ một con, và phần khí huyết mất mỗi giây khi đã đầy.
export const coldRules = Object.freeze({rise:3.6, kill:13, leader:40, warn:70, bite:.045});
const angerSeconds = 4, nearHero = 86, crowd = 2;
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/* waves: [{name, call, mobs:[[loài, lệch x, lệch y, chờ]]}]. bounds: vùng yêu thú đi được. center: chỗ trồi lên nếu không có người hộ tống.
   ward: {id, name, x, y, hp, stops:[x của từng chặng], exit, pace, says}. attack: lực đánh gốc. */
export function createBeastBattle({onDamage, waves, bounds, center, attack, ward:guest, cold:chilling = false, says = {}}) {
  const enemies = [], attacks = [], events = [], marks = [];
  const status = {stun:0, root:0, armorBreak:0};
  const minds = new Map();
  const ward = guest && {id:guest.id, name:guest.name, x:guest.x, y:guest.y, hp:guest.hp, maxHp:guest.hp, facing:-1, moving:false, hurt:0};
  let serial = 0, elapsed = 0, won = false, lost = false, wave = -1, fighting = false, pause = guest ? .6 : 1.2, cold = 0, coldHurt = 0;
  const told = new Set();
  const place = (x, y) => ({x:clamp(x, bounds.left, bounds.right), y:clamp(y, bounds.top, bounds.bottom)});

  function notify(type, source, skill, text, point = source, extra = {}) {
    events.push({id:++serial, at:elapsed, type, enemyId:source.id, x:point.x, y:point.y, skill, text, ...extra});
  }
  function call(key) {
    const line = says[key];
    if (!line || told.has(key)) return;
    told.add(key);
    notify('say', ward ?? {id:'loi', ...center}, '', line[1], undefined, {speaker:line[0]});
  }

  // ---- Đợt đánh ----
  function beginWave() {
    wave++;
    fighting = true;
    const from = ward ?? center;
    for (const [kind, dx, dy, delay = 0] of waves[wave].mobs) marks.push({id:++serial, kind, ...place(from.x + dx, from.y + dy), left:markSeconds + delay, delay});
    notify('wave', from, '', waves[wave].name);
    call('wave-' + wave);
  }
  function emerge({kind, x, y}) {
    const {name, hp, boss = false, defense, radius} = beastKinds[kind];
    const enemy = {id:'yeu-' + (++serial), name, kind, x, y, hp, maxHp:hp, boss, defense, radius, phase:1, facing:-1, born:elapsed,
      hidden:false, shield:false, moving:false, lift:0, hurt:0, windup:0, skill:'', bound:0, stun:0, ...(boss && guardFor(hp))};
    enemies.push(enemy);
    minds.set(enemy, {wait:.7 + (serial % 5) * .16, index:serial, anger:0, slow:undefined, cast:undefined});
    notify('emerge', enemy, '', '');
  }
  function endWave() {
    fighting = false;
    pause = guest ? .8 : 1.9;
    if (ward) {
      const back = Math.min(ward.maxHp - ward.hp, Math.round(ward.maxHp * .16));
      if (back > 0) {
        ward.hp += back;
        notify('heal', ward, '', '', ward, {amount:back});
      }
    }
    call('after-' + wave);
    if (wave === waves.length - 1 && !ward) win();
  }
  function win() {
    won = true;
    attacks.length = marks.length = 0;
    status.stun = status.root = 0;
  }

  // ---- Sát thương ----
  function cancel(enemy) {
    minds.get(enemy).cast = undefined;
    enemy.windup = enemy.lift = 0;
    enemy.skill = '';
    for (const a of attacks) if (a.owner === enemy.id && !a.resolved) a.cancelled = true;
  }
  function hit(id, amount, critical = false) {
    const enemy = enemies.find(entry => entry.id === id);
    if (!enemy?.hp || won || lost || !Number.isFinite(amount) || amount <= 0) return 0;
    if (!critical && enemy.boss && !enemy.poise && enemy.stun > 0) {
      critical = true;
      amount *= 1.5;
    }
    const dealt = Math.min(Math.round(amount), enemy.hp);
    if (dealt <= 0) return 0;
    enemy.hp -= dealt;
    enemy.hurt = .15;
    minds.get(enemy).anger = angerSeconds;
    notify('damage', enemy, '', String(dealt), enemy, {amount:dealt, critical, kind:enemy.kind});
    if (!enemy.hp) {
      cancel(enemy);
      notify('death', enemy, '', '', enemy, {kind:enemy.kind, facing:enemy.facing});
      if (chilling) cold = Math.max(0, cold - (enemy.boss ? coldRules.leader : coldRules.kill));
    } else if (enemy.boss && drainGuard(enemy, dealt)) {
      cancel(enemy);
      enemy.stun = 2;
      enemy.moving = false;
      notify('phase', enemy, '', 'Phá thế');
    }
    return dealt;
  }
  function bind(id, seconds) {
    const enemy = enemies.find(entry => entry.id === id);
    if (!enemy?.hp || !Number.isFinite(seconds)) return false;
    enemy.bound = Math.max(enemy.bound, Math.min(seconds, enemy.boss ? .85 : 2));
    return true;
  }
  function stun(id, seconds) {
    const enemy = enemies.find(entry => entry.id === id);
    if (!enemy?.hp || enemy.boss) return;
    cancel(enemy);
    enemy.moving = false;
    enemy.stun = Math.max(enemy.stun, seconds);
  }
  function slow(id, seconds, fraction) {
    const enemy = enemies.find(entry => entry.id === id);
    if (!enemy?.hp || enemy.boss) return;
    const mind = minds.get(enemy);
    mind.slow = {left:Math.max(mind.slow?.left ?? 0, seconds), rate:1 - fraction};
  }

  // ---- Yêu thú ----
  // Nhắm người đang được hộ tống, trừ khi người chơi đứng chắn sát bên hoặc vừa chém trúng.
  const aimOf = (enemy, mind, hero) => !ward || mind.anger > 0 || gap(enemy, hero) < nearHero ? hero : ward;
  function strike(enemy, mind, aim, skill) {
    const {windup, radius, power, reach, speed} = beastMoves[skill], length = gap(enemy, aim) || 1;
    const dx = (aim.x - enemy.x) / length, dy = (aim.y - enemy.y) / length;
    const big = enemy.boss ? 1.18 : 1;
    const end = skill === 'slam' ? enemy : skill === 'leap' ? place(aim.x, aim.y) : skill === 'bite' ? {x:enemy.x + dx * Math.min(30, length), y:enemy.y + dy * Math.min(30, length)}
      : skill === 'rush' ? place(enemy.x + dx * Math.min(reach + 40, length + 62), enemy.y + dy * Math.min(reach + 40, length + 62))
        : {x:enemy.x + dx * reach, y:enemy.y + dy * reach};
    const action = {id:++serial, owner:enemy.id, skill, x:enemy.x, y:enemy.y, tx:end.x, ty:end.y, radius:radius * big, power, windup, age:0, resolved:false,
      ...(speed && {travel:Math.max(.16, Math.hypot(end.x - enemy.x, end.y - enemy.y) / speed)})};
    attacks.push(action);
    mind.cast = action;
    mind.wait = beastMoves[skill].rest * (enemy.boss ? .72 : 1);
    enemy.skill = skill;
    enemy.moving = false;
    enemy.facing = aim.x < enemy.x ? -1 : 1;
    notify('warning', enemy, skill, '');
  }
  function think(enemy, hero, dt) {
    const mind = minds.get(enemy), {speed, moves} = beastKinds[enemy.kind];
    enemy.hurt = Math.max(0, enemy.hurt - dt);
    enemy.bound = Math.max(0, enemy.bound - dt);
    mind.anger = Math.max(0, mind.anger - dt);
    const pace = mind.slow?.rate ?? 1;
    if (mind.slow && (mind.slow.left -= dt) <= 0) mind.slow = undefined;
    if (enemy.stun > 0) {
      enemy.stun = Math.max(0, enemy.stun - dt);
      if (!enemy.stun && enemy.boss) enemy.poise = enemy.guard;
      return;
    }
    if (mind.cast) return;
    const aim = aimOf(enemy, mind, hero), far = gap(enemy, aim);
    mind.wait -= dt;
    enemy.moving = false;
    enemy.facing = aim.x < enemy.x ? -1 : 1;
    const skill = moves[mind.index % moves.length], {reach} = beastMoves[skill];
    const busy = attacks.filter(a => !a.resolved && !a.cancelled).length;
    if (mind.wait <= 0 && far <= reach && (enemy.boss || busy < crowd)) {
      mind.index++;
      return strike(enemy, mind, aim, skill);
    }
    // Đứng ngoài tầm chiêu thì áp vào, đã đủ gần thì giữ khoảng cách chờ lượt.
    const stop = Math.min(reach * .82, skill === 'spit' ? 190 : skill === 'leap' ? 130 : 999);
    if (far > stop && !enemy.bound && !(status.stun > 0 && far < 60)) {
      const move = Math.min(far - stop, speed * pace * dt);
      Object.assign(enemy, place(enemy.x + (aim.x - enemy.x) / far * move, enemy.y + (aim.y - enemy.y) / far * move));
      enemy.moving = true;
    }
    // Không chồng lên nhau.
    for (const other of enemies) {
      if (other === enemy || !other.hp) continue;
      const room = enemy.radius + other.radius + 6, near = gap(enemy, other);
      if (near >= room) continue;
      const push = (room - near) * Math.min(1, dt * 5), side = near ? (enemy.x - other.x) / near : 1, up = near ? (enemy.y - other.y) / near : 0;
      Object.assign(enemy, place(enemy.x + side * push, enemy.y + up * push));
    }
  }

  function land(enemy, a, hero) {
    const raw = Math.round(attack * a.power);
    const airborne = hero.jumpHeight >= 11 && a.skill === 'slam';
    if (!a.touchedHero && !hero.dashing && !airborne && insideThreat(a, hero)) {
      a.touchedHero = true;
      const taken = onDamage?.(raw, a) ?? raw;
      if (taken > 0) notify('hurt', enemy, a.skill, '', hero, {amount:taken});
    }
    if (ward?.hp > 0 && !a.touchedWard && insideThreat(a, ward)) {
      a.touchedWard = true;
      const taken = Math.min(ward.hp, Math.round(raw * .55));
      ward.hp -= taken;
      ward.hurt = .2;
      notify('hurt', enemy, a.skill, '', ward, {amount:taken});
      if (ward.hp < ward.maxHp * .4) call('weak');
      if (!ward.hp) lost = true;
    }
  }
  function advance(a, hero, dt) {
    const enemy = enemies.find(entry => entry.id === a.owner);
    if (!enemy?.hp || a.cancelled) return;
    a.age += dt;
    const mind = minds.get(enemy);
    if (mind.cast === a) {
      enemy.windup = clamp(a.age / a.windup, 0, 1);
      if (a.skill === 'leap') Object.assign(enemy, leapPosition(a));
    }
    const after = a.age - a.windup;
    if (after < 0) return;
    if (a.travel && !a.resolved) {
      const part = Math.min(1, after / a.travel), {x, y} = enemy;
      enemy.x = a.x + (a.tx - a.x) * part;
      enemy.y = a.y + (a.ty - a.y) * part;
      land(enemy, {...a, x, y, tx:enemy.x, ty:enemy.y, touchedHero:a.touchedHero, touchedWard:a.touchedWard}, hero);
      const reached = {...a, x, y, tx:enemy.x, ty:enemy.y};
      a.touchedHero ||= insideThreat(reached, hero);
      if (ward) a.touchedWard ||= insideThreat(reached, ward);
      if (part < 1) return;
    }
    if (a.resolved) return;
    a.resolved = true;
    if (mind.cast === a) {
      mind.cast = undefined;
      enemy.skill = '';
      enemy.windup = enemy.lift = 0;
    }
    notify('impact', enemy, a.skill, '', {x:a.tx, y:a.ty});
    if (!a.travel) land(enemy, a, hero);
  }

  // ---- Người được hộ tống ----
  function walk(hero, dt) {
    ward.hurt = Math.max(0, ward.hurt - dt);
    ward.moving = false;
    if (fighting) return;
    if (pause > 0) { pause -= dt; return; }
    const goal = guest.stops[wave + 1] ?? guest.exit;
    if (gap(hero, ward) > 250) return call('wait');
    ward.moving = true;
    ward.x = Math.max(goal, ward.x - guest.pace * dt);
    ward.y = guest.lane(ward.x);
    if (ward.x > goal) return;
    ward.moving = false;
    if (wave + 1 < waves.length) beginWave();
    else win();
  }
  // Hàn khí ngấm dần vào kinh mạch.
  function chill(hero, dt) {
    cold = Math.min(100, cold + coldRules.rise * dt);
    if (cold >= coldRules.warn) call('cold');
    if (cold < 100) { coldHurt = 0; return; }
    coldHurt += dt;
    if (coldHurt < 1) return;
    coldHurt -= 1;
    const taken = onDamage?.(Math.round(attack * .55), {owner:'han-khi', skill:'cold'}) ?? 0;
    if (taken > 0) notify('hurt', {id:'han-khi', ...hero}, 'cold', '', hero, {amount:taken});
  }

  function update(dt, hero) {
    if (!(dt > 0 && Number.isFinite(dt))) return;
    while (dt > 0 && !won && !lost && hero.hp !== 0) {
      const step = Math.min(1 / 30, dt);
      dt -= step;
      elapsed += step;
      for (const key of Object.keys(status)) status[key] = Math.max(0, status[key] - step);
      while (events.length && elapsed - events[0].at > .36) events.shift();
      call('start');
      if (ward) walk(hero, step);
      else if (!fighting && (pause -= step) <= 0) beginWave();
      if (chilling && wave >= 0) chill(hero, step);
      for (let i = marks.length - 1; i >= 0; i--) if ((marks[i].left -= step) <= 0) emerge(marks.splice(i, 1)[0]);
      for (let i = enemies.length - 1; i >= 0; i--) {
        const enemy = enemies[i];
        if (enemy.hp > 0) think(enemy, hero, step);
        else {
          minds.delete(enemy);
          enemies.splice(i, 1);
        }
      }
      for (let i = attacks.length - 1; i >= 0; i--) {
        const a = attacks[i];
        advance(a, hero, step);
        if (a.cancelled || a.age > a.windup + (a.travel ?? 0) + .34) attacks.splice(i, 1);
      }
      if (fighting && !marks.length && !enemies.length) endWave();
    }
  }

  const snapshot = () => ({enemies:enemies.map(enemy => ({...enemy})), attacks:attacks.filter(a => !a.cancelled).map(a => ({...a})), marks:marks.map(mark => ({...mark})),
    ...(ward && {ward:{...ward}}), ...(chilling && {cold}), wave:{index:wave, count:waves.length, name:waves[wave]?.name ?? '', fighting},
    elapsed, status:{...status}, won, lost, events:events.slice()});
  return {enemies, attacks, events, status, marks, ward, hit, bind, stun, slow, update, snapshot,
    artifactHeal:(hero, amount) => notify('heal', hero, 'artifact', '', hero, {amount}),
    get cold() { return chilling ? cold : undefined; },
    get wave() { return {index:wave, count:waves.length, name:waves[wave]?.name ?? '', fighting}; },
    get won() { return won; }, get lost() { return lost; }, get elapsed() { return elapsed; }};
}
