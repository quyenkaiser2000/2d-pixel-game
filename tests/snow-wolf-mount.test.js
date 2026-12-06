import assert from 'node:assert/strict';
import test from 'node:test';
import {createSwordsman} from '../src/characters/swordsman.js';
import {snowWolfMount, defaultMount} from '../src/characters/mounts.js';

test('Tuyết Lang giữ góc chéo khi người chơi nhả hai phím lệch khung', () => {
  let axes = {x:-1,y:-1};
  const dt = 1/60;
  const swordsman = createSwordsman([30,30], () => true, () => false, {axes:() => axes});
  const {hero, move} = swordsman;
  hero.mounted = snowWolfMount.id;
  move(dt);
  assert.equal(hero.direction,-3);

  axes = {x:-1,y:0};
  move(dt);
  axes = {x:0,y:0};
  move(dt);
  assert.equal(hero.stride,0);
  assert.equal(hero.direction,-3);

  axes = {x:-1,y:0};
  for (let i=0;i<4;i++) move(dt);
  assert.equal(hero.direction,-1);

  hero.mounted = defaultMount.id;
  axes = {x:-1,y:-1};
  move(dt);
  axes = {x:-1,y:0};
  move(dt);
  assert.equal(hero.direction,-1);
});
