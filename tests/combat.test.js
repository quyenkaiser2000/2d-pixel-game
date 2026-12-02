import assert from 'node:assert/strict';
import { test } from 'node:test';
import { recordCultivationBreakthrough } from '../src/characters/cultivation.js';
import { cultivationTiers } from '../src/characters/cultivation-tiers.js';
import { createSwordsman } from '../src/characters/swordsman.js';
import { createPlayer } from '../src/characters/player.js';
import { createSnowWolf } from '../src/npcs/snow-wolf.js';
import { createCombat } from '../src/skills/combat.js';
import { calculateCombatPower, calculateSwordComboDamage } from '../src/skills/combat-stats.js';

function prepareCombat(spawn = [100, 100], tier, lootRoll = () => .5) {
  const axes = {x: 0, y: 0};
  const input = {axes: () => axes};
  const canWalk = () => true;
  const leavesFootprint = () => false;
  const character = createSwordsman(spawn, canWalk, leavesFootprint, input, undefined, createPlayer(tier));
  const {hero} = character;
  const world = {canWalk, leavesFootprint, trainingPosts: [], bridgeY: 292, riverX: () => 240, riverHalfWidth: 30};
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
    hitEnemy: (technique, axis) => enemy.hitWolf(technique, axis)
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

test('Kiếm Khí trừ 18, 24 và 32 máu của Tuyết Lang rồi hạ quái ở đòn thứ tư', () => {
  const {combat, enemy, hero, advanceFrames} = prepareCombat([69, 292]);
  assert.equal(enemy.wolf.hp, 85);
  enemy.toggleTarget();
  for (let strike = 0; strike < 3; strike++) combat.attack();

  for (const [index, remainingHp] of [67, 43, 11].entries()) {
    for (let frame = 0; frame < 30 && combat.fight.hits <= index; frame++) advanceFrames(1);
    assert.equal(combat.fight.hits, index + 1);
    assert.equal(enemy.wolf.hp, remainingHp);
  }

  advanceFrames(15);
  combat.attack();
  advanceFrames(15);
  assert.equal(combat.fight.hits, 4);
  assert.equal(enemy.wolf.hp, 0);
  assert.equal(enemy.encounter.outcome, 'won');
  const {equipment} = hero.player;
  assert.deepEqual(equipment.inventory, []);
  const expected = {fang:2, hide:2, frost:1, thorn:0, scale:0, moon:0, 'cuc-linh-tuy':0};
  assert.deepEqual(equipment.materials, expected);
  combat.attack();
  advanceFrames(20);
  assert.deepEqual(equipment.materials, expected);
});

test('Tuyết Lang chỉ gieo và cấp Cực Linh Tủy một lần khi bị hạ', () => {
  let rolls = 0;
  const {combat, enemy, hero, advanceFrames} = prepareCombat([69, 292], cultivationTiers[6], () => {
    rolls++;
    return .001;
  });
  enemy.toggleTarget();
  combat.attack();
  advanceFrames(30);
  assert.equal(enemy.wolf.hp, 0);
  assert.equal(rolls, 1);
  assert.equal(hero.player.equipment.materials['cuc-linh-tuy'], 1);
  combat.attack();
  advanceFrames(30);
  assert.equal(rolls, 1);
  assert.equal(hero.player.equipment.materials['cuc-linh-tuy'], 1);
});

test('Tuyết Lang cần ba đòn ở tầng 3, hai ở tầng 4 và một ở tầng 7', () => {
  for (const [level, hits] of [[3, 3], [4, 2], [7, 1]]) {
    const {combat, enemy, advanceFrames} = prepareCombat([69, 292], cultivationTiers[level - 1]);
    enemy.toggleTarget();
    for (let strike = 0; strike < 3; strike++) combat.attack();
    advanceFrames(50);
    assert.equal(combat.fight.hits, hits, `Số đòn ở tầng ${level}`);
    assert.equal(enemy.encounter.outcome, 'won');
    assert.equal(enemy.wolf.hp, 0);
  }
});

test('Tấn công tăng cả sát thương thực tế và chiến lực trên HUD', () => {
  const {combat, hero, enemy, heroHUD, advanceFrames} = prepareCombat([69, 292]);
  hero.player.stats.attack = 110;
  enemy.toggleTarget();
  combat.attack();
  advanceFrames(4);
  combat.updateHUD();
  assert.equal(enemy.wolf.hp, 65);
  assert.equal(heroHUD.combatPower, 105);
});

test('Cú vồ Tuyết Lang chịu ảnh hưởng của phòng ngự và có thể lướt né', () => {
  const playPounce = (shouldDash, defense = 0) => {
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
  assert.deepEqual(playPounce(false, 25), {hp: 82, stamina: 100, combatPower: 109});
});

test('Chiến lực tính theo sát thương combo, sức chịu đòn và số lượt lướt', () => {
  const {stats} = createPlayer();
  assert.equal(calculateSwordComboDamage(stats), 74);
  assert.equal(calculateCombatPower(stats), 100);

  const stronger = {...stats, attack:110};
  assert.equal(calculateSwordComboDamage(stronger), 81);
  assert.equal(calculateCombatPower(stronger), 105);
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
