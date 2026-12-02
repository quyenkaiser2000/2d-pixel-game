import { cultivationTiers } from './cultivation-tiers.js';
import { collectEquipmentStats, createEquipment, previewEquipment } from './equipment.js';

export const startingTier = cultivationTiers[0];

export function createPlayer(tier = startingTier) {
  const equipment = createEquipment();
  return {
    name: 'Thanh Vân',
    cultivationPath: 'Kiếm tu',
    tier,
    stats: collectEquipmentStats(tier, equipment.equipped),
    cultivation: {progress:0, breakthroughCount:0, breakthroughPills:0},
    equipment
  };
}

function applyStats(hero, stats) {
  hero.player.stats = stats;
  clampPlayerResources(hero);
}

export function clampPlayerResources(hero) {
  const {stats} = hero.player;
  hero.hp = Math.min(hero.hp, stats.maxHp);
  hero.qi = Math.min(hero.qi, stats.maxQi);
  hero.stamina = Math.min(hero.stamina, stats.maxStamina);
}

export function applyPlayerTier(hero, tier) {
  const {player} = hero;
  if (player.tier === tier) return false;
  player.tier = tier;
  applyStats(hero, collectEquipmentStats(tier, player.equipment.equipped));
  return true;
}

export function applyEquipment(hero, slot, itemId) {
  const change = previewEquipment(hero.player, slot, itemId);
  if (!change) return false;
  hero.player.equipment.equipped = change.equipped;
  applyStats(hero, change.stats);
  return true;
}
