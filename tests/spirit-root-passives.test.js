import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createSpiritRootProfile} from '../src/characters/spirit-roots.js';
import {spiritRootModifiers, spiritRootWeight} from '../src/characters/spirit-root-passives.js';
import {calculateHitDamage} from '../src/skills/combat-stats.js';

const roots = (rootIds, primaryId) => createSpiritRootProfile({awakened:true, rootIds, primaryId});
const almostEqual = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} ≠ ${expected}`);

test('Đơn căn hưởng đủ thiên phú, đa căn chia đều phần phụ và giữ lợi thế chủ căn', () => {
  const ids = ['kim', 'moc', 'thuy', 'hoa', 'tho'];
  assert.equal(spiritRootWeight(undefined, 'kim'), 0);
  assert.equal(spiritRootWeight(roots(['kim']), 'kim'), 1);
  assert.equal(spiritRootWeight(roots(['kim']), 'moc'), 0);

  for (let count = 2; count <= ids.length; count++) {
    const owned = ids.slice(0, count);
    const primaryId = owned.at(-1);
    const profile = roots(owned, primaryId);
    assert.equal(spiritRootWeight(profile, primaryId), .8);
    for (const id of owned.slice(0, -1)) almostEqual(spiritRootWeight(profile, id), .3 / (count - 1));
    almostEqual(ids.reduce((total, id) => total + spiritRootWeight(profile, id), 0), 1.1);
  }

  const modifiers = spiritRootModifiers(roots(['kim', 'moc', 'thuy', 'hoa', 'tho'], 'moc'));
  for (const [key, expected] of Object.entries({
    defensePierce:.2 * .075, healingBonus:.25 * .8, qiRecoveryBonus:.2 * .075,
    openingBonus:.1 * .075, damageReduction:.06 * .075, combatHealingRate:.005 * .8
  })) almostEqual(modifiers[key], expected);
});

test('Kim xuyên giáp, Hỏa chỉ tăng nhịp đầu khi mục tiêu còn đủ máu và Thổ giảm trước làm tròn', () => {
  const hit = options => calculateHitDamage(.64, 235, 40, options);
  const kim = roots(['kim']), hoa = roots(['hoa']), tho = roots(['tho']);
  assert.equal(hit(), 75);
  assert.equal(hit({attackerRoots:kim, direct:true}), 84);
  assert.equal(hit({attackerRoots:kim}), 75);
  assert.equal(hit({attackerRoots:hoa, direct:true, targetHp:70, targetMaxHp:100}), 83);
  assert.equal(hit({attackerRoots:hoa, direct:true, targetHp:69.99, targetMaxHp:100}), 75);
  assert.equal(hit({attackerRoots:hoa, direct:true, opening:false, targetHp:100, targetMaxHp:100}), 75);
  assert.equal(hit({attackerRoots:hoa, targetHp:100, targetMaxHp:100}), 75);
  assert.equal(hit({defenderRoots:tho}), 71);
  assert.equal(calculateHitDamage(.05, 2, 3, {defenderRoots:tho}), 1);
});
