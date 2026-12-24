import {realmAllows} from './realm.js';
import { cultivationBaseStats } from './spirit-root-stats.js';
import {rollWolf} from './loot-catalog.js';
import {studyPlans,learnedPlanKey} from './collections.js';
import { grantSpiritStones, spendSpiritStones } from './currency.js';
import {
  bagCapacity, bagFreeSlots, canUseEquipment, bagSlotPrice, bagSlotsPerPurchase, baseItemId, collectEquipmentStats, enhancementMetalId,
  enhancementProtectionId, equipmentMaterialDrops, getEnhancementLevel, getEquipmentItem, getForgeRecipe,
  newItemInstanceId, refinementMaterialId
} from './equipment.js';

const gradeWeights = [65, 30, 5];
export const maxBatchSize = 99;
const salePrices = {ha:5, trung:10, thuong:20, cuc:40};
const rankSaleFactor = {hoang:1, huyen:2};
export const refinementCosts = Object.freeze({frost:3, [refinementMaterialId]:1});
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
// Đồ Huyền cấp rèn khó như bộ Hoàng cấp cao nhất và dùng chung vật phẩm trợ rèn.
forgeRules.set('huyen-cuc', forgeRules.get('hoang-cuc'));

// Tinh của năm hành nằm ở kho Đan Phòng, công thức rèn ghi mã `alchemy:` như phần thưởng.
const medicine = 'alchemy:';
function pocketOf(player, id) {
  return id.startsWith(medicine)
    ? [player.cultivation?.initiation?.alchemy?.materials ?? {}, id.slice(medicine.length)]
    : [player.equipment.materials, id];
}

export function materialStock(player, id) {
  const [pocket, key] = pocketOf(player, id);
  return pocket[key] ?? 0;
}

export function addCraftMaterials(equipment, materials) {
  for (const [id, amount] of Object.entries(materials)) {
    equipment.materials[id] = (equipment.materials[id] ?? 0) + amount;
  }
}

export function rollEquipmentDrops(monsterId, roll = Math.random) {
  const materials = equipmentMaterialDrops[monsterId] ?? {};
  if (monsterId !== 'tuyet-lang') return materials;

  return rollWolf(0,roll).materials;
}

// Tinh luyện lấy Thượng phẩm đúng công thức, ưu tiên bản chưa mặc và cường hóa thấp nhất.
function findRefineSource(equipment, blueprint) {
  const baseId = blueprint.sourceItem.id;
  const candidates = equipment.inventory.filter(id => baseItemId(id) === baseId);
  const rank = id => [equipment.equipped[blueprint.sourceItem.slot] === id ? 1 : 0, getEnhancementLevel(equipment, id)];
  candidates.sort((a, b) => {
    const [wornA, levelA] = rank(a), [wornB, levelB] = rank(b);
    return wornA - wornB || levelA - levelB;
  });
  return candidates.length ? getEquipmentItem(candidates[0]) : null;
}

export const furBonus = 5;
export function previewForge(player, blueprint, {mode = 'forge', useBooster = false, useFur = false, useSilk = false} = {}) {
  const rule = blueprint && forgeRules.get(`${blueprint.rankId}-${blueprint.nativeGradeId}`);
  if (!rule || blueprint.dropOnly || (mode !== 'forge' && mode !== 'refine')) return null;

  const refining = mode === 'refine';
  const {booster} = rule;
  const plan=studyPlans.find(({recipe,retired})=>!retired && recipe===blueprint.id);
  const blueprintBonus=plan && player.equipment.materials[learnedPlanKey(plan.id)] ? 5 : 0;
  const baseChance = Math.min(100,(refining ? 40 : rule.baseChance)+blueprintBonus);
  const {inventory, materials} = player.equipment;
  const sourceItem = refining ? findRefineSource(player.equipment, blueprint) : null;
  const hasSource = !refining || Boolean(sourceItem);
  const variants = refining ? [blueprint.refinedItem] : blueprint.outcomes;
  const outcomes = variants.map((item, index) => ({item, chance:refining ? 100 : gradeWeights[index]}));
  // Chế mới thêm một món vào túi; tinh luyện thì thay chính món nguồn nên không cần ô trống.
  const bagFull = !refining && bagFreeSlots(player.equipment) < 1;

  const boosterCount = materials[booster.id] ?? 0;
  const canUseBooster = boosterCount > 0 && baseChance < 100;
  const usingBooster = useBooster && canUseBooster;
  const boosterBonus = usingBooster ? Math.min(booster.bonus, 100 - baseChance) : 0;
  const recipe = refining ? refinementCosts : blueprint.recipe;
  const protectedIds = refining ? [refinementMaterialId] : blueprint.rareMaterials;
  const furCount = materials['tuyet-vi-mao'] ?? 0;
  const silkCount = materials['bang-tam-ti'] ?? 0;
  const canUseFur = !refining && furCount > 0 && baseChance + boosterBonus < 100;
  const usingFur = useFur && canUseFur;
  const chance = Math.min(100, baseChance + boosterBonus + (usingFur ? furBonus : 0));
  const canUseSilk = !refining && silkCount > 0 && chance < 100;
  const usingSilk = useSilk && canUseSilk;
  const failureCosts = {};
  const protectedCosts = {};
  for (const [id, amount] of Object.entries(recipe)) {
    if (usingSilk || protectedIds.includes(id)) protectedCosts[id] = amount;
    else failureCosts[id] = Math.ceil(amount / 2);
  }
  const tierReady=canUseEquipment(player.tier,blueprint) && (!refining || realmAllows(player,'refine'));
  const canCraft = tierReady && !bagFull && hasSource && Object.entries(recipe).every(([id, amount]) => materialStock(player, id) >= amount);
  if (usingSilk) failureCosts['bang-tam-ti'] = 1;
  // Số lần tối đa theo nguyên liệu (tính như lần nào cũng thành công, tức mức tiêu hao nhiều nhất) và ô trống trong túi.
  const maxBatch = !canCraft ? 0 : Math.min(maxBatchSize, refining ? 1 : bagFreeSlots(player.equipment),
    usingBooster ? boosterCount : Infinity, usingFur ? furCount : Infinity,
    ...Object.entries(recipe).map(([id, amount]) => Math.floor(materialStock(player, id) / amount)));
  return {
    chance, maxBatch, baseChance,
    furCount, silkCount, canUseFur, canUseSilk, usingFur, usingSilk,
    booster, boosterCount, boosterBonus, usingBooster, canUseBooster,
    canCraft, tierReady, bagFull, recipe, sourceItem, hasSource, outcomes, failureCosts, protectedCosts
  };
}

export function craftEquipment(player, recipeId, {
  mode = 'forge', useBooster = false, useFur = false, useSilk = false, roll = Math.random, qualityRoll = Math.random
} = {}) {
  const blueprint = getForgeRecipe(recipeId);
  const preview = previewForge(player, blueprint, {mode, useBooster, useFur, useSilk});
  if (!preview?.canCraft || (useFur && !preview.usingFur) || (useSilk && !preview.usingSilk) || (useBooster && !preview.usingBooster && preview.chance < 100)) return null;

  const {equipment} = player;
  const {chance, booster, usingBooster, recipe, sourceItem, outcomes, failureCosts, baseChance} = preview;
  const passed = chance === 100 || roll() < chance / 100;
  let item = null;
  if (passed) {
    let remaining = outcomes.length > 1 ? qualityRoll() * 100 : 0;
    for (const outcome of outcomes) {
      item = outcome.item;
      remaining -= outcome.chance;
      if (remaining < 0) break;
    }
  }

  const consumed = {...(item ? recipe : failureCosts)};
  if (preview.usingFur) consumed['tuyet-vi-mao'] = 1;
  if (usingBooster) consumed[booster.id] = 1;
  for (const [id, amount] of Object.entries(consumed)) {
    const [pocket, key] = pocketOf(player, id);
    pocket[key] -= amount;
  }

  if (item) {
    let instance;
    if (sourceItem) {
      const index = equipment.inventory.indexOf(sourceItem.id);
      equipment.inventory.splice(index, 1);
      instance = newItemInstanceId(equipment.inventory, item.id);
      equipment.inventory.splice(index, 0, instance);
      const level = getEnhancementLevel(equipment, sourceItem.id);
      delete equipment.enhancements[sourceItem.id];
      if (level) equipment.enhancements[instance] = level;
    } else {
      instance = newItemInstanceId(equipment.inventory, item.id);
      equipment.inventory.push(instance);
    }
    item = getEquipmentItem(instance);
    const replacedEquipped = Boolean(sourceItem && equipment.equipped[item.slot] === sourceItem.id);
    if (replacedEquipped) {
      equipment.equipped[item.slot] = instance;
      player.stats = collectEquipmentStats(player.tier, equipment.equipped, equipment.enhancements, equipment.artifacts, cultivationBaseStats(player), player.equipment.flightGear);
    }
    return {status:'success', chance, consumed, nextChance:null, item, replacedEquipped};
  }

  return {status:'failure', chance, consumed, nextChance:baseChance, reason:passed ? 'no-new-grade' : undefined};
}

/**
 * Chế liên tiếp tối đa `count` lần với cùng một công thức. Dừng sớm khi túi đầy,
 * hết nguyên liệu hoặc hết vật phẩm trợ rèn. Trả về null nếu ngay lần đầu đã không chế được.
 */
export function craftEquipmentBatch(player, recipeId, {count = 1, ...options} = {}) {
  const limit = Math.min(maxBatchSize, Math.max(1, Math.floor(count)));
  const consumed = {};
  const items = [];
  let attempts = 0, failed = 0, replacedEquipped = false, last = null;
  for (; attempts < limit; attempts++) {
    const result = craftEquipment(player, recipeId, options);
    if (!result) break;
    last = result;
    for (const [id, amount] of Object.entries(result.consumed)) consumed[id] = (consumed[id] ?? 0) + amount;
    if (result.status === 'success') {
      items.push(result.item);
      replacedEquipped ||= result.replacedEquipped;
    } else failed++;
  }
  if (!attempts) return null;
  const blueprint = getForgeRecipe(recipeId);
  const next = previewForge(player, blueprint, options);
  const missingAid = (options.useBooster && !next?.usingBooster) ||
    (options.useFur && !next?.usingFur) || (options.useSilk && !next?.usingSilk);
  const stopped = attempts === limit ? 'done' : next?.bagFull ? 'bag' : missingAid && next?.canCraft ? 'booster' : 'materials';
  return {
    status:'batch', requested:limit, attempts, items, succeeded:items.length, failed,
    consumed, replacedEquipped, stopped, nextChance:last.nextChance
  };
}

export function forgeSalePrice(item) {
  const price = salePrices[item.gradeId] * rankSaleFactor[item.rankId];
  return getForgeRecipe(item.blueprintId)?.dropOnly ? Math.floor(price*.6) : price;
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
    player.stats = collectEquipmentStats(player.tier, equipment.equipped, equipment.enhancements, equipment.artifacts, cultivationBaseStats(player), player.equipment.flightGear);
  }
  return {item, price};
}

// Công thức cũ giữ mức thu hồi hiện hành. Đồ vùng dùng phần thu hồi thấp hơn và có lựa chọn tháo lấy vụn ở xưởng.
export function previewDecompose(player, itemId) {
  const item = getEquipmentItem(itemId);
  if (!item || !player.equipment.inventory.includes(itemId)) return null;
  const blueprint = getForgeRecipe(item.blueprintId);
  if (!blueprint) return null;
  const refunds = blueprint.dropOnly ? {} : {...blueprint.recipe};
  if (!blueprint.dropOnly && item.gradeId === 'cuc') for (const [id, amount] of Object.entries(refinementCosts)) refunds[id] = (refunds[id] ?? 0) + amount;
  const level = getEnhancementLevel(player.equipment, itemId);
  if (level) refunds[enhancementMetalId] = (refunds[enhancementMetalId] ?? 0) + level * (level + 1) / 2;
  if (!blueprint.minimumTier) return {item,refunds,level};
  const recovered=Object.fromEntries(Object.entries(refunds).map(([id,amount])=>[
    id,Math.floor(amount*(id===enhancementMetalId?0.5:0.7))
  ]).filter(([,amount])=>amount>0));
  if (blueprint.dropOnly) recovered['vun-linh-thiet']={ha:2,trung:3,thuong:4,cuc:5}[item.gradeId];
  else if (!Object.keys(recovered).length) recovered['vun-linh-thiet']=1;
  return {item,refunds:recovered,level};
}

export function decomposeEquipment(player, itemId) {
  if (!realmAllows(player,'decompose')) return null;
  const preview = previewDecompose(player, itemId);
  if (!preview) return null;
  const {equipment} = player;
  // Không phân rã món đang mặc: phải tháo ra trước.
  if (equipment.equipped[preview.item.slot] === itemId) return null;
  equipment.inventory.splice(equipment.inventory.indexOf(itemId), 1);
  delete equipment.enhancements[itemId];
  addCraftMaterials(equipment, preview.refunds);
  return {...preview, wasEquipped:false};
}

/** Mua thêm ô túi bằng Linh Thạch (mỗi lần +5 ô, giá tăng dần). Trả null khi thiếu Linh Thạch hoặc túi đã tối đa. */
export function buyBagSlots(player) {
  const {equipment} = player;
  const price = bagSlotPrice(equipment);
  if (price === null || !spendSpiritStones(player, price)) return null;
  equipment.bagExtra = (equipment.bagExtra ?? 0) + bagSlotsPerPurchase;
  return {price, capacity:bagCapacity(equipment), nextPrice:bagSlotPrice(equipment)};
}
