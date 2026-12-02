import { getEquipmentItem } from './equipment.js';

const markBonusPerFailure = 15;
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

export function canCraftEquipment(player, item) {
  const {equipment} = player;
  return Boolean(item?.recipe) && !equipment.inventory.includes(item.id)
    && Object.entries(item.recipe).every(([id, amount]) => (equipment.materials[id] ?? 0) >= amount);
}

export function previewForge(player, item, useBooster = false) {
  const rule = item && forgeRules.get(`${item.rankId}-${item.gradeId}`);
  if (!rule) return null;

  const {baseChance, booster} = rule;
  const {equipment} = player;
  const marks = equipment.forgeMarks?.[item.id] ?? 0;
  const markBonus = Math.min(100 - baseChance, marks * markBonusPerFailure);
  const unboostedChance = baseChance + markBonus;
  const boosterCount = equipment.materials[booster.id] ?? 0;
  const canUseBooster = boosterCount > 0 && unboostedChance < 100 && !equipment.inventory.includes(item.id);
  const usingBooster = useBooster && canUseBooster;
  const boosterBonus = usingBooster ? Math.min(booster.bonus, 100 - unboostedChance) : 0;
  const failureCosts = Object.fromEntries(Object.entries(item.recipe)
    .filter(([id]) => id !== item.rareMaterial)
    .map(([id, amount]) => [id, Math.ceil(amount / 2)]));
  return {
    chance:unboostedChance + boosterBonus, baseChance, marks, markBonus,
    booster, boosterCount, boosterBonus, usingBooster, canUseBooster,
    canCraft:canCraftEquipment(player, item), failureCosts
  };
}

export function craftEquipment(player, itemId, {useBooster = false, roll = Math.random} = {}) {
  const item = getEquipmentItem(itemId);
  const preview = previewForge(player, item, useBooster);
  if (!preview?.canCraft || (useBooster && !preview.usingBooster && preview.chance < 100)) return null;

  const {equipment} = player;
  const {chance, booster, usingBooster, failureCosts, marks, baseChance} = preview;
  const success = chance === 100 || roll() < chance / 100;
  const consumed = {...(success ? item.recipe : failureCosts)};
  if (usingBooster) consumed[booster.id] = 1;
  for (const [id, amount] of Object.entries(consumed)) equipment.materials[id] -= amount;

  const markCounts = equipment.forgeMarks ??= {};
  if (success) {
    equipment.inventory.push(item.id);
    delete markCounts[item.id];
    return {status:'success', chance, consumed, nextChance:null};
  }

  markCounts[item.id] = marks + 1;
  const nextChance = Math.min(100, baseChance + markCounts[item.id] * markBonusPerFailure);
  return {status:'failure', chance, consumed, nextChance};
}
