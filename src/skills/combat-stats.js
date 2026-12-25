import { startingTier } from '../characters/player.js';
import { spiritRootPassiveValues, spiritRootWeight } from '../characters/spirit-root-passives.js';
import { techniques } from './sword-combo.js';

export const dashStaminaCost = 20;
// This much defense halves the damage received.
const defenseScale = 40;

function damageTakenRatio(defense) {
  return defenseScale / (defenseScale + defense);
}

export function calculateDamageReduction(defense) {
  return 1 - damageTakenRatio(defense);
}

export function calculateHitDamage(damageMultiplier, attack, defense, {
  attackerRoots, defenderRoots, targetHp, targetMaxHp, direct = false, opening = direct
} = {}) {
  const values = spiritRootPassiveValues;
  if (direct) {
    defense *= 1 - values.defensePierce * spiritRootWeight(attackerRoots, 'kim');
    if (opening && targetMaxHp > 0 && targetHp >= targetMaxHp * values.openingHealthThreshold) {
      damageMultiplier *= 1 + values.openingBonus * spiritRootWeight(attackerRoots, 'hoa');
    }
  }
  if (attackerRoots?.realmLevel>=5 && direct) damageMultiplier*=1.05;
  if (defenderRoots?.realmLevel>=7) damageMultiplier*=.92;
  if (defenderRoots?.realmLevel>=11 && attackerRoots?.realmLevel<11) damageMultiplier*=.92;
  if (attackerRoots?.realmLevel>=11 && (defenderRoots?.realmLevel??0)<11) damageMultiplier*=1.1;
  // Đạo Văn khắc trên Đạo Cơ.
  if (direct && attackerRoots?.daoModifiers) damageMultiplier*=1+attackerRoots.daoModifiers.damage;
  if (defenderRoots?.daoModifiers) damageMultiplier*=1-defenderRoots.daoModifiers.reduction;
  const resistance = 1 - values.damageReduction * spiritRootWeight(defenderRoots, 'tho');
  const damage = Math.round(damageMultiplier * attack * damageTakenRatio(defense) * resistance);
  return attack > 0 && damageMultiplier > 0 ? Math.max(1, damage) : 0;
}

export function calculateSwordComboDamage(stats, targetDefense = 0) {
  return techniques.reduce((total, {damageMultiplier}) =>
    total + calculateHitDamage(damageMultiplier, stats.attack, targetDefense), 0);
}

function effectiveHealth(stats) {
  return stats.maxHp / damageTakenRatio(stats.defense);
}

function dashCapacity(stats) {
  return Math.floor(stats.maxStamina / dashStaminaCost);
}

// Chiến lực dùng sát thương combo chưa làm tròn: hệ số Kiếm Khí nhỏ thì làm tròn từng đòn sẽ làm chiến lực nhảy cóc.
const comboMultiplier = techniques.reduce((total, {damageMultiplier}) => total + damageMultiplier, 0);
const rawCombo = stats => comboMultiplier * Math.max(0, stats.attack);
const reference = startingTier.stats;
const referenceCombo = rawCombo(reference);
const referenceHealth = effectiveHealth(reference);
const referenceDashes = dashCapacity(reference);

// roots là hồ sơ Linh căn của nhân vật. Nội tại Công Văn và Thủ Văn tăng sát thương, giảm đòn nhận vào
// y như trong calculateHitDamage, nên cũng tính vào chiến lực.
export function calculateCombatPower(stats, roots) {
  const {damage = 0, reduction = 0} = roots?.daoModifiers ?? {};
  // Chân khí is reserved for skills that spend it. The basic combo is free.
  const offense = rawCombo(stats) * (1 + damage) / referenceCombo;
  const survival = effectiveHealth(stats) / (1 - reduction) / referenceHealth;
  const mobility = dashCapacity(stats) / referenceDashes;
  return Math.round(55 * offense + 35 * survival + 10 * mobility);
}
