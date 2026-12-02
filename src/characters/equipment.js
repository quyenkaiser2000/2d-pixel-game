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
  {id:'ha', label:'Hạ phẩm'},
  {id:'trung', label:'Trung phẩm'},
  {id:'thuong', label:'Thượng phẩm'},
  {id:'cuc', label:'Cực phẩm'}
].map(Object.freeze));

export const equipmentLadder = Object.freeze(ranks.map(rank => Object.freeze({...rank, grades})));

export const equipmentMaterials = Object.freeze([
  {id:'fang', label:'Nanh Tuyết Lang', source:'Tuyết Lang', available:true},
  {id:'hide', label:'Da Tuyết Lang', source:'Tuyết Lang', available:true},
  {id:'frost', label:'Hàn tinh', source:'Tuyết Lang', available:true},
  {id:'thorn', label:'Gai Phong Nha', source:'Phong Nha Trư', available:false},
  {id:'scale', label:'Vảy Hàn Tinh', source:'Hàn Tinh Tích', available:false},
  {id:'moon', label:'Tơ Nguyệt Ảnh', source:'Nguyệt Ảnh Chu', available:false}
].map(Object.freeze));

export const equipmentMaterialDrops = Object.freeze({
  'tuyet-lang':Object.freeze({fang:2, hide:2, frost:1}),
  'phong-nha-tru':Object.freeze({thorn:1}),
  'han-tinh-tich':Object.freeze({scale:1}),
  'nguyet-anh-chu':Object.freeze({moon:1})
});

const hoangSets = [
  {id:'tung-moc', name:'Tùng Mộc', bonuses:[{maxHp:6}, {defense:3}, {attack:4}], stats:{
    weapon:{attack:8}, armor:{maxHp:8, defense:2}, bracers:{defense:3},
    boots:{maxStamina:20}, ring:{attack:4}, pendant:{maxHp:4, maxQi:6}
  }},
  {id:'thanh-phong', name:'Thanh Phong', material:'thorn', bonuses:[{maxStamina:10}, {attack:12}, {maxStamina:10}], stats:{
    weapon:{attack:23}, armor:{maxHp:20, defense:3}, bracers:{defense:5},
    boots:{maxStamina:20}, ring:{attack:11}, pendant:{maxHp:10, maxQi:12}
  }},
  {id:'han-suong', name:'Hàn Sương', material:'scale', bonuses:[{maxHp:16}, {defense:6}, {attack:24}], stats:{
    weapon:{attack:57}, armor:{maxHp:50, defense:5}, bracers:{defense:7},
    boots:{maxStamina:25}, ring:{attack:26}, pendant:{maxHp:24, maxQi:24}
  }},
  {id:'nguyet-hoa', name:'Nguyệt Hoa', material:'moon', bonuses:[{attack:35}, {maxHp:50}, {defense:5}], stats:{
    weapon:{attack:150}, armor:{maxHp:135, defense:7}, bracers:{defense:10},
    boots:{maxStamina:30}, ring:{attack:70}, pendant:{maxHp:70, maxQi:45}
  }}
];

const setsById = new Map(hoangSets.map(({id, name, bonuses}) => [id, Object.freeze({
  id, name,
  bonuses:Object.freeze(bonuses.map((stats, index) => Object.freeze({count:2 * (index + 1), stats:Object.freeze(stats)})))
})]));

const recipeBases = {
  weapon:['fang', 2], armor:['hide', 2], bracers:['hide', 1],
  boots:['hide', 1], ring:['fang', 1], pendant:['frost', 1]
};

function recipeForSlot(slot, gradeIndex, setMaterial) {
  const [material, quantity] = recipeBases[slot];
  const recipe = {[material]:quantity + gradeIndex};
  if (material !== 'frost' && gradeIndex > 0) recipe.frost = gradeIndex;
  if (setMaterial) recipe[setMaterial] = 1;
  return Object.freeze(recipe);
}

const hoang = equipmentLadder[0];
export const equipmentRecipes = Object.freeze(hoang.grades.flatMap((grade, index) => {
  const set = hoangSets[index];
  return equipmentSlots.map(({id:slot, label}) => Object.freeze({
    id:`${hoang.id}-${grade.id}-${slot}`,
    name:`${slot === 'weapon' ? 'Kiếm' : label} ${set.name}`,
    slot,
    rankId:hoang.id,
    gradeId:grade.id,
    setId:set.id,
    qualityLabel:`${hoang.label} cấp · ${grade.label}`,
    stats:Object.freeze(set.stats[slot]),
    rareMaterial:set.material,
    recipe:recipeForSlot(slot, index, set.material)
  }));
}));
const itemsById = new Map(equipmentRecipes.map(item => [item.id, item]));

export function getEquipmentItem(id) {
  return itemsById.get(id);
}

export function getEquipmentSet(id) {
  return setsById.get(id);
}

export function createEquipment() {
  return {
    inventory:[], equipped:{}, forgeMarks:{},
    materials:Object.fromEntries(equipmentMaterials.map(({id}) => [id, 0]))
  };
}

function wornItems(equipped) {
  return equipmentSlots.flatMap(({id}) => {
    const item = getEquipmentItem(equipped[id]);
    return item?.slot === id ? [item] : [];
  });
}

function countSets(items) {
  const pieces = new Map();
  for (const item of items) pieces.set(item.setId, (pieces.get(item.setId) ?? 0) + 1);
  return Array.from(pieces, ([id, count]) => ({set:getEquipmentSet(id), count}));
}

export function collectEquipmentSets(equipped) {
  return countSets(wornItems(equipped));
}

export function collectEquipmentStats(tier, equipped) {
  const stats = {...tier.stats};
  const items = wornItems(equipped);
  const bonuses = items.map(item => item.stats);
  for (const {set, count} of countSets(items)) {
    for (const bonus of set.bonuses) {
      if (count >= bonus.count) bonuses.push(bonus.stats);
    }
  }
  for (const bonus of bonuses) {
    for (const [stat, amount] of Object.entries(bonus)) stats[stat] += amount;
  }
  return stats;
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
  return {equipped, stats:collectEquipmentStats(tier, equipped)};
}
