export const spiritRootPassiveValues = Object.freeze({
  defensePierce:.20,
  healingBonus:.25,
  combatHealingRate:.005,
  qiRecoveryBonus:.20,
  openingBonus:.10,
  openingHealthThreshold:.70,
  damageReduction:.06
});

export function spiritRootWeight(profile, id) {
  const ids = profile?.rootIds;
  if (!profile?.awakened || !ids?.includes(id)) return 0;
  if (ids.length === 1) return 1;
  const primary = ids.includes(profile.primaryId) ? profile.primaryId : ids[0];
  return id === primary ? .8 : .3 / (ids.length - 1);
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
