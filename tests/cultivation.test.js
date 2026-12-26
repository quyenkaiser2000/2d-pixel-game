import assert from 'node:assert/strict';
import { test } from 'node:test';
import { advanceCultivation } from '../src/characters/cultivation.js';
import { cultivationTiers, foundationTier, perfectedTier } from '../src/characters/cultivation-tiers.js';
import { allCultivationRootsFull, practiceCultivation, selectCultivationElement } from '../src/characters/intro-cultivation.js';
import { applyPlayerTier, createPlayer } from '../src/characters/player.js';
import { restorePlayer } from '../src/characters/player-save.js';
import { calculateCombatPower, calculateHitDamage, calculateSwordComboDamage } from '../src/skills/combat-stats.js';

const startingTier = cultivationTiers[0];
const ninthTier = cultivationTiers[8];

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
    [560, 209, 130, 56, 16], [835, 274, 138, 83, 21], [1240, 360, 145, 124, 28],
    [1240, 360, 145, 124, 28], [2250, 540, 160, 235, 40],
    [2410, 570, 164, 251, 41], [2580, 600, 168, 269, 43], [3040, 675, 172, 317, 46], [3250, 710, 176, 340, 47],
    [3480, 750, 180, 363, 49], [4110, 850, 184, 429, 52], [4390, 890, 188, 459, 54], [4700, 940, 192, 491, 56],
    [5170, 1010, 196, 540, 58], [5950, 1120, 200, 621, 62]
  ]);
  const scores = cultivationTiers.map(tier => calculateCombatPower(tier.stats));
  assert.deepEqual(scores, [100, 110, 121, 224, 246, 278, 575, 883, 1382, 1382, 2774, 2985, 3239, 3888, 4187, 4535, 5455, 5901, 6391, 7112, 8375]);
  // Luyện Khí chỉ còn 9 tầng, Viên Mãn là trạng thái mọi căn tầng 9 đầy Tu vi.
  assert.equal(cultivationTiers.filter(tier => tier.realmId === 'luyen-khi' && tier !== perfectedTier).length, 9);
  for (const index of [2, 5, 9]) {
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

test('Tiến cảnh từ tầng 1 đến tầng 9 yêu cầu đầy tu vi và đặt lại tiến độ', () => {
  const hero = createHero(startingTier);
  const {player} = hero;
  const {cultivation} = player;
  cultivation.progress = .99;
  assert.equal(advanceCultivation(hero), 'need-progress');
  assert.equal(player.tier, startingTier);
  assert.equal(cultivation.progress, .99);

  for (const tier of cultivationTiers.slice(1, 9)) {
    cultivation.progress = 1;
    assert.equal(advanceCultivation(hero), 'advanced');
    assert.equal(player.tier, tier);
    assert.deepEqual(player.stats, tier.stats);
    assert.equal(cultivation.progress, 0);
  }
  assert.equal(cultivation.breakthroughCount, 0);
  assert.equal(hero.hp, 100);
});

test('Mỗi Linh căn tu riêng cùng một tốc độ, có bao nhiêu căn cũng vậy', () => {
  const elements = ['kim', 'moc', 'thuy', 'hoa', 'tho'];
  for (let count = 1; count <= elements.length; count++) {
    const rootIds = elements.slice(0, count);
    const {player} = restorePlayer({tier:startingTier.id,
      spiritRoots:{awakened:true, rootIds}, cultivation:{initiation:{learned:true, element:'kim'}}});
    for (const element of rootIds) {
      assert.equal(selectCultivationElement(player, element), true);
      assert.equal(player.cultivation.progress, 0);
      assert.equal(practiceCultivation(player, 599, true), true);
      assert.ok(player.cultivation.progress < 1, `${element} đầy sớm khi có ${count} căn`);
      assert.equal(practiceCultivation(player, 1, true), true);
      assert.equal(player.cultivation.progress, 1, `${element} chưa đầy khi có ${count} căn`);
    }
    // Đầy tầng 1 chưa phải Viên Mãn: Viên Mãn cần mọi căn ở tầng 9.
    assert.equal(allCultivationRootsFull(player), false);
  }
});

test('Luyện Khí tầng 9 lên Viên Mãn bằng đường cũ vẫn cần ổn định căn cơ', () => {
  const hero = createHero(ninthTier);
  const {player} = hero;
  player.cultivation.progress = 1;
  assert.equal(advanceCultivation(hero), 'need-stability');
  assert.equal(advanceCultivation(hero, {stabilized:true}), 'advanced');
  assert.equal(player.tier, perfectedTier);
  assert.equal(calculateCombatPower(player.stats), 1382);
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
