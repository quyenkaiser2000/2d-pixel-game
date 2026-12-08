import { applyPlayerTier } from './player.js';
import { cultivationTiers, mortalTier, perfectedTier } from './cultivation-tiers.js';

// Record a successful breakthrough after the progression rules have approved it.
export function recordCultivationBreakthrough(cultivation) {
  if (cultivation.progress !== 1) return false;
  cultivation.progress = 0;
  cultivation.breakthroughCount++;
  return true;
}

export function advanceCultivation(hero, {stabilized = false, storyReady = false, breakthroughSucceeded, introPillUsed = false} = {}) {
  const {tier, cultivation} = hero.player;
  const tierIndex = cultivationTiers.indexOf(tier);
  const nextTier = tier === mortalTier ? cultivationTiers[0] : tierIndex < 0 ? undefined : cultivationTiers[tierIndex + 1];
  if (!nextTier) return 'max-tier';
  if (cultivation.progress !== 1 && !(tier === mortalTier && introPillUsed)) return 'need-progress';
  if (nextTier === perfectedTier && !stabilized) return 'need-stability';

  if (tier !== mortalTier && nextTier.realmId !== tier.realmId) {
    if (!storyReady) return 'need-story';
    if (!(cultivation.breakthroughPills >= 1)) return 'need-pill';
    if (typeof breakthroughSucceeded !== 'boolean') return 'need-result';
    cultivation.breakthroughPills--;
    if (!breakthroughSucceeded) return 'breakthrough-failed';
    recordCultivationBreakthrough(cultivation);
    applyPlayerTier(hero, nextTier);
    return 'breakthrough';
  }

  cultivation.progress = 0;
  applyPlayerTier(hero, nextTier);
  return 'advanced';
}
