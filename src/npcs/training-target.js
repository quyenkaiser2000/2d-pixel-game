import { randomFrom } from '../engine/pixels.js';
import { directionFromVector } from '../characters/directions.js';

export { drawTarget, drawTrainingDamage } from './training-target-art.js';

const damageSlots = [0,1,2,3,4,5,6,7];

export const trainingTargetKey = index => `post:${index}`;

export function createTrainingTargets(positions, theme = 'sect') {
  return positions.map(([x, y]) => ({type:'target', x, y, theme, recoil:0}));
}

export function tickTrainingTargets(targets, dt) {
  for (const target of targets) {
    target.recoil = Math.max(0, target.recoil - dt);
    const { impacts, damageLabels } = target;
    if (impacts?.length) {
      for (const impact of impacts) impact.age += dt;
      while (impacts.length && impacts[0].age >= impacts[0].life) impacts.shift();
    }
    if (!damageLabels?.length) continue;
    for (let i = damageLabels.length - 1; i >= 0; i--) {
      const label = damageLabels[i];
      label.age += dt;
      if (label.age >= label.life) damageLabels.splice(i,1);
    }
  }
}

function showTrainingDamage(target, amount, critical) {
  const labels = target.damageLabels ??= [];
  let slot = damageSlots.find(slot => !labels.some(label => label.slot === slot));
  if (slot === undefined) {
    // Keep the larger critical numbers legible through a rapid volley of normal hits.
    const oldestNormal = labels.findIndex(label => !label.critical);
    const [oldest] = labels.splice(Math.max(0,oldestNormal),1);
    slot = oldest.slot;
  }
  labels.push({amount,critical,slot,age:0,life:critical ? 1.12 : .84});
}

export function strikeTrainingTarget(target, axis, techniqueIndex, {damaging = true, amount = 0, critical = false} = {}) {
  target.recoil = .29;
  target.hitDirection = directionFromVector(axis.x,axis.y);
  target.hitTechnique = techniqueIndex;
  target.hitCount = (target.hitCount ?? 0) + 1;
  if (target.type === 'rune' || !damaging) return;
  if (amount > 0) showTrainingDamage(target,amount,critical);

  const length = Math.hypot(axis.x, axis.y);
  const dx = length ? axis.x / length : 0;
  const dy = length ? axis.y / length : -1;
  const heavy = techniqueIndex === 2;
  const random = randomFrom(Math.imul(target.hitCount,2654435761) ^ (target.x*17 + target.y*43));
  const chips = Array.from({length:heavy ? 10 : 6}, (_, index) => {
    const travel = 24 + random() * (heavy ? 54 : 41);
    const spread = (random() - .5) * 57;
    return {
      vx:dx*travel-dy*spread, vy:dy*travel*.58+dx*spread*.65,
      lift:20+random()*35, life:.18+random()*.16,
      spark:index < (heavy ? 5 : 3)
    };
  });
  const impacts = target.impacts ??= [];
  if (impacts.length === 4) impacts.shift();
  // Keep the contact on the face. A blow coming from the side catches the outer binding.
  impacts.push({age:0, life:.38, dx, dy, x:-dx*8, y:-30-dy*4, heavy, chips});
}
