import { startingTier } from '../characters/player.js';
import { techniques } from './sword-combo.js';

export const dashStaminaCost = 20;
const neutralAttack = 100;
const defenseScale = 100;

function damageTakenRatio(defense) {
  return defenseScale / (defenseScale + defense);
}

export function calculateDamageReduction(defense) {
  return 1 - damageTakenRatio(defense);
}

export function calculateHitDamage(baseDamage, attack, defense) {
  return Math.round(baseDamage * (attack / neutralAttack) * damageTakenRatio(defense));
}

export function calculateSwordComboDamage(stats) {
  return techniques.reduce((total, {damage}) => total + calculateHitDamage(damage, stats.attack, 0), 0);
}

function effectiveHealth(stats) {
  return stats.maxHp / damageTakenRatio(stats.defense);
}

function dashCapacity(stats) {
  return Math.floor(stats.maxStamina / dashStaminaCost);
}

const reference = startingTier.stats;
const referenceCombo = calculateSwordComboDamage(reference);
const referenceHealth = effectiveHealth(reference);
const referenceDashes = dashCapacity(reference);

export function calculateCombatPower(stats) {
  const offense = calculateSwordComboDamage(stats) / referenceCombo;
  const survival = effectiveHealth(stats) / referenceHealth;
  const mobility = dashCapacity(stats) / referenceDashes;
  return Math.round(55 * offense + 35 * survival + 10 * mobility);
}
