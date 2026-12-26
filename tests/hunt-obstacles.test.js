import assert from 'node:assert/strict';
import test from 'node:test';
import {createTrialRoom} from '../scripts/trial-room.mjs';
import {trialById} from '../src/maps/trials.js';
import {landscape} from '../src/maps/thien-loi/layout.js';
import {strikeBlocked, traceWalk} from '../src/engine/walk-collision.js';

const lamp = landscape().props.find(({kind, x, y}) => kind === 'lamp' && x > 4400 && x < 4420 && y > 4860 && y < 4880);

function fight(hero, mob) {
  let bitten = 0;
  const trial = createTrialRoom(trialById.get('thien-loi'), {mode:0, revives:5, expiresAt:1e12}, 1, () => { bitten++; return true; }, () => 1, () => {});
  const near = unit => { const {x, y} = unit.target(); return Math.hypot(x - lamp.x, y - lamp.y); };
  const unit = [...trial.nearby(lamp)].filter(unit => unit.target() && unit.pull && !unit.elite).sort((a, b) => near(a) - near(b))[0];
  for (let i = 0; i < 4; i++) unit.pull(mob);
  const player = {accountId:1, map:'thien-loi', realmId:'truc-co', stats:{maxHp:9000, maxQi:900, maxStamina:200, attack:600, defense:80},
    health:{hp:9000, deadUntil:0}, spiritRoots:{awakened:false, rootIds:[]}, state:{...hero}};
  return {trial, unit, player, bitten:() => bitten};
}

test('Cột đèn Cổ Điện nằm giữa người và quái đứng sát nhau: người đánh trúng, quái cũng đánh lại', () => {
  const hero = {x:4423, y:4854}, mob = {x:4402.8, y:4861};
  const {trial, unit, player, bitten} = fight(hero, mob);
  const {x, y, radius} = unit.target();
  assert.ok(Math.hypot(x - mob.x, y - mob.y) < 3);
  // Đúng thế đứng gây kẹt: vướng nếu xét tới tâm, thoáng nếu xét tới mép người con quái.
  assert.equal(traceWalk(trial.canWalk, hero.x, hero.y, x - hero.x, y - hero.y).blocked, true);
  assert.equal(strikeBlocked(trial.canWalk, hero, {x, y}, radius), false);
  assert.equal(unit.hit(player, 1, 0, {reflected:1}), true);
  for (let now = 0; now < 4000 && !bitten(); now += 66) trial.tick(.066, now, [player]);
  assert.ok(bitten() > 0);
});

test('Auto thấy đánh được thì máy chủ luôn tính đòn, vật chặn ở xa vẫn che như cũ', () => {
  let close = 0, covered = 0;
  for (let i = 0; i < 24; i++) {
    const mob = {x:lamp.x + 22 * Math.cos(i * Math.PI / 12), y:lamp.y + 18 * Math.sin(i * Math.PI / 12)};
    const {trial, unit, player} = fight(mob, mob);
    const target = unit.target();
    for (let j = 0; j < 48; j++) for (const gap of [6, 18, 30, 60]) {
      const from = {x:target.x + Math.cos(j * Math.PI / 24) * (target.radius + gap), y:target.y + Math.sin(j * Math.PI / 24) * (target.radius + gap)};
      if (!trial.canWalk(from.x, from.y)) continue;
      const blocked = strikeBlocked(trial.canWalk, from, target, target.radius);
      assert.equal(unit.hit(player, 1, 0, {from, reflected:1e-9}), !blocked);
      if (blocked) covered++; else close++;
    }
  }
  assert.ok(close > 500 && covered > 50, `${close} ${covered}`);
});
