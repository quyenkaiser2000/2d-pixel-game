export const spiritRootPassiveValues = Object.freeze({
  defensePierce:.20,
  healingBonus:.25,
  combatHealingRate:.005,
  qiRecoveryBonus:.20,
  openingBonus:.10,
  openingHealthThreshold:.70,
  damageReduction:.06
});

export const spiritRootTalentFullLayer = 9;

// Thiên phú mạnh dần theo tầng của chính Linh căn đó, tầng 9 là trọn hiệu lực.
export function spiritRootWeight(profile, id) {
  const ids = profile?.rootIds;
  if (!profile?.awakened || !ids?.includes(id)) return 0;
  const layer = profile.rootLayers?.[id];
  if (!Number.isFinite(layer)) return 1;
  return Math.max(0, Math.min(1, layer / spiritRootTalentFullLayer));
}

export function spiritRootModifiers(profile) {
  const weight = id => spiritRootWeight(profile, id);
  const values = spiritRootPassiveValues;
  const wood = weight('moc');
  return {
    defensePierce:values.defensePierce * weight('kim'),
    healingBonus:values.healingBonus * wood,
    combatHealingRate:values.combatHealingRate * wood,
    qiRecoveryBonus:values.qiRecoveryBonus * weight('thuy'),
    openingBonus:values.openingBonus * weight('hoa'),
    damageReduction:values.damageReduction * weight('tho')
  };
}
