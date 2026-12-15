import {restoreAlchemy} from './alchemy.js';
import { cultivationTiers, mortalTier } from './cultivation-tiers.js';
import { collectEquipmentStats, createEquipment, previewEquipment } from './equipment.js';
import { awakenSpiritRoots, createSpiritRootProfile, withPrimarySpiritRoot } from './spirit-roots.js';
import { createSkillBook } from '../skills/skill-book.js';
import { getSkillCatalog } from '../skills/skill-catalog.js';
import { restoreCharacterAppearance, startingAppearance } from './appearance.js';

export const startingTier = cultivationTiers[0];
export const startingCharacter = Object.freeze({id:'thanh-van', classId:'kiem-tu', cultivationPath:'Kiếm tu', ...startingAppearance});

export function playerCharacter(profile) {
  const appearance = restoreCharacterAppearance(profile) ?? startingAppearance;
  const id = appearance.appearance === 'female' ? 'nu-kiem-tu' : startingCharacter.id;
  return {...startingCharacter, ...appearance, id};
}

export function createPlayer(tier = mortalTier, {
  character = startingCharacter, savedSkills, savedSpiritRoots, onSpiritRootsAwakened
} = {}) {
  const equipment = createEquipment();
  let spiritRoots = createSpiritRootProfile(savedSpiritRoots);
  const catalog = getSkillCatalog(character.classId);
  const skillBook = createSkillBook(catalog, savedSkills);
  let testSpiritRoots, testSkillBook;
  const player = {
    ...character,
    tier,
    stats: collectEquipmentStats(tier, equipment.equipped, equipment.enhancements, equipment.artifacts),
    cultivation: {progress:0, breakthroughCount:0, breakthroughPills:0, initiation:{learned:false, practiced:false, element:spiritRoots.rootIds[0], stoneTime:0, rootTiers:{}, rootFragments:0, rootProgress:{}, alchemy:restoreAlchemy()}},
    currency: {linhThach:0},
    get skillProgress() { return skillBook.snapshot(); },
    get spiritRoots() { return spiritRoots; },
    equipment
  };
  // Keep runtime actions off the serializable character profile.
  Object.defineProperties(player, {
    skillBook: {get:() => testSkillBook ?? skillBook},
    testSpiritRoots: {get:() => testSpiritRoots},
    setTestSpiritRoots: {value(profile) {
      const layout = (testSkillBook ?? skillBook).snapshot();
      testSpiritRoots = profile;
      testSkillBook = profile ? createSkillBook(catalog, layout) : undefined;
    }},
    selectPrimarySpiritRoot: {value(id) {
      const selected = withPrimarySpiritRoot(spiritRoots, id);
      if (selected === spiritRoots) return false;
      spiritRoots = selected;
      return true;
    }},
    setSpiritRootProfile: {value(profile) {
      spiritRoots = createSpiritRootProfile(profile);
    }},
    awakenSpiritRoots: {value(roll) {
      const awakened = awakenSpiritRoots(spiritRoots, roll);
      if (awakened.awakened && awakened !== spiritRoots) {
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
  applyStats(hero, collectEquipmentStats(tier, equipped, enhancements, player.equipment.artifacts));
  return true;
}

export function applyEquipment(hero, slot, itemId) {
  const change = previewEquipment(hero.player, slot, itemId);
  if (!change) return false;
  hero.player.equipment.equipped = change.equipped;
  applyStats(hero, change.stats);
  return true;
}
