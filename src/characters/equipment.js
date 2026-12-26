import { cultivationBaseStats } from './spirit-root-stats.js';
import {activeArtifact,artifactStats,canUseArtifact,createArtifacts} from './artifact-catalog.js';
import {kunBranch} from './kun.js';
import {tigerBait,tigerMaterials} from './tiger.js';
import {craneBait,craneMaterials} from './crane.js';
import {deerBait,deerMaterials} from './deer.js';
import {smithSupplies} from './smith-supplies.js';
import {huntCosmetics} from './hunt-cosmetics.js';
import {harvestSites} from '../maps/harvest-sites.js';
import {studyPlans} from './collections.js';
import {fieldSupplies} from './field-supplies.js';
import {regionalMaterials, lootCollectibles, lootSources} from './loot-catalog.js';
import {cultivationTiers} from './cultivation-tiers.js';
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
const wolfOdds=id=>lootSources['tuyet-lang'].separate.find(({gift})=>gift.id===id).odds/100;
export const refinementDropChance = wolfOdds(refinementMaterialId);
export const enhancementMetalId = 'linh-thiet';
export const enhancementProtectionId = 'phu-ho-ren';
export const enhancementProtectionDropChance = wolfOdds(enhancementProtectionId);
const formatDropChance = new Intl.NumberFormat('vi-VN', {style:'percent', maximumFractionDigits:1});

const materialSources=new Map();
for (const {name,gifts} of harvestSites) for (const {id} of gifts) materialSources.set(id,name);
for (const source of Object.values(lootSources)) {
  for (const {id} of [...source.guaranteed??[],...[...source.separate??[],...source.bonus??[]].map(({gift})=>gift)]) {
    materialSources.set(id,[materialSources.get(id),source.name].filter(Boolean).join(', '));
  }
}

export const equipmentMaterials = Object.freeze([
  ...[...craneMaterials,...deerMaterials,...tigerMaterials,...kunBranch.materials].map(material=>({...material,available:true})),
  // Retain inventory entries from saves made before bait-free capture.
  ...[[craneBait,'Hạc'],[deerBait,'Lộc'],[tigerBait,'Hổ']].map(([id,name])=>({
    id,label:'Mồi Thuần '+name,source:'Đã ngừng sử dụng',available:false
  })),
  {id:'thuc-an-linh-thu',label:'Thức Ăn Linh Thú',source:'Bãi Hạc · Khe Trúc',available:true},
  {id:'tan-trang-kiem-pho',label:'Tàn Trang Kiếm Phổ',source:'Thông Thiên Tháp · dùng chép Phù Hộ Rèn',available:true},
  {id:'tan-quyen-kiem-vuc',label:'Tàn Quyển Kiếm Vực',source:'Thắng Thú Triều ở Ma Uyên, top 30 · ghép thành bí tịch tại Tàng Vân Các',available:true},
  {id:'tan-quyen-tang-kiem',label:'Tàn Quyển Táng Kiếm',source:'Vạn Kiếm Khôi · Kiếm Trủng, Động phủ dưới cát · Xích Phong Sa Mạc, khi đã Trúc Cơ',available:true},
  {id:'tan-quyen-loi-tran',label:'Tàn Quyển Lôi Trận',source:'Cửu Thiên Lôi Long · Thiên Lôi Cổ Điện, khi đã Trúc Cơ',available:true},
  {id:'tan-quyen-tho-cuong',label:'Tàn Quyển Thổ Cương',source:'Hậu Thổ Thạch Quân · Xích Phong Sa Mạc, khi đã Trúc Cơ',available:true},
  {id:'long-hac-rung',label:'Lông Hạc Rụng',source:'Bãi lau · Khe Trúc',available:true},
  {id:'linh-vu-so-khai',label:'Linh Vũ Sơ Khai',source:'Cứu Hạc bị thương · Khe Trúc',available:true},
  ...regionalMaterials.map(({id,name,area})=>({id,label:name,source:`${area}${materialSources.has(id)?' · '+materialSources.get(id):''}`,available:materialSources.has(id)})),
  ...huntCosmetics.map(({id,name})=>({id,label:name,source:'Săn quái và thành tích',available:true})),
  // Phù Hộ Rèn đã có mục riêng ở cuối danh sách (kèm tỷ lệ rơi).
  ...smithSupplies.filter(({id})=>id!==enhancementProtectionId).map(({id,name,source})=>({id,label:name,source,available:true})),
  ...fieldSupplies.map(({id,name})=>({id,label:name,source:'Đan Phòng',available:true})),
  ...harvestSites.filter(({id})=>id.startsWith('di-vat-')).flatMap(({map,gifts})=>
    gifts.map(({id,name})=>({id,label:name,source:map,available:true}))),
  ...studyPlans.map(({id,name,retired})=>({id,label:name,source:retired?'Đã ngừng sử dụng':materialSources.get(id)??'Bản vẽ vùng',available:!retired})),
  ...lootCollectibles.filter(({id})=>!studyPlans.some(plan=>plan.id===id)).map(({id,name})=>({id,label:name,source:'Phần thưởng',available:false})),
  {id:'fang', label:'Nanh Tuyết Lang', source:'Tuyết Lang', available:true},
  {id:'hide', label:'Da Tuyết Lang', source:'Tuyết Lang', available:true},
  {id:'frost', label:'Hàn tinh', source:'Tuyết Lang · Rừng Tuyết · Động Băng Mạch', available:true},
  {id:'thorn', label:'Gai Phong Nha', source:'Phong Nha Trư · Xích Phong Sa Mạc', available:true},
  {id:'scale', label:'Vảy Hàn Tinh', source:'Điểm thu bên hang dơi · Động Băng Mạch', available:true},
  {id:'moon', label:'Tơ Nguyệt Ảnh', source:'Nguyệt Ảnh Chu · Liên Vụ Đàm', available:true},
  {id:refinementMaterialId, label:'Cực Linh Tủy', source:`Tuyết Lang · ${formatDropChance.format(refinementDropChance)}`, available:true},
  {id:enhancementMetalId, label:'Linh Thiết', source:materialSources.get('linh-thiet'), available:true},
  {id:enhancementProtectionId, label:'Phù Hộ Rèn', source:`Tuyết Lang · ${formatDropChance.format(enhancementProtectionDropChance)}`, available:true}
].map(Object.freeze));

export const equipmentMaterialDrops = Object.freeze({
  'tuyet-lang':Object.freeze(Object.fromEntries(lootSources['tuyet-lang'].guaranteed.map(({id,count})=>[id,count]))),
  'phong-nha-tru':Object.freeze({thorn:1}),
  'han-tinh-tich':Object.freeze({scale:1}),
  'nguyet-anh-chu':Object.freeze({moon:1})
});

const setDefinitions = [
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

// `grade` là phẩm gốc mà các số dưới đây được viết theo. `rank` bỏ trống là Hoàng cấp.
const regionalSets = [
  {id:'suong-liep',name:'Sương Liệp',grade:0,tier:'luyen-khi-3',material:'da-suong-bi',attack:3,hp:16,defense:4,stamina:20,qi:5},
  {id:'lien-vu',name:'Liên Vụ',grade:1,tier:'luyen-khi-4',material:'vu-lan',attack:5,hp:23,defense:4,stamina:15,qi:17},
  {id:'vong-trieu',name:'Vọng Triều',grade:1,tier:'luyen-khi-5',material:'trieu-ngoc',attack:6,hp:27,defense:4,stamina:25,qi:15},
  {id:'tran-sa',name:'Trấn Sa',grade:2,tier:'luyen-khi-7',material:'sa-giap-hach',attack:8,hp:49,defense:7,stamina:19,qi:13},
  {id:'bang-mach',name:'Băng Mạch',grade:2,tier:'luyen-khi-vien-man',material:'bang-mach-tinh-hach',attack:14,hp:90,defense:9,stamina:25,qi:30,dropOnly:true},
  {id:'xich-lo',name:'Xích Lô',grade:3,tier:'truc-co-1',material:'dung-hoa-tam',attack:19,hp:115,defense:9,stamina:25,qi:26},
  {id:'bac-minh',name:'Bắc Minh',grade:3,tier:'truc-co-1',material:'vay-con-to',attack:18,hp:106,defense:8,stamina:35,qi:34,dropOnly:true},
  {id:'van-truc',name:'Vân Trúc',grade:1,tier:'luyen-khi-5',material:'tung-moc-tam',attack:5,hp:19,defense:3,stamina:32,qi:18},
  {id:'tu-dien',name:'Tử Điện',grade:2,tier:'luyen-khi-8',material:'trieu-ngoc',attack:11,hp:41,defense:5,stamina:18,qi:30},
  {id:'nhat-luan',name:'Nhật Luân',grade:3,tier:'truc-co-1',material:'hai-linh-chau',attack:20,hp:96,defense:7,stamina:25,qi:42},
  // Huyền cấp: mỗi bộ mở ở một chặng Trúc Cơ. Cùng phẩm, bộ sau đã +7 vẫn hơn bộ trước +10.
  {id:'loi-tieu',name:'Lôi Tiêu',rank:'huyen',grade:3,tier:'truc-co-1',attack:25,hp:150,defense:12,stamina:32,qi:36},
  {id:'tang-kiem',name:'Táng Kiếm',rank:'huyen',grade:3,tier:'truc-co-4',attack:34,hp:202,defense:17,stamina:36,qi:46},
  {id:'hon-nguyen',name:'Hỗn Nguyên',rank:'huyen',grade:3,tier:'truc-co-7',attack:46,hp:277,defense:23,stamina:42,qi:62}
];

// Công thức Huyền cấp: `rare` giữ nguyên khi rèn hỏng, `other` mất một nửa như đồ Hoàng cấp.
// Vũ khí và pháp y cần nhiều hơn bốn món còn lại.
const huyenRecipes = {
  'loi-tieu':{
    main:{rare:{'loi-van-thiet':4}, other:{'trieu-ngoc':2, 'hai-linh-chau':1}},
    side:{rare:{'loi-van-thiet':2}, other:{'trieu-ngoc':1, 'xich-sa-thach':2}}
  },
  'tang-kiem':{
    main:{rare:{'tang-kiem-thiet':5}, other:{'hac-dieu-thach':3, 'hoa-tinh':3}},
    side:{rare:{'tang-kiem-thiet':3}, other:{'hac-dieu-thach':2, 'hoa-tinh':2}}
  },
  'hon-nguyen':{
    main:{rare:{'alchemy:tinh-kim':1, 'alchemy:tinh-moc':1, 'alchemy:tinh-thuy':1, 'alchemy:tinh-hoa':1, 'alchemy:tinh-tho':1}, other:{'loi-van-thiet':3, 'tang-kiem-thiet':3}},
    side:{rare:{'alchemy:tinh-kim':1, 'alchemy:tinh-moc':1, 'alchemy:tinh-thuy':1, 'alchemy:tinh-hoa':1, 'alchemy:tinh-tho':1}, other:{'loi-van-thiet':1, 'tang-kiem-thiet':1}}
  }
};

for (const set of regionalSets) {
  const {attack,hp,defense,stamina,qi}=set;
  setDefinitions.push({...set,bonuses:[{maxHp:Math.round(hp/4)},{maxStamina:6,defense:2},{attack:Math.round(attack/3),maxQi:Math.round(qi/3)}],
    stats:{
      weapon:{attack},armor:{maxHp:hp,defense},bracers:{defense:defense+1},boots:{maxStamina:stamina},
      ring:{attack:Math.ceil(attack/3)},pendant:{maxHp:Math.round(hp/2),maxQi:qi}
    }});
}

function scaleStats(stats, grade, nativeGrade) {
  const ratio = grade.factor / nativeGrade.factor;
  return Object.freeze(Object.fromEntries(Object.entries(stats).map(([id, value]) =>
    [id, roundEquipmentStat(value * ratio)])));
}

const setsById = new Map(setDefinitions.map(({id, name, grade, bonuses}, nativeIndex) => {
  const nativeGrade = grades[grade ?? nativeIndex];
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

function hoangRecipe(set, setIndex, slot) {
  const recipeMaterials=set.id==='suong-liep'
    ? Object.freeze({'da-suong-bi':slot==='weapon' || slot==='armor'?4:3})
    : recipeForSlot(slot,set.grade??setIndex,set.material);
  const extras={
    'van-truc':{'truc-bi':3},
    'tu-dien':{'xich-sa-thach':2},
    'nhat-luan':{'hoa-tinh':4},
    'tran-sa':{ 'sa-thiet':2 },
    'xich-lo':slot==='armor'?{'hoa-toi-thach':1,'giap-xich-nham':1}:
      {'hoa-toi-thach':1,'hac-dieu-thach':1}
  };
  return {
    recipe:extras[set.id]?Object.freeze({...recipeMaterials,...extras[set.id]}):recipeMaterials,
    rareMaterials:Object.freeze(set.material?[set.material]:[])
  };
}

function huyenRecipe(set, setIndex, slot) {
  const {rare,other}=huyenRecipes[set.id][slot==='weapon'||slot==='armor'?'main':'side'];
  return {recipe:Object.freeze({...rare,...other}),rareMaterials:Object.freeze(Object.keys(rare))};
}

const blueprints = setDefinitions.flatMap((set, setIndex) => {
  const rank = equipmentLadder.find(({id}) => id === (set.rank ?? 'hoang'));
  const nativeGrade = rank.grades[set.grade ?? setIndex];
  return equipmentSlots.map(({id:slot, label}) => {
    const id = `${rank.id}-${set.id}-${slot}`;
    const name = `${slot === 'weapon' ? 'Kiếm' : label} ${set.name}`;
    const visualId = set.tier ? id : `${rank.id}-${nativeGrade.id}-${slot}`;
    const variants = rank.grades.map(grade => Object.freeze({
      id:grade === nativeGrade ? visualId : `${rank.id}-${set.id}-${grade.id}-${slot}`,
      visualId,
      blueprintId:id, minimumTier:set.tier,
      name, slot, rankId:rank.id, gradeId:grade.id, setId:set.id,
      qualityLabel:`${rank.label} cấp · ${grade.label}`,
      stats:scaleStats(set.stats[slot], grade, nativeGrade)
    }));
    const sourceItem = variants[2];
    const refinedItem = variants[3];
    const recipe = Object.freeze({
      id, name, visualId, slot, rankId:rank.id, setId:set.id, setLabel:set.name,
      nativeGradeId:nativeGrade.id, minimumTier:set.tier, dropOnly:set.dropOnly,
      ...(set.rank==='huyen'?huyenRecipe:hoangRecipe)(set,setIndex,slot),
      outcomes:Object.freeze(variants.slice(0, 3)), sourceItem, refinedItem
    });
    return {recipe, variants};
  });
});
export const forgeRecipes = Object.freeze(blueprints.map(({recipe}) => recipe).filter(recipe=>!recipe.dropOnly));
export const equipmentItems = Object.freeze(blueprints.flatMap(({variants}) => variants));
const itemsById = new Map(equipmentItems.map(item => [item.id, item]));
const forgeRecipesById = new Map(blueprints.map(({recipe}) => [recipe.id, recipe]));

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
const trialBag=typeof document==='undefined' ? globalThis.process?.argv?.[2]==='--local-admin'
  : Boolean(document.querySelector?.('meta[name="local-admin-trial"]'));
export const bagMaxSize = trialBag ? 500 : 200;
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
    inventory:[], equipped:{}, enhancements:{}, bagExtra:0, artifacts:createArtifacts(), flightGear:createArtifacts(),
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

// base: chỉ số gốc từ cảnh giới và Linh căn (spirit-root-stats.js). Thiếu thì dùng bảng của cảnh giới.
export function collectEquipmentStats(tier, equipped, enhancements, artifacts, base = tier.stats, flightGear) {
  const stats = {...base};
  const items = wornItems(equipped);
  const enhancementState = {enhancements};
  const bonuses = items.map(item => getEnhancedItemStats(enhancementState, item));
  const artifact=activeArtifact({artifacts});
  if (artifact && canUseArtifact(tier,artifact)) bonuses.push(artifactStats(artifact,artifact.level));
  const flight=activeArtifact({flightGear},'flightGear');
  if (flight && canUseArtifact(tier,flight)) {
    // Travel speed is applied by movement, not a combat attribute.
    const {speed,...combat}=artifactStats(flight,flight.level);
    bonuses.push(combat);
  }
  for (const entry of activeSetBonuses(items)) bonuses.push(...entry.bonuses.map(bonus => bonus.stats));
  for (const bonus of bonuses) {
    for (const [stat, amount] of Object.entries(bonus)) {
      stats[stat] = roundEquipmentStat(stats[stat] + amount);
    }
  }
  return stats;
}

export function canUseEquipment(tier, item) {
  return !item.minimumTier || cultivationTiers.indexOf(tier)>=cultivationTiers.findIndex(candidate=>candidate.id===item.minimumTier);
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
    if (item?.slot !== slot || !equipment.inventory.includes(itemId) || !canUseEquipment(tier,item)) return null;
    equipped[slot] = itemId;
  }
  return {equipped, stats:collectEquipmentStats(tier, equipped, equipment.enhancements, equipment.artifacts, cultivationBaseStats(player), player.equipment.flightGear)};
}
