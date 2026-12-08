import {mortalTier, perfectedTier, foundationTier, cultivationTiers} from './cultivation-tiers.js';

export const alchemyMaterials = {
  herb: 'Linh thảo', core: 'Yêu đan Tuyết Lang', frost: 'Hàn tinh luyện đan'
};

export const pillRecipes = [
  {id:'nhap-mon', name:'Nhập Môn Đan', costs:{herb:1}},
  {id:'so-ky', name:'Luyện Khí Đan · Sơ kỳ', costs:{herb:1, core:1}},
  {id:'trung-ky', name:'Luyện Khí Đan · Trung kỳ', costs:{herb:2, core:1, frost:1}},
  {id:'hau-ky', name:'Luyện Khí Đan · Hậu kỳ', costs:{herb:3, core:2, frost:1}},
  {id:'truc-co', name:'Trúc Cơ Đan', costs:{herb:5, core:3, frost:2}}
];

const quantity = value => Number.isSafeInteger(value) && value >= 0 ? value : 0;

export function restoreAlchemy(saved) {
  const materials = Object.fromEntries(Object.keys(alchemyMaterials).map(id => [id, quantity(saved?.materials?.[id])]));
  const pills = Object.fromEntries(pillRecipes.slice(0, -1).map(({id}) => [id, quantity(saved?.pills?.[id])]));
  return {materials, pills, lastHarvest:quantity(saved?.lastHarvest), ...(saved?.introBrewed === true ? {introBrewed:true} : {})};
}

export function requiredPill(tier) {
  if (tier === foundationTier) return;
  if (tier === mortalTier) return pillRecipes[0];
  if (tier === perfectedTier) return pillRecipes[4];
  const next = cultivationTiers[cultivationTiers.indexOf(tier) + 1];
  const targetLevel = next?.level ?? tier.level;
  return pillRecipes[targetLevel <= 3 ? 1 : targetLevel <= 6 ? 2 : 3];
}

export function pillCount(player, id) {
  return id === 'truc-co' ? player.cultivation.breakthroughPills : player.cultivation.initiation.alchemy.pills[id] ?? 0;
}

export function brewPill(player, id) {
  const recipe = pillRecipes.find(item => item.id === id);
  const {initiation} = player.cultivation;
  if (!recipe || !initiation.learned) return false;
  const {materials, pills, lastHarvest} = initiation.alchemy;
  if (player.tier === mortalTier && id === 'nhap-mon' && !lastHarvest) return false;
  if (!Object.entries(recipe.costs).every(([key, cost]) => materials[key] >= cost) ||
      !Number.isSafeInteger(pillCount(player, id) + 1)) return false;
  for (const [key, cost] of Object.entries(recipe.costs)) materials[key] -= cost;
  if (id === 'truc-co') player.cultivation.breakthroughPills++;
  else pills[id]++;
  if (id === 'nhap-mon' && lastHarvest > 0) initiation.alchemy.introBrewed = true;
  return true;
}

export const herbHarvestCooldown = 60_000;
export function gatherAlchemyHerb(player, now) {
  const {initiation} = player.cultivation;
  if (!initiation.learned || now - initiation.alchemy.lastHarvest < herbHarvestCooldown) return false;
  initiation.alchemy.lastHarvest = now;
  initiation.alchemy.materials.herb++;
  return true;
}
