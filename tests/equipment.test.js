import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cultivationTiers, foundationTier, perfectedTier } from '../src/characters/cultivation-tiers.js';
import { addCraftMaterials, buyBagSlots, craftEquipment, decomposeEquipment, forgeBoosters, previewForge, rollEquipmentDrops, sellForgedItem }
  from '../src/characters/equipment-crafting.js';
import {
  bagCapacity, bagFreeSlots, bagMaxSize, bagSlotPrice, collectEquipmentSets, enhancementMetalId, collectEquipmentStats, enhancementProtectionId, equipmentItems, equipmentLadder, equipmentMaterialDrops,
  equipmentMaterials, equipmentSlots, forgeRecipes, getEnhancedItemStats, getEnhancementLevel, getEquipmentItem,
  getForgeRecipe, previewEquipment, refinementMaterialId
} from '../src/characters/equipment.js';
import { applyEquipment, applyPlayerTier, createPlayer, startingTier } from '../src/characters/player.js';
import {restorePlayer, snapshotPlayer} from '../src/characters/player-save.js';
import { calculateCombatPower } from '../src/skills/combat-stats.js';

const successfulRoll = {roll: () => 0, qualityRoll: () => 0};
const failedRoll = {roll: () => .99};
const hoangSets = ['tung-moc', 'thanh-phong', 'han-suong', 'nguyet-hoa'];
const grades = ['ha', 'trung', 'thuong', 'cuc'];

function createHero(tier = startingTier) {
  const player = createPlayer(tier);
  const {maxHp, maxQi, maxStamina} = player.stats;
  return {player, hp:maxHp, qi:maxQi, stamina:maxStamina};
}

function grantTestItem(player, id) {
  assert.ok(getEquipmentItem(id));
  player.equipment.inventory.push(id);
}

test('72 công thức Hoàng cấp và 18 công thức Huyền cấp, giữ nguyên ID của bốn bộ ban đầu', () => {
  const {equipment} = createPlayer();
  assert.deepEqual(equipmentLadder.map(rank => rank.id), ['hoang', 'huyen', 'dia', 'thien']);
  for (const rank of equipmentLadder) {
    assert.deepEqual(rank.grades.map(grade => grade.id), grades);
  }
  assert.equal(equipmentSlots.length, 6);
  assert.deepEqual(equipment.inventory, []);
  for (const {id} of equipmentMaterials) assert.equal(equipment.materials[id], 0);
  const byRank = rank => entry => entry.rankId === rank;
  assert.equal(new Set(forgeRecipes.filter(byRank('hoang')).map(recipe => recipe.id)).size, 72);
  assert.equal(new Set(forgeRecipes.filter(byRank('huyen')).map(recipe => recipe.id)).size, 18);
  assert.equal(new Set(equipmentItems.filter(byRank('hoang')).map(item => item.id)).size, 336);
  assert.equal(new Set(equipmentItems.map(item => item.id)).size, 408);

  for (const {id:slot} of equipmentSlots) {
    hoangSets.forEach((setId, index) => {
      const recipe = getForgeRecipe(`hoang-${setId}-${slot}`);
      const legacyId = `hoang-${grades[index]}-${slot}`;
      const variants = [...recipe.outcomes, recipe.refinedItem];
      assert.deepEqual(variants.map(item => item.gradeId), grades);
      assert.equal(recipe.sourceItem, variants[2]);
      assert.equal(getEquipmentItem(legacyId), variants[index]);
      for (const item of variants) {
        assert.equal(item.visualId, legacyId);
        assert.equal(item.blueprintId, recipe.id);
        assert.equal(item.slot, slot);
        assert.equal(item.rankId, 'hoang');
        assert.equal(item.setId, setId);
      }
      for (const [index, item] of variants.slice(1).entries()) {
        for (const [stat, amount] of Object.entries(variants[index].stats)) {
          assert.ok(item.stats[stat] > amount, `${item.id} ${stat}`);
        }
      }
    });
  }
});

test('Đồ vùng dùng hình đúng bộ và ô, kể cả bản sao và đồ rơi', () => {
  for (const item of equipmentItems.filter(item => item.minimumTier)) {
    const visualId = `${item.rankId}-${item.setId}-${item.slot}`;
    assert.equal(item.visualId, visualId);
    assert.equal(getEquipmentItem(item.id + '#2').visualId, visualId);
    assert.equal(getForgeRecipe(item.blueprintId).visualId, visualId);
  }
});

for (const [setId, tierId, rare, extra] of [
  ['van-truc', 'luyen-khi-5', 'tung-moc-tam', 'truc-bi'],
  ['tu-dien', 'luyen-khi-8', 'trieu-ngoc', 'xich-sa-thach'],
  ['nhat-luan', 'truc-co-1', 'hai-linh-chau', 'hoa-tinh']
]) {
  test(`Bộ ${setId} mở ở ${tierId}, rèn và tinh luyện đủ sáu món, giữ đúng khi tải lại`, () => {
    const index = cultivationTiers.findIndex(tier => tier.id === tierId);
    const hero = createHero(cultivationTiers[index]);
    const {player} = hero;
    const early = createPlayer(cultivationTiers[index - 1]);
    for (const {id:slot} of equipmentSlots) {
      const recipe = getForgeRecipe(`hoang-${setId}-${slot}`);
      assert.ok(forgeRecipes.includes(recipe));
      assert.deepEqual(recipe.rareMaterials, [rare]);
      assert.ok(recipe.recipe[rare] && recipe.recipe[extra]);
      for (const key of Object.keys(recipe.recipe)) {
        assert.ok(equipmentMaterials.some(m => m.id === key && m.available), key);
      }
      addCraftMaterials(early.equipment, recipe.recipe);
      assert.equal(craftEquipment(early, recipe.id, successfulRoll), null);

      addCraftMaterials(player.equipment, recipe.recipe);
      const {item} = craftEquipment(player, recipe.id, {roll:() => 0, qualityRoll:() => .99});
      assert.equal(item.gradeId, 'thuong');
      assert.ok(applyEquipment(hero, slot, item.id));
      const refine = {mode:'refine'};
      addCraftMaterials(player.equipment, previewForge(player, recipe, refine).recipe);
      const result = craftEquipment(player, recipe.id, {...refine, ...successfulRoll});
      assert.equal(result.item.gradeId, 'cuc');
      assert.equal(player.equipment.equipped[slot], result.item.id);
    }
    const {player:restored} = restorePlayer(snapshotPlayer(player));
    assert.deepEqual(restored.equipment.equipped, player.equipment.equipped);
    assert.deepEqual(restored.stats, player.stats);
    const [active] = collectEquipmentSets(restored.equipment.equipped);
    assert.equal(active.set.id, setId);
    assert.deepEqual(active.bonuses.map(b => b.count), [2, 4, 6]);
  });
}

test('Mỗi bộ Hoàng cấp phát huy đầy đủ chỉ số từ sáu món và hiệu ứng bộ', () => {
  const cases = [
    {grade:'ha', tier:startingTier, next:cultivationTiers[3],
      bonuses:{maxHp:18, maxQi:6, maxStamina:20, attack:4, defense:8}},
    {grade:'trung', tier:cultivationTiers[3], next:cultivationTiers[6],
      bonuses:{maxHp:30, maxQi:12, maxStamina:40, attack:10, defense:8}},
    {grade:'thuong', tier:cultivationTiers[6], next:perfectedTier,
      bonuses:{maxHp:90, maxQi:24, maxStamina:25, attack:19, defense:18}},
    {grade:'cuc', tier:perfectedTier, next:foundationTier,
      bonuses:{maxHp:255, maxQi:45, maxStamina:30, attack:40, defense:22}}
  ];
  for (const {grade, tier, next, bonuses} of cases) {
    const hero = createHero(tier);
    for (const {id:slot} of equipmentSlots) {
      const id = `hoang-${grade}-${slot}`;
      grantTestItem(hero.player, id);
      assert.equal(applyEquipment(hero, slot, id), true);
    }
    for (const [stat, bonus] of Object.entries(bonuses)) {
      assert.equal(hero.player.stats[stat], tier.stats[stat] + bonus, `${grade} ${stat}`);
    }
    const power = calculateCombatPower(hero.player.stats);
    assert.ok(power > calculateCombatPower(tier.stats), grade);
    const {equipped} = hero.player.equipment;
    const enhancements = Object.fromEntries(Object.values(equipped).map(id => [id, 10]));
    const powerAtTen = calculateCombatPower(collectEquipmentStats(tier, equipped, enhancements));
    assert.ok(powerAtTen > power, grade);
    assert.ok(powerAtTen < calculateCombatPower(next.stats), grade);
  }
});

test('Xem trước giữ nguyên hồ sơ, mặc áp dụng đúng chỉ số và chiến lực dự kiến', () => {
  const hero = createHero();
  const {player} = hero;
  assert.equal(previewEquipment(player, 'weapon', 'hoang-ha-weapon'), null);
  grantTestItem(player, 'hoang-ha-weapon');
  const before = structuredClone(player);
  const preview = previewEquipment(player, 'weapon', 'hoang-ha-weapon');
  assert.equal(preview.stats.attack, 12);
  const expectedPower = calculateCombatPower(preview.stats);
  assert.ok(expectedPower > calculateCombatPower(before.stats));
  assert.deepEqual(player, before);

  assert.equal(applyEquipment(hero, 'weapon', 'hoang-ha-weapon'), true);
  assert.deepEqual(player.stats, preview.stats);
  assert.equal(applyEquipment(hero, 'weapon', 'hoang-ha-weapon'), false);
  assert.equal(applyEquipment(hero, 'weapon', 'hoang-trung-weapon'), false);
  assert.equal(applyEquipment(hero, 'armor', 'hoang-ha-weapon'), false);
  assert.equal(calculateCombatPower(player.stats), expectedPower);
  assert.equal(applyEquipment(hero, 'weapon', null), true);
  assert.deepEqual(player.equipment.inventory, ['hoang-ha-weapon']);
  assert.equal(calculateCombatPower(player.stats), 100);
});

test('Đổi đồ tính đúng một món mỗi ô, tháo đồ giới hạn tài nguyên theo trần mới', () => {
  const tier = cultivationTiers[3];
  const hero = createHero(tier);
  const {player} = hero;
  for (const id of ['hoang-ha-weapon', 'hoang-trung-weapon', 'hoang-ha-armor', 'hoang-ha-boots']) grantTestItem(player, id);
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
  grantTestItem(player, weaponId);
  grantTestItem(player, armorId);
  assert.equal(applyEquipment(hero, 'weapon', weaponId), true);
  assert.equal(applyEquipment(hero, 'armor', armorId), true);
  const startingStats = {...player.stats};
  assert.equal(startingStats.attack, startingTier.stats.attack + getEquipmentItem(weaponId).stats.attack + 9);

  assert.equal(applyPlayerTier(hero, perfectedTier), true);
  assert.equal(applyPlayerTier(hero, startingTier), true);
  assert.deepEqual(player.equipment.equipped, {weapon:weaponId, armor:armorId});
  assert.deepEqual(player.equipment.inventory, [weaponId, armorId]);
  assert.deepEqual(player.stats, startingStats);
  const [{set, count}] = collectEquipmentSets(player.equipment.equipped);
  assert.equal(set.id, 'nguyet-hoa');
  assert.equal(count, 2);
});

test('Rèn phôi chỉ ra Hạ, Trung hoặc Thượng, chế trùng thành bản riêng', () => {
  const player = createPlayer();
  const blueprint = getForgeRecipe('hoang-tung-moc-weapon');
  assert.equal(previewForge(player, blueprint).canCraft, false);
  assert.equal(craftEquipment(player, blueprint.id, successfulRoll), null);
  assert.equal(craftEquipment(player, 'unknown'), null);
  assert.equal(craftEquipment(player, blueprint.outcomes[0].id), null);

  addCraftMaterials(player.equipment, {fang:8});
  const initial = previewForge(player, blueprint);
  assert.equal(initial.chance, 90);
  assert.deepEqual(initial.outcomes.map(({item, chance}) => [item.gradeId, chance]), [
    ['ha', 65], ['trung', 30], ['thuong', 5]
  ]);
  for (const [roll, grade] of [[0, 'ha'], [.7, 'trung'], [.99, 'thuong']]) {
    const separate = createPlayer();
    addCraftMaterials(separate.equipment, blueprint.recipe);
    const result = craftEquipment(separate, blueprint.id, {...successfulRoll, qualityRoll: () => roll});
    assert.equal(result.status, 'success');
    assert.equal(result.item.gradeId, grade);
    assert.deepEqual(separate.equipment.inventory, [result.item.id]);
  }

  // Chế lại cùng một phẩm: mỗi món có mã bản riêng và cấp cường hóa riêng.
  const first = craftEquipment(player, blueprint.id, {...successfulRoll, qualityRoll:() => 0});
  const second = craftEquipment(player, blueprint.id, {...successfulRoll, qualityRoll:() => 0});
  assert.equal(first.item.id, blueprint.outcomes[0].id);
  assert.equal(second.item.id, `${blueprint.outcomes[0].id}#2`);
  assert.equal(second.item.baseId, blueprint.outcomes[0].id);
  assert.equal(second.item.gradeId, 'ha');
  assert.deepEqual(player.equipment.inventory, [first.item.id, second.item.id]);
  assert.deepEqual(previewForge(player, blueprint).outcomes.map(({chance}) => chance), [65, 30, 5]);
  player.equipment.enhancements[second.item.id] = 4;
  assert.equal(getEnhancementLevel(player.equipment, first.item.id), 0);
  assert.equal(getEnhancementLevel(player.equipment, second.item.id), 4);

  const failed = craftEquipment(player, blueprint.id, {roll:() => .999});
  assert.equal(failed.status, 'failure');
  assert.equal(failed.consumed.fang, 1);
  assert.equal(player.equipment.materials.fang, 3);
  assert.deepEqual(player.equipment.equipped, {});
  assert.equal(calculateCombatPower(player.stats), 100);
});

test('Túi đồ có 50 ô: đầy thì không chế thêm, mua thêm ô bằng Linh Thạch', () => {
  const player = createPlayer();
  const blueprint = getForgeRecipe('hoang-tung-moc-weapon');
  addCraftMaterials(player.equipment, {fang:400});
  assert.equal(bagCapacity(player.equipment), 50);
  player.equipment.inventory = Array.from({length:49}, (_, index) => `hoang-ha-weapon#${index + 2}`);
  assert.equal(previewForge(player, blueprint).maxBatch, 1);
  assert.ok(craftEquipment(player, blueprint.id, {...successfulRoll, qualityRoll:() => 0}));
  assert.equal(bagFreeSlots(player.equipment), 0);
  const full = previewForge(player, blueprint);
  assert.equal(full.bagFull, true);
  assert.equal(full.canCraft, false);
  assert.equal(craftEquipment(player, blueprint.id, successfulRoll), null);

  assert.equal(buyBagSlots(player), null);       // chưa có Linh Thạch
  assert.equal(bagSlotPrice(player.equipment), 50);
  player.currency.linhThach = 1000;
  const bought = buyBagSlots(player);
  assert.deepEqual([bought.price, bought.capacity], [50, 55]);
  assert.equal(player.currency.linhThach, 950);
  assert.equal(bagSlotPrice(player.equipment), 60);
  assert.equal(previewForge(player, blueprint).maxBatch, 5);
  while (bagCapacity(player.equipment) < bagMaxSize) {
    player.currency.linhThach = 100000;
    assert.ok(buyBagSlots(player));
  }
  assert.equal(bagCapacity(player.equipment), 200);
  assert.equal(bagSlotPrice(player.equipment), null);
  assert.equal(buyBagSlots(player), null);
});

test('Phân rã trả lại nguyên liệu chế và kim loại cường hóa của đúng một món', () => {
  const hero = createHero();
  const {player} = hero;
  const blueprint = getForgeRecipe('hoang-tung-moc-weapon');
  addCraftMaterials(player.equipment, {fang:4});
  const a = craftEquipment(player, blueprint.id, {...successfulRoll, qualityRoll:() => 0}).item;
  const b = craftEquipment(player, blueprint.id, {...successfulRoll, qualityRoll:() => 0}).item;
  player.equipment.enhancements[b.id] = 3;
  assert.ok(applyEquipment(hero, 'weapon', b.id));
  assert.equal(player.equipment.materials.fang, 0);
  // Món đang mặc không được phân rã; tháo ra rồi mới rã.
  assert.equal(decomposeEquipment(player, b.id), null);
  assert.deepEqual(player.equipment.inventory, [a.id, b.id]);
  assert.ok(applyEquipment(hero, 'weapon', null));
  const result = decomposeEquipment(player, b.id);
  assert.equal(result.wasEquipped, false);
  assert.deepEqual(result.refunds, {fang:2, [enhancementMetalId]:6});   // 1 + 2 + 3 Linh Thiết
  assert.equal(player.equipment.materials.fang, 2);
  assert.equal(player.equipment.materials[enhancementMetalId], 6);
  assert.deepEqual(player.equipment.inventory, [a.id]);
  assert.equal(player.equipment.equipped.weapon, undefined);
  assert.equal(player.equipment.enhancements[b.id], undefined);
  assert.equal(decomposeEquipment(player, b.id), null);
  assert.equal(decomposeEquipment(player, 'unknown'), null);
});

test('Bán món vừa chế tạo chỉ trả Linh Thạch một lần và dọn ô đang mặc', () => {
  const hero = createHero();
  const {player} = hero;
  const blueprint = getForgeRecipe('hoang-tung-moc-weapon');
  addCraftMaterials(player.equipment, blueprint.recipe);
  const {item} = craftEquipment(player, blueprint.id, {...successfulRoll, qualityRoll:() => .95});
  player.equipment.enhancements[item.id] = 3;
  assert.ok(applyEquipment(hero, 'weapon', item.id));
  assert.equal(sellForgedItem(player, item.id).price, 20);
  assert.equal(player.currency.linhThach, 20);
  assert.equal(player.equipment.equipped.weapon, undefined);
  assert.equal(player.equipment.enhancements[item.id], undefined);
  assert.equal(sellForgedItem(player, item.id), null);
  assert.equal(player.currency.linhThach, 20);
});

test('Tuyết Lang cấp nguyên liệu Tùng Mộc, ba bộ sau cần nguyên liệu đặc trưng', () => {
  const player = createPlayer(perfectedTier);
  for (let i = 0; i < 8; i++) addCraftMaterials(player.equipment, rollEquipmentDrops('tuyet-lang',()=>.01));
  for (const {id:slot} of equipmentSlots) {
    const blueprint = getForgeRecipe(`hoang-tung-moc-${slot}`);
    assert.equal(previewForge(player, blueprint).canCraft, true);
    assert.equal(craftEquipment(player, blueprint.id, successfulRoll).status, 'success');
  }

  const sources = [
    ['thanh-phong', 'thorn', 'phong-nha-tru', 'Phong Nha Trư'],
    ['han-suong', 'scale', 'han-tinh-tich', 'Hàn Tinh Tích'],
    ['nguyet-hoa', 'moon', 'nguyet-anh-chu', 'Nguyệt Ảnh Chu']
  ];
  for (const [setId, material, monster, source] of sources) {
    const blueprint = getForgeRecipe(`hoang-${setId}-weapon`);
    assert.ok(equipmentMaterials.some(entry => entry.id === material && entry.available));
    assert.ok(forgeRecipes.filter(recipe => recipe.setId === setId).every(recipe => recipe.recipe[material] === 1));
    addCraftMaterials(player.equipment, {fang:5, frost:3});
    assert.equal(previewForge(player, blueprint).canCraft, false);
    addCraftMaterials(player.equipment, equipmentMaterialDrops[monster]);
    assert.equal(craftEquipment(player, blueprint.id, successfulRoll).status, 'success');
    assert.equal(player.equipment.materials[material], 0);
  }
});

test('Tỷ lệ rèn phôi và vật phẩm trợ rèn theo bộ áp dụng cho mọi ô', () => {
  const chances = [[90, 10], [75, 15], [55, 20], [40, 25]];
  assert.equal(new Set(forgeBoosters.map(booster => booster.id)).size, 4);

  for (const [index, setId] of hoangSets.entries()) {
    const [chance, bonus] = chances[index];
    const player = createPlayer();
    const booster = forgeBoosters.find(entry => entry.gradeId === grades[index]);
    assert.equal(booster.rankId, 'hoang');
    assert.equal(booster.bonus, bonus);
    for (const {id} of forgeBoosters.filter(entry => entry !== booster)) {
      addCraftMaterials(player.equipment, {[id]:1});
    }

    for (const {id:slot} of equipmentSlots) {
      const blueprint = getForgeRecipe(`hoang-${setId}-${slot}`);
      addCraftMaterials(player.equipment, blueprint.recipe);
      const unsupported = previewForge(player, blueprint, {useBooster:true});
      assert.equal(unsupported.chance, chance);
      assert.equal(unsupported.boosterCount, 0);
      assert.equal(unsupported.usingBooster, false);
      assert.equal(unsupported.canUseBooster, false);
    }
    addCraftMaterials(player.equipment, {[booster.id]:1});

    for (const {id:slot} of equipmentSlots) {
      const blueprint = getForgeRecipe(`hoang-${setId}-${slot}`);
      const before = structuredClone(player);
      const boosted = previewForge(player, blueprint, {useBooster:true});
      assert.equal(boosted.baseChance, chance);
      assert.equal(boosted.chance, chance + bonus);
      assert.equal(boosted.usingBooster, true);
      assert.equal(boosted.canCraft, true);
      assert.equal(boosted.booster.id, booster.id);
      assert.equal(previewForge(player, blueprint).chance, chance);
      assert.deepEqual(player, before);
    }
  }
});

test('Chế tạo hỏng giữ vật liệu hiếm và tỷ lệ lò', () => {
  const cases = [
    ['thanh-phong', 'trung', 'thorn', {fang:2, frost:1}, 75],
    ['han-suong', 'thuong', 'scale', {fang:2, frost:1}, 55],
    ['nguyet-hoa', 'cuc', 'moon', {fang:3, frost:2}, 40]
  ];
  for (const [setId, nativeGrade, rare, loss, nextChance] of cases) {
    const player = createPlayer();
    const blueprint = getForgeRecipe(`hoang-${setId}-weapon`);
    const booster = forgeBoosters.find(entry => entry.gradeId === nativeGrade);
    addCraftMaterials(player.equipment, {...blueprint.recipe, [booster.id]:2});
    const preview = previewForge(player, blueprint, {useBooster:true});
    assert.deepEqual(preview.failureCosts, loss);

    const result = craftEquipment(player, blueprint.id, {
      ...failedRoll, useBooster:true, qualityRoll:() => assert.fail('Lượt hỏng không gieo phẩm')
    });
    assert.equal(result.status, 'failure');
    assert.equal(result.chance, preview.chance);
    assert.equal(result.nextChance, nextChance);
    assert.deepEqual(result.consumed, {...loss, [booster.id]:1});
    assert.equal(player.equipment.materials[rare], 1);
    assert.equal(player.equipment.materials[booster.id], 1);
    assert.deepEqual(player.equipment.inventory, []);
    assert.deepEqual(player.equipment.equipped, {});
    assert.equal(previewForge(player, blueprint).chance, nextChance);

    const beforeBlockedAttempt = structuredClone(player);
    assert.equal(craftEquipment(player, blueprint.id, {...failedRoll, useBooster:true}), null);
    assert.deepEqual(player, beforeBlockedAttempt);
    addCraftMaterials(player.equipment, loss);
    assert.equal(craftEquipment(player, blueprint.id, successfulRoll).status, 'success');
    assert.deepEqual(player.equipment.inventory, [blueprint.outcomes[0].id]);
    assert.equal(player.equipment.materials[rare], 0);
    assert.equal(player.equipment.materials[booster.id], 1);
  }
});

test('Thất bại lặp lại không tăng tỷ lệ và trợ chế tạo tiêu hao đúng một vật phẩm', () => {
  const player = createPlayer();
  const blueprint = getForgeRecipe('hoang-tung-moc-weapon');
  const booster = forgeBoosters.find(entry => entry.gradeId === blueprint.nativeGradeId);
  addCraftMaterials(player.equipment, {...blueprint.recipe, [booster.id]:1});
  player.equipment.forgeMarks = {[`forge:${blueprint.id}`]:100};
  for (let attempt = 0; attempt < 4; attempt++) {
    const result = craftEquipment(player, blueprint.id, failedRoll);
    assert.equal(result.status, 'failure');
    assert.equal(result.nextChance, 90);
    addCraftMaterials(player.equipment, result.consumed);
  }
  const preview = previewForge(player, blueprint, {useBooster:true});
  assert.equal(preview.chance, 100);
  assert.equal(preview.boosterBonus, 10);
  const result = craftEquipment(player, blueprint.id, {
    ...successfulRoll, useBooster:true, roll:() => assert.fail('Tỷ lệ 100% không gieo thành bại')
  });
  assert.equal(result.status, 'success');
  assert.deepEqual(result.consumed, {...blueprint.recipe, [booster.id]:1});
  assert.equal(player.equipment.materials[booster.id], 0);
});

test('Tinh luyện kiểm tra đúng món Thượng, giữ phôi và linh tủy khi hỏng rồi thay món đang mặc khi thành công', () => {
  const hero = createHero();
  const {player} = hero;
  const blueprint = getForgeRecipe('hoang-tung-moc-weapon');
  const other = getForgeRecipe('hoang-tung-moc-armor');
  const refine = {mode:'refine'};
  grantTestItem(player, blueprint.outcomes[1].id);
  grantTestItem(player, other.sourceItem.id);
  addCraftMaterials(player.equipment, {frost:3, [refinementMaterialId]:1});
  assert.equal(previewForge(player, blueprint, refine).canCraft, false);
  assert.equal(craftEquipment(player, blueprint.id, {...refine, ...successfulRoll}), null);
  grantTestItem(player, blueprint.sourceItem.id);
  player.equipment.enhancements[blueprint.sourceItem.id] = 3;
  assert.equal(applyEquipment(hero, 'weapon', blueprint.sourceItem.id), true);
  const priorStats = {...player.stats};

  const odds = previewForge(player, blueprint, refine);
  assert.equal(odds.chance, 40);
  assert.deepEqual(odds.outcomes.map(({item, chance}) => [item.gradeId, chance]), [['cuc', 100]]);
  assert.deepEqual(odds.failureCosts, {frost:2});
  const failed = craftEquipment(player, blueprint.id, {...refine, ...failedRoll});
  assert.equal(failed.status, 'failure');
  assert.deepEqual(failed.consumed, {frost:2});
  assert.equal(failed.nextChance, 40);
  assert.equal(player.equipment.materials[refinementMaterialId], 1);
  assert.equal(player.equipment.equipped.weapon, blueprint.sourceItem.id);
  assert.ok(player.equipment.inventory.includes(blueprint.sourceItem.id));
  assert.equal(getEnhancementLevel(player.equipment, blueprint.sourceItem.id), 3);
  assert.deepEqual(player.stats, priorStats);
  assert.equal(previewForge(player, blueprint, refine).chance, 40);

  addCraftMaterials(player.equipment, {frost:2});
  const result = craftEquipment(player, blueprint.id, {
    ...refine, ...successfulRoll, qualityRoll:() => assert.fail('Tinh luyện luôn ra Cực')
  });
  assert.equal(result.status, 'success');
  assert.equal(result.item, blueprint.refinedItem);
  assert.deepEqual(result.consumed, {frost:3, [refinementMaterialId]:1});
  assert.equal(player.equipment.equipped.weapon, blueprint.refinedItem.id);
  assert.ok(player.equipment.inventory.includes(blueprint.refinedItem.id));
  assert.ok(!player.equipment.inventory.includes(blueprint.sourceItem.id));
  assert.equal(getEnhancementLevel(player.equipment, blueprint.sourceItem.id), 0);
  assert.equal(getEnhancementLevel(player.equipment, blueprint.refinedItem.id), 3);
  const upgradedStats = getEnhancedItemStats(player.equipment, blueprint.refinedItem);
  assert.equal(player.stats.attack, startingTier.stats.attack + upgradedStats.attack);
  assert.equal(craftEquipment(player, blueprint.id, {...refine, ...successfulRoll}), null);
});

test('Tuyết Lang gieo Cực Linh Tủy và Phù Hộ Rèn độc lập với tỷ lệ 0,5% và 5%', () => {
  const common = equipmentMaterialDrops['tuyet-lang'];
  const wolfDrop = (...values) => {
    const rolls = values.values();
    return rollEquipmentDrops('tuyet-lang', () => rolls.next().value);
  };
  assert.deepEqual(wolfDrop(.00499, .05), {...common, [refinementMaterialId]:1});
  assert.deepEqual(wolfDrop(.005, .04999), {...common, [enhancementProtectionId]:1});
  assert.deepEqual(wolfDrop(.00499, .04999), {...common, [refinementMaterialId]:1, [enhancementProtectionId]:1});
  assert.deepEqual(wolfDrop(.005, .05), common);
  assert.deepEqual(rollEquipmentDrops('phong-nha-tru', () => assert.fail('Quái này không gieo vật phẩm hiếm')),
    equipmentMaterialDrops['phong-nha-tru']);
});

test('Mốc bộ 2, 4 và 6 cộng dồn trong xem trước và tắt khi thiếu món', () => {
  const hero = createHero();
  const {player} = hero;
  const bonusesByCount = [
    {maxHp:0, defense:0, attack:0}, {maxHp:6, defense:0, attack:0},
    {maxHp:6, defense:0, attack:0}, {maxHp:6, defense:3, attack:0},
    {maxHp:6, defense:3, attack:0}, {maxHp:6, defense:3, attack:1}
  ];
  const expected = {...player.stats};
  for (const [{id:slot}, setBonus] of equipmentSlots.map((slot, index) => [slot, bonusesByCount[index]])) {
    const id = `hoang-ha-${slot}`;
    grantTestItem(player, id);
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

test('Mỗi mốc 2, 4 và 6 lấy phẩm của món thứ N cao nhất cùng bộ', () => {
  const hero = createHero();
  const {player} = hero;
  const mixed = ['cuc', 'cuc', 'thuong', 'trung', 'ha', 'ha'];
  for (const [index, {id:slot}] of equipmentSlots.entries()) {
    const blueprint = getForgeRecipe(`hoang-tung-moc-${slot}`);
    const id = [...blueprint.outcomes, blueprint.refinedItem].find(item => item.gradeId === mixed[index]).id;
    grantTestItem(player, id);
    assert.equal(applyEquipment(hero, slot, id), true);
  }
  const milestones = equipped => collectEquipmentSets(equipped).find(({set}) => set.id === 'tung-moc').bonuses;
  assert.deepEqual(milestones(player.equipment.equipped).map(({count, gradeId}) => [count, gradeId]), [
    [2, 'cuc'], [4, 'trung'], [6, 'ha']
  ]);
  const upgradedRing = getForgeRecipe('hoang-tung-moc-ring').sourceItem.id;
  grantTestItem(player, upgradedRing);
  const preview = previewEquipment(player, 'ring', upgradedRing);
  assert.deepEqual(milestones(preview.equipped).map(({gradeId}) => gradeId), ['cuc', 'thuong', 'ha']);
  assert.ok(preview.stats.defense > player.stats.defense);
  assert.ok(preview.stats.attack > player.stats.attack);
  assert.equal(milestones(player.equipment.equipped)[1].gradeId, 'trung');
});

const huyenSets = [['loi-tieu','truc-co-1'],['tang-kiem','truc-co-4'],['hon-nguyen','truc-co-7']];
const tierById = id => cultivationTiers.find(tier => tier.id === id);
// Kho rèn và kho Đan Phòng là hai chỗ khác nhau; công thức ghi `alchemy:` cho món ở Đan Phòng.
function stockRecipe(player, recipe) {
  for (const [id, amount] of Object.entries(recipe)) {
    if (id.startsWith('alchemy:')) player.cultivation.initiation.alchemy.materials[id.slice(8)] += amount;
    else addCraftMaterials(player.equipment, {[id]:amount});
  }
}
const medicineOf = player => player.cultivation.initiation.alchemy.materials;

test('Ba bộ Huyền cấp chỉ rèn và mặc được từ đúng tầng Trúc Cơ', () => {
  for (const [setId, tierId] of huyenSets) {
    const index = cultivationTiers.findIndex(tier => tier.id === tierId);
    const early = createHero(cultivationTiers[index - 1]), hero = createHero(cultivationTiers[index]);
    for (const {id:slot} of equipmentSlots) {
      const recipe = getForgeRecipe(`huyen-${setId}-${slot}`);
      assert.ok(forgeRecipes.includes(recipe));
      stockRecipe(early.player, recipe.recipe);
      assert.equal(craftEquipment(early.player, recipe.id, successfulRoll), null, `${setId} rèn sớm`);
      grantTestItem(early.player, recipe.refinedItem.id);
      assert.equal(applyEquipment(early, slot, recipe.refinedItem.id), false, `${setId} mặc sớm`);

      stockRecipe(hero.player, recipe.recipe);
      const {item} = craftEquipment(hero.player, recipe.id, {roll:() => 0, qualityRoll:() => .99});
      assert.equal(item.qualityLabel, 'Huyền cấp · Thượng phẩm');
      assert.ok(applyEquipment(hero, slot, item.id));
      for (const id of Object.keys(recipe.recipe)) {
        const left = id.startsWith('alchemy:') ? medicineOf(hero.player)[id.slice(8)] : hero.player.equipment.materials[id];
        assert.equal(left, 0, id);
      }
    }
    const {player:restored} = restorePlayer(snapshotPlayer(hero.player));
    assert.deepEqual(restored.equipment.equipped, hero.player.equipment.equipped);
    assert.deepEqual(restored.stats, hero.player.stats);
  }
});

test('Cùng phẩm, bộ mở sau đã +7 vẫn hơn bộ mở trước +10', () => {
  const total = (rank, setId, level, grade = 'cuc') => {
    const equipped = {}, enhancements = {};
    for (const {id:slot} of equipmentSlots) {
      const recipe = getForgeRecipe(`${rank}-${setId}-${slot}`);
      const item = [...recipe.outcomes, recipe.refinedItem].find(({gradeId}) => gradeId === grade);
      equipped[slot] = item.id;
      enhancements[item.id] = level;
    }
    const base = Object.fromEntries(Object.keys(foundationTier.stats).map(key => [key, 0]));
    return collectEquipmentStats(foundationTier, equipped, enhancements, undefined, base);
  };
  const ladder = [['hoang','xich-lo'],['huyen','loi-tieu'],['huyen','tang-kiem'],['huyen','hon-nguyen']];
  for (const grade of grades) for (let i = 1; i < ladder.length; i++) {
    const before = total(...ladder[i - 1], 10, grade), after = total(...ladder[i], 7, grade);
    for (const stat of ['maxHp','attack','defense']) assert.ok(after[stat] > before[stat], `${ladder[i][1]} ${grade} ${stat}`);
  }
});

test('Rèn hỏng đồ Huyền giữ kim loại và Tinh, thiếu một loại Tinh thì không rèn được', () => {
  const player = createPlayer(tierById('truc-co-7'));
  const recipe = getForgeRecipe('huyen-hon-nguyen-weapon');
  stockRecipe(player, recipe.recipe);
  assert.equal(previewForge(player, recipe).maxBatch, 1);
  medicineOf(player)['tinh-tho'] = 0;
  assert.equal(previewForge(player, recipe).canCraft, false);
  assert.equal(craftEquipment(player, recipe.id, successfulRoll), null);
  medicineOf(player)['tinh-tho'] = 1;
  const failed = craftEquipment(player, recipe.id, failedRoll);
  assert.equal(failed.status, 'failure');
  assert.deepEqual(failed.consumed, {'loi-van-thiet':2, 'tang-kiem-thiet':2});
  for (const key of ['kim','moc','thuy','hoa','tho']) assert.equal(medicineOf(player)['tinh-' + key], 1);

  const metal = getForgeRecipe('huyen-tang-kiem-boots');
  stockRecipe(player, metal.recipe);
  const stock = player.equipment.materials['tang-kiem-thiet'];
  assert.equal(craftEquipment(player, metal.id, failedRoll).status, 'failure');
  assert.equal(player.equipment.materials['tang-kiem-thiet'], stock);
});

test('Tháo đồ Hỗn Nguyên không trả Tinh, giá bán đồ Huyền gấp đôi đồ Hoàng cùng phẩm', () => {
  const player = createPlayer(tierById('truc-co-7'));
  const {refinedItem} = getForgeRecipe('huyen-hon-nguyen-armor');
  grantTestItem(player, refinedItem.id);
  const {refunds} = decomposeEquipment(player, refinedItem.id);
  assert.ok(Object.keys(refunds).length && !Object.keys(refunds).some(id => id.startsWith('alchemy:')));
  const sale = id => { grantTestItem(player, id); return sellForgedItem(player, id).price; };
  assert.equal(sale(refinedItem.id), 2 * sale(getForgeRecipe('hoang-xich-lo-armor').refinedItem.id));
});
