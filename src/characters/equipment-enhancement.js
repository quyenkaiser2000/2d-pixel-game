import {realmAllows} from './realm.js';
import { cultivationBaseStats } from './spirit-root-stats.js';
import { getSpiritStones, spendSpiritStones } from './currency.js';
import {
  collectEquipmentStats, enhancementMetalId, enhancementProtectionId, getEnhancedItemStats,
  getEnhancementLevel, getEquipmentItem
} from './equipment.js';
import { getEnhancementGrowthBand } from './equipment-growth.js';
import { calculateCombatPower } from '../skills/combat-stats.js';

const protectionChanceBonus = 5;
const frostChanceBonus = 3;

export function previewEnhancement(player, itemId, {useProtection = false, useFrost = false} = {}) {
  const {tier, equipment} = player;
  const item = getEquipmentItem(itemId);
  if (!item || !equipment.inventory.includes(itemId)) return null;

  const {materials, enhancements} = equipment;
  const level = getEnhancementLevel(equipment, itemId);
  const nextLevel = level + 1;
  const baseChance = 12 + 88 / (1 + level / 5);
  const stoneBalance = getSpiritStones(player);
  const stoneCost = 10 + 5 * level + level ** 2;
  const protectionCount = materials[enhancementProtectionId] ?? 0;
  const frostCount = materials.frost ?? 0;
  const canUseProtection = protectionCount > 0 && baseChance < 100;
  const canUseFrost = frostCount > 0 && baseChance < 100;
  const usingProtection = useProtection && canUseProtection;
  const usingFrost = useFrost && canUseFrost;
  const protectionBonus = usingProtection ? Math.min(protectionChanceBonus, 100 - baseChance) : 0;
  const frostBonus = usingFrost ? Math.min(frostChanceBonus, 100 - baseChance - protectionBonus) : 0;
  const chance = baseChance + protectionBonus + frostBonus;
  const costs = {[enhancementMetalId]:1 + level};
  if (usingFrost) costs.frost = 1;
  if (usingProtection) costs[enhancementProtectionId] = 1;
  const canEnhance = stoneBalance >= stoneCost
    && Object.entries(costs).every(([id, amount]) => (materials[id] ?? 0) >= amount);
  const levelOnFailure = usingProtection ? level : Math.max(0, level - 1);

  // Compare both levels with this item in its slot, including the matching set bonuses.
  const equipped = {...equipment.equipped, [item.slot]:item.id};
  const upgraded = {...enhancements, [item.id]:nextLevel};
  return {
    item, level, nextLevel, nextGrowthRate:getEnhancementGrowthBand(nextLevel).basisPoints / 100,
    baseChance, chance, canEnhance, canUseProtection, usingProtection,
    protectionCount, protectionBonus, canUseFrost, usingFrost, frostCount, frostBonus,
    stoneCost, stoneBalance, costs, materials, levelOnFailure,
    statsBefore:getEnhancedItemStats(equipment, item, level),
    statsAfter:getEnhancedItemStats(equipment, item, nextLevel),
    powerBefore:calculateCombatPower(collectEquipmentStats(tier, equipped, enhancements, equipment.artifacts, cultivationBaseStats(player), player.equipment.flightGear), player.spiritRoots),
    powerAfter:calculateCombatPower(collectEquipmentStats(tier, equipped, upgraded, equipment.artifacts, cultivationBaseStats(player), player.equipment.flightGear), player.spiritRoots)
  };
}

export function enhanceEquipment(player, itemId, {useProtection = false, useFrost = false, roll = Math.random} = {}) {
  const preview = previewEnhancement(player, itemId, {useProtection, useFrost});
  if (!realmAllows(player,'enhancement')) return null;
  if (!preview?.canEnhance) return null;
  if (preview.baseChance < 100
    && ((useProtection && !preview.usingProtection) || (useFrost && !preview.usingFrost))) return null;

  const {equipment} = player;
  const {item, level, nextLevel, chance, usingProtection, costs, levelOnFailure, stoneCost} = preview;
  const success = chance === 100 || roll() < chance / 100;
  const levelAfter = success ? nextLevel : levelOnFailure;
  if (!spendSpiritStones(player, stoneCost)) return null;
  for (const [id, amount] of Object.entries(costs)) equipment.materials[id] -= amount;

  const equippedChanged = levelAfter !== level && equipment.equipped[item.slot] === item.id;
  if (levelAfter !== level) {
    const enhancements = equipment.enhancements ??= {};
    if (levelAfter === 0) delete enhancements[item.id];
    else enhancements[item.id] = levelAfter;
    if (equippedChanged) player.stats = collectEquipmentStats(player.tier, equipment.equipped, enhancements, equipment.artifacts, cultivationBaseStats(player), player.equipment.flightGear);
  }
  return {status:success ? 'success' : 'failure', item, levelBefore:level, levelAfter,
    protected:usingProtection, equippedChanged};
}
