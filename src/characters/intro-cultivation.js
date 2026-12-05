import { advanceCultivation } from './cultivation.js';
import { cultivationTiers, perfectedTier } from './cultivation-tiers.js';
import { grantSpiritStones, spendSpiritStones } from './currency.js';

export const starterStones = 3;
export const stoneDuration = 15;
export const stoneMultiplier = 2;

export function restoreIntroCultivation(saved, roots) {
  const learned = roots.awakened && saved?.learned === true;
  return {
    learned,
    practiced: learned && saved?.practiced === true,
    element: roots.rootIds.includes(saved?.element) ? saved.element : roots.rootIds[0],
    stoneTime: learned && Number.isFinite(saved?.stoneTime) ? Math.min(stoneDuration, Math.max(0, saved.stoneTime)) : 0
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
  if (!practice.learned || practice.stoneTime > 0 || player.cultivation.progress >= 1 || player.tier.realmId !== 'luyen-khi') return false;
  if (!spendSpiritStones(player, 1)) return false;
  practice.stoneTime = stoneDuration;
  return true;
}

export function cultivationSeconds(tier) {
  return 45 + 20 * (tier.level - 1);
}

export function practiceCultivation(player, dt) {
  const {cultivation, tier} = player;
  const practice = cultivation.initiation;
  if (!practice.learned || tier.realmId !== 'luyen-khi' || cultivation.progress >= 1 || !(dt > 0)) return false;
  const required = cultivationSeconds(tier);
  const boosted = Math.min(dt, practice.stoneTime, (1-cultivation.progress)*required/stoneMultiplier);
  practice.stoneTime -= boosted;
  cultivation.progress = Math.min(1, cultivation.progress + (dt + boosted*(stoneMultiplier-1))/required);
  practice.practiced = true;
  return true;
}

export function canPracticeAdvance(player) {
  const next = cultivationTiers[cultivationTiers.indexOf(player.tier) + 1];
  return player.cultivation.initiation.learned && player.cultivation.progress === 1 &&
    next?.realmId === 'luyen-khi' && next !== perfectedTier;
}

export function advanceFromPractice(hero) {
  return canPracticeAdvance(hero.player) && advanceCultivation(hero) === 'advanced';
}
