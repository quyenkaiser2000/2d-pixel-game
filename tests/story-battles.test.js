import assert from 'node:assert/strict';
import test from 'node:test';
import {createRegionalHunts} from '../scripts/regional-hunts.mjs';
import {restorePlayer} from '../src/characters/player-save.js';
import {huntCamps} from '../src/maps/regional-hunts.js';
import {beastKinds, beastMoves, coldRules, createBeastBattle, markSeconds} from '../src/story/beast-battle.js';
import {createEscortBattle, escortRules, escortWorld, laneAt} from '../src/story/escort-stage.js';
import {createStoryDuel, storyFailure, storyScenes} from '../src/story/scenes.js';
import {caveMoves, caveWorld, createCaveBattle} from '../src/story/cave-stage.js';
import {createLordBattle, lordThreatHits, surfaceStun} from '../src/story/lord-battle.js';
import {createMagmaBattle, magmaLord, magmaMoves, magmaWorld} from '../src/story/magma-stage.js';
import {createMoonBattle, moonMoves, moonPillars, moonWorld} from '../src/story/moon-stage.js';
import {createSerpentBattle, serpentMoves, serpentWorld} from '../src/story/serpent-stage.js';
import {createStormBattle, stormMoves, stormWorld} from '../src/story/storm-stage.js';
import {createWindBattle, windCenter, windWorld} from '../src/story/wind-stage.js';
import {createWolfBattle, wolfFoe, wolfWorld} from '../src/story/wolf-stage.js';

function storyPlayer(tier = 'luyen-khi-6') {
  return restorePlayer({tier, spiritRoots:{awakened:true, rootIds:['kim', 'moc'], primaryId:'kim'},
    cultivation:{progress:0, initiation:{learned:true, practiced:true, element:'kim'}}}).player;
}
const hero = (x, y, extra) => ({x, y, hp:300, jumpHeight:0, ...extra});
const run = (battle, who, seconds, each) => {
  for (let t = 0; t < seconds; t += 1 / 30) {
    battle.update(1 / 30, who);
    if (each?.(battle) === false) return;
  }
};
const clear = battle => { for (const enemy of battle.enemies) battle.hit(enemy.id, 9999); };
const single = (mobs, options) => createBeastBattle({waves:[{name:'Một đợt', mobs}], attack:40, center:{x:400, y:300},
  bounds:{left:0, right:800, top:0, bottom:600}, ...options});

test('Lý do thua nói đúng chuyện vừa xảy ra', () => {
  const {escort} = storyScenes;
  assert.equal(storyFailure(escort, {hp:0}, {}), escort.lostText);
  assert.equal(storyFailure(escort, {hp:50}, {lost:true}), escort.fallText);
  assert.equal(storyFailure(escort, {hp:50}, {}), escort.limitText);
});

test('Sân của các trận riêng: chỗ đứng và chỗ yêu thú trồi lên đều đi được', () => {
  for (const world of [wolfWorld, escortWorld, windWorld, serpentWorld, moonWorld, caveWorld, magmaWorld, stormWorld]) assert.ok(world.canWalk(...world.spawn), world.title);
  assert.ok(wolfWorld.canWalk(...wolfFoe.at));
  for (let x = 160; x <= 1420; x += 20) assert.ok(escortWorld.canWalk(x, laneAt(x)), `${x}`);
  assert.ok(windWorld.canWalk(windCenter.x, windCenter.y));
});

test('Tuyết Lang Vương: một con sói đầu đàn, hạ nó là thắng', () => {
  const battle = createWolfBattle({onDamage:() => 0});
  const [king] = battle.enemies;
  assert.equal(king.name, wolfFoe.name);
  assert.equal(king.maxHp, wolfFoe.stats[0]);
  battle.update(1 / 30, hero(...wolfWorld.spawn));
  battle.hit(king.id, king.maxHp / 2);
  assert.equal(battle.won, false);
  run(battle, hero(...wolfWorld.spawn), 20, () => { for (const {id, hp} of battle.enemies) if (hp > 0) battle.hit(id, 9999); return !battle.won; });
  assert.equal(battle.won, true);
});

test('Yêu thú báo chỗ trồi lên, báo đòn rồi mới đánh; bước ra khỏi dấu thì không trúng', () => {
  for (const [kind, {moves, hp}] of Object.entries(beastKinds)) {
    assert.ok(hp > 0 && moves.every(move => beastMoves[move]), kind);
    for (const move of moves) assert.ok(beastMoves[move].windup >= .6, `${kind} ${move}`);
  }
  const hits = [];
  const battle = single([['thuy-tuc-oa', 150, 0]], {onDamage:raw => { hits.push(raw); return raw; }});
  const who = hero(400, 300);
  run(battle, who, 1.2 + markSeconds * .8);
  assert.equal(battle.enemies.length, 0);
  assert.equal(battle.marks.length, 1);
  run(battle, who, 12, () => !battle.attacks.length);
  const [leap] = battle.attacks;
  assert.equal(leap.skill, 'leap');
  Object.assign(who, {x:leap.tx, y:leap.ty + 120});
  run(battle, who, leap.windup + .1);
  assert.deepEqual(hits, []);
  run(battle, who, 12, () => !hits.length);
  assert.deepEqual(hits, [40]);
});

test('Hộ tống: yêu thú nhắm Mạc Tầm, chém trúng hay đứng chắn thì nó quay sang người chơi', () => {
  const player = hero(440, 480);
  const battle = createBeastBattle({onDamage:() => 0, waves:[{name:'', mobs:[['vu-lan-ngu', -200, 0]]}], attack:40, bounds:{left:0, right:800, top:0, bottom:600}, center:{x:400, y:300},
    ward:{id:'nguoi', name:'Người', x:500, y:300, hp:200, stops:[490], exit:480, pace:60, lane:() => 300}});
  const next = () => {
    run(battle, player, 6, () => battle.attacks.length > 0);
    run(battle, player, 12, () => !battle.attacks.length);
    return battle.attacks[0];
  };
  const first = next();
  assert.ok(Math.abs(first.ty - 300) < 40, 'lao về phía người được hộ tống');
  run(battle, player, 1.5);
  assert.ok(battle.ward.hp < 200);
  const [fish] = battle.enemies;
  Object.assign(player, {x:fish.x, y:fish.y + 160});
  battle.hit(fish.id, 1);
  const second = next();
  assert.ok(second.ty > second.y + 60, 'quay sang người vừa chém');
  Object.assign(player, {x:780, y:580});
  battle.ward.hp = 1;
  run(battle, player, 30, () => !battle.lost);
  assert.equal(battle.lost, true);
  assert.equal(battle.won, false);
  assert.equal(battle.hit(fish.id, 50), 0);
});

test('Hộ tống: đủ ba đợt và tới cuối bến mới thắng, giữa các đợt Mạc Tầm hồi một phần', () => {
  const battle = createEscortBattle({onDamage:() => 0});
  const seen = new Set();
  assert.equal(battle.ward.hp, escortRules.wardHp);
  battle.ward.hp = 100;
  run(battle, {...hero(0, 0), get x() { return battle.ward.x + 40; }, get y() { return battle.ward.y; }}, 150, () => {
    if (battle.wave.fighting) seen.add(battle.wave.index);
    clear(battle);
    return !battle.won;
  });
  assert.deepEqual([...seen], [0, 1, 2]);
  assert.equal(battle.won, true);
  assert.ok(battle.ward.hp > 200 && battle.ward.hp <= escortRules.wardHp);
  // Bỏ người được hộ tống lại phía sau thì người đó đứng chờ.
  const left = createEscortBattle({onDamage:() => 0});
  run(left, hero(200, 330), 6);
  assert.equal(left.wave.index, -1);
  assert.equal(left.ward.moving, false);
});

test('Hàn khí: tăng dần, hạ hàn linh thì tan bớt, đầy thì mất khí huyết; hết năm đợt là thắng', () => {
  const taken = [];
  const battle = createWindBattle({onDamage:(raw, {skill}) => { taken.push(skill); return raw; }});
  const far = hero(130, 540);
  run(battle, far, 1.4 + 100 / coldRules.rise);
  assert.equal(battle.cold, 100);
  run(battle, far, 2.2);
  assert.ok(taken.includes('cold'));
  const [foe] = battle.enemies;
  battle.hit(foe.id, 9999);
  assert.equal(Math.round(battle.cold), 100 - coldRules.kill);

  const quick = createWindBattle({onDamage:() => 0});
  let waves = 0;
  run(quick, hero(windCenter.x, windCenter.y), 90, () => {
    waves = Math.max(waves, quick.wave.index + 1);
    clear(quick);
    return !quick.won;
  });
  assert.equal(waves, 5);
  assert.equal(quick.won, true);
  assert.ok(quick.cold < 100);
});

test('Kiếm tu ấn giả: khí huyết dày hơn chủ nhân, sức đánh nhẹ dần với người đã lên cao', () => {
  const player = storyPlayer(), strong = storyPlayer('truc-co-3');
  const {force, vigor} = storyScenes.ledger.foe;
  assert.ok(force(player) > force(strong));
  assert.ok(force(player) * player.stats.attack < player.stats.attack / 2);
  assert.ok(vigor(player) > 1.5 && vigor(player) > vigor(strong));
  const duel = createStoryDuel(player, {scene:'ledger', now:0});
  const [foe] = duel.state().enemies;
  assert.equal(foe.maxHp, Math.round(player.stats.maxHp * vigor(player)));
  assert.equal(duel.state().won, false);
});

test('Phù Ảnh không tự lao vào người đi ngang, bị đánh mới đánh lại', () => {
  const map = 'rung-tuyet', camp = huntCamps.get(map).find(({id}) => id === 'phu-anh');
  assert.equal(camp.passive, true);
  const hunts = createRegionalHunts(new Map([[map, () => true]]), {store:async () => {}, notify() {}, hitPlayer() {}});
  const [x, y] = camp.points[0], start = Date.now();
  const walker = {accountId:1, stats:{attack:14, defense:12, maxHp:240, maxQi:20, maxStamina:100}, map, state:{x:x + 26, y, d:1}, stateAt:start, trail:[], health:{hp:240, deadUntil:0, lastCombatAt:0}};
  const ghost = hunts.nearby(map, walker.state).find(({key}) => key === 'phu-anh:1');
  let now = start;
  const wait = seconds => { for (const end = now + seconds * 1000; now < end; now += 100) { walker.stateAt = now; hunts.tick([walker], now, .1); } };
  wait(5);
  assert.equal(ghost.snapshot(now).phase, 'idle');
  ghost.hit(walker, .2, now);
  let angry = false;
  for (let i = 0; i < 40 && !angry; i++) { wait(.1); angry = ghost.snapshot(now).phase !== 'idle'; }
  assert.ok(angry);
});

test('Đại yêu: đòn nào cũng báo trước, ra khỏi dấu thì không trúng', () => {
  for (const moves of [serpentMoves, moonMoves, caveMoves, magmaMoves, stormMoves]) for (const [id, move] of Object.entries(moves)) assert.ok(move.windup >= .8 && move.tip, id);
  for (const create of [createSerpentBattle, createMoonBattle, createCaveBattle, createMagmaBattle, createStormBattle]) {
    const hits = [], battle = create({onDamage:raw => { hits.push(raw); return raw; }});
    const who = hero(480, 420);
    // Luôn bước tới chỗ không có dấu nào phủ lên.
    run(battle, who, 60, () => {
      const danger = point => battle.attacks.some(a => (!a.resolved || a.linger) && !a.cancelled && (a.travel ? lordThreatHits({...a, radius:a.radius + 14}, point) : lordThreatHits({...a, radius:a.radius + 8, inner:(a.inner ?? 0) - 8}, point)));
      if (!danger(who)) return;
      for (let r = 20; r < 330; r += 20) for (let a = 0; a < 16; a++) {
        const point = {x:Math.max(150, Math.min(810, who.x + Math.cos(a) * r)), y:Math.max(150, Math.min(520, who.y + Math.sin(a) * r))};
        if (!danger(point)) return void Object.assign(who, point);
      }
    });
    assert.deepEqual(hits, []);
    const still = hero(480, 420);
    run(battle, still, 30, () => !hits.length);
    assert.ok(hits.length);
  }
});

test('Đại yêu: nhảy tránh được đòn quét, vành nguyệt luân thì áp sát là an toàn', () => {
  const zone = {shape:'ring', tx:0, ty:0, radius:236, inner:84};
  assert.equal(lordThreatHits(zone, {x:40, y:0}), false);
  assert.equal(lordThreatHits(zone, {x:150, y:0}), true);
  assert.equal(lordThreatHits(zone, {x:260, y:0}), false);
  const hits = [], lord = {id:'thu', name:'Thử', x:0, y:0, hp:1000, attack:10, defense:0, radius:20, speed:0};
  const battle = createLordBattle({lord, moves:{quet:{shape:'slam', windup:.8, radius:90, power:1, rest:1, low:true}}, phases:[{from:1, moves:['quet']}],
    bounds:{left:-300, right:300, top:-300, bottom:300}, onDamage:raw => { hits.push(raw); return raw; }});
  run(battle, hero(30, 0, {jumpHeight:20}), 8);
  assert.deepEqual(hits, []);
  run(battle, hero(30, 0), 4);
  assert.ok(hits.length);
});

test('Xà Quân: lặn xuống thì phải hạ hết rắn con, trồi lên là choáng; không cú đánh nào nhảy qua pha', () => {
  const battle = createSerpentBattle({onDamage:() => 0}), [boss] = battle.enemies, who = hero(480, 420);
  assert.ok(battle.hit(boss.id, 999999) < boss.maxHp);
  assert.equal(boss.hidden, true);
  assert.equal(battle.hit(boss.id, 500), 0);
  const low = boss.hp;
  run(battle, who, 6);
  assert.ok(boss.hp > low, 'rắn con nuôi máu');
  assert.ok(boss.hp <= boss.maxHp * .64);
  for (const enemy of battle.enemies.slice(1)) battle.hit(enemy.id, 9999);
  assert.equal(boss.hidden, false);
  assert.equal(boss.stun, surfaceStun);
  battle.hit(boss.id, 999999);
  assert.equal(boss.phase, 3);
  for (const enemy of battle.enemies.slice(1)) battle.hit(enemy.id, 9999);
  battle.hit(boss.id, 999999);
  assert.equal(battle.won, true);
});

test('Trấn Linh: ba trụ ứng với ba pha, pha sau thêm nguyệt luân và hàn quang', () => {
  const battle = createMoonBattle({onDamage:() => 0}), [boss] = battle.enemies, who = hero(480, 420), seen = [new Set(), new Set(), new Set()];
  for (let phase = 1; phase <= moonPillars.length; phase++) {
    assert.equal(boss.phase, phase);
    run(battle, who, 40, () => { if (boss.skill) seen[phase - 1].add(boss.skill); });
    battle.hit(boss.id, 999999);
  }
  assert.ok(!seen[0].has('halo') && seen[1].has('halo') && !seen[1].has('frost') && seen[2].has('frost'));
  assert.equal(battle.won, true);
});

// Đại yêu thử, đứng yên một chỗ, chỉ có đúng bộ chiêu đưa vào.
const lab = (moves, {onDamage = () => 0, phases = [{from:1, moves:Object.keys(moves)}], ...lord} = {}) => createLordBattle({moves, phases, onDamage,
  lord:{id:'thu', name:'Thử', x:0, y:0, hp:1000, attack:100, defense:0, radius:20, speed:0, ...lord}, bounds:{left:-300, right:300, top:-300, bottom:300}});

test('Kiếm trận: lượt đầu phủ chỗ đang đứng, né sang luồng bên cạnh rồi né về thì không trúng', () => {
  const quet = {shape:'row', windup:1, radius:30, power:1, near:900, count:2, stagger:.8, rest:9};
  for (const across of [false, true]) {
    const hits = [], battle = lab({quet:{...quet, across}}, {onDamage:raw => { hits.push(raw); return raw; }}), who = hero(40, 40);
    run(battle, who, 5, () => !battle.attacks.length);
    const lanes = battle.attacks.slice(), under = () => lanes.filter(a => lordThreatHits(a, who));
    assert.equal(lanes.length, 10);
    assert.ok(under().every(a => a.age > -.1), 'luồng dưới chân đánh ngay lượt đầu');
    who[across ? 'y' : 'x'] += 60;
    assert.ok(under().every(a => a.age < -.7), 'luồng bên cạnh chờ lượt sau');
    run(battle, who, 1.2);
    who[across ? 'y' : 'x'] -= 60;
    run(battle, who, 1.5);
    assert.deepEqual(hits, []);
    const still = [], other = lab({quet:{...quet, across}}, {onDamage:raw => { still.push(raw); return raw; }});
    run(other, hero(40, 40), 4);
    assert.deepEqual(still, [100]);
  }
});

test('Vũng lửa: còn cháy sau khi đá rơi, đứng trong đó mất máu dần, bước ra hoặc nhảy thì thôi, hết giờ thì tắt', () => {
  const da = {shape:'mark', windup:.8, radius:50, power:1, near:900, linger:2, burn:.3, rest:30};
  const burnt = move => {
    const hits = [], battle = lab({da}, {onDamage:(raw, a) => { hits.push(raw); return raw; }}), who = hero(100, 0);
    run(battle, who, 5, () => !battle.attacks.some(a => a.resolved));
    move(who);
    run(battle, who, 5);
    assert.equal(battle.attacks.length, 0);
    return hits;
  };
  const stay = burnt(() => {});
  assert.equal(stay[0], 100);
  assert.ok(stay.length >= 4 && stay.length <= 5 && stay.slice(1).every(raw => raw === 30), String(stay));
  assert.deepEqual(burnt(who => { who.x = 200; }), [100]);
  assert.deepEqual(burnt(who => { who.jumpHeight = 20; }), [100]);
});

test('Hỏa Quy: mai cản bớt sát thương nhưng đánh dồn vẫn lật ngửa được, lúc đó đòn vào đủ và mạnh hơn', () => {
  const battle = createMagmaBattle({onDamage:() => 0}), [boss] = battle.enemies;
  assert.equal(battle.hit(boss.id, 100), Math.round(100 * magmaLord.shell));
  let blows = 0;
  while (!boss.stun && blows < 500) { battle.hit(boss.id, 100); blows++; }
  assert.equal(boss.stun, magmaLord.daze);
  assert.ok(boss.hp > boss.maxHp * .64, 'lật ngửa trước khi hết pha đầu');
  assert.ok(battle.events.some(({text}) => text === magmaLord.broken));
  assert.equal(battle.hit(boss.id, 100), 150);
});

test('Kiếp lôi: giáng theo nhịp xuống chỗ người chơi, dẫn vào Hắc Giao thì nó cũng trúng và lung lay thế', () => {
  const sky = {every:3, windup:1, radius:50, power:1, smite:.02};
  const storm = x => {
    const hits = [], battle = lab({cho:{shape:'slam', windup:1, radius:10, power:1, near:0, rest:9}}, {onDamage:(raw, a) => { hits.push(a.skill); return raw; }, phases:[{from:1, moves:['cho'], sky}]}), who = hero(x, 0);
    let early = Infinity;
    run(battle, who, 12, () => { if (battle.attacks.some(a => a.smite)) early = Math.min(early, battle.elapsed); });
    return {hits, early, boss:battle.enemies[0]};
  };
  const near = storm(40), far = storm(250);
  assert.ok(near.early > 1.5, 'vào trận còn kịp nhìn quanh');
  assert.ok(far.hits.length >= 3 && far.hits.every(skill => skill === 'bolt'));
  assert.equal(far.boss.hp, 1000);
  assert.ok(near.boss.hp <= 1000 - 20 * 3 && near.boss.poise < near.boss.guard);
  // Hai pha sau sét giáng dồn hơn.
  const every = [], battle = createStormBattle({onDamage:() => 0}), [boss] = battle.enemies, who = hero(480, 420);
  for (let phase = 1; phase <= 3; phase++) {
    const at = new Set();
    run(battle, who, 30, () => { for (const a of battle.attacks) if (a.smite) at.add(a.id); });
    every.push(at.size);
    battle.hit(boss.id, 999999);
  }
  assert.ok(every[0] < every[1] && every[1] < every[2], String(every));
  assert.equal(battle.won, true);
});
