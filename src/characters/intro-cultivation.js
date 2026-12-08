import { canCultivateTier, canFinishCultivationTraining } from '../quests/chapter-one.js';
import { advanceCultivation } from './cultivation.js';
import { mortalTier } from './cultivation-tiers.js';
import { grantSpiritStones, spendSpiritStones } from './currency.js';
import { pillCount, requiredPill, restoreAlchemy } from './alchemy.js';

export const starterStones = 3;
export const stoneDuration = 60;
export const stoneMultiplier = 1.5;
export const poolCultivationPerSecond = .001;
export const fieldCultivationPerSecond = .00001;
const extraTimePerRoot = .10;
export const formatCultivationPercent = progress => `${progress === 1 ? 100 : Math.min(99, Math.floor(progress * 100 + 1e-10))}%`;
const fraction = value => Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;

export function cultivationRootCount(player) {
  return player.tier === mortalTier ? 1 : Math.max(1, player.spiritRoots.rootIds.length);
}

export function cultivationTimeMultiplier(rootCount) {
  return 1 + (rootCount - 1) * extraTimePerRoot;
}

export function cultivationRate(inPool, rootCount = 1) {
  const baseRate = inPool ? poolCultivationPerSecond : fieldCultivationPerSecond;
  // Divide the layer's time budget evenly across its roots.
  return baseRate * rootCount / cultivationTimeMultiplier(rootCount);
}

export function restoreIntroCultivation(saved, roots, legacyProgress = 0) {
  const learned = roots.awakened && saved?.learned === true;
  const element = roots.rootIds.includes(saved?.element) ? saved.element : roots.rootIds[0];
  return {
    learned, practiced: learned && saved?.practiced === true, element,
    rootProgress: Object.fromEntries(roots.rootIds.map(id => [id,
      fraction(saved?.rootProgress ? saved.rootProgress[id] : id === element ? legacyProgress : 0)])),
    stoneTime: learned && Number.isFinite(saved?.stoneTime) ? Math.max(0, Math.min(Number.MAX_SAFE_INTEGER, saved.stoneTime)) : 0,
    alchemy: restoreAlchemy(saved?.alchemy)
  };
}

export function learnIntroCultivation(player) {
  if (!player.spiritRoots.awakened || player.cultivation.initiation.learned) return false;
  if (!grantSpiritStones(player, starterStones)) return false;
  player.cultivation.initiation = restoreIntroCultivation({learned:true}, player.spiritRoots);
  return true;
}

export function selectCultivationElement(player, element) {
  if (!player.cultivation.initiation.learned || !player.spiritRoots.rootIds.includes(element)) return false;
  player.cultivation.initiation.element = element;
  player.cultivation.progress = cultivationRootProgress(player, element);
  return true;
}

export function cultivationRootProgress(player, id = player.cultivation.initiation.element) {
  const {cultivation} = player;
  return cultivation.initiation.rootProgress?.[id] ?? (id === cultivation.initiation.element ? cultivation.progress : 0);
}

export function allCultivationRootsFull(player) {
  const roots = player.spiritRoots.rootIds;
  return roots.length > 0 && roots.every(id => cultivationRootProgress(player, id) === 1);
}

export function startCultivationStone(player, count = 1) {
  const practice = player.cultivation.initiation;
  if (!canCultivateTier(player) || player.cultivation.progress >= 1 ||
      !Number.isSafeInteger(count) || count < 1 || !Number.isSafeInteger(Math.ceil(practice.stoneTime) + count * stoneDuration)) return false;
  if (!spendSpiritStones(player, count)) return false;
  practice.stoneTime += count * stoneDuration;
  return true;
}

export function cultivationTick(progress, stoneTime, dt, inPool, rootCount = 1) {
  const rate = cultivationRate(inPool, rootCount);
  const boosted = inPool ? Math.min(dt, stoneTime, (1 - progress) / (rate * stoneMultiplier)) : 0;
  const next = progress + (dt + boosted * (stoneMultiplier - 1)) * rate;
  return {progress:next >= 1 - 1e-12 ? 1 : next, stoneTime:Math.max(0, stoneTime - boosted)};
}

export function practiceCultivation(player, dt, inPool = false, rootCount = cultivationRootCount(player)) {
  const {cultivation} = player;
  const practice = cultivation.initiation;
  if (!canCultivateTier(player) || !player.spiritRoots.rootIds.includes(practice.element) ||
      cultivation.progress >= 1 || !(dt > 0)) return false;
  const next = cultivationTick(cultivation.progress, practice.stoneTime, dt, inPool, rootCount);
  cultivation.progress = next.progress;
  (practice.rootProgress ??= {})[practice.element] = next.progress;
  practice.stoneTime = next.stoneTime;
  practice.practiced = true;
  return true;
}

export function canPracticeAdvance(player) {
  const pill = requiredPill(player.tier);
  return canCultivateTier(player) && canFinishCultivationTraining(player) &&
    (player.tier === mortalTier || allCultivationRootsFull(player)) &&
    Boolean(pill && pillCount(player, pill.id) >= 1);
}

export function advanceFromPractice(hero, inPool) {
  const {player} = hero;
  if (!canPracticeAdvance(player) || (player.tier === mortalTier && !inPool)) return false;
  const pill = requiredPill(player.tier);
  const result = advanceCultivation(hero, {stabilized:true, storyReady:true, breakthroughSucceeded:true, introPillUsed:player.tier === mortalTier});
  if (result !== 'advanced' && result !== 'breakthrough') return false;
  if (pill.id !== 'truc-co') player.cultivation.initiation.alchemy.pills[pill.id]--;
  player.cultivation.initiation.rootProgress = Object.fromEntries(player.spiritRoots.rootIds.map(id => [id, 0]));
  return true;
}
