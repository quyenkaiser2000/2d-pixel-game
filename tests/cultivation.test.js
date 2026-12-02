import assert from 'node:assert/strict';
import { test } from 'node:test';
import { advanceCultivation } from '../src/characters/cultivation.js';
import { cultivationTiers, foundationTier, perfectedTier } from '../src/characters/cultivation-tiers.js';
import { applyPlayerTier, createPlayer } from '../src/characters/player.js';
import { calculateCombatPower, calculateHitDamage, calculateSwordComboDamage } from '../src/skills/combat-stats.js';
import { techniques } from '../src/skills/sword-combo.js';

const startingTier = cultivationTiers[0];
const tenthTier = cultivationTiers[9];

function createHero(tier) {
  const player = createPlayer(tier);
  const {maxHp, maxQi, maxStamina} = player.stats;
  return {player, hp:maxHp, qi:maxQi, stamina:maxStamina};
}

test('Bảng chỉ số và chiến lực gốc theo tầng khớp các mốc đã cân bằng', () => {
  const statsByTier = cultivationTiers.map(({stats: {maxHp, maxQi, maxStamina, attack, defense}}) =>
    [maxHp, maxQi, maxStamina, attack, defense]);
  assert.deepEqual(statsByTier, [
    [100, 60, 100, 100, 0], [109, 66, 100, 110, 2], [120, 73, 105, 121, 4],
    [280, 120, 110, 230, 14], [310, 130, 115, 250, 17], [345, 142, 120, 275, 20],
    [710, 220, 125, 530, 32], [785, 240, 130, 580, 36], [870, 260, 135, 635, 40],
    [960, 285, 140, 695, 44], [1950, 420, 145, 1370, 56], [3900, 650, 160, 2660, 72]
  ]);
  const scores = cultivationTiers.map(tier => calculateCombatPower(tier.stats));
  assert.deepEqual(scores, [100, 109, 121, 248, 274, 309, 631, 705, 787, 880, 1832, 3827]);
  for (const index of [2, 5, 9, 10]) {
    assert.ok(scores[index + 1] > 2 * scores[index], cultivationTiers[index + 1].label);
  }
  assert.equal(calculateSwordComboDamage(perfectedTier.stats), 1014);
  assert.equal(calculateSwordComboDamage(foundationTier.stats), 1968);
  assert.equal(calculateHitDamage(22, 100, perfectedTier.stats.defense), 14);
  assert.equal(calculateHitDamage(22, 100, foundationTier.stats.defense), 13);
});

test('Kiếm Khí cần đến combo thứ tư để hạ mục tiêu đồng cảnh Trúc Cơ', () => {
  const {attack, defense, maxHp} = foundationTier.stats;
  const damage = techniques.reduce((total, technique) =>
    total + calculateHitDamage(technique.damage, attack, defense), 0);
  assert.equal(damage, 1144);
  assert.equal(Math.ceil(maxHp / damage), 4);
});

test('Tiến cảnh từ tầng 1 đến tầng 10 yêu cầu đầy tu vi và đặt lại tiến độ', () => {
  const hero = createHero(startingTier);
  const {player} = hero;
  const {cultivation} = player;
  cultivation.progress = .99;
  assert.equal(advanceCultivation(hero), 'need-progress');
  assert.equal(player.tier, startingTier);
  assert.equal(cultivation.progress, .99);

  for (const tier of cultivationTiers.slice(1, 10)) {
    cultivation.progress = 1;
    assert.equal(advanceCultivation(hero), 'advanced');
    assert.equal(player.tier, tier);
    assert.deepEqual(player.stats, tier.stats);
    assert.equal(cultivation.progress, 0);
  }
  assert.equal(cultivation.breakthroughCount, 0);
  assert.equal(hero.hp, 100);
});

test('Viên Mãn cần ổn định căn cơ, Trúc Cơ cần chính tuyến và tiêu hao đúng một viên đan mỗi lần thử', () => {
  const hero = createHero(tenthTier);
  const {player} = hero;
  const {cultivation} = player;
  cultivation.progress = 1;
  assert.equal(advanceCultivation(hero), 'need-stability');
  assert.equal(advanceCultivation(hero, {stabilized:true}), 'advanced');
  assert.equal(player.tier, perfectedTier);

  cultivation.progress = 1;
  assert.equal(advanceCultivation(hero, {breakthroughSucceeded:true}), 'need-story');
  assert.equal(advanceCultivation(hero, {storyReady:true, breakthroughSucceeded:true}), 'need-pill');
  cultivation.breakthroughPills = 2;
  assert.equal(advanceCultivation(hero, {storyReady:true}), 'need-result');
  assert.equal(cultivation.breakthroughPills, 2);
  assert.equal(advanceCultivation(hero, {storyReady:true, breakthroughSucceeded:false}), 'breakthrough-failed');
  assert.equal(cultivation.breakthroughPills, 1);
  assert.equal(cultivation.progress, 1);
  assert.equal(cultivation.breakthroughCount, 0);
  assert.equal(player.tier, perfectedTier);
  assert.equal(calculateCombatPower(player.stats), 1832);

  assert.equal(advanceCultivation(hero, {storyReady:true, breakthroughSucceeded:true}), 'breakthrough');
  assert.equal(player.tier, foundationTier);
  assert.deepEqual(cultivation, {progress:0, breakthroughCount:1, breakthroughPills:0});
  assert.equal(advanceCultivation(hero, {storyReady:true, breakthroughSucceeded:true}), 'max-tier');
});

test('Đổi mốc cảnh giới giới hạn tài nguyên theo trần mới và giữ nguyên lượng hiện có khi trần tăng', () => {
  const hero = createHero(foundationTier);
  assert.equal(applyPlayerTier(hero, startingTier), true);
  assert.deepEqual([hero.hp, hero.qi, hero.stamina], [100, 60, 100]);
  hero.hp = 70;
  assert.equal(applyPlayerTier(hero, perfectedTier), true);
  assert.deepEqual([hero.hp, hero.qi, hero.stamina], [70, 60, 100]);
  assert.equal(applyPlayerTier(hero, perfectedTier), false);
  assert.deepEqual(hero.player.stats, perfectedTier.stats);
});
