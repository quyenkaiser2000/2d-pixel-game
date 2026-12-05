import { canCultivateTier, canFinishCultivationTraining } from '../quests/chapter-one.js';
import { advanceCultivation } from './cultivation.js';
import { cultivationTiers, mortalTier, perfectedTier } from './cultivation-tiers.js';
import { grantSpiritStones, spendSpiritStones } from './currency.js';

export const starterStones = 3;
export const stoneDuration = 5;
export const stoneMultiplier = 2;
export const qiAbsorptionRate = 10;
export const fieldCultivationPerSecond = .00001;
// Mốc cũ: giữ thời gian còn lại của viên đã dùng trước khi đổi cân bằng.
const maxSavedStoneTime = 15;

export function restoreIntroCultivation(saved, roots) {
  const learned = roots.awakened && saved?.learned === true;
  return {
    learned,
    practiced: learned && saved?.practiced === true,
    element: roots.rootIds.includes(saved?.element) ? saved.element : roots.rootIds[0],
    stoneTime: learned && Number.isFinite(saved?.stoneTime) ? Math.min(maxSavedStoneTime, Math.max(0, saved.stoneTime)) : 0
  };
}

export function learnIntroCultivation(player) {
  if (!player.spiritRoots.awakened || player.cultivation.initiation.learned) return false;
  if (!grantSpiritStones(player, starterStones)) return false;
  player.cultivation.initiation = {...restoreIntroCultivation(player.cultivation.initiation, player.spiritRoots), learned:true};
  return true;
}

export function selectCultivationElement(player, element) {
  if (!player.cultivation.initiation.learned || !player.spiritRoots.rootIds.includes(element)) return false;
  player.cultivation.initiation.element = element;
  return true;
}

export function startCultivationStone(player) {
  const practice = player.cultivation.initiation;
  if (!canCultivateTier(player) || practice.stoneTime > 0 || player.cultivation.progress >= 1) return false;
  if (!spendSpiritStones(player, 1)) return false;
  practice.stoneTime = stoneDuration;
  return true;
}

export function practiceCultivation(player, dt, inPool = false) {
  const {cultivation} = player;
  const practice = cultivation.initiation;
  const capacity = player.tier.cultivationQi;
  if (!capacity || !canCultivateTier(player) || cultivation.progress >= 1 || !(dt > 0)) return false;
  if (!inPool) {
    const next = cultivation.progress + dt * fieldCultivationPerSecond;
    cultivation.progress = next >= 1 - 1e-12 ? 1 : next;
    practice.practiced = true;
    return true;
  }
  const remainingQi = (1 - cultivation.progress) * capacity;
  const boosted = Math.min(dt, practice.stoneTime, remainingQi / (qiAbsorptionRate * stoneMultiplier));
  practice.stoneTime = practice.stoneTime - boosted > 1e-9 ? practice.stoneTime - boosted : 0;
  const absorbedQi = (dt + boosted * (stoneMultiplier - 1)) * qiAbsorptionRate;
  cultivation.progress = absorbedQi >= remainingQi - 1e-8 ? 1 : cultivation.progress + absorbedQi / capacity;
  practice.practiced = true;
  return true;
}

export function canPracticeAdvance(player) {
  const next = player.tier === mortalTier ? cultivationTiers[0] : cultivationTiers[cultivationTiers.indexOf(player.tier) + 1];
  return canCultivateTier(player) && canFinishCultivationTraining(player) && player.cultivation.progress === 1 && Boolean(next) &&
    (player.tier !== perfectedTier || player.cultivation.breakthroughPills >= 1);
}

export function advanceFromPractice(hero, inPool) {
  if (!canPracticeAdvance(hero.player) || (hero.player.tier === mortalTier && !inPool)) return false;
  const result = advanceCultivation(hero, {stabilized:true, storyReady:true, breakthroughSucceeded:true});
  return result === 'advanced' || result === 'breakthrough';
}
