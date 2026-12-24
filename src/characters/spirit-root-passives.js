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
// Mỗi bậc Linh căn tăng 2,5% thiên phú của chính hành đó, bậc Thiên là +10%.
export const rootGradeTalentBonus = .025;

// Thiên phú mạnh dần theo tầng của chính Linh căn đó, tầng 9 là trọn hiệu lực.
export function spiritRootWeight(profile, id) {
  const ids = profile?.rootIds;
  if (!profile?.awakened || !ids?.includes(id)) return 0;
  const layer = profile.rootLayers?.[id];
  if (!Number.isFinite(layer)) return 1;
  return Math.max(0, Math.min(1, layer / spiritRootTalentFullLayer)) * (profile.realmLevel>=8 ? 1.1 : 1) *
    (1 + rootGradeTalentBonus * (profile.rootGrades?.[id] ?? 0));
}

export function spiritRootModifiers(profile) {
  const weight = id => spiritRootWeight(profile, id);
  const values = spiritRootPassiveValues;
  const wood = weight('moc');
  // Linh Văn khắc trên Đạo Cơ.
  const {recovery = 0, healing = 0} = profile?.daoModifiers ?? {};
  return {
    defensePierce:values.defensePierce * weight('kim'),
    healingBonus:values.healingBonus * wood + recovery,
    combatHealingRate:values.combatHealingRate * wood + healing,
    qiRecoveryBonus:values.qiRecoveryBonus * weight('thuy') + (profile?.realmLevel>=4 ? .2 : profile?.realmLevel>=2 ? .05 : 0) + recovery,
    openingBonus:values.openingBonus * weight('hoa'),
    damageReduction:values.damageReduction * weight('tho')
  };
}
