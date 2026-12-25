import assert from 'node:assert/strict';
import test from 'node:test';
import {createRegionalHunts} from '../scripts/regional-hunts.mjs';
import {restorePlayer} from '../src/characters/player-save.js';
import {huntCamps} from '../src/maps/regional-hunts.js';
import {chapterOneKey, chapterOneView, mainPath} from '../src/quests/chapter-one.js';
import {beastKinds, beastMoves, coldRules, createBeastBattle, markSeconds} from '../src/story/beast-battle.js';
import {createEscortBattle, escortRules, escortWorld, laneAt} from '../src/story/escort-stage.js';
import {createStoryDuel, storyFailure, storyRefusal, storyRewards, storyScenes, winStory} from '../src/story/scenes.js';
import {createWindBattle, windCenter, windWorld} from '../src/story/wind-stage.js';
import {createWolfBattle, wolfFoe, wolfWorld} from '../src/story/wolf-stage.js';

function storyPlayer(step, tier = 'luyen-khi-6', work = []) {
  const at = mainPath.findIndex(entry => entry.step === step);
  const done = mainPath.slice(0, at).filter(entry => !entry.complete).map(entry => entry.event);
  return restorePlayer({tier, spiritRoots:{awakened:true, rootIds:['kim', 'moc'], primaryId:'kim'},
    cultivation:{progress:0, initiation:{learned:true, practiced:true, element:'kim'}},
    journeys:{'tong-mon':{sealed:true}, [chapterOneKey]:{flags:done, work:['gate-errand/1', ...work]}}}).player;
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

test('Mỗi cảnh riêng chỉ vào được đúng lúc và thắng thì ghi đúng bước', () => {
  const next = {'wolf-king':'sect-unseal', rescue:'cultivate-6', escort:'sect-ledger', ledger:'sect-wind', wind:undefined};
  for (const [id, spec] of Object.entries(storyScenes)) {
    for (const key of ['title', 'label', 'art', 'back', 'entering', 'leaving', 'limitText', 'lostText']) assert.ok(spec[key], `${id}.${key}`);
    for (const key of ['won', 'lost', 'leaveNote']) assert.ok(spec.texts[key], `${id}.${key}`);
    if (!spec.step) continue;
    const player = storyPlayer(spec.step, id === 'wolf-king' ? 'luyen-khi-4' : id === 'rescue' ? 'luyen-khi-5' : 'luyen-khi-6');
    assert.equal(storyRefusal(player, id), undefined, id);
    for (const other of Object.keys(storyScenes)) if (storyScenes[other].step && other !== id) assert.ok(storyRefusal(player, other), `${id} → ${other}`);
    const stones = player.currency.linhThach;
    assert.equal(winStory(player, id).changed, true);
    assert.equal(player.currency.linhThach - stones, storyRewards(id)[0].amount);
    if (next[id]) assert.equal(chapterOneView(player).step, next[id]);
    assert.ok(storyRefusal(player, id), id);
  }
  assert.ok(storyRefusal(storyPlayer('lake-rescue', 'luyen-khi-5'), 'hunt'));
  assert.equal(storyRefusal(storyPlayer('lake-escort'), 'hunt'), undefined);
  assert.ok(storyRefusal(storyPlayer('lake-escort'), 'constructor'));
});

test('Lý do thua nói đúng chuyện vừa xảy ra', () => {
  const {escort} = storyScenes;
  assert.equal(storyFailure(escort, {hp:0}, {}), escort.lostText);
  assert.equal(storyFailure(escort, {hp:50}, {lost:true}), escort.fallText);
  assert.equal(storyFailure(escort, {hp:50}, {}), escort.limitText);
});

test('Sân của các trận riêng: chỗ đứng và chỗ yêu thú trồi lên đều đi được', () => {
  for (const world of [wolfWorld, escortWorld, windWorld]) assert.ok(world.canWalk(...world.spawn), world.title);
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
  const player = storyPlayer('sect-ledger'), strong = storyPlayer('sect-ledger', 'truc-co-3');
  const {force, vigor} = storyScenes.ledger.foe;
  assert.ok(force(player) > force(strong));
  assert.ok(force(player) * player.stats.attack < player.stats.attack / 2);
  assert.ok(vigor(player) > 1.5 && vigor(player) > vigor(strong));
  const duel = createStoryDuel(player, {scene:'ledger', now:0});
  const [foe] = duel.state().enemies;
  assert.equal(foe.maxHp, Math.round(player.stats.maxHp * vigor(player)));
  assert.equal(duel.state().won, false);
});

test('Dẹp xong ổ trùng thì Thanh Đằng Yêu Tướng vào trận với ít khí huyết hơn', () => {
  const boss = work => Math.max(...createStoryDuel(storyPlayer('lake-rescue', 'luyen-khi-5', work), {scene:'rescue', now:0}).state().enemies.map(({maxHp}) => maxHp));
  assert.ok(boss(['lake-channel/5']) < boss([]));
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
