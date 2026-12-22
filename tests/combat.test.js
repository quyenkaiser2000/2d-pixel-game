import {advanceMoonSword,moonSwordSweepStages,moonSwordTilt} from '../src/skills/moon-sword.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getSpiritStones } from '../src/characters/currency.js';
import { recordCultivationBreakthrough } from '../src/characters/cultivation.js';
import { cultivationTiers, foundationTier } from '../src/characters/cultivation-tiers.js';
import { createSwordsman } from '../src/characters/swordsman.js';
import { applyEquipment, applyPlayerTier, createPlayer } from '../src/characters/player.js';
import { createSnowWolf } from '../src/npcs/snow-wolf.js';
import { bodyBook } from '../src/skills/body-combat.js';
import { createCombat } from '../src/skills/combat.js';
import { createSkillCasting } from '../src/skills/skill-casting.js';
import { advanceHeavenSword, getHeavenSwordProfile } from '../src/skills/heaven-sword.js';
import { flyingSwordEffect } from '../src/skills/flying-sword.js';
import { techniques } from '../src/skills/sword-combo.js';
import {
  calculateCombatPower, calculateDamageReduction, calculateHitDamage, calculateSwordComboDamage
} from '../src/skills/combat-stats.js';

function prepareCombat(spawn = [100, 100], tier, lootRoll = () => .5, terrain = {}, combatOptions = {}) {
  const axes = {x: 0, y: 0};
  const input = {axes: () => axes};
  const canWalk = () => true;
  const leavesFootprint = () => false;
  const character = createSwordsman(spawn, canWalk, leavesFootprint, input, undefined, createPlayer(tier));
  const {hero} = character;
  const world = {canWalk, leavesFootprint, trainingPosts: [], bridgeY: 292, riverX: () => 240, riverHalfWidth: 30, ...terrain};
  const noEffect = () => {};
  const effects = {
    update: noEffect, beginSwordWind: noEffect, scatterPowder: noEffect,
    burst: noEffect, impact: {force: 0}, reducedEffects: {matches: true}
  };
  const heroHUD = {};
  const hud = {
    showStatus: noEffect,
    showHero: ({hp, stamina}, combatPower) => Object.assign(heroHUD, {hp, stamina, combatPower}),
    showTarget: noEffect,
    dashButton: {
      getAttribute: noEffect, setAttribute: noEffect, classList: {toggle: noEffect},
      style: {getPropertyValue: noEffect, setProperty: noEffect}
    },
    dashCountdown: {},
    comboCount: {}
  };
  const combat = createCombat(character, world, input, effects, hud, {
    canAct: () => hero.hp > 0,
    targetDirection: () => enemy.targetDirection(),
    bodyMonster: () => enemy.bodyTarget(),
    hitEnemy: (technique, axis) => enemy.hitWolf(technique, axis),
    hitSpiritSkill: (cast, start, end) => enemy.hitSpiritSkill(cast, start, end),
    flyingSwordTargets: () => {
      const target = enemy.flyingSwordTarget();
      return target ? [target] : [];
    },
    spiritTarget: () => enemy.encounter.targeted ? enemy.wolf : undefined,
    ...combatOptions
  });
  const enemy = createSnowWolf(world, hero, combat.fight, combat, effects, hud, input, effects.reducedEffects, lootRoll);
  const advanceFrames = frames => {
    for (let i = 0; i < frames; i++) combat.update(.05);
  };
  const advanceEncounterFrame = () => {
    const {x, y} = hero;
    const wasDashing = combat.dash.active;
    combat.update(.05);
    enemy.updateWolf(.05, wasDashing, x, y);
    combat.updateHUD();
  };
  return {combat, hero, enemy, axes, heroHUD, advanceFrames, advanceEncounterFrame};
}

test('Chỉ đệm lướt hoặc nhảy trong 100 ms cuối khi nằm, thực hiện lệnh lúc đứng dậy', t => {
  let now = 1000;
  t.mock.method(performance,'now',() => now);
  for (const action of ['requestDash','requestJump']) {
    const {combat,hero,axes} = prepareCombat();
    combat.applyKnockdown(.4);
    axes.x = 1;
    combat[action]();
    now += 310;
    combat.update(.016);
    assert.equal(hero.x,100);
    assert.equal(combat.dash.active,false);
    assert.equal(hero.jumpProgress,undefined);
    combat[action]();
    combat.update(.016);
    assert.equal(combat.dash.active,false);
    assert.equal(hero.jumpProgress,undefined);
    now += 91;
    combat.update(.016);
    if (action === 'requestDash') assert.equal(combat.dash.active,true);
    else assert.ok(hero.jumpProgress > 0);
  }
});

test('Nhảy tại chỗ, lướt trên không theo hướng mới và nối đòn khi tiếp đất', () => {
  const {combat, hero, axes, advanceFrames} = prepareCombat();
  assert.equal(combat.requestJump(), true);
  advanceFrames(3);
  assert.equal(hero.x, 100);
  assert.ok(hero.jumpHeight > 12);
  assert.equal(combat.requestJump(), false);
  axes.x=1;
  combat.requestDash();
  assert.equal(hero.stamina, 80);
  assert.equal(hero.airDashing, true);
  assert.equal(combat.attack(), true);
  assert.equal(combat.fight.index, -1);
  advanceFrames(5);
  combat.requestDash();
  assert.equal(hero.stamina, 80);
  assert.ok(hero.x > 150);
  advanceFrames(2);
  assert.equal(hero.jumpHeight, 0);
  assert.equal(hero.jumpProgress, undefined);
  assert.equal(hero.airDashing, false);
  assert.equal(combat.fight.index, 0);
});

test('Lướt trên không dừng trước vật cản và chậm lại khi bật từ dưới đầm', () => {
  const dry = prepareCombat();
  const wet = prepareCombat(undefined, undefined, undefined, {movementSpeedAt:() => .65});
  const blocked = prepareCombat(undefined, undefined, undefined, {canWalk:x => x<120 || x>122});
  for (const scene of [dry, wet, blocked]) {
    scene.axes.x=1;
    scene.combat.requestJump();
    scene.advanceFrames(3);
    scene.combat.requestDash();
    scene.advanceFrames(7);
    assert.equal(scene.hero.jumpProgress, undefined);
  }
  assert.ok(wet.hero.x < dry.hero.x);
  assert.ok(blocked.hero.x < 120);
});

test('Đứng dậy sau khi lướt vẫn nhận lệnh chém ngay', () => {
  const {combat, hero, axes, advanceFrames} = prepareCombat();
  axes.x=1;
  combat.requestDash();
  advanceFrames(5);
  assert.equal(combat.dash.active, false);
  assert.equal(hero.dashRecovery, 1);
  advanceFrames(1);
  assert.ok(hero.dashRecovery>0 && hero.dashRecovery<1);
  assert.equal(combat.attack(), true);
  assert.equal(combat.fight.index, 0);
  assert.equal(hero.dashRecovery, 0);
});

test('Lướt tiêu hao thể lực, chặn khi cạn và phục hồi sau khi ngừng lướt', () => {
  const {combat, hero, advanceFrames} = prepareCombat();
  for (const remaining of [80, 60, 40, 20, 0]) {
    combat.requestDash();
    assert.equal(combat.dash.active, true);
    assert.equal(hero.stamina, remaining);
    advanceFrames(12);
    assert.equal(combat.dash.cooldown, 0);
  }
  combat.requestDash();
  assert.equal(combat.dash.active, false);
  assert.equal(hero.stamina, 0);
  advanceFrames(30);
  assert.ok(hero.stamina >= 20);
  combat.requestDash();
  assert.equal(combat.dash.active, true);
  advanceFrames(140);
  assert.equal(hero.stamina, hero.player.stats.maxStamina);
  assert.equal(hero.qi, hero.player.stats.maxQi);
});

test('Hồi thể lực độc lập theo thời gian khi tab game ngừng vẽ', () => {
  const {combat, hero} = prepareCombat();
  hero.stamina=20;
  combat.requestDash();
  assert.equal(hero.stamina,0);

  combat.recoverStamina(.75);
  assert.equal(hero.stamina,0);
  combat.recoverStamina(.75);
  assert.equal(hero.stamina,10);
  combat.recoverStamina(10);
  assert.equal(hero.stamina,hero.player.stats.maxStamina);
  assert.equal(combat.dash.age,0);
  assert.equal(hero.x,100);
});

test('Lệnh lướt trong lúc chém chỉ trừ thể lực khi bắt đầu lướt', () => {
  const {combat, hero, advanceFrames} = prepareCombat();
  combat.attack();
  combat.requestDash();
  assert.equal(combat.dash.active, false);
  assert.equal(hero.stamina, hero.player.stats.maxStamina);
  advanceFrames(6);
  assert.equal(combat.dash.active, true);
  assert.equal(hero.stamina, hero.player.stats.maxStamina - 20);
});

// Chém liên tục từng combo đến khi hạ sói (Kiếm Khí đã giảm còn một phần năm sát thương).
function killWolf(combat, enemy, advanceFrames) {
  for (let combo = 0; combo < 20 && enemy.encounter.outcome !== 'won'; combo++) {
    for (let strike = 0; strike < 3; strike++) combat.attack();
    advanceFrames(50);
  }
}

test('Kiếm Khí trừ 3, 4 và 6 máu của Tuyết Lang, hạ quái ở đòn thứ 22', () => {
  const {combat, enemy, hero, advanceFrames} = prepareCombat([69, 292]);
  assert.equal(enemy.wolf.hp, 78);
  enemy.toggleTarget();
  for (let strike = 0; strike < 3; strike++) combat.attack();

  for (const [index, remainingHp] of [75, 71, 65].entries()) {
    for (let frame = 0; frame < 30 && combat.fight.hits <= index; frame++) advanceFrames(1);
    assert.equal(combat.fight.hits, index + 1);
    assert.equal(enemy.wolf.hp, remainingHp);
  }

  killWolf(combat, enemy, advanceFrames);
  assert.equal(combat.fight.hits, 22);
  assert.equal(enemy.wolf.hp, 0);
  assert.equal(enemy.encounter.outcome, 'won');
  const {equipment} = hero.player;
  assert.deepEqual(equipment.inventory, []);
  const expected = {
    fang:1, hide:1, frost:0, thorn:0, scale:0, moon:0,
    'cuc-linh-tuy':0, 'linh-thiet':0, 'phu-ho-ren':0
  };
  for (const [id,count] of Object.entries(expected)) assert.equal(equipment.materials[id],count,id);
  assert.equal(getSpiritStones(hero.player), 5);
  combat.attack();
  advanceFrames(20);
  for (const [id,count] of Object.entries(expected)) assert.equal(equipment.materials[id],count,id);
  assert.equal(getSpiritStones(hero.player), 5);
});

test('Tuyết Lang chỉ gieo và cấp vật phẩm hiếm một lần khi bị hạ', () => {
  let rolls = 0;
  const {combat, enemy, hero, advanceFrames} = prepareCombat([69, 292], cultivationTiers[6], () => {
    rolls++;
    return .001;
  });
  enemy.toggleTarget();
  killWolf(combat, enemy, advanceFrames);
  assert.equal(enemy.wolf.hp, 0);
  assert.equal(rolls, 7);
  assert.equal(hero.player.equipment.materials['kiem-bach-nha'], 1);
  assert.equal(hero.player.cultivation.initiation.alchemy.materials.core, 1);
  assert.equal(hero.player.equipment.materials['cuc-linh-tuy'], 1);
  assert.equal(hero.player.equipment.materials['phu-ho-ren'], 1);
  combat.attack();
  advanceFrames(30);
  assert.equal(rolls, 7);
  assert.equal(hero.player.equipment.materials['kiem-bach-nha'], 1);
  assert.equal(hero.player.cultivation.initiation.alchemy.materials.core, 1);
  assert.equal(hero.player.equipment.materials['cuc-linh-tuy'], 1);
  assert.equal(hero.player.equipment.materials['phu-ho-ren'], 1);
});

test('Tuyết Lang cần 17 đòn ở tầng 3, 9 ở tầng 4 và 4 ở tầng 7', () => {
  for (const [level, hits] of [[3, 17], [4, 9], [7, 4]]) {
    const {combat, enemy, advanceFrames} = prepareCombat([69, 292], cultivationTiers[level - 1]);
    enemy.toggleTarget();
    killWolf(combat, enemy, advanceFrames);
    assert.equal(combat.fight.hits, hits, `Số đòn ở tầng ${level}`);
    assert.equal(enemy.encounter.outcome, 'won');
    assert.equal(enemy.wolf.hp, 0);
  }
});

test('Tấn công từ trang bị và cường hóa tăng sát thương thực tế lẫn chiến lực trên HUD', () => {
  const sword = 'hoang-ha-weapon';
  for (const [level, attack, wolfHp, power] of [[0, 12, 74, 111], [10, 14.32, 73, 124]]) {
    const {combat, hero, enemy, heroHUD, advanceFrames} = prepareCombat([69, 292]);
    hero.player.equipment.inventory.push(sword);
    hero.player.equipment.enhancements[sword] = level;
    assert.equal(applyEquipment(hero, 'weapon', sword), true);
    assert.equal(hero.player.stats.attack, attack);
    enemy.toggleTarget();
    combat.attack();
    advanceFrames(4);
    combat.updateHUD();
    assert.equal(enemy.wolf.hp, wolfHp);
    assert.equal(heroHUD.combatPower, power);
  }
});

test('Cú vồ Tuyết Lang chịu ảnh hưởng của phòng ngự và có thể lướt né', () => {
  const playPounce = (shouldDash, defense = 3) => {
    const {combat, hero, enemy, axes, heroHUD, advanceEncounterFrame} = prepareCombat([202, 292]);
    combat.updateHUD();
    assert.deepEqual(heroHUD, {hp: 100, stamina: 100, combatPower: 100});
    hero.player.stats.defense = defense;

    for (let frame = 0; frame < 20 && enemy.wolf.state !== 'windup'; frame++) advanceEncounterFrame();
    assert.equal(enemy.wolf.state, 'windup');
    for (let frame = 0; frame < 20 && enemy.wolf.state === 'windup'; frame++) advanceEncounterFrame();
    assert.equal(enemy.wolf.state, 'lunge');

    if (shouldDash) {
      axes.x = -1;
      combat.requestDash();
      axes.x = 0;
      assert.equal(combat.dash.active, true);
    }
    for (let frame = 0; frame < 10 && !enemy.wolf.struck; frame++) advanceEncounterFrame();
    assert.equal(enemy.wolf.struck, true);
    assert.equal(enemy.encounter.dodged, shouldDash);
    return heroHUD;
  };

  assert.deepEqual(playPounce(false), {hp: 78, stamina: 100, combatPower: 100});
  assert.deepEqual(playPounce(true), {hp: 100, stamina: 80, combatPower: 100});
  assert.deepEqual(playPounce(false, 40), {hp: 88, stamina: 100, combatPower: 130});
});

test('Tuyết Lang cắn khi áp sát và gây ít sát thương hơn cú vồ', () => {
  const {enemy, hero, advanceEncounterFrame} = prepareCombat([150, 292]);
  advanceEncounterFrame();
  assert.equal(enemy.wolf.state, 'biteWindup');
  for (let frame = 0; frame < 10 && enemy.wolf.state === 'biteWindup'; frame++) advanceEncounterFrame();
  assert.equal(enemy.wolf.state, 'bite');
  assert.equal(hero.hp, 88);
});

test('Nhảy đúng lúc né được cú cắn thấp của Tuyết Lang', () => {
  const {combat, enemy, hero, advanceEncounterFrame} = prepareCombat([150, 292]);
  advanceEncounterFrame();
  assert.equal(enemy.wolf.state, 'biteWindup');
  advanceEncounterFrame();
  advanceEncounterFrame();
  combat.requestJump();
  for (let frame = 0; frame < 10 && enemy.wolf.state === 'biteWindup'; frame++) advanceEncounterFrame();
  assert.equal(enemy.wolf.state, 'bite');
  assert.equal(enemy.encounter.dodged, true);
  assert.equal(hero.hp, 100);
});

test('Hỏa tăng sát thương nhịp mở khi Kiếm Khí đánh Tuyết Lang còn nhiều máu', () => {
  const outcome = (startingHp, fire) => {
    const {combat, enemy, hero, advanceFrames} = prepareCombat([196,292], cultivationTiers[3]);
    if (fire) {
      const draws = [0,.65].values();
      assert.deepEqual(hero.player.awakenSpiritRoots(() => draws.next().value).rootIds, ['hoa']);
    }
    enemy.wolf.hp = startingHp;
    enemy.toggleTarget();
    assert.equal(combat.attack(), true);
    advanceFrames(6);
    return startingHp - enemy.wolf.hp;
  };
  assert.equal(outcome(78, false), 7);
  assert.equal(outcome(78, true), 8);
  assert.equal(outcome(54, true), 7);
});

test('Thủy tăng hồi Chân khí tự nhiên và giữ độ trễ sau khi thi triển', () => {
  // Phàm Nhân: Linh căn tính như tầng 1, thiên phú được 1/9 hiệu lực.
  const {combat, hero, advanceFrames} = prepareCombat();
  const draws = [0,.45].values();
  assert.deepEqual(hero.player.awakenSpiritRoots(() => draws.next().value).rootIds, ['thuy']);
  hero.qi = 30;
  assert.equal(combat.castSwordLunge(), true);
  advanceFrames(59);
  assert.equal(hero.qi, 30);
  advanceFrames(21);
  assert.ok(Math.abs(hero.qi - (30 + 2.1 * (1 + .2 / 9))) < 1e-9, String(hero.qi));
});

test('Mộc hồi chậm trong giao tranh và tăng hồi máu khi đã ngồi thiền', t => {
  let now = 1000;
  t.mock.method(performance, 'now', () => now);
  // Phàm Nhân: Linh căn tính như tầng 1, thiên phú được 1/9 hiệu lực.
  const {combat, hero} = prepareCombat();
  const draws = [0,.25].values();
  assert.deepEqual(hero.player.awakenSpiritRoots(() => draws.next().value).rootIds, ['moc']);
  hero.hp = 70;
  combat.markCombat();
  assert.equal(combat.toggleMeditation(), false);
  combat.advanceAmbient(.1);
  assert.equal(hero.hp, 70);
  combat.markCombat(true);
  for (let frame = 0; frame < 20; frame++) {
    now += 50;
    combat.update(.05);
  }
  assert.ok(Math.abs(hero.hp - (70 + .5 / 9)) < 1e-9, String(hero.hp));
  now += 5100;
  assert.equal(combat.toggleMeditation(), true);
  const before = hero.hp;
  combat.advanceAmbient(1);
  assert.ok(Math.abs(hero.hp - before - 10 * (1 + .25 / 9)) < 1e-9, String(hero.hp));
});

test('Phòng ngự giảm sát thương theo tỷ lệ và đòn trúng gây ít nhất 1 sát thương', () => {
  const reductionAt40 = calculateDamageReduction(40);
  const reductionAt80 = calculateDamageReduction(80);
  assert.equal(reductionAt40, .5);
  assert.ok(reductionAt80 - reductionAt40 < reductionAt40);
  assert.equal(calculateHitDamage(1, 10, 40), 5);
  assert.equal(calculateHitDamage(1, 1, 80), 1);
  assert.equal(calculateHitDamage(1, 0, 40), 0);
});

test('Chiến lực tính theo sát thương combo, sức chịu đòn và số lượt lướt', () => {
  const {stats} = createPlayer();
  assert.equal(calculateSwordComboDamage(stats), 15);
  assert.equal(calculateCombatPower(stats), 100);

  const stronger = {...stats, attack:11};
  assert.equal(calculateSwordComboDamage(stronger), 16);
  assert.equal(calculateCombatPower(stronger), 106);
  assert.equal(calculateCombatPower({...stats, maxHp:120}), 107);
  assert.equal(calculateCombatPower({...stats, maxStamina:119}), 100);
  assert.equal(calculateCombatPower({...stats, maxStamina:120}), 102);
  assert.equal(calculateCombatPower({...stats, maxQi:120}), 100);
});

test('Chỉ ghi nhận đột phá ở 100% và chỉ đặt lại tu vi một lần', () => {
  const {hero} = prepareCombat();
  const cultivation = hero.player.cultivation;
  cultivation.progress = .99;
  assert.equal(recordCultivationBreakthrough(cultivation), false);
  assert.equal(cultivation.progress, .99);
  assert.equal(cultivation.breakthroughCount, 0);

  cultivation.progress = 1;
  assert.equal(recordCultivationBreakthrough(cultivation), true);
  assert.equal(cultivation.progress, 0);
  assert.equal(recordCultivationBreakthrough(cultivation), false);
  assert.equal(cultivation.breakthroughCount, 1);
});

test('Khóa Tuyết Lang qua sông và theo dõi mục tiêu mà AI đang nhắm', () => {
  const hero = {x:399, y:292, hp:100, player:{name:'Thanh Vân'}};
  const world = {bridgeY:292, riverX:()=>240, riverHalfWidth:30, canWalk:()=>true};
  let target;
  const enemy = createSnowWolf(world, hero, {index:-1}, {}, {}, {
    showTarget: value => { target = value; }
  });

  enemy.toggleTarget();
  assert.equal(target.locked, false);
  hero.x=398;
  enemy.toggleTarget();
  assert.equal(target.locked, true);
  assert.equal(target.focusName, undefined);
  hero.x=458;
  enemy.updateEncounterHUD();
  assert.equal(target.locked, true);
  hero.x=459;
  enemy.updateEncounterHUD();
  assert.equal(target.locked, false);

  hero.x=200;
  enemy.updateWolf(0, false, hero.x, hero.y);
  enemy.toggleTarget();
  assert.equal(target.locked, true);
  assert.equal(target.focusName, hero.player.name);
  hero.x=370;
  enemy.updateWolf(0, false, hero.x, hero.y);
  enemy.updateEncounterHUD();
  assert.equal(target.locked, true);
  assert.equal(target.focusName, undefined);
});

test('Không bấm hướng (đi bằng chuột): lướt và chém theo hướng nhân vật đang đi', () => {
  const {combat, hero, advanceFrames} = prepareCombat([300, 300]);
  hero.direction = -1;                      // đang chạy sang trái theo đường đi chuột phải
  combat.requestDash();
  assert.equal(combat.dash.direction, -1);
  advanceFrames(20);
  assert.ok(hero.x < 300);
  hero.direction = -3;                      // chéo
  combat.attack();
  assert.equal(combat.fight.direction, -3);
});

test('Đang khóa mục tiêu: đi bằng phím hay bấm chuột chạy tới đều quay theo hướng đi, đứng yên mới quay về mục tiêu', () => {
  const axes = {x: 0, y: 0};
  const input = {axes: () => axes};
  let waypoint;
  const autoRun = {cancel() { waypoint = undefined; }, target: () => waypoint};
  const character = createSwordsman([300, 300], () => true, () => false, input, undefined, createPlayer(), undefined, autoRun);
  const {hero} = character;
  const noEffect = () => {};
  const effects = {update: noEffect, beginSwordWind: noEffect, scatterPowder: noEffect, burst: noEffect, impact: {force: 0}, reducedEffects: {matches: true}};
  const hud = {showStatus: noEffect, showHero: noEffect, showTarget: noEffect,
    dashButton: {getAttribute: noEffect, setAttribute: noEffect, classList: {toggle: noEffect}, style: {getPropertyValue: noEffect, setProperty: noEffect}},
    dashCountdown: {}, comboCount: {}};
  const world = {canWalk: () => true, leavesFootprint: () => false, trainingPosts: []};
  // Mục tiêu đang khóa ở bên trái.
  const combat = createCombat(character, world, input, effects, hud, {targetDirection: () => -1});

  combat.update(.05);
  assert.equal(hero.direction, -1);                 // đứng yên: nhìn về mục tiêu
  axes.x = 1;
  combat.update(.05);
  assert.equal(hero.direction, 1);                  // đi phím sang phải: quay phải, không đi lùi
  axes.x = 0;
  waypoint = {x: hero.x + 200, y: hero.y};          // chuột phải bấm một điểm bên phải
  combat.update(.05);
  combat.update(.05);
  assert.equal(hero.direction, 1);
  waypoint = undefined;
  combat.update(.05);
  assert.equal(hero.direction, -1);
});

test('Hình nộm hiện sát thương mỗi nhịp chém, làm nổi chí mạng và bỏ qua đòn hụt', () => {
  const post = {x:164,y:102,recoil:0};
  const missed = {x:37,y:102,recoil:0};
  const rolls = [.15,.149];
  const {combat,hero,advanceFrames} = prepareCombat(undefined,undefined,undefined,
    {trainingPosts:[post,missed]},{rollTrainingCritical:()=>rolls.shift()});
  hero.direction = 1;
  assert.ok(combat.attack());
  assert.ok(combat.attack());
  for (let i = 0; i < 25 && post.hitCount !== 2; i++) advanceFrames(1);
  const {attack} = hero.player.stats;
  assert.deepEqual(post.damageLabels.map(({amount,critical})=>[amount,critical]),[
    [calculateHitDamage(techniques[0].damageMultiplier,attack,0),false],
    [calculateHitDamage(techniques[1].damageMultiplier*1.5,attack,0),true]
  ]);
  assert.notEqual(post.damageLabels[0].slot,post.damageLabels[1].slot);
  assert.equal(missed.damageLabels,undefined);
  combat.advanceAmbient(.9);
  assert.deepEqual(post.damageLabels.map(label=>label.critical),[true]);
  combat.advanceAmbient(.3);
  assert.equal(post.damageLabels.length,0);
});

test('Ngự Kiếm Phi Hồng ghi từng thanh và vụ nổ với hệ số riêng trên cọc tập', () => {
  const post = {x:165,y:102,recoil:0};
  const {combat,hero,advanceFrames} = prepareCombat(undefined,undefined,undefined,
    {trainingPosts:[post]},{rollTrainingCritical:()=>1});
  hero.direction = 1;
  assert.ok(combat.castFlyingSword());
  const amounts = [];
  for (let i = 0; i < 90 && amounts.length <= flyingSwordEffect.blades; i++) {
    advanceFrames(1);
    for (const label of post.damageLabels ?? []) if (label.age <= .05) amounts.push(label.amount);
  }
  const {attack} = hero.player.stats;
  assert.equal(post.hitCount,flyingSwordEffect.blades+1);
  assert.deepEqual(amounts,[
    ...Array(flyingSwordEffect.blades).fill(calculateHitDamage(flyingSwordEffect.bladeMultiplier,attack,0)),
    calculateHitDamage(flyingSwordEffect.explosionMultiplier,attack,0)
  ]);
  assert.equal(new Set(post.damageLabels.map(label=>label.slot)).size,post.damageLabels.length);
});

test('Lưỡng Nghi Hồi Kiếm giữ tâm tại chỗ, quét ba nhịp rồi phóng kiếm theo hướng', () => {
  const posts = [
    [0,0], [100,0], [0,64], [62,0], [137,0], [137,18], [146,0]
  ].map(([dx,dy]) => ({x:100+dx, y:102+dy, recoil:0}));
  Object.assign(posts[1], {hitTechnique:2, hitDirection:-1});
  const {combat, hero, advanceFrames} = prepareCombat(undefined, undefined, undefined, {trainingPosts:posts});
  const hits = () => posts.map(post => post.hitCount ?? 0);
  const id = 'luong-nghi-hoi-kiem';
  const casting = createSkillCasting(() => 0);
  assert.ok(hero.player.skillBook.learn(id, cultivationTiers[0]));
  assert.ok(hero.player.skillBook.assign(2, id));
  hero.qi = 16;
  assert.ok(casting.cast(hero, 2, () => combat.castMoonSword()));
  assert.equal(hero.qi, 0);
  assert.equal(casting.remaining(hero.player,id), 9);
  advanceFrames(11);
  assert.ok(posts.every(post => !post.hitCount));
  assert.equal(combat.requestJump(), false);
  advanceFrames(2);
  assert.deepEqual(hits(), [0,1,1,1,0,0,0]);
  assert.equal(posts[1].hitTechnique, undefined);
  assert.equal(posts[1].hitDirection, 1);

  // Tâm trận đứng yên khi người thi triển rời đi. Mục tiêu chạy vào tâm
  // tránh được các nhịp xoay còn lại nhưng trúng lúc sáu kiếm thu về.
  hero.x += 200;
  posts[3].x = 110;
  advanceFrames(5);
  assert.deepEqual(hits(), [0,2,2,1,0,0,0]);
  advanceFrames(4);
  assert.deepEqual(hits(), [0,3,3,1,0,0,0]);
  advanceFrames(10);
  assert.deepEqual(hits(), [1,3,3,2,0,0,0]);

  // Kiếm cần thời gian bay tới đích. Giữa hai hướng và ngoài tầm đều an toàn.
  advanceFrames(4);
  assert.deepEqual(hits(), [1,4,3,2,0,0,0]);
  // Mục tiêu đã trúng chuyển tới hướng khác trước khi kiếm tới, không bị tính lần hai.
  Object.assign(posts[1], {x:168,y:102 + 68*Math.sqrt(3)*moonSwordTilt});
  advanceFrames(3);
  assert.deepEqual(hits(), [1,4,3,2,1,0,0]);
  advanceFrames(15);
  assert.deepEqual(hits(), [1,4,3,2,1,0,0]);
});

test('Vành quét của Lưỡng Nghi Hồi Kiếm dẹt theo mặt sàn, đúng bằng vòng báo', () => {
  const {inner,outer,at} = moonSwordSweepStages[0];
  for (const angle of [0,.7,Math.PI/2,2.5,4]) {
    const place = (key,r) => ({key,x:300+Math.cos(angle)*r,y:200+Math.sin(angle)*r*moonSwordTilt});
    const targets = [place('tâm',inner-1),place('vành trong',inner+1),place('vành ngoài',outer-1),place('ngoài',outer+1)];
    const hits = [];
    advanceMoonSword({x:300,y:200,stage:0},at,() => targets,({key}) => hits.push(key));
    assert.deepEqual(hits,['vành trong','vành ngoài']);
  }
});

test('Lưỡng Nghi Hồi Kiếm tính phòng ngự của Tuyết Lang trên mỗi nhịp trúng', () => {
  const {combat, hero, enemy, advanceFrames} = prepareCombat();
  Object.assign(enemy.wolf, {x:180, y:104});
  const {attack} = hero.player.stats;
  const initialHp = enemy.wolf.hp;
  const sweepDamage = calculateHitDamage(.60, attack, 5);
  const launchDamage = calculateHitDamage(.90, attack, 5);

  assert.ok(combat.castMoonSword());
  advanceFrames(22);
  assert.equal(enemy.wolf.hp, initialHp - 3*sweepDamage);
  advanceFrames(18);
  assert.equal(enemy.wolf.hp, initialHp - 3*sweepDamage - launchDamage);
});

test('Thiên Kiếm chốt điểm rơi lúc xuất chiêu và đánh tâm trước vành ngoài', () => {
  const posts = [202,234,257,288].map(x => ({x,y:102,recoil:0}));
  const {combat, hero, axes, advanceFrames} = prepareCombat(undefined,undefined,undefined,
    {trainingPosts:posts},{rollTrainingCritical:()=>1});
  const id = 'thien-kiem-liet-dia';
  const casting = createSkillCasting(() => 0);
  assert.ok(hero.player.skillBook.learn(id,cultivationTiers[0]));
  assert.ok(hero.player.skillBook.assign(2,id));
  axes.x=1;
  hero.qi=24;
  assert.ok(casting.cast(hero,2,() => combat.castHeavenSword()));
  assert.equal(hero.qi,0);
  assert.equal(casting.remaining(hero.player,id),15);
  advanceFrames(17);
  assert.ok(hero.x>100);
  assert.ok(posts.every(post => !post.hitCount));
  advanceFrames(1);
  assert.deepEqual(posts.map(post => post.hitCount ?? 0),[1,1,0,0]);
  posts[1].x=250;
  advanceFrames(6);
  assert.deepEqual(posts.map(post => post.hitCount ?? 0),[1,1,1,0]);
  const {impactMultiplier,shockMultiplier} = getHeavenSwordProfile();
  const {attack} = hero.player.stats;
  assert.equal(posts[0].damageLabels[0].amount,calculateHitDamage(impactMultiplier,attack,0));
  assert.equal(posts[2].damageLabels[0].amount,calculateHitDamage(shockMultiplier,attack,0));
});

test('Profile của lần thi triển quyết định cả vùng trúng và hệ số sát thương', () => {
  const profile = {...getHeavenSwordProfile(),innerRadius:40,radius:80,impactMultiplier:4,shockMultiplier:2.3};
  const cast = {x:0,y:0,profile};
  const targets = [{key:'core',x:39,y:0},{key:'edge',x:78,y:0},{key:'miss',x:81,y:0}];
  const hits = [];
  const hit = (target,stage) => hits.push([target.key,stage.damageMultiplier]);
  assert.equal(advanceHeavenSword(cast,profile.impactAt,() => targets,hit),false);
  assert.deepEqual(hits,[['core',4]]);
  targets[0].x=60;
  assert.equal(advanceHeavenSword(cast,profile.shockAt,() => targets,hit),true);
  assert.deepEqual(hits,[['core',4],['edge',2.3]]);
});

test('Vùng trúng của Thiên Kiếm Liệt Địa dẹt theo mặt sàn, đúng bằng vòng báo', () => {
  const {innerRadius,radius,tilt} = getHeavenSwordProfile();
  const at = (key,r,angle) => ({key,x:300+Math.cos(angle)*r,y:200+Math.sin(angle)*r*tilt});
  for (const angle of [0,.7,Math.PI/2,2.4,4]) {
    const targets = [at('tâm',innerRadius-1,angle),at('vành',radius-1,angle),at('ngoài',radius+1,angle)];
    const hits = [];
    const cast = {x:300,y:200,profile:getHeavenSwordProfile()};
    advanceHeavenSword(cast,2,() => targets,({key},{isShock}) => hits.push([key,isShock]));
    assert.deepEqual(hits,[['tâm',false],['vành',true]]);
  }
});

test('Linh Kiếm Hộ Thân theo người đang chạy và đánh trúng Tuyết Lang khi nó đổi chỗ', () => {
  const {combat,hero,axes,enemy,advanceFrames} = prepareCombat();
  Object.assign(enemy.wolf,{x:182,y:104});
  const id = 'linh-kiem-ho-than';
  const casting = createSkillCasting(() => 0);
  assert.ok(hero.player.skillBook.learn(id,cultivationTiers[0]));
  assert.ok(hero.player.skillBook.assign(2,id));
  hero.qi = 20;
  assert.ok(casting.cast(hero,2,()=>combat.castGuardianSword()));
  assert.equal(hero.qi,0);
  assert.equal(casting.remaining(hero.player,id),16);
  assert.equal(combat.castGuardianSword(),false);
  const before = enemy.wolf.hp;
  const perHit = calculateHitDamage(.9,hero.player.stats.attack,5);
  axes.x = 1;
  advanceFrames(20);
  assert.ok(hero.x>135);
  assert.equal(enemy.wolf.hp,before);
  enemy.wolf.x+=30;
  enemy.wolf.y+=40;
  axes.x = 0;
  advanceFrames(46);
  assert.equal(enemy.wolf.hp,before-3*perHit);
  combat.clearSpiritEffects();
  advanceFrames(50);
  assert.equal(enemy.wolf.hp,before-3*perHit);
});

test('Lần triệu hồi kế tiếp dùng số kiếm của đại cảnh giới mới', () => {
  const post = {x:165,y:102,recoil:0};
  const {combat,hero,advanceFrames} = prepareCombat(undefined,undefined,undefined,{trainingPosts:[post]});
  assert.ok(combat.castGuardianSword());
  applyPlayerTier(hero,foundationTier);
  advanceFrames(34);
  assert.equal(post.hitCount,1);
  combat.clearSpiritEffects();
  assert.ok(combat.castGuardianSword());
  advanceFrames(34);
  assert.equal(post.hitCount,3);
});


test('Kim Cương Thể chuyển sát thương quái thành cường hóa, Trấn Nhạc nhấc Tuyết Lang khỏi đất', () => {
  const {combat,hero,enemy,advanceFrames}=prepareCombat([360,292],undefined,undefined,{mapWidth:900,mapHeight:600});
  hero.bodyStance=true;
  enemy.wolf.x=386;
  enemy.wolf.y=292;
  assert.equal(combat.castBody(bodyBook.skillAt(3)),true);
  assert.equal(combat.absorbMonsterDamage(20),7);
  assert.equal(combat.bodyEmpowered(),true);
  advanceFrames(10);
  const hp=enemy.wolf.hp;
  assert.equal(combat.castBody(bodyBook.skillAt(4),{x:380,y:292}),true);
  advanceFrames(10);
  enemy.updateWolf(.125,false,hero.x,hero.y);
  assert.ok(enemy.wolf.hp<hp);
  assert.ok(enemy.wolf.bodyLift>10);
  assert.equal(enemy.wolf.moving,false);
  assert.equal(combat.bodyEmpowered(),false);
  enemy.updateWolf(.55,false,hero.x,hero.y);
  assert.equal(enemy.wolf.bodyLift,0);
});
