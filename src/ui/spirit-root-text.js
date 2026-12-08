const percent = new Intl.NumberFormat('vi-VN', {style:'percent', maximumFractionDigits:4});

export const formatRootPercent = value => percent.format(value);

export function spiritRootEffectText(id, modifiers, compact = false) {
  switch (id) {
    case 'kim': return `Xuyên ${percent.format(modifiers.defensePierce)} Phòng ngự`;
    case 'moc': {
      const rate = percent.format(modifiers.combatHealingRate);
      return compact ? `Hồi ${rate} Máu tối đa/giây khi giao tranh` :
        `+${percent.format(modifiers.healingBonus)} tốc độ hồi Máu khi thiền · Hồi ${rate} Máu tối đa/giây trong giao tranh`;
    }
    case 'thuy': return `+${percent.format(modifiers.qiRecoveryBonus)} ${compact ? '' : 'tốc độ '}hồi Chân khí tự nhiên`;
    case 'hoa': return `+${percent.format(modifiers.openingBonus)} sát thương mở đòn`;
    case 'tho': return `Giảm ${percent.format(modifiers.damageReduction)} sát thương nhận vào`;
  }
}
