import { cultivationTiers } from './cultivation-tiers.js';
import { collectEquipmentStats, createEquipment, previewEquipment } from './equipment.js';
import { awakenSpiritRoots, createSpiritRootProfile } from './spirit-roots.js';
import { createSkillBook } from '../skills/skill-book.js';
import { getSkillCatalog } from '../skills/skill-catalog.js';

export const startingTier = cultivationTiers[0];
export const startingCharacter = Object.freeze({id:'thanh-van', name:'Thanh Vân', classId:'kiem-tu', cultivationPath:'Kiếm tu'});

export function createPlayer(tier = startingTier, {
  character = startingCharacter, savedSkills, savedSpiritRoots, onSpiritRootsAwakened
} = {}) {
  const equipment = createEquipment();
  const skillBook = createSkillBook(getSkillCatalog(character.classId), savedSkills);
  let spiritRoots = createSpiritRootProfile(savedSpiritRoots);
  const player = {
    ...character,
    tier,
    stats: collectEquipmentStats(tier, equipment.equipped, equipment.enhancements),
    cultivation: {progress:0, breakthroughCount:0, breakthroughPills:0},
    currency: {linhThach:0},
    get skillProgress() { return skillBook.snapshot(); },
    get spiritRoots() { return spiritRoots; },
    equipment
  };
  // Keep runtime actions off the serializable character profile.
  Object.defineProperties(player, {
    skillBook: {value:skillBook},
    awakenSpiritRoots: {value(roll) {
      const awakened = awakenSpiritRoots(spiritRoots, roll);
      if (awakened !== spiritRoots) {
        spiritRoots = awakened;
        onSpiritRootsAwakened?.(spiritRoots);
      }
      return spiritRoots;
    }}
  });
  return player;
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
  const {equipped, enhancements} = player.equipment;
  applyStats(hero, collectEquipmentStats(tier, equipped, enhancements));
  return true;
}

export function applyEquipment(hero, slot, itemId) {
  const change = previewEquipment(hero.player, slot, itemId);
  if (!change) return false;
  hero.player.equipment.equipped = change.equipped;
  applyStats(hero, change.stats);
  return true;
}
