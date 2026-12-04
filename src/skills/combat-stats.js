import { startingTier } from '../characters/player.js';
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

export function calculateHitDamage(damageMultiplier, attack, defense) {
  const damage = Math.round(damageMultiplier * attack * damageTakenRatio(defense));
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

export function calculateCombatPower(stats) {
  // Chân khí is reserved for skills that spend it. The basic combo is free.
  const offense = rawCombo(stats) / referenceCombo;
  const survival = effectiveHealth(stats) / referenceHealth;
  const mobility = dashCapacity(stats) / referenceDashes;
  return Math.round(55 * offense + 35 * survival + 10 * mobility);
}
