import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cultivationTiers } from '../src/characters/cultivation-tiers.js';
import { getSpiritStones, grantSpiritStones } from '../src/characters/currency.js';
import { enhanceEquipment, previewEnhancement } from '../src/characters/equipment-enhancement.js';
import {
  collectEquipmentSets, enhancementMetalId, enhancementProtectionId, getEnhancedItemStats, getEnhancementLevel,
  getEquipmentItem
} from '../src/characters/equipment.js';
import { applyEquipment, applyPlayerTier, createPlayer } from '../src/characters/player.js';
import { calculateCombatPower } from '../src/skills/combat-stats.js';

const sword = getEquipmentItem('hoang-ha-weapon');
const swordId = sword.id;

function setup(materials = {}, stones = 100) {
  const player = createPlayer();
  const {maxHp, maxQi, maxStamina} = player.stats;
  player.equipment.inventory.push(swordId);
  Object.assign(player.equipment.materials, materials);
  grantSpiritStones(player, stones);
  return {player, hp:maxHp, qi:maxQi, stamina:maxStamina};
}

test('Thiếu trang bị, Linh Thiết hoặc Linh Thạch chặn rèn trước khi tiêu hao và gieo tỷ lệ', () => {
  const {player} = setup({[enhancementMetalId]:10, [enhancementProtectionId]:1}, 9);
  const before = structuredClone(player);
  const failIfRolled = () => assert.fail('Lượt rèn bị chặn không được gieo tỷ lệ');
  assert.equal(previewEnhancement(player, 'hoang-ha-armor'), null);
  assert.equal(enhanceEquipment(player, 'hoang-ha-armor', {roll:failIfRolled}), null);
  assert.equal(previewEnhancement(player, swordId).canEnhance, false);
  assert.equal(previewEnhancement(player, swordId).stoneBalance, 9);
  assert.equal(previewEnhancement(player, swordId).stoneCost, 10);
  assert.equal(enhanceEquipment(player, swordId, {roll:failIfRolled}), null);
  assert.deepEqual(player, before);
  grantSpiritStones(player, 1);
  player.equipment.materials[enhancementMetalId] = 0;
  const beforeMissingMetal = structuredClone(player);
  assert.equal(enhanceEquipment(player, swordId, {roll:failIfRolled}), null);
  assert.deepEqual(player, beforeMissingMetal);
});

test('Lần rèn đầu 100% chỉ tiêu Linh Thạch và Linh Thiết, giữ cả hai trợ rèn', () => {
  const hero = setup({frost:2, [enhancementMetalId]:1, [enhancementProtectionId]:1}, 10);
  const {player} = hero;
  delete player.equipment.enhancements;
  const preview = previewEnhancement(player, swordId, {useProtection:true, useFrost:true});
  assert.equal(preview.level, 0);
  assert.equal(preview.nextLevel, 1);
  assert.equal(preview.chance, 100);
  assert.equal(preview.canUseProtection, false);
  assert.equal(preview.canUseFrost, false);
  assert.deepEqual(preview.costs, {[enhancementMetalId]:1});
  assert.deepEqual(preview.statsBefore, {attack:2});
  assert.deepEqual(preview.statsAfter, {attack:2.28});

  const result = enhanceEquipment(player, swordId, {
    useProtection:true, useFrost:true, roll:() => assert.fail('Lượt rèn 100% không được gieo tỷ lệ')
  });
  assert.deepEqual(result, {status:'success', item:sword, levelBefore:0, levelAfter:1,
    protected:false, equippedChanged:false});
  assert.equal(getEnhancementLevel(player.equipment, swordId), 1);
  assert.equal(player.equipment.materials[enhancementProtectionId], 1);
  assert.equal(player.equipment.materials[enhancementMetalId], 0);
  assert.equal(player.equipment.materials.frost, 2);
  assert.equal(getSpiritStones(player), 0);
  assert.equal(calculateCombatPower(player.stats), 100);
  assert.equal(applyEquipment(hero, 'weapon', swordId), true);
  assert.equal(player.stats.attack, 12.28);
  assert.equal(calculateCombatPower(player.stats), preview.powerAfter);
});

test('Từng mốc rèn cộng dồn theo chỉ số gốc với mức tăng giảm dần', () => {
  const {player} = setup();
  const weapon = getEquipmentItem('hoang-cuc-weapon');
  player.equipment.inventory.push(weapon.id);
  const steps = [
    {level:1, rate:14, attack:25.08},
    {level:3, rate:14, attack:31.24},
    {level:4, rate:12, attack:33.88},
    {level:6, rate:12, attack:39.16},
    {level:7, rate:10, attack:41.36},
    {level:9, rate:10, attack:45.76},
    {level:10, rate:8, attack:47.52},
    {level:14, rate:8, attack:54.56},
    {level:15, rate:5, attack:55.66},
    {level:20, rate:5, attack:61.16}
  ];
  for (const {level, rate, attack} of steps) {
    player.equipment.enhancements[weapon.id] = level - 1;
    const preview = previewEnhancement(player, weapon.id);
    assert.equal(preview.nextGrowthRate, rate, `+${level}`);
    assert.deepEqual(preview.statsAfter, {attack}, `+${level}`);
  }
});

test('Máu, phòng ngự và thể lực có hệ số riêng, chỉ số thấp vẫn tăng theo tỷ lệ', () => {
  const {player} = setup();
  const statsAtTen = id => getEnhancedItemStats(player.equipment, getEquipmentItem(id), 10);
  assert.deepEqual(statsAtTen(swordId), {attack:4.32});
  assert.deepEqual(statsAtTen('hoang-ha-armor'), {maxHp:14.03, defense:2.7});
  assert.deepEqual(statsAtTen('hoang-ha-boots'), {maxStamina:25.8});
  assert.deepEqual(statsAtTen('hoang-ha-pendant'), {maxHp:7.02, maxQi:10.52});
  const ring = getEquipmentItem('hoang-nguyet-hoa-ha-ring');
  assert.deepEqual(ring.stats, {attack:4.65});
  assert.deepEqual(getEnhancedItemStats(player.equipment, ring, 1), {attack:5.3});
});

test('Rèn đồ tốn dần, giảm tỷ lệ và tiếp tục được ở cấp cộng cao', () => {
  const {player} = setup({[enhancementMetalId]:30000}, 150000000);
  let prior;
  for (const level of [0, 1, 2, 10, 100, 12000]) {
    player.equipment.enhancements[swordId] = level;
    const preview = previewEnhancement(player, swordId);
    assert.equal(preview.level, level);
    assert.equal(preview.nextLevel, level + 1);
    assert.equal(preview.canEnhance, true);
    assert.ok(preview.statsAfter.attack > preview.statsBefore.attack);
    assert.ok(preview.chance > 12);
    if (prior) {
      assert.ok(preview.chance < prior.chance);
      assert.ok(preview.stoneCost > prior.stoneCost);
      assert.ok(preview.costs[enhancementMetalId] > prior.costs[enhancementMetalId]);
    }
    prior = preview;
  }
  assert.equal(enhanceEquipment(player, swordId, {roll:() => 0}).levelAfter, 12001);
});

test('Phù chỉ cộng 5 điểm phần trăm và giữ cấp khi thất bại, vẫn tiêu hao đủ', () => {
  const {player} = setup({frost:20, [enhancementMetalId]:20, [enhancementProtectionId]:1});
  player.equipment.enhancements[swordId] = 2;
  const ordinary = previewEnhancement(player, swordId);
  const guarded = previewEnhancement(player, swordId, {useProtection:true});
  assert.equal(ordinary.levelOnFailure, 1);
  assert.equal(guarded.levelOnFailure, 2);
  assert.equal(guarded.protectionBonus, 5);
  assert.equal(guarded.chance, ordinary.chance + 5);
  assert.equal(guarded.costs[enhancementProtectionId], 1);

  const result = enhanceEquipment(player, swordId, {useProtection:true, roll:() => .99});
  assert.equal(result.status, 'failure');
  assert.equal(result.protected, true);
  assert.equal(getEnhancementLevel(player.equipment, swordId), 2);
  assert.equal(player.equipment.materials[enhancementProtectionId], 0);
  assert.equal(player.equipment.materials.frost, 20);
  assert.equal(player.equipment.materials[enhancementMetalId], 20 - guarded.costs[enhancementMetalId]);
  assert.equal(getSpiritStones(player), 100 - guarded.stoneCost);
  assert.equal(previewEnhancement(player, swordId).chance, ordinary.chance);
  const after = structuredClone(player);
  assert.equal(enhanceEquipment(player, swordId, {useProtection:true}), null);
  assert.deepEqual(player, after);
});

test('Hàn tinh cộng 3 điểm và có thể dùng cùng Phù Hộ Rèn, tự nó không giữ cấp', () => {
  const {player} = setup({frost:1, [enhancementMetalId]:20, [enhancementProtectionId]:1});
  player.equipment.enhancements[swordId] = 2;
  const frost = previewEnhancement(player, swordId, {useFrost:true});
  const both = previewEnhancement(player, swordId, {useFrost:true, useProtection:true});
  assert.equal(frost.chance, frost.baseChance + 3);
  assert.equal(frost.levelOnFailure, 1);
  assert.equal(both.chance, both.baseChance + 8);
  assert.equal(both.levelOnFailure, 2);
  assert.deepEqual(both.costs, {[enhancementMetalId]:3, frost:1, [enhancementProtectionId]:1});

  const result = enhanceEquipment(player, swordId, {useFrost:true, roll:() => .99});
  assert.equal(result.status, 'failure');
  assert.equal(result.levelAfter, 1);
  assert.equal(player.equipment.materials.frost, 0);
  assert.equal(player.equipment.materials[enhancementProtectionId], 1);
  assert.equal(getSpiritStones(player), 76);
  const after = structuredClone(player);
  assert.equal(enhanceEquipment(player, swordId, {useFrost:true}), null);
  assert.deepEqual(player, after);
});

test('Hồ sơ cũ có ví 0 và nhận Linh Thạch vào ví riêng', () => {
  const {player} = setup({[enhancementMetalId]:1});
  delete player.currency;
  assert.equal(getSpiritStones(player), 0);
  assert.equal(previewEnhancement(player, swordId).canEnhance, false);
  grantSpiritStones(player, 12);
  assert.equal(getSpiritStones(player), 12);
  assert.equal(player.equipment.materials.linhThach, undefined);
  assert.equal(enhanceEquipment(player, swordId).levelAfter, 1);
  assert.equal(getSpiritStones(player), 2);
});

test('Rèn hỏng rớt một cộng, cập nhật chỉ số đồ đang mặc và giữ mốc bộ khi đổi cảnh giới', () => {
  const hero = setup({frost:15, [enhancementMetalId]:15});
  const {player} = hero;
  player.equipment.inventory.push('hoang-ha-armor');
  player.equipment.enhancements[swordId] = 1;
  applyEquipment(hero, 'weapon', swordId);
  applyEquipment(hero, 'armor', 'hoang-ha-armor');
  const originalBonus = collectEquipmentSets(player.equipment.equipped);
  const equippedFailure = enhanceEquipment(player, swordId, {roll:() => .99});
  assert.equal(equippedFailure.status, 'failure');
  assert.equal(equippedFailure.equippedChanged, true);
  assert.equal(equippedFailure.levelAfter, 0);
  assert.equal(player.stats.attack, 12);
  assert.deepEqual(collectEquipmentSets(player.equipment.equipped), originalBonus);

  const result = enhanceEquipment(player, swordId);
  assert.equal(result.equippedChanged, true);
  assert.equal(player.stats.attack, 12.28);
  assert.equal(applyPlayerTier(hero, cultivationTiers[1]), true);
  assert.equal(player.stats.attack, 13.28);
  assert.deepEqual(collectEquipmentSets(player.equipment.equipped), originalBonus);
});
