import assert from 'node:assert/strict';
import { test } from 'node:test';
import { recordCultivationBreakthrough } from '../src/characters/cultivation.js';
import { createSwordsman } from '../src/characters/swordsman.js';
import { createSnowWolf } from '../src/npcs/snow-wolf.js';
import { createCombat } from '../src/skills/combat.js';

function prepareCombat() {
  const input = {axes: () => ({x: 0, y: 0})};
  const canWalk = () => true;
  const leavesFootprint = () => false;
  const character = createSwordsman([100, 100], canWalk, leavesFootprint, input);
  const world = {canWalk, leavesFootprint, trainingPosts: []};
  const noEffect = () => {};
  const effects = {
    update: noEffect, beginSwordWind: noEffect, scatterPowder: noEffect,
    burst: noEffect, impact: {force: 0}, reducedEffects: {matches: true}
  };
  const combat = createCombat(character, world, input, effects, {showStatus: noEffect});
  const advanceFrames = frames => {
    for (let i = 0; i < frames; i++) combat.update(.05);
  };
  return {combat, hero: character.hero, advanceFrames};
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
  assert.equal(hero.stamina, hero.maxStamina);
  assert.equal(hero.qi, hero.maxQi);
});

test('Lệnh lướt trong lúc chém chỉ trừ thể lực khi bắt đầu lướt', () => {
  const {combat, hero, advanceFrames} = prepareCombat();
  combat.attack();
  combat.requestDash();
  assert.equal(combat.dash.active, false);
  assert.equal(hero.stamina, hero.maxStamina);
  advanceFrames(6);
  assert.equal(combat.dash.active, true);
  assert.equal(hero.stamina, hero.maxStamina - 20);
});

test('Chỉ ghi nhận đột phá ở 100% và chỉ đặt lại tu vi một lần', () => {
  const {hero} = prepareCombat();
  const cultivation = hero.cultivation;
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
  const hero = {x:399, y:292, hp:100, name:'Thanh Vân'};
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
  assert.equal(target.focusName, hero.name);
  hero.x=370;
  enemy.updateWolf(0, false, hero.x, hero.y);
  enemy.updateEncounterHUD();
  assert.equal(target.locked, true);
  assert.equal(target.focusName, undefined);
});
