import assert from 'node:assert/strict';
import { test } from 'node:test';
import { advanceCultivation } from '../src/characters/cultivation.js';
import { cultivationTiers, foundationTier, perfectedTier } from '../src/characters/cultivation-tiers.js';
import { allCultivationRootsFull, practiceCultivation, selectCultivationElement } from '../src/characters/intro-cultivation.js';
import { applyPlayerTier, createPlayer } from '../src/characters/player.js';
import { restorePlayer } from '../src/characters/player-save.js';
import { calculateCombatPower, calculateHitDamage, calculateSwordComboDamage } from '../src/skills/combat-stats.js';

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
    [100, 60, 100, 10, 3], [110, 66, 100, 11, 4], [122, 73, 105, 12, 5],
    [224, 110, 110, 23, 8], [248, 121, 115, 25, 9], [275, 133, 120, 28, 10],
    [505, 190, 125, 51, 14], [560, 209, 130, 56, 16], [620, 230, 135, 62, 18],
    [685, 253, 140, 68, 20], [1240, 360, 145, 124, 28], [2250, 540, 160, 235, 40]
  ]);
  const scores = cultivationTiers.map(tier => calculateCombatPower(tier.stats));
  assert.deepEqual(scores, [100, 110, 121, 224, 246, 278, 514, 575, 646, 723, 1382, 2774]);
  for (const index of [2, 5, 9, 10]) {
    const ratio = scores[index + 1] / scores[index];
    assert.ok(ratio >= 1.8 && ratio <= 2.1, cultivationTiers[index + 1].label);
  }
  assert.equal(calculateSwordComboDamage(perfectedTier.stats), 184);
  assert.equal(calculateSwordComboDamage(foundationTier.stats), 348);
  assert.equal(calculateHitDamage(1.95, 12, perfectedTier.stats.defense), 14);
  assert.equal(calculateHitDamage(1.95, 12, foundationTier.stats.defense), 12);
});

test('Kiếm Khí (một phần năm sát thương) cần 14 combo để hạ mục tiêu đồng cảnh Trúc Cơ', () => {
  const {stats} = foundationTier;
  const damage = calculateSwordComboDamage(stats, stats.defense);
  assert.equal(damage, 173);
  assert.equal(Math.ceil(stats.maxHp / damage), 14);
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

test('Luyện đủ mọi căn ở Linh Trì tốn thêm 10% thời gian mỗi căn kể từ Luyện Khí', () => {
  const elements = ['kim', 'moc', 'thuy', 'hoa', 'tho'];
  for (const [index, totalSeconds] of [1000, 1100, 1200, 1300, 1400].entries()) {
    const rootIds = elements.slice(0, index + 1);
    const {player} = restorePlayer({tier:startingTier.id,
      spiritRoots:{awakened:true, rootIds}, cultivation:{initiation:{learned:true, element:'kim'}}});
    const secondsPerRoot = totalSeconds / rootIds.length;
    for (const element of rootIds) {
      assert.equal(selectCultivationElement(player, element), true);
      assert.equal(player.cultivation.progress, 0);
      assert.equal(practiceCultivation(player, secondsPerRoot - 1, true), true);
      assert.ok(player.cultivation.progress < 1, `${element} đầy sớm khi có ${rootIds.length} căn`);
      assert.equal(practiceCultivation(player, 1, true), true);
      assert.equal(player.cultivation.progress, 1, `${element} chưa đầy khi có ${rootIds.length} căn`);
    }
    assert.equal(allCultivationRootsFull(player), true);
  }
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
  assert.equal(calculateCombatPower(player.stats), 1382);

  assert.equal(advanceCultivation(hero, {storyReady:true, breakthroughSucceeded:true}), 'breakthrough');
  assert.equal(player.tier, foundationTier);
  assert.equal(cultivation.progress, 0);
  assert.equal(cultivation.breakthroughCount, 1);
  assert.equal(cultivation.breakthroughPills, 0);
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
