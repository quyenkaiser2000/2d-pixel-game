import {realmLevel} from './realm.js';
import {daoModifiers, inFoundation} from './dao-co.js';
import {restoreAlchemy} from './alchemy.js';
import { cultivationTiers, mortalTier } from './cultivation-tiers.js';
import { collectEquipmentStats, createEquipment, previewEquipment } from './equipment.js';
import { cultivationBaseStats, rootLayer } from './spirit-root-stats.js';
import { rootGradeOf } from './root-grade.js';
import { awakenSpiritRoots, createSpiritRootProfile, withPrimarySpiritRoot } from './spirit-roots.js';
import { createSkillBook } from '../skills/skill-book.js';
import { passiveSlotCount } from '../skills/sword-archive.js';
import { getSkillCatalog } from '../skills/skill-catalog.js';
import { restoreCharacterAppearance, startingAppearance } from './appearance.js';
import { foundationStats } from '../skills/foundation-skills.js';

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
  let current;
  const bookRules = {passiveLimit:() => passiveSlotCount(current?.tier ?? tier)};
  const skillBook = createSkillBook(catalog, savedSkills, bookRules);
  let testSpiritRoots, testSkillBook;
  // Hồ sơ Linh căn kèm tầng từng căn để thiên phú mạnh theo tầng. Giữ nguyên đối tượng khi tầng không đổi.
  let layeredRoots, layeredSource, layeredKey;
  function layered() {
    if (!spiritRoots.awakened) return spiritRoots;
    const foundation = inFoundation(player);
    const layers = spiritRoots.rootIds.map(id => [id, foundation ? rootLayer(player, id) : Math.max(1, rootLayer(player, id))]);
    const patterns = foundation ? player.cultivation.initiation.daoCo?.patterns ?? [] : [];
    const grades = foundation ? spiritRoots.rootIds.map(id => [id, rootGradeOf(player, id)]) : [];
    const key = [player.tier.id, layers, patterns, grades].join('|');
    if (layeredSource !== spiritRoots || layeredKey !== key) {
      // rootLayers không liệt kê được: không lọt vào bản lưu, JSON hay phép so sánh hồ sơ Linh căn.
      layeredRoots = Object.freeze(Object.defineProperties({...spiritRoots}, {rootLayers:{value:Object.freeze(Object.fromEntries(layers))},realmLevel:{value:realmLevel(player.tier)},
        ...(grades.some(([, grade]) => grade) && {rootGrades:{value:Object.freeze(Object.fromEntries(grades))}}),
        ...(patterns.length && {daoModifiers:{value:daoModifiers(patterns)}})}));
      layeredSource = spiritRoots;
      layeredKey = key;
    }
    return layeredRoots;
  }
  // Chỉ số gốc từ cảnh giới và trang bị. Căn Cơ thụ động cộng thêm khi đọc.
  let baseStats = collectEquipmentStats(tier, equipment.equipped, equipment.enhancements, equipment.artifacts);
  let shownStats, shownFrom, shownBonus;
  const player = {
    ...character,
    tier,
    get stats() {
      const bonus = (testSkillBook ?? skillBook).hasLearned('co-ban-boi-nguyen');
      if (shownFrom !== baseStats || shownBonus !== bonus) {
        shownFrom = baseStats;
        shownBonus = bonus;
        shownStats = foundationStats(baseStats, bonus ? ['co-ban-boi-nguyen'] : []);
      }
      return shownStats;
    },
    set stats(stats) { baseStats = stats; },
    cultivation: {progress:0, breakthroughCount:0, breakthroughPills:0, initiation:{learned:false, practiced:false, element:spiritRoots.rootIds[0], stoneTime:0, rootTiers:{}, rootFragments:0, rootProgress:{}, alchemy:restoreAlchemy()}},
    currency: {linhThach:0},
    get skillProgress() { return skillBook.snapshot(); },
    get spiritRoots() { return layered(); },
    equipment
  };
  // Keep runtime actions off the serializable character profile.
  Object.defineProperties(player, {
    skillBook: {get:() => testSkillBook ?? skillBook},
    testSpiritRoots: {get:() => testSpiritRoots},
    setTestSpiritRoots: {value(profile) {
      const layout = (testSkillBook ?? skillBook).snapshot();
      testSpiritRoots = profile;
      testSkillBook = profile ? createSkillBook(catalog, layout, bookRules) : undefined;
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
        onSpiritRootsAwakened?.(layered());
      }
      return layered();
    }}
  });
  current = player;
  player.stats = playerStats(player);
  return player;
}

// Chỉ số đầy đủ: cảnh giới và từng Linh căn, rồi cộng trang bị, pháp bảo.
export function playerStats(player, equipped = player.equipment.equipped, enhancements = player.equipment.enhancements, artifacts = player.equipment.artifacts) {
  return collectEquipmentStats(player.tier, equipped, enhancements, artifacts, cultivationBaseStats(player), player.equipment.flightGear);
}

// Tính lại chỉ số sau khi Linh căn lên tầng hoặc đổi cảnh giới.
export function refreshPlayerStats(hero) {
  applyStats(hero, playerStats(hero.player));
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
  applyStats(hero, playerStats(player));
  return true;
}

export function applyEquipment(hero, slot, itemId) {
  const change = previewEquipment(hero.player, slot, itemId);
  if (!change) return false;
  hero.player.equipment.equipped = change.equipped;
  applyStats(hero, change.stats);
  return true;
}
