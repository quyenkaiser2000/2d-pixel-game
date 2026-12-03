import {
  collectEquipmentStats, enhancementProtectionDropChance, enhancementProtectionId, equipmentMaterialDrops,
  getEnhancementLevel, getForgeRecipe, refinementDropChance, refinementMaterialId
} from './equipment.js';

const qualityWeights = [65, 27, 8];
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
  const candidates = variants.map((item, index) => ({
    item, weight:inventory.includes(item.id) ? 0 : (refining ? 100 : qualityWeights[index])
  }));
  const availableWeight = candidates.reduce((sum, {weight}) => sum + weight, 0);
  const owned = availableWeight === 0;
  const outcomes = candidates.map(({item, weight}) => ({
    item, chance:owned ? 0 : weight * 100 / availableWeight
  }));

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
  return {
    chance:baseChance + boosterBonus, baseChance,
    booster, boosterCount, boosterBonus, usingBooster, canUseBooster,
    canCraft, owned, recipe, sourceItem, hasSource, outcomes, failureCosts, protectedCosts
  };
}

export function craftEquipment(player, recipeId, {
  mode = 'forge', useBooster = false, roll = Math.random, qualityRoll = Math.random
} = {}) {
  const blueprint = getForgeRecipe(recipeId);
  const preview = previewForge(player, blueprint, {mode, useBooster});
  if (!preview?.canCraft || (useBooster && !preview.usingBooster && preview.chance < 100)) return null;

  const {equipment} = player;
  const {chance, booster, usingBooster, recipe, sourceItem, outcomes, failureCosts, baseChance} = preview;
  const success = chance === 100 || roll() < chance / 100;
  let item = null;
  if (success) {
    const available = outcomes.filter(outcome => outcome.chance > 0);
    let remaining = available.length > 1 ? qualityRoll() * 100 : 0;
    for (const outcome of available) {
      item = outcome.item;
      remaining -= outcome.chance;
      if (remaining < 0) break;
    }
  }

  const consumed = {...(success ? recipe : failureCosts)};
  if (usingBooster) consumed[booster.id] = 1;
  for (const [id, amount] of Object.entries(consumed)) equipment.materials[id] -= amount;

  if (success) {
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

  return {status:'failure', chance, consumed, nextChance:baseChance};
}
