import {resonate} from "./resonance.js";
import { foundationTier, mortalTier, qiRefiningMaxLevel, qiRefiningTier } from './cultivation-tiers.js';
import { spiritRoots } from './spirit-roots.js';

export const rootStatKeys = Object.freeze(['maxHp', 'maxQi', 'maxStamina', 'attack', 'defense']);

// Mỗi cột cộng lại đúng 5, nên đủ Ngũ hành thì không nghiêng về chỉ số nào.
export const rootStatWeights = Object.freeze({
  kim: Object.freeze({maxHp:.8, maxQi:.9, maxStamina:1, attack:1.35, defense:.9}),
  moc: Object.freeze({maxHp:1.35, maxQi:1, maxStamina:1, attack:.85, defense:.9}),
  thuy: Object.freeze({maxHp:.9, maxQi:1.4, maxStamina:1.1, attack:.9, defense:.9}),
  hoa: Object.freeze({maxHp:.85, maxQi:.9, maxStamina:1.1, attack:1.2, defense:.8}),
  tho: Object.freeze({maxHp:1.1, maxQi:.8, maxStamina:.8, attack:.7, defense:1.5})
});

// Linh căn cao tầng nhất góp trọn phần của nó, các căn sau góp ít dần.
// Linh căn mới mở ở tầng 1 chưa góp gì nên mở thêm không bao giờ làm tụt chỉ số.
export const rootRankShares = Object.freeze([1, .25, .2, .15, .1]);
export const primaryRootBonus = .1;
export const convergenceFoundationBonus = .1;

const statsOf = (tier) => tier.stats;

export function rootLayer(player, id) {
  if (player.tier === mortalTier) return 0;
  if (player.tier.realmId === 'truc-co') return qiRefiningMaxLevel;
  const stored = player.cultivation?.initiation?.rootTiers?.[id];
  return Number.isInteger(stored) ? Math.max(1, Math.min(qiRefiningMaxLevel, stored)) : Math.max(1, Math.min(qiRefiningMaxLevel, player.tier.level));
}

function rootProgress(player, id) {
  return player.cultivation?.initiation?.rootProgress?.[id] ?? 0;
}

// Thứ tự góp chỉ số: tầng cao trước, rồi Tu vi nhiều hơn, rồi chủ căn, rồi thứ tự Ngũ hành.
export function rankedRoots(player) {
  const profile = player.spiritRoots;
  if (!profile?.awakened) return [];
  const order = id => spiritRoots.findIndex(root => root.id === id);
  return [...profile.rootIds].sort((a, b) =>
    rootLayer(player, b) - rootLayer(player, a) ||
    rootProgress(player, b) - rootProgress(player, a) ||
    (b === profile.primaryId) - (a === profile.primaryId) ||
    order(a) - order(b));
}

function rootTable(player, layer) {
  if (player.tier.realmId === 'truc-co') return statsOf(foundationTier);
  return layer > 0 ? statsOf(qiRefiningTier(layer)) : statsOf(mortalTier);
}

// Phần chỉ số mỗi Linh căn góp thêm so với thân Phàm Nhân.
export function rootStatContributions(player) {
  const ranked = rankedRoots(player);
  const profile = player.spiritRoots;
  const multiple = ranked.length > 1;
  const foundation = player.tier.realmId === 'truc-co';
  const converged = foundation && profile?.convergenceAwakened === true;
  const base = statsOf(mortalTier);
  return ranked.map((id, rank) => {
    const layer = rootLayer(player, id);
    const table = rootTable(player, layer);
    const primary = multiple && id === profile.primaryId;
    const share = rootRankShares[rank] * (primary ? 1 + primaryRootBonus : 1) * (converged ? 1 + convergenceFoundationBonus : 1);
    const stats = Object.fromEntries(rootStatKeys.map(key =>
      [key, Math.round(share * rootStatWeights[id][key] * Math.max(0, table[key] - base[key]))]));
    return {id, layer, rank, share, primary, stats};
  });
}

// Chỉ số gốc của nhân vật trước khi cộng trang bị và pháp bảo.
export function rootBaseStats(player) {
  const tier = player.tier;
  if (tier === mortalTier || !player.spiritRoots?.awakened) return {...tier.stats};
  const stats = {...statsOf(mortalTier)};
  for (const {stats:extra} of rootStatContributions(player)) {
    for (const key of rootStatKeys) stats[key] += extra[key];
  }
  return stats;
}

export function cultivationBaseStats(player) {
  return resonate(player,rootBaseStats(player));
}
