import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createSpiritRootProfile} from '../src/characters/spirit-roots.js';
import {spiritRootModifiers, spiritRootWeight} from '../src/characters/spirit-root-passives.js';
import {calculateHitDamage} from '../src/skills/combat-stats.js';

const roots = (rootIds, primaryId) => createSpiritRootProfile({awakened:true, rootIds, primaryId});
const almostEqual = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} ≠ ${expected}`);

test('Thiên phú mỗi Linh căn mạnh theo tầng của chính căn đó, tầng 9 là trọn hiệu lực', () => {
  assert.equal(spiritRootWeight(undefined, 'kim'), 0);
  assert.equal(spiritRootWeight(roots(['kim']), 'kim'), 1);
  assert.equal(spiritRootWeight(roots(['kim']), 'moc'), 0);
  const layered = {...roots(['kim', 'moc', 'thuy', 'hoa', 'tho'], 'moc'), rootLayers:{kim:9, moc:3, thuy:1, hoa:6, tho:9}};
  almostEqual(spiritRootWeight(layered, 'moc'), 3 / 9);
  almostEqual(spiritRootWeight(layered, 'thuy'), 1 / 9);
  assert.equal(spiritRootWeight(layered, 'kim'), 1);
  const modifiers = spiritRootModifiers(layered);
  for (const [key, expected] of Object.entries({
    defensePierce:.2, healingBonus:.25 / 3, qiRecoveryBonus:.2 / 9,
    openingBonus:.1 * 6 / 9, damageReduction:.06, combatHealingRate:.005 / 3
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
