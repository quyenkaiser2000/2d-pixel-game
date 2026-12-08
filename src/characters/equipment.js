import {spiritRootCombatEffects} from './spirit-roots.js';
import { roundEquipmentStat, scaleEnhancedStats } from './equipment-growth.js';

export const equipmentSlots = Object.freeze([
  {id:'weapon', label:'Vũ khí'},
  {id:'armor', label:'Pháp y'},
  {id:'bracers', label:'Hộ uyển'},
  {id:'boots', label:'Hài'},
  {id:'ring', label:'Nhẫn'},
  {id:'pendant', label:'Ngọc bội'}
].map(Object.freeze));

const ranks = [
  {id:'hoang', label:'Hoàng'},
  {id:'huyen', label:'Huyền'},
  {id:'dia', label:'Địa'},
  {id:'thien', label:'Thiên'}
];

const grades = Object.freeze([
  {id:'ha', label:'Hạ phẩm', factor:.8},
  {id:'trung', label:'Trung phẩm', factor:1},
  {id:'thuong', label:'Thượng phẩm', factor:1.25},
  {id:'cuc', label:'Cực phẩm', factor:1.55}
].map(Object.freeze));
const gradeIndexById = new Map(grades.map(({id}, index) => [id, index]));

export const equipmentLadder = Object.freeze(ranks.map(rank => Object.freeze({...rank, grades})));
export const refinementMaterialId = 'cuc-linh-tuy';
export const refinementDropChance = .005;
export const enhancementMetalId = 'linh-thiet';
export const enhancementProtectionId = 'phu-ho-ren';
export const enhancementProtectionDropChance = .12;
const formatDropChance = new Intl.NumberFormat('vi-VN', {style:'percent', maximumFractionDigits:1});

export const equipmentMaterials = Object.freeze([
  {id:'fang', label:'Nanh Tuyết Lang', source:'Tuyết Lang', available:true},
  {id:'hide', label:'Da Tuyết Lang', source:'Tuyết Lang', available:true},
  {id:'frost', label:'Hàn tinh', source:'Tuyết Lang', available:true},
  {id:'thorn', label:'Gai Phong Nha', source:'Phong Nha Trư', available:false},
  {id:'scale', label:'Vảy Hàn Tinh', source:'Hàn Tinh Tích', available:false},
  {id:'moon', label:'Tơ Nguyệt Ảnh', source:'Nguyệt Ảnh Chu', available:false},
  {id:refinementMaterialId, label:'Cực Linh Tủy', source:`Tuyết Lang · ${formatDropChance.format(refinementDropChance)}`, available:true},
  {id:enhancementMetalId, label:'Linh Thiết', source:'Tuyết Lang', available:true},
  {id:enhancementProtectionId, label:'Phù Hộ Rèn', source:`Tuyết Lang · ${formatDropChance.format(enhancementProtectionDropChance)}`, available:true}
].map(Object.freeze));

export const equipmentMaterialDrops = Object.freeze({
  'tuyet-lang':Object.freeze({fang:2, hide:2, frost:1, [enhancementMetalId]:2}),
  'phong-nha-tru':Object.freeze({thorn:1}),
  'han-tinh-tich':Object.freeze({scale:1}),
  'nguyet-anh-chu':Object.freeze({moon:1})
});

const hoangSets = [
  {id:'tung-moc', name:'Tùng Mộc', bonuses:[{maxHp:6}, {defense:3}, {attack:1}], stats:{
    weapon:{attack:2}, armor:{maxHp:8, defense:2}, bracers:{defense:3},
    boots:{maxStamina:20}, ring:{attack:1}, pendant:{maxHp:4, maxQi:6}
  }},
  {id:'thanh-phong', name:'Thanh Phong', material:'thorn', bonuses:[{maxStamina:10}, {attack:3}, {maxStamina:10}], stats:{
    weapon:{attack:5}, armor:{maxHp:20, defense:3}, bracers:{defense:5},
    boots:{maxStamina:20}, ring:{attack:2}, pendant:{maxHp:10, maxQi:12}
  }},
  {id:'han-suong', name:'Hàn Sương', material:'scale', bonuses:[{maxHp:16}, {defense:6}, {attack:5}], stats:{
    weapon:{attack:10}, armor:{maxHp:50, defense:5}, bracers:{defense:7},
    boots:{maxStamina:25}, ring:{attack:4}, pendant:{maxHp:24, maxQi:24}
  }},
  {id:'nguyet-hoa', name:'Nguyệt Hoa', material:'moon', bonuses:[{attack:9}, {maxHp:50}, {defense:5}], stats:{
    weapon:{attack:22}, armor:{maxHp:135, defense:7}, bracers:{defense:10},
    boots:{maxStamina:30}, ring:{attack:9}, pendant:{maxHp:70, maxQi:45}
  }}
];

function scaleStats(stats, grade, nativeGrade) {
  const ratio = grade.factor / nativeGrade.factor;
  return Object.freeze(Object.fromEntries(Object.entries(stats).map(([id, value]) =>
    [id, roundEquipmentStat(value * ratio)])));
}

const setsById = new Map(hoangSets.map(({id, name, bonuses}, nativeIndex) => {
  const nativeGrade = grades[nativeIndex];
  return [id, Object.freeze({
    id, name,
    bonuses:Object.freeze(bonuses.map((stats, index) => Object.freeze({
      count:2 * (index + 1),
      variants:Object.freeze(grades.map(grade => Object.freeze({
        gradeId:grade.id, gradeLabel:grade.label, stats:scaleStats(stats, grade, nativeGrade)
      })))
    })))
  })];
}));

const recipeBases = {
  weapon:['fang', 2], armor:['hide', 2], bracers:['hide', 1],
  boots:['hide', 1], ring:['fang', 1], pendant:['frost', 1]
};

function recipeForSlot(slot, setIndex, setMaterial) {
  const [material, quantity] = recipeBases[slot];
  const recipe = {[material]:quantity + setIndex};
  if (material !== 'frost' && setIndex > 0) recipe.frost = setIndex;
  if (setMaterial) recipe[setMaterial] = 1;
  return Object.freeze(recipe);
}

const hoang = equipmentLadder[0];
const hoangBlueprints = hoangSets.flatMap((set, setIndex) => {
  const nativeGrade = hoang.grades[setIndex];
  return equipmentSlots.map(({id:slot, label}) => {
    const id = `${hoang.id}-${set.id}-${slot}`;
    const name = `${slot === 'weapon' ? 'Kiếm' : label} ${set.name}`;
    const visualId = `${hoang.id}-${nativeGrade.id}-${slot}`;
    const variants = hoang.grades.map(grade => Object.freeze({
      id:grade === nativeGrade ? visualId : `${hoang.id}-${set.id}-${grade.id}-${slot}`,
      visualId,
      blueprintId:id,
      name, slot, rankId:hoang.id, gradeId:grade.id, setId:set.id,
      qualityLabel:`${hoang.label} cấp · ${grade.label}`,
      stats:scaleStats(set.stats[slot], grade, nativeGrade)
    }));
    const sourceItem = variants[2];
    const refinedItem = variants[3];
    const recipe = Object.freeze({
      id, name, visualId, slot, rankId:hoang.id, setId:set.id, setLabel:set.name,
      nativeGradeId:nativeGrade.id, rareMaterial:set.material, recipe:recipeForSlot(slot, setIndex, set.material),
      outcomes:Object.freeze(variants.slice(0, 3)), sourceItem, refinedItem
    });
    return {recipe, variants};
  });
});
export const forgeRecipes = Object.freeze(hoangBlueprints.map(({recipe}) => recipe));
export const equipmentItems = Object.freeze(hoangBlueprints.flatMap(({variants}) => variants));
const itemsById = new Map(equipmentItems.map(item => [item.id, item]));
const forgeRecipesById = new Map(forgeRecipes.map(recipe => [recipe.id, recipe]));

export function getForgeRecipe(id) {
  return forgeRecipesById.get(id);
}

// Mỗi món chế ra là một bản riêng: bản đầu giữ mã gốc, các bản sau thêm "#2", "#3"... để cường hóa riêng.
const instanceSeparator = '#';
const instances = new Map();

export function baseItemId(id) {
  return typeof id === 'string' ? id.split(instanceSeparator, 1)[0] : id;
}

export function getEquipmentItem(id) {
  const item = itemsById.get(id);
  if (item || typeof id !== 'string') return item;
  const [baseId, number] = id.split(instanceSeparator);
  const base = itemsById.get(baseId);
  if (!base || !/^[1-9]\d{0,4}$/.test(number ?? '') || Number(number) < 2) return undefined;
  if (!instances.has(id)) instances.set(id, Object.freeze({...base, id, baseId}));
  return instances.get(id);
}

export function newItemInstanceId(inventory, baseId) {
  if (!inventory.includes(baseId)) return baseId;
  for (let number = 2; ; number++) {
    const id = `${baseId}${instanceSeparator}${number}`;
    if (!inventory.includes(id)) return id;
  }
}

export const bagBaseSize = 50;
export const bagMaxSize = 200;
export const bagSlotsPerPurchase = 5;

export function bagCapacity(equipment) {
  const extra = Number.isSafeInteger(equipment.bagExtra) ? equipment.bagExtra : 0;
  return Math.min(bagMaxSize, bagBaseSize + Math.max(0, extra));
}

export function bagFreeSlots(equipment) {
  return Math.max(0, bagCapacity(equipment) - equipment.inventory.length);
}

// Mỗi lần mua thêm 5 ô; giá tăng dần theo số lần đã mua. null khi túi đã tối đa.
export function bagSlotPrice(equipment) {
  if (bagCapacity(equipment) >= bagMaxSize) return null;
  return 50 + 10 * ((bagCapacity(equipment) - bagBaseSize) / bagSlotsPerPurchase);
}

export function getEquipmentSet(id) {
  return setsById.get(id);
}

export function createEquipment() {
  return {
    inventory:[], equipped:{}, enhancements:{}, bagExtra:0,
    materials:Object.fromEntries(equipmentMaterials.map(({id}) => [id, 0]))
  };
}

export function getEnhancementLevel(equipment, itemId) {
  const level = equipment.enhancements?.[itemId];
  return Number.isInteger(level) && level > 0 ? level : 0;
}

export function getEnhancedItemStats(equipment, item, level = getEnhancementLevel(equipment, item.id)) {
  return scaleEnhancedStats(item.stats, level);
}

function wornItems(equipped) {
  return equipmentSlots.flatMap(({id}) => {
    const item = getEquipmentItem(equipped[id]);
    return item?.slot === id ? [item] : [];
  });
}

function activeSetBonuses(items) {
  const pieces = new Map();
  for (const item of items) {
    const indices = pieces.get(item.setId) ?? [];
    indices.push(gradeIndexById.get(item.gradeId));
    pieces.set(item.setId, indices);
  }
  return Array.from(pieces, ([id, indices]) => {
    const set = getEquipmentSet(id);
    // The Nth best piece sets the grade of the N-piece milestone.
    indices.sort((a, b) => b - a);
    const bonuses = set.bonuses.filter(({count}) => count <= indices.length)
      .map(({count, variants}) => ({count, ...variants[indices[count - 1]]}));
    return {set, count:indices.length, bonuses};
  });
}

export function collectEquipmentSets(equipped) {
  return activeSetBonuses(wornItems(equipped));
}

export function collectEquipmentStats(tier, equipped, enhancements, spiritRoots) {
  const stats = {...tier.stats};
  const items = wornItems(equipped);
  const enhancementState = {enhancements};
  const bonuses = items.map(item => getEnhancedItemStats(enhancementState, item));
  for (const entry of activeSetBonuses(items)) bonuses.push(...entry.bonuses.map(bonus => bonus.stats));
  for (const bonus of bonuses) {
    for (const [stat, amount] of Object.entries(bonus)) {
      stats[stat] = roundEquipmentStat(stats[stat] + amount);
    }
  }
  const {bonusMaxHp = 0, ...effects} = spiritRootCombatEffects(spiritRoots);
  if (bonusMaxHp) stats.maxHp = roundEquipmentStat(stats.maxHp * (1 + bonusMaxHp));
  return {...stats,...effects};
}

export function previewEquipment(player, slot, itemId) {
  const {tier, equipment} = player;
  if (!equipmentSlots.some(candidate => candidate.id === slot)) return null;
  if ((equipment.equipped[slot] ?? null) === itemId) return null;

  const equipped = {...equipment.equipped};
  if (itemId === null) {
    delete equipped[slot];
  } else {
    const item = getEquipmentItem(itemId);
    if (item?.slot !== slot || !equipment.inventory.includes(itemId)) return null;
    equipped[slot] = itemId;
  }
  return {equipped, stats:collectEquipmentStats(tier, equipped, equipment.enhancements, player.spiritRoots)};
}
