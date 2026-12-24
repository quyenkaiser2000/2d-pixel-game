import { applyPatterns, fusionShare, inFoundation as foundation } from './dao-co.js';
import { mortalTier, qiRefiningMaxLevel, qiRefiningTier } from './cultivation-tiers.js';
import { rootGradeOf } from './root-grade.js';

export const rootStatKeys = Object.freeze(['maxHp', 'maxQi', 'maxStamina', 'attack', 'defense']);

// Mỗi cột cộng lại đúng 5, nên đủ Ngũ hành thì không nghiêng về chỉ số nào.
export const rootStatWeights = Object.freeze({
  kim: Object.freeze({maxHp:.8, maxQi:.9, maxStamina:1, attack:1.35, defense:.9}),
  moc: Object.freeze({maxHp:1.35, maxQi:1, maxStamina:1, attack:.85, defense:.9}),
  thuy: Object.freeze({maxHp:.9, maxQi:1.4, maxStamina:1.1, attack:.9, defense:.9}),
  hoa: Object.freeze({maxHp:.85, maxQi:.9, maxStamina:1.1, attack:1.2, defense:.8}),
  tho: Object.freeze({maxHp:1.1, maxQi:.8, maxStamina:.8, attack:.7, defense:1.5})
});

// Chỉ số gốc = thân Phàm Nhân + phần Cảnh giới + phần riêng của từng Linh căn.
// Cảnh giới (tầng cao nhất trong các căn) góp 80% bảng chỉ số của tầng đó, chia đều mọi chỉ số.
// Mỗi Linh căn góp thêm 20% bảng chỉ số của chính tầng nó, nghiêng theo hệ.
// Không phần nào phụ thuộc thứ tự hay Tu vi của căn khác, nên lên tầng một căn
// hay mở thêm căn chỉ có thể làm chỉ số tăng hoặc giữ nguyên, không bao giờ tụt.
export const realmStatShare = .8;
export const rootStatShare = .2;
export const convergenceFoundationBonus = .1;
// Mỗi bậc Linh căn cộng thêm 5% phần riêng của chính hành đó, bậc Thiên là +20%.
export const rootGradeStatBonus = .05;

const statsOf = tier => tier.stats;

export function rootLayer(player, id) {
  if (player.tier === mortalTier) return 0;
  // Hành đang dung hợp vào Đạo Cơ mạnh dần theo thanh dung hợp, chưa có tầng riêng.
  if (foundation(player)) return qiRefiningMaxLevel * fusionShare(player, id);
  const stored = player.cultivation?.initiation?.rootTiers?.[id];
  return Number.isInteger(stored) ? Math.max(1, Math.min(qiRefiningMaxLevel, stored)) : Math.max(1, Math.min(qiRefiningMaxLevel, player.tier.level));
}

function layerTable(player, layer) {
  if (foundation(player)) return statsOf(player.tier);
  return layer > 0 ? statsOf(qiRefiningTier(layer)) : statsOf(mortalTier);
}

// Phần tăng thêm so với Phàm Nhân của một bảng chỉ số.
const gain = (table, key) => Math.max(0, table[key] - statsOf(mortalTier)[key]);

// Phần Cảnh giới: theo tầng cao nhất mà nhân vật đã đạt, ở Trúc Cơ là tầng Đạo Cơ.
export function realmStatContribution(player) {
  const ids = player.spiritRoots?.awakened ? player.spiritRoots.rootIds : [];
  const layer = ids.length ? Math.max(...ids.map(id => rootLayer(player, id))) : 0;
  const table = layerTable(player, layer);
  const stats = Object.fromEntries(rootStatKeys.map(key => [key, Math.round(realmStatShare * gain(table, key))]));
  return {layer, share:realmStatShare, stats};
}

// Phần riêng mỗi Linh căn góp, chỉ theo tầng của chính căn đó.
export function rootStatContributions(player) {
  const profile = player.spiritRoots;
  if (!profile?.awakened) return [];
  const converged = foundation(player) && profile.convergenceAwakened === true;
  return profile.rootIds.map(id => {
    const share = rootStatShare * (converged ? 1 + convergenceFoundationBonus : 1) * (foundation(player) ? fusionShare(player, id) * (1 + rootGradeStatBonus * rootGradeOf(player, id)) : 1);
    const layer = rootLayer(player, id);
    const table = layerTable(player, layer);
    const stats = Object.fromEntries(rootStatKeys.map(key =>
      [key, Math.round(share * rootStatWeights[id][key] * gain(table, key))]));
    return {id, layer, share, primary:id === profile.primaryId, stats};
  });
}

// Chỉ số gốc của nhân vật trước khi cộng trang bị và pháp bảo.
export function cultivationBaseStats(player) {
  const tier = player.tier;
  if (tier === mortalTier || !player.spiritRoots?.awakened) return {...tier.stats};
  const stats = {...statsOf(mortalTier)};
  for (const {stats:extra} of [realmStatContribution(player), ...rootStatContributions(player)]) {
    for (const key of rootStatKeys) stats[key] += extra[key];
  }
  return foundation(player) ? applyPatterns(stats, player.cultivation?.initiation?.daoCo?.patterns) : stats;
}
