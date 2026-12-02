import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cultivationTiers, perfectedTier } from '../src/characters/cultivation-tiers.js';
import { addCraftMaterials, canCraftEquipment, craftEquipment, forgeBoosters, previewForge }
  from '../src/characters/equipment-crafting.js';
import {
  collectEquipmentSets, equipmentLadder, equipmentMaterialDrops, equipmentMaterials, equipmentRecipes,
  equipmentSlots, getEquipmentItem, previewEquipment
} from '../src/characters/equipment.js';
import { applyEquipment, applyPlayerTier, createPlayer, startingTier } from '../src/characters/player.js';
import { calculateCombatPower } from '../src/skills/combat-stats.js';

const hoangGradeTiers = [
  ['ha', startingTier], ['trung', cultivationTiers[3]],
  ['thuong', cultivationTiers[6]], ['cuc', perfectedTier]
];
const successfulRoll = {roll: () => 0};
const failedRoll = {roll: () => .99};

function createHero(tier = startingTier) {
  const player = createPlayer(tier);
  const {maxHp, maxQi, maxStamina} = player.stats;
  return {player, hp:maxHp, qi:maxQi, stamina:maxStamina};
}

function craftTestItem(player, id) {
  addCraftMaterials(player.equipment, getEquipmentItem(id).recipe);
  assert.equal(craftEquipment(player, id, successfulRoll).status, 'success');
}

test('Bốn cấp trang bị có đủ bốn phẩm, Hoàng cấp có đồ cho cả sáu ô', () => {
  const {equipment} = createPlayer();
  assert.deepEqual(equipmentLadder.map(rank => rank.id), ['hoang', 'huyen', 'dia', 'thien']);
  for (const rank of equipmentLadder) {
    assert.deepEqual(rank.grades.map(grade => grade.id), ['ha', 'trung', 'thuong', 'cuc']);
  }
  assert.equal(equipmentSlots.length, 6);
  assert.deepEqual(equipment.inventory, []);
  for (const {id} of equipmentMaterials) assert.equal(equipment.materials[id], 0);
  assert.equal(new Set(equipmentRecipes.map(item => item.id)).size, 24);

  for (const {id:slot} of equipmentSlots) {
    for (const [grade] of hoangGradeTiers) {
      const id = `hoang-${grade}-${slot}`;
      const item = getEquipmentItem(id);
      assert.ok(equipmentRecipes.includes(item));
      assert.equal(item.slot, slot);
      assert.equal(item.rankId, 'hoang');
      assert.equal(item.gradeId, grade);
    }
  }
});

test('Mỗi bộ Hoàng cấp phát huy đầy đủ chỉ số từ sáu món và hiệu ứng bộ', () => {
  for (const [grade, tier] of hoangGradeTiers) {
    const hero = createHero(tier);
    for (const {id:slot} of equipmentSlots) {
      const id = `hoang-${grade}-${slot}`;
      craftTestItem(hero.player, id);
      assert.equal(applyEquipment(hero, slot, id), true);
    }
    const ratio = calculateCombatPower(hero.player.stats) / calculateCombatPower(tier.stats);
    assert.ok(ratio >= 1.2 && ratio <= 1.25, `${grade}: ${ratio}`);
  }
});

test('Xem trước giữ nguyên hồ sơ, mặc áp dụng đúng chỉ số và chiến lực dự kiến', () => {
  const hero = createHero();
  const {player} = hero;
  assert.equal(previewEquipment(player, 'weapon', 'hoang-ha-weapon'), null);
  craftTestItem(player, 'hoang-ha-weapon');
  const before = structuredClone(player);
  const preview = previewEquipment(player, 'weapon', 'hoang-ha-weapon');
  assert.equal(preview.stats.attack, 108);
  assert.equal(calculateCombatPower(preview.stats), 104);
  assert.deepEqual(player, before);

  assert.equal(applyEquipment(hero, 'weapon', 'hoang-ha-weapon'), true);
  assert.deepEqual(player.stats, preview.stats);
  assert.equal(applyEquipment(hero, 'weapon', 'hoang-ha-weapon'), false);
  assert.equal(applyEquipment(hero, 'weapon', 'hoang-trung-weapon'), false);
  assert.equal(applyEquipment(hero, 'armor', 'hoang-ha-weapon'), false);
  assert.equal(calculateCombatPower(player.stats), 104);
  assert.equal(applyEquipment(hero, 'weapon', null), true);
  assert.deepEqual(player.equipment.inventory, ['hoang-ha-weapon']);
  assert.equal(calculateCombatPower(player.stats), 100);
});

test('Đổi đồ tính đúng một món mỗi ô, tháo đồ giới hạn tài nguyên theo trần mới', () => {
  const tier = cultivationTiers[3];
  const hero = createHero(tier);
  const {player} = hero;
  for (const id of ['hoang-ha-weapon', 'hoang-trung-weapon', 'hoang-ha-armor', 'hoang-ha-boots']) craftTestItem(player, id);
  assert.equal(applyEquipment(hero, 'weapon', 'hoang-ha-weapon'), true);
  assert.equal(applyEquipment(hero, 'weapon', 'hoang-trung-weapon'), true);
  const weapon = getEquipmentItem('hoang-trung-weapon');
  assert.equal(player.stats.attack, tier.stats.attack + weapon.stats.attack);
  assert.ok(player.equipment.inventory.includes('hoang-ha-weapon'));

  assert.equal(applyEquipment(hero, 'armor', 'hoang-ha-armor'), true);
  assert.equal(hero.hp, tier.stats.maxHp);
  hero.hp = player.stats.maxHp;
  assert.equal(applyEquipment(hero, 'armor', null), true);
  assert.equal(hero.hp, tier.stats.maxHp);

  assert.equal(applyEquipment(hero, 'boots', 'hoang-ha-boots'), true);
  assert.equal(hero.stamina, tier.stats.maxStamina);
  hero.stamina = player.stats.maxStamina;
  assert.equal(applyEquipment(hero, 'boots', null), true);
  assert.equal(hero.stamina, tier.stats.maxStamina);
});

test('Nhân vật tầng 1 mặc được đồ Cực phẩm đã sở hữu và giữ hiệu ứng bộ khi đổi cảnh giới', () => {
  const hero = createHero();
  const {player} = hero;
  const weaponId = 'hoang-cuc-weapon';
  const armorId = 'hoang-cuc-armor';
  craftTestItem(player, weaponId);
  craftTestItem(player, armorId);
  assert.equal(applyEquipment(hero, 'weapon', weaponId), true);
  assert.equal(applyEquipment(hero, 'armor', armorId), true);
  const startingStats = {...player.stats};
  assert.equal(startingStats.attack, startingTier.stats.attack + getEquipmentItem(weaponId).stats.attack + 35);

  assert.equal(applyPlayerTier(hero, perfectedTier), true);
  assert.equal(applyPlayerTier(hero, startingTier), true);
  assert.deepEqual(player.equipment.equipped, {weapon:weaponId, armor:armorId});
  assert.deepEqual(player.equipment.inventory, [weaponId, armorId]);
  assert.deepEqual(player.stats, startingStats);
  const [{set, count}] = collectEquipmentSets(player.equipment.equipped);
  assert.equal(set.id, 'nguyet-hoa');
  assert.equal(count, 2);
});

test('Chế tạo trừ đúng nguyên liệu, không tự mặc và không tạo trùng món', () => {
  const {player} = createHero();
  const sword = getEquipmentItem('hoang-ha-weapon');
  const upperSword = getEquipmentItem('hoang-trung-weapon');
  assert.equal(canCraftEquipment(player, sword), false);
  assert.equal(craftEquipment(player, sword.id), null);
  assert.equal(craftEquipment(player, 'unknown'), null);

  addCraftMaterials(player.equipment, {fang:5, hide:2, frost:1});
  const before = {...player.equipment.materials};
  assert.equal(canCraftEquipment(player, upperSword), false);
  assert.equal(craftEquipment(player, upperSword.id), null);
  assert.deepEqual(player.equipment.materials, before);

  assert.equal(craftEquipment(player, sword.id, successfulRoll).status, 'success');
  assert.equal(craftEquipment(player, sword.id), null);
  assert.deepEqual(player.equipment.materials, {...before, fang:3});
  addCraftMaterials(player.equipment, {thorn:1});
  assert.equal(canCraftEquipment(player, upperSword), true);
  assert.equal(craftEquipment(player, upperSword.id, successfulRoll).status, 'success');
  assert.deepEqual(player.equipment.materials, {...before, fang:0, frost:0});
  assert.deepEqual(player.equipment.inventory, [sword.id, upperSword.id]);
  assert.deepEqual(player.equipment.equipped, {});
  assert.equal(calculateCombatPower(player.stats), 100);
});

test('Tuyết Lang cấp đủ nguyên liệu Tùng Mộc, ba bộ sau cần nguyên liệu riêng', () => {
  const {player} = createHero(perfectedTier);
  for (let i = 0; i < 8; i++) addCraftMaterials(player.equipment, equipmentMaterialDrops['tuyet-lang']);
  for (const {id:slot} of equipmentSlots) {
    const item = getEquipmentItem(`hoang-ha-${slot}`);
    assert.ok(canCraftEquipment(player, item));
    assert.equal(craftEquipment(player, item.id, successfulRoll).status, 'success');
  }

  const sources = [
    ['trung', 'thorn', 'phong-nha-tru', 'Phong Nha Trư'],
    ['thuong', 'scale', 'han-tinh-tich', 'Hàn Tinh Tích'],
    ['cuc', 'moon', 'nguyet-anh-chu', 'Nguyệt Ảnh Chu']
  ];
  for (const [grade, material, monster, source] of sources) {
    const item = getEquipmentItem(`hoang-${grade}-weapon`);
    assert.ok(equipmentMaterials.some(entry => entry.id === material && entry.source === source && !entry.available));
    assert.ok(equipmentRecipes.filter(entry => entry.gradeId === grade).every(entry => entry.recipe[material] === 1));
    assert.equal(canCraftEquipment(player, item), false);
    addCraftMaterials(player.equipment, equipmentMaterialDrops[monster]);
    assert.equal(craftEquipment(player, item.id, successfulRoll).status, 'success');
    assert.equal(player.equipment.materials[material], 0);
  }
});

test('Tỷ lệ Hoàng cấp và vật phẩm trợ rèn đúng phẩm áp dụng cho mọi ô', () => {
  const chances = [
    ['ha', 90, 10], ['trung', 75, 15], ['thuong', 55, 20], ['cuc', 40, 25]
  ];
  assert.deepEqual(forgeBoosters.map(booster => booster.gradeId), chances.map(([grade]) => grade));
  assert.equal(new Set(forgeBoosters.map(booster => booster.id)).size, 4);

  for (const [grade, chance, bonus] of chances) {
    const player = createPlayer();
    const booster = forgeBoosters.find(entry => entry.gradeId === grade);
    assert.equal(booster.rankId, 'hoang');
    assert.equal(booster.bonus, bonus);
    for (const {id} of forgeBoosters.filter(entry => entry !== booster)) {
      addCraftMaterials(player.equipment, {[id]:1});
    }

    for (const {id:slot} of equipmentSlots) {
      const item = getEquipmentItem(`hoang-${grade}-${slot}`);
      addCraftMaterials(player.equipment, item.recipe);
      const unsupported = previewForge(player, item, true);
      assert.equal(unsupported.chance, chance);
      assert.equal(unsupported.boosterCount, 0);
      assert.equal(unsupported.usingBooster, false);
      assert.equal(unsupported.canUseBooster, false);
    }
    addCraftMaterials(player.equipment, {[booster.id]:1});

    for (const {id:slot} of equipmentSlots) {
      const item = getEquipmentItem(`hoang-${grade}-${slot}`);
      const before = structuredClone(player);
      const boosted = previewForge(player, item, true);
      assert.equal(boosted.baseChance, chance);
      assert.equal(boosted.chance, chance + bonus);
      assert.equal(boosted.usingBooster, true);
      assert.equal(boosted.canCraft, true);
      assert.equal(boosted.booster.id, booster.id);
      assert.equal(previewForge(player, item).chance, chance);
      assert.deepEqual(player, before);
    }
  }
});

test('Rèn hỏng chỉ mất nửa nguyên liệu thường làm tròn lên và trợ rèn đã chọn', () => {
  const cases = [
    ['trung', 'thorn', {fang:2, frost:1}, 90],
    ['thuong', 'scale', {fang:2, frost:1}, 70],
    ['cuc', 'moon', {fang:3, frost:2}, 55]
  ];
  for (const [grade, rare, loss, nextChance] of cases) {
    const player = createPlayer();
    const item = getEquipmentItem(`hoang-${grade}-weapon`);
    const other = getEquipmentItem(`hoang-${grade}-armor`);
    const booster = forgeBoosters.find(entry => entry.gradeId === grade);
    addCraftMaterials(player.equipment, {...item.recipe, [booster.id]:2});
    const preview = previewForge(player, item, true);
    assert.deepEqual(preview.failureCosts, loss);

    const result = craftEquipment(player, item.id, {...failedRoll, useBooster:true});
    assert.equal(result.status, 'failure');
    assert.equal(result.chance, preview.chance);
    assert.equal(result.nextChance, nextChance);
    assert.deepEqual(result.consumed, {...loss, [booster.id]:1});
    assert.equal(player.equipment.materials[rare], 1);
    assert.equal(player.equipment.materials[booster.id], 1);
    assert.deepEqual(player.equipment.inventory, []);
    assert.deepEqual(player.equipment.equipped, {});
    assert.equal(previewForge(player, item).marks, 1);
    assert.equal(previewForge(player, item).markBonus, 15);
    assert.equal(previewForge(player, other).marks, 0);

    const beforeBlockedAttempt = structuredClone(player);
    assert.equal(craftEquipment(player, item.id, {...failedRoll, useBooster:true}), null);
    assert.deepEqual(player, beforeBlockedAttempt);
    addCraftMaterials(player.equipment, loss);
    assert.equal(craftEquipment(player, item.id, successfulRoll).status, 'success');
    assert.deepEqual(player.equipment.inventory, [item.id]);
    assert.equal(previewForge(player, item).marks, 0);
    assert.equal(player.equipment.materials[rare], 0);
    assert.equal(player.equipment.materials[booster.id], 1);
  }
});

test('Linh Ấn bảo đảm rèn ở 100%, giữ vật phẩm trợ rèn còn dư và bỏ lượt ngẫu nhiên', () => {
  const guaranteedAfter = [['ha', 1], ['trung', 2], ['thuong', 3], ['cuc', 4]];
  for (const [grade, misses] of guaranteedAfter) {
    const player = createPlayer();
    const item = getEquipmentItem(`hoang-${grade}-pendant`);
    const booster = forgeBoosters.find(entry => entry.gradeId === grade);
    addCraftMaterials(player.equipment, {...item.recipe, [booster.id]:1});
    for (let attempt = 0; attempt < misses; attempt++) {
      const result = craftEquipment(player, item.id, failedRoll);
      assert.equal(result.status, 'failure');
      addCraftMaterials(player.equipment, result.consumed);
    }
    const preview = previewForge(player, item, true);
    assert.equal(preview.marks, misses);
    assert.equal(preview.chance, 100);
    assert.equal(preview.usingBooster, false);
    assert.equal(preview.canUseBooster, false);
    const result = craftEquipment(player, item.id, {useBooster:true, roll:() => {
      assert.fail('Tỷ lệ 100% không gọi hàm ngẫu nhiên');
    }});
    assert.equal(result.status, 'success');
    assert.deepEqual(result.consumed, item.recipe);
    assert.equal(player.equipment.materials[booster.id], 1);
  }
});

test('Trợ rèn chỉ cộng đủ tới 100% và tiêu hao một món nếu đã dùng để đạt mốc', () => {
  const player = createPlayer();
  const item = getEquipmentItem('hoang-cuc-weapon');
  const booster = forgeBoosters.find(entry => entry.gradeId === item.gradeId);
  addCraftMaterials(player.equipment, {...item.recipe, [booster.id]:1});
  for (let attempt = 0; attempt < 3; attempt++) {
    const result = craftEquipment(player, item.id, failedRoll);
    assert.equal(result.status, 'failure');
    addCraftMaterials(player.equipment, result.consumed);
  }
  const preview = previewForge(player, item, true);
  assert.equal(preview.chance, 100);
  assert.equal(preview.boosterBonus, 15);
  assert.equal(preview.usingBooster, true);
  const result = craftEquipment(player, item.id, {useBooster:true, roll:() => {
    assert.fail('Tỷ lệ 100% không gọi hàm ngẫu nhiên');
  }});
  assert.equal(result.status, 'success');
  assert.deepEqual(result.consumed, {...item.recipe, [booster.id]:1});
  assert.equal(player.equipment.materials[booster.id], 0);
});

test('Mốc bộ 2, 4 và 6 cộng dồn trong xem trước và tắt khi thiếu món', () => {
  const hero = createHero();
  const {player} = hero;
  const bonusesByCount = [
    {maxHp:0, defense:0, attack:0}, {maxHp:6, defense:0, attack:0},
    {maxHp:6, defense:0, attack:0}, {maxHp:6, defense:3, attack:0},
    {maxHp:6, defense:3, attack:0}, {maxHp:6, defense:3, attack:4}
  ];
  const expected = {...player.stats};
  for (const [{id:slot}, setBonus] of equipmentSlots.map((slot, index) => [slot, bonusesByCount[index]])) {
    const id = `hoang-ha-${slot}`;
    craftTestItem(player, id);
    for (const [key, amount] of Object.entries(getEquipmentItem(id).stats)) expected[key] += amount;
    const preview = previewEquipment(player, slot, id);
    for (const [key, amount] of Object.entries(setBonus)) assert.equal(preview.stats[key], expected[key] + amount);
    assert.equal(applyEquipment(hero, slot, id), true);
    assert.deepEqual(player.stats, preview.stats);
  }
  assert.equal(collectEquipmentSets(player.equipment.equipped)[0].count, 6);
  assert.equal(applyEquipment(hero, 'pendant', null), true);
  assert.equal(collectEquipmentSets(player.equipment.equipped)[0].count, 5);
  assert.equal(player.stats.attack, expected.attack);
  assert.equal(player.stats.defense, expected.defense + 3);
});
