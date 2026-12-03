import { grantSpiritStones } from './currency.js';
import {
  collectEquipmentStats, enhancementProtectionDropChance, enhancementProtectionId, equipmentMaterialDrops,
  getEnhancementLevel, getEquipmentItem, getForgeRecipe, refinementDropChance, refinementMaterialId
} from './equipment.js';

const lowerGradeWeights = [65, 30];
const upperGradeChance = 5;
export const maxBatchSize = 99;
const salePrices = {ha:5, trung:10, thuong:20, cuc:40};
const refinementCosts = Object.freeze({frost:3, [refinementMaterialId]:1});
const hoangForgeRules = [
  {gradeId:'ha', baseChance:90, id:'tung-moc-chi-tuy', label:'Tùng Mộc Chi Tủy', bonus:10},
  {gradeId:'trung', baseChance:75, id:'thanh-phong-linh-phan', label:'Thanh Phong Linh Phấn', bonus:15},
  {gradeId:'thuong', baseChance:55, id:'han-suong-bang-tam', label:'Hàn Sương Băng Tâm', bonus:20},
  {gradeId:'cuc', baseChance:40, id:'nguyet-hoa-linh-lo', label:'Nguyệt Hoa Linh Lộ', bonus:25}
];

const forgeRules = new Map(hoangForgeRules.map(({baseChance, ...details}) => {
  const booster = Object.freeze({rankId:'hoang', ...details});
  return [`${booster.rankId}-${booster.gradeId}`, {baseChance, booster}];
}));

export const forgeBoosters = Object.freeze(Array.from(forgeRules.values(), ({booster}) => booster));

export function addCraftMaterials(equipment, materials) {
  for (const [id, amount] of Object.entries(materials)) {
    equipment.materials[id] = (equipment.materials[id] ?? 0) + amount;
  }
}

export function rollEquipmentDrops(monsterId, roll = Math.random) {
  const materials = equipmentMaterialDrops[monsterId] ?? {};
  if (monsterId !== 'tuyet-lang') return materials;

  const loot = {...materials};
  if (roll() < refinementDropChance) loot[refinementMaterialId] = 1;
  if (roll() < enhancementProtectionDropChance) loot[enhancementProtectionId] = 1;
  return loot;
}

export function previewForge(player, blueprint, {mode = 'forge', useBooster = false} = {}) {
  const rule = blueprint && forgeRules.get(`${blueprint.rankId}-${blueprint.nativeGradeId}`);
  if (!rule || (mode !== 'forge' && mode !== 'refine')) return null;

  const refining = mode === 'refine';
  const {booster} = rule;
  const baseChance = refining ? 40 : rule.baseChance;
  const {inventory, materials} = player.equipment;
  const sourceItem = refining ? blueprint.sourceItem : null;
  const hasSource = !sourceItem || inventory.includes(sourceItem.id);
  const variants = refining ? [blueprint.refinedItem] : blueprint.outcomes;
  const owned = variants.every(item => inventory.includes(item.id));
  const upperChance = !refining && !inventory.includes(blueprint.sourceItem.id) ? upperGradeChance : 0;
  const lowerWeight = refining ? 0 : lowerGradeWeights.reduce((sum, weight, index) =>
    inventory.includes(variants[index].id) ? sum : sum + weight, 0);
  const outcomes = variants.map((item, index) => ({
    item, chance: inventory.includes(item.id) ? 0 : refining ? 100 : index === 2 ? upperChance
      : lowerGradeWeights[index] * (100 - upperChance) / lowerWeight
  }));
  const missingChance = !owned && !refining && lowerWeight === 0 ? 100 - upperChance : 0;

  const boosterCount = materials[booster.id] ?? 0;
  const canUseBooster = boosterCount > 0 && baseChance < 100 && !owned;
  const usingBooster = useBooster && canUseBooster;
  const boosterBonus = usingBooster ? Math.min(booster.bonus, 100 - baseChance) : 0;
  const recipe = refining ? refinementCosts : blueprint.recipe;
  const protectedId = refining ? refinementMaterialId : blueprint.rareMaterial;
  const failureCosts = {};
  const protectedCosts = {};
  for (const [id, amount] of Object.entries(recipe)) {
    if (id === protectedId) protectedCosts[id] = amount;
    else failureCosts[id] = Math.ceil(amount / 2);
  }
  const canCraft = !owned && hasSource && Object.entries(recipe).every(([id, amount]) => (materials[id] ?? 0) >= amount);
  const chance = baseChance + boosterBonus;
  // Lò thành công nhưng đã có hết các phẩm có thể ra thì vẫn không được món mới: tỷ lệ thật phải nhân với phần này.
  const effectiveChance = missingChance ? Math.round(chance * (100 - missingChance)) / 100 : chance;
  // Số lần tối đa theo nguyên liệu (tính như lần nào cũng thành công, tức mức tiêu hao nhiều nhất).
  const maxBatch = !canCraft ? 0 : Math.min(maxBatchSize, usingBooster ? boosterCount : Infinity,
    ...Object.entries(recipe).map(([id, amount]) => Math.floor((materials[id] ?? 0) / amount)));
  return {
    chance, effectiveChance, maxBatch, baseChance,
    booster, boosterCount, boosterBonus, usingBooster, canUseBooster,
    canCraft, owned, recipe, sourceItem, hasSource, outcomes, missingChance, failureCosts, protectedCosts
  };
}

export function craftEquipment(player, recipeId, {
  mode = 'forge', useBooster = false, roll = Math.random, qualityRoll = Math.random
} = {}) {
  const blueprint = getForgeRecipe(recipeId);
  const preview = previewForge(player, blueprint, {mode, useBooster});
  if (!preview?.canCraft || (useBooster && !preview.usingBooster && preview.chance < 100)) return null;

  const {equipment} = player;
  const {chance, booster, usingBooster, recipe, sourceItem, outcomes, missingChance, failureCosts, baseChance} = preview;
  const passed = chance === 100 || roll() < chance / 100;
  let item = null;
  if (passed) {
    const available = outcomes.filter(outcome => outcome.chance > 0);
    let remaining = available.length > 1 || missingChance > 0 ? qualityRoll() * 100 : 0;
    if (remaining >= missingChance) {
      remaining -= missingChance;
      for (const outcome of available) {
        item = outcome.item;
        remaining -= outcome.chance;
        if (remaining < 0) break;
      }
    }
  }

  const consumed = {...(item ? recipe : failureCosts)};
  if (usingBooster) consumed[booster.id] = 1;
  for (const [id, amount] of Object.entries(consumed)) equipment.materials[id] -= amount;

  if (item) {
    if (sourceItem) {
      equipment.inventory.splice(equipment.inventory.indexOf(sourceItem.id), 1, item.id);
      const level = getEnhancementLevel(equipment, sourceItem.id);
      if (level) {
        equipment.enhancements[item.id] = level;
        delete equipment.enhancements[sourceItem.id];
      }
    } else equipment.inventory.push(item.id);
    const replacedEquipped = Boolean(sourceItem && equipment.equipped[item.slot] === sourceItem.id);
    if (replacedEquipped) {
      equipment.equipped[item.slot] = item.id;
      player.stats = collectEquipmentStats(player.tier, equipment.equipped, equipment.enhancements);
    }
    return {status:'success', chance, consumed, nextChance:null, item, replacedEquipped};
  }

  return {status:'failure', chance, consumed, nextChance:baseChance, reason:passed ? 'no-new-grade' : undefined};
}

/**
 * Chế liên tiếp tối đa `count` lần với cùng một công thức. Dừng sớm khi đã đủ mọi phẩm có thể ra,
 * hết nguyên liệu hoặc hết vật phẩm trợ rèn. Trả về null nếu ngay lần đầu đã không chế được.
 */
export function craftEquipmentBatch(player, recipeId, {count = 1, ...options} = {}) {
  const limit = Math.min(maxBatchSize, Math.max(1, Math.floor(count)));
  const consumed = {};
  const items = [];
  let attempts = 0, failed = 0, noNewGrade = 0, replacedEquipped = false, last = null;
  for (; attempts < limit; attempts++) {
    const result = craftEquipment(player, recipeId, options);
    if (!result) break;
    last = result;
    for (const [id, amount] of Object.entries(result.consumed)) consumed[id] = (consumed[id] ?? 0) + amount;
    if (result.status === 'success') {
      items.push(result.item);
      replacedEquipped ||= result.replacedEquipped;
    } else if (result.reason === 'no-new-grade') noNewGrade++;
    else failed++;
  }
  if (!attempts) return null;
  const blueprint = getForgeRecipe(recipeId);
  const next = previewForge(player, blueprint, {mode:options.mode, useBooster:options.useBooster});
  const stopped = attempts === limit ? 'done' : next?.owned ? 'owned' : options.useBooster && !next?.usingBooster && next?.canCraft ? 'booster' : 'materials';
  return {
    status:'batch', requested:limit, attempts, items, succeeded:items.length, failed, noNewGrade,
    consumed, replacedEquipped, stopped, nextChance:last.nextChance
  };
}

export function forgeSalePrice(item) {
  return salePrices[item.gradeId];
}

export function sellForgedItem(player, itemId) {
  const item = getEquipmentItem(itemId);
  const {equipment} = player;
  const index = equipment.inventory.indexOf(itemId);
  if (!item || index < 0) return null;
  const price = forgeSalePrice(item);
  if (!grantSpiritStones(player, price)) return null;
  equipment.inventory.splice(index, 1);
  delete equipment.enhancements[itemId];
  if (equipment.equipped[item.slot] === itemId) {
    delete equipment.equipped[item.slot];
    player.stats = collectEquipmentStats(player.tier, equipment.equipped, equipment.enhancements);
  }
  return {item, price};
}
