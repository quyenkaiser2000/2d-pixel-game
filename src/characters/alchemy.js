import {realmAllows} from './realm.js';
import {mortalTier, perfectedTier, foundationTier, cultivationTiers} from './cultivation-tiers.js';

export const foundationPillId = 'truc-co';
// Giữ nguyên Tu vi nếu đột phá Trúc Cơ thất bại.
export const protectionPillId = 'ho-mach';

export const alchemyMaterials = {
  herb: 'Linh thảo', core: 'Yêu đan Tuyết Lang', frost: 'Hàn tinh luyện đan'
};

export const pillRecipes = [
  {id:'nhap-mon', name:'Nhập Môn Đan', costs:{herb:1}},
  {id:'so-ky', name:'Luyện Khí Đan · Sơ kỳ', costs:{herb:1, core:1}},
  {id:'trung-ky', name:'Luyện Khí Đan · Trung kỳ', costs:{herb:2, core:1, frost:1}},
  {id:'hau-ky', name:'Luyện Khí Đan · Hậu kỳ', costs:{herb:3, core:2, frost:1}},
  {id:'ho-mach', name:'Hộ Mạch Đan', costs:{herb:3, core:1, frost:2}},
  {id:'truc-co', name:'Trúc Cơ Đan', costs:{herb:5, core:3, frost:2}}
];
const recipe = id => pillRecipes.find(item => item.id === id);

const quantity = value => Number.isSafeInteger(value) && value >= 0 ? value : 0;

export function restoreAlchemy(saved) {
  const materials = Object.fromEntries(Object.keys(alchemyMaterials).map(id => [id, quantity(saved?.materials?.[id])]));
  const pills = Object.fromEntries(pillRecipes.filter(({id}) => id !== foundationPillId).map(({id}) => [id, quantity(saved?.pills?.[id])]));
  return {materials, pills, lastHarvest:quantity(saved?.lastHarvest), ...(saved?.introBrewed === true ? {introBrewed:true} : {})};
}

// Đan cần để rời cảnh giới này. Với Luyện Khí, tier là tầng hiện tại của Linh căn đang tiến tầng.
export function requiredPill(tier) {
  if (tier === foundationTier) return;
  if (tier === mortalTier) return recipe('nhap-mon');
  if (tier === perfectedTier) return recipe(foundationPillId);
  const next = cultivationTiers[cultivationTiers.indexOf(tier) + 1];
  const targetLevel = next?.level ?? tier.level;
  return recipe(targetLevel <= 3 ? 'so-ky' : targetLevel <= 6 ? 'trung-ky' : 'hau-ky');
}

export function pillCount(player, id) {
  return id === foundationPillId ? player.cultivation.breakthroughPills : player.cultivation.initiation.alchemy.pills[id] ?? 0;
}

export function brewPill(player, id) {
  if (id === foundationPillId && !realmAllows(player,'foundation-pill')) return false;
  const recipe = pillRecipes.find(item => item.id === id);
  const {initiation} = player.cultivation;
  if (!recipe || !initiation.learned) return false;
  const {materials, pills, lastHarvest} = initiation.alchemy;
  if (player.tier === mortalTier && id === 'nhap-mon' && !lastHarvest) return false;
  if (!Object.entries(recipe.costs).every(([key, cost]) => materials[key] >= cost) ||
      !Number.isSafeInteger(pillCount(player, id) + 1)) return false;
  for (const [key, cost] of Object.entries(recipe.costs)) materials[key] -= cost;
  if (id === foundationPillId) player.cultivation.breakthroughPills++;
  else pills[id]++;
  if (id === 'nhap-mon' && lastHarvest > 0) initiation.alchemy.introBrewed = true;
  return true;
}

export const herbHarvestCooldown = 60_000;
export const herbCapacity=5;
export function readyHerbs(player, now) {
  const last=player.cultivation.initiation.alchemy.lastHarvest;
  const grown=Math.floor((now-last)/herbHarvestCooldown);
  return Math.max(0,Math.min(last && player.tier!==mortalTier ? herbCapacity : 1,grown));
}
export function gatherAlchemyHerb(player, now) {
  const {initiation} = player.cultivation;
  const amount=readyHerbs(player,now);
  if (!initiation.learned || !amount || !Number.isSafeInteger(initiation.alchemy.materials.herb+amount)) return false;
  const {alchemy}=initiation;
  // A full garden stops growing. Otherwise preserve partial growth.
  alchemy.lastHarvest=!alchemy.lastHarvest || player.tier===mortalTier || amount===herbCapacity
    ? now : alchemy.lastHarvest+amount*herbHarvestCooldown;
  alchemy.materials.herb+=amount;
  return true;
}
