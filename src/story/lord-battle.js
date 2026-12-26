import {clamp} from '../engine/pixels.js';
import {drainGuard, guardFor} from '../skills/boss-poise.js';

/* Trận với một đại yêu trong cảnh riêng: nhiều pha, mỗi pha một bộ chiêu có dấu báo dưới đất.
   Chỉ số cố định, không theo tầng người chơi, nên người đã lên cao đánh nhẹ hơn.
   moves: shape là hình vùng trúng.
     slam: quanh thân. mark: rơi xuống chỗ người chơi, count vòng. jet: count đường thẳng xòe ra. rush: lao tới.
     ring: vành khăn quanh thân, đứng sát hoặc ra hẳn ngoài thì không trúng.
     row: các luồng song song chạy suốt sân, chia count lượt so le. Lượt đầu phủ chỗ người chơi đang đứng, né sang luồng bên cạnh rồi né về. across: luồng chạy ngang.
   Đòn có low: true thì nhảy lên là tránh được. linger: vùng trúng còn cháy thêm bấy nhiêu giây, đứng trong đó thì mỗi nửa giây chịu burn.
   lord: shell là phần sát thương lọt qua mai khi chưa bị phá thế, mai không làm chậm việc phá thế. daze, broken: số giây choáng và lời báo khi bị phá thế.
   phases: xếp từ đầu trận, from là phần máu lúc pha đó bắt đầu. brood: lặn xuống, thả bầy con nuôi máu, hạ hết thì mới trồi lên.
     sky: sét trời tự giáng xuống chỗ người chơi mỗi every giây, đại yêu đứng trong vòng cũng trúng: mất smite phần máu tối đa và lung lay thế. */
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const broodMove = {shape:'mark', windup:.72, radius:34, power:.42, reach:62, rest:1.7};
export const surfaceStun = 3.2, changeSeconds = 1.5, burnTick = .5;
const skyShake = .2;

export function lordThreatHits(a, point) {
  if (a.shape === 'ring') {
    const far = gap(point, {x:a.tx, y:a.ty});
    return far <= a.radius && far >= a.inner;
  }
  if (a.shape === 'slam' || a.shape === 'mark') return gap(point, {x:a.tx, y:a.ty}) <= a.radius;
  const dx = a.tx - a.x, dy = a.ty - a.y;
  const t = clamp(((point.x - a.x) * dx + (point.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(point.x - a.x - dx * t, point.y - a.y - dy * t) <= a.radius;
}

export function createLordBattle({onDamage, lord, moves, phases, chooseMove, bounds, field = bounds, says = {}, broodling}) {
  const boss = {id:lord.id, name:lord.name, kind:lord.id, x:lord.x, y:lord.y, hp:lord.hp, maxHp:lord.hp, boss:true, defense:lord.defense, radius:lord.radius,
    phase:1, facing:1, hidden:false, shield:false, moving:false, lift:0, hurt:0, windup:0, skill:'', bound:0, stun:0, changing:0, ...guardFor(lord.hp)};
  const enemies = [boss], attacks = [], events = [], minds = new Map(), told = new Set();
  const status = {stun:0, root:0, armorBreak:0};
  const heaven = {id:'thien-loi', x:lord.x, y:lord.y};
  let serial = 0, elapsed = 0, won = false, cast, wait = 1, turn = 0, diving = false, calm = (phases[0].sky?.every ?? 0) * .6;
  const phase = () => phases[boss.phase - 1];
  const place = (x, y) => ({x:clamp(x, bounds.left, bounds.right), y:clamp(y, bounds.top, bounds.bottom)});
  const brood = () => enemies.filter(enemy => !enemy.boss && enemy.hp > 0);

  function notify(type, source, skill, text, point = source, extra = {}) {
    events.push({id:++serial, at:elapsed, type, enemyId:source.id, x:point.x, y:point.y, skill, text, ...extra});
  }
  function call(key) {
    if (!says[key] || told.has(key)) return;
    told.add(key);
    notify('say', boss, '', says[key][1], boss, {speaker:says[key][0]});
  }
  function cancel(owner) {
    for (const a of attacks) if (a.owner === owner.id && !a.resolved) a.cancelled = true;
    if (owner === boss) cast = undefined;
    else minds.get(owner).cast = undefined;
    Object.assign(owner, {windup:0, skill:'', moving:false});
  }

  function enter(next) {
    boss.phase = next;
    cancel(boss);
    turn = 0;
    wait = .6;
    boss.stun = 0;
    boss.poise = boss.guard;
    const {text, brood:count, sky} = phase();
    calm = sky ? changeSeconds + sky.every * .5 : 0;
    notify('phase', boss, 'change', text);
    call('phase-' + next);
    if (!count) { boss.changing = changeSeconds; return; }
    diving = boss.hidden = true;
    for (let i = 0; i < count; i++) {
      const a = i / count * Math.PI * 2 + .5;
      const enemy = {id:'con-' + (++serial), ...broodling, ...place(boss.x + Math.cos(a) * 150, boss.y + Math.sin(a) * 105), maxHp:broodling.hp, boss:false, brood:true, born:elapsed,
        phase:1, facing:1, hidden:false, shield:false, moving:false, lift:0, hurt:0, windup:0, skill:'', bound:0, stun:0};
      enemies.push(enemy);
      minds.set(enemy, {wait:.9 + i * .35});
      notify('emerge', enemy, '', '');
    }
  }
  function surface() {
    diving = boss.hidden = false;
    Object.assign(boss, {stun:surfaceStun, poise:0});
    notify('phase', boss, 'surface', `${boss.name} trồi lên kiệt sức · Đánh ngay!`);
    call('surface');
  }

  function hit(id, amount, critical = false) {
    const enemy = enemies.find(entry => entry.id === id);
    if (!enemy?.hp || enemy.hidden || enemy.changing || won || !Number.isFinite(amount) || amount <= 0) return 0;
    if (!critical && enemy.boss && !enemy.poise && enemy.stun > 0) {
      critical = true;
      amount *= 1.5;
    }
    // Mai cứng cản bớt sát thương, nhưng sức đánh vẫn dồn vào việc phá thế.
    const push = amount;
    if (enemy.boss && lord.shell && !enemy.stun) {
      amount *= lord.shell;
      call('shell');
    }
    // Một cú mạnh không bỏ qua được pha kế tiếp.
    const next = enemy.boss && phases[boss.phase], floor = next ? Math.floor(boss.maxHp * next.from) : 0;
    const dealt = Math.min(Math.round(amount), enemy.hp - floor);
    if (dealt <= 0) return 0;
    enemy.hp -= dealt;
    enemy.hurt = .15;
    notify('damage', enemy, '', String(dealt), enemy, {amount:dealt, critical, brood:enemy.brood});
    if (!enemy.hp) {
      cancel(enemy);
      notify('death', enemy, '', '', enemy, {brood:enemy.brood});
      if (enemy.boss) {
        won = true;
        attacks.length = 0;
        status.stun = status.root = 0;
      } else if (diving && !brood().length) surface();
    } else if (floor && enemy.hp <= floor) enter(boss.phase + 1);
    else if (enemy.boss && drainGuard(enemy, lord.shell ? push : dealt)) {
      cancel(enemy);
      enemy.stun = lord.daze ?? 2.2;
      notify('phase', enemy, '', lord.broken ?? 'Phá thế');
    }
    return dealt;
  }
  function bind(id, seconds) {
    const enemy = enemies.find(entry => entry.id === id);
    if (!enemy?.hp || enemy.hidden || !Number.isFinite(seconds)) return false;
    enemy.bound = Math.max(enemy.bound, Math.min(seconds, enemy.boss ? .85 : 2));
    return true;
  }
  function stun(id, seconds) {
    const enemy = enemies.find(entry => entry.id === id);
    if (!enemy?.hp || enemy.boss) return;
    cancel(enemy);
    enemy.stun = Math.max(enemy.stun, seconds);
  }

  // Các luồng song song phủ kín sân. Luồng sát nhau thuộc hai lượt khác nhau nên lúc nào cũng có chỗ né.
  function rows({radius, across, count = 1, stagger = 0}, hero) {
    const [from, to] = across ? [field.top, field.bottom] : [field.left, field.right], wide = radius * 2, lanes = Math.ceil((to - from) / wide);
    const start = (from + to - lanes * wide) / 2, own = Math.floor(((across ? hero.y : hero.x) - start) / wide);
    return Array.from({length:lanes}, (_, i) => {
      const at = start + (i + .5) * wide, delay = Math.abs(i - own) % count * stagger;
      return across ? {x:field.left, y:at, tx:field.right, ty:at, delay} : {x:at, y:field.top, tx:at, ty:field.bottom, delay};
    }).sort((a, b) => a.delay - b.delay);
  }
  function zones(owner, move, hero) {
    if (move.shape === 'row') return rows(move, hero);
    const aim = Math.atan2(hero.y - owner.y, hero.x - owner.x), {count = 1, spread = 0, stagger = 0} = move;
    return Array.from({length:count}, (_, i) => {
      const angle = aim + (i - (count - 1) / 2) * spread;
      let end = {x:owner.x, y:owner.y};
      if (move.shape === 'jet') end = {x:owner.x + Math.cos(angle) * move.reach, y:owner.y + Math.sin(angle) * move.reach};
      else if (move.shape === 'rush') {
        const run = Math.min(move.reach, gap(owner, hero) + 80);
        end = place(owner.x + Math.cos(aim) * run, owner.y + Math.sin(aim) * run);
      } else if (move.shape === 'mark') {
        const around = i ? i * 2.4 + aim : 0, off = i ? move.scatter : 0;
        end = place(hero.x + Math.cos(around) * off, hero.y + Math.sin(around) * off * .8);
      }
      return {x:owner.x, y:owner.y, tx:end.x, ty:end.y, delay:i * stagger};
    });
  }
  // Một đòn có thể gồm nhiều vùng. Vùng cuối giữ nhịp của người ra đòn.
  function strike(owner, skill, move, hero) {
    let lead;
    for (const {delay, ...zone} of zones(owner, move, hero)) {
      const a = {id:++serial, owner:owner.id, skill, shape:move.shape, ...zone, radius:move.radius, inner:move.inner, power:move.power, low:move.low,
        windup:move.windup, age:-delay, resolved:false, tone:move.tone, smite:move.smite,
        ...(move.linger && {linger:move.linger, burn:move.burn, tick:burnTick}),
        ...(move.speed && {travel:Math.max(.18, Math.hypot(zone.tx - owner.x, zone.ty - owner.y) / move.speed)})};
      attacks.push(a);
      lead = a;
    }
    owner.skill = skill;
    owner.moving = false;
    owner.facing = hero.x < owner.x ? -1 : 1;
    notify('warning', owner, skill, '');
    return lead;
  }
  function walk(enemy, target, speed, stop, dt) {
    const far = gap(enemy, target);
    if (far <= stop || enemy.bound) return;
    const step = Math.min(far - stop, speed * dt);
    Object.assign(enemy, place(enemy.x + (target.x - enemy.x) / far * step, enemy.y + (target.y - enemy.y) / far * step));
    enemy.moving = true;
  }
  function rest(enemy, dt) {
    enemy.hurt = Math.max(0, enemy.hurt - dt);
    enemy.bound = Math.max(0, enemy.bound - dt);
    enemy.moving = false;
    if (!enemy.stun) return false;
    enemy.stun = Math.max(0, enemy.stun - dt);
    if (!enemy.stun && enemy.boss) enemy.poise = enemy.guard;
    return true;
  }
  function decide(hero, dt) {
    if (rest(boss, dt)) return;
    if (boss.changing > 0) { boss.changing = Math.max(0, boss.changing - dt); return; }
    // Bầy con còn sống thì nó còn được nuôi máu dưới nước.
    if (diving) {
      const roof = Math.floor(boss.maxHp * Math.min(1, phase().from + .08));
      boss.feed = (boss.feed ?? 0) + boss.maxHp * .004 * brood().length * dt;
      const back = Math.min(Math.floor(boss.feed), Math.max(0, roof - boss.hp));
      boss.feed %= 1;
      boss.hp += back;
      return;
    }
    if (cast) return;
    boss.facing = hero.x < boss.x ? -1 : 1;
    wait -= dt;
    const far = gap(boss, hero);
    if (chooseMove) {
      const skill = wait <= 0 && chooseMove(boss.phase, elapsed, far);
      if (!skill) return walk(boss, hero, lord.speed, lord.stop, dt);
      cast = strike(boss, skill, moves[skill], hero);
      wait = moves[skill].rest;
      return;
    }
    const list = phase().moves, skill = list[turn % list.length], move = moves[skill];
    const reach = move.near ?? move.reach ?? move.radius;
    if (wait <= 0 && far <= reach) {
      turn++;
      cast = strike(boss, skill, move, hero);
      wait = move.rest * (phase().pace ?? 1);
      return;
    }
    // Đuổi mãi không tới thì đổi sang chiêu khác.
    if (wait < -2.4) turn++, wait = 0;
    walk(boss, hero, lord.speed, Math.min(reach * .8, 170), dt);
  }
  // Sét trời không nằm trong nhịp ra đòn của đại yêu, nó choáng thì sét vẫn giáng.
  function storm(hero, dt) {
    const {sky} = phase();
    if (!sky || diving || boss.changing > 0) return;
    calm -= dt;
    if (calm > 0) return;
    calm = sky.every;
    strike(heaven, 'bolt', {shape:'mark', ...sky}, hero);
  }
  function smitten(a) {
    if (boss.hidden || boss.changing > 0 || !boss.hp || gap(boss, {x:a.tx, y:a.ty}) > a.radius + boss.radius) return;
    if (!boss.stun) boss.poise = Math.max(1, boss.poise - boss.guard * skyShake);
    call('smitten');
    hit(boss.id, boss.maxHp * a.smite, true);
  }
  function swarm(enemy, hero, dt) {
    if (rest(enemy, dt)) return;
    const mind = minds.get(enemy);
    if (mind.cast) return;
    enemy.facing = hero.x < enemy.x ? -1 : 1;
    mind.wait -= dt;
    const busy = attacks.filter(a => a.owner !== boss.id && !a.resolved && !a.cancelled).length;
    if (mind.wait <= 0 && gap(enemy, hero) <= broodMove.reach && busy < 2) {
      mind.cast = strike(enemy, 'bite', broodMove, hero);
      mind.wait = broodMove.rest;
      return;
    }
    walk(enemy, hero, broodling.speed, 46, dt);
    for (const other of brood()) {
      const near = gap(enemy, other);
      if (other === enemy || near >= 40) continue;
      const push = (40 - near) * Math.min(1, dt * 5);
      Object.assign(enemy, place(enemy.x + (near ? (enemy.x - other.x) / near : 1) * push, enemy.y + (near ? (enemy.y - other.y) / near : 0) * push));
    }
  }

  function advance(a, hero, dt) {
    if (a.cancelled) return;
    const owner = enemies.find(enemy => enemy.id === a.owner) ?? heaven;
    a.age += dt;
    const lead = a === (owner === boss ? cast : minds.get(owner)?.cast);
    if (lead) owner.windup = clamp(a.age / a.windup, 0, 1);
    const after = a.age - a.windup;
    if (after < 0) return;
    const wound = power => {
      const raw = Math.round(lord.attack * power), taken = onDamage?.(raw, a) ?? raw;
      if (taken > 0) notify('hurt', owner, a.skill, '', hero, {amount:taken});
    };
    if (a.resolved) {
      if (!a.linger || after < a.tick || after > a.linger) return;
      a.tick += burnTick;
      if (!hero.dashing && !(hero.jumpHeight >= 11) && lordThreatHits(a, hero)) wound(a.burn);
      return;
    }
    const land = zone => {
      if (a.struck || hero.dashing || a.low && hero.jumpHeight >= 11 || !lordThreatHits(zone, hero)) return;
      a.struck = true;
      wound(a.power);
    };
    if (a.travel) {
      const part = Math.min(1, after / a.travel), {x, y} = owner;
      owner.x = a.x + (a.tx - a.x) * part;
      owner.y = a.y + (a.ty - a.y) * part;
      land({...a, x, y, tx:owner.x, ty:owner.y});
      if (part < 1) return;
    } else land(a);
    a.resolved = true;
    notify('impact', owner, a.skill, '', {x:a.tx, y:a.ty});
    if (a.smite) smitten(a);
    if (!lead) return;
    if (owner === boss) cast = undefined;
    else minds.get(owner).cast = undefined;
    owner.windup = 0;
    owner.skill = '';
  }

  function update(dt, hero) {
    if (!(dt > 0 && Number.isFinite(dt))) return;
    while (dt > 0 && !won && hero.hp !== 0) {
      const step = Math.min(1 / 30, dt);
      dt -= step;
      elapsed += step;
      for (const key of Object.keys(status)) status[key] = Math.max(0, status[key] - step);
      while (events.length && elapsed - events[0].at > .36) events.shift();
      call('start');
      decide(hero, step);
      storm(hero, step);
      for (const enemy of brood()) swarm(enemy, hero, step);
      for (let i = attacks.length - 1; i >= 0 && !won; i--) {
        const a = attacks[i];
        advance(a, hero, step);
        if (a.cancelled || a.age > a.windup + (a.travel ?? 0) + Math.max(.34, a.linger ?? 0)) attacks.splice(i, 1);
      }
      for (let i = enemies.length - 1; i > 0; i--) if (!enemies[i].hp) minds.delete(enemies.splice(i, 1)[0]);
    }
  }
  const snapshot = () => ({enemies:enemies.map(enemy => ({...enemy})), attacks:attacks.filter(a => !a.cancelled).map(a => ({...a})),
    elapsed, status:{...status}, won, events:events.slice()});
  return {enemies, attacks, events, status, hit, bind, stun, slow() {}, update, snapshot,
    artifactHeal:(hero, amount) => notify('heal', hero, 'artifact', '', hero, {amount}),
    get won() { return won; }, get elapsed() { return elapsed; }};
}
