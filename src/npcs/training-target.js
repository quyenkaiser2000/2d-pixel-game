import { ellipse, pixel, polygon } from '../engine/pixels.js';
import { directionFromVector } from '../characters/directions.js';

export function createTrainingTargets(positions) {
  return positions.map(([x, y]) => ({type:'target', x, y, recoil:0, kick:0}));
}

export function tickTrainingTargets(targets, dt) {
  for (const target of targets) target.recoil = Math.max(0, target.recoil - dt);
}

export function strikeTrainingTarget(target, axis, techniqueIndex) {
  target.recoil = .29;
  target.kick = axis.x || axis.y * .35;
  target.hitDirection = directionFromVector(axis.x,axis.y);
  target.hitTechnique = techniqueIndex;
  target.hitCount = (target.hitCount ?? 0) + 1;
}

export function drawTarget(ctx, item) {
  ellipse(ctx,'#65819658',item.x+4,item.y+1,15,5);
  ctx.save();
  ctx.translate(item.x,item.y);
  ctx.rotate(item.kick*item.recoil*.56);
  pixel(ctx,-3,-32,6,34,'#483d41');
  pixel(ctx,-2,-32,2,34,'#aa8366');
  polygon(ctx,'#483b44',[[-11,-35],[-6,-41],[6,-41],[12,-35],[12,-17],[7,-12],[-8,-12],[-12,-18]]);
  polygon(ctx,item.recoil>.21?'#fff0b6':'#dcb181',[[-9,-35],[-5,-39],[5,-39],[10,-35],[10,-18],[6,-14],[-7,-14],[-9,-18]]);
  pixel(ctx,-9,-32,19,2,'#8e644d');
  pixel(ctx,-9,-19,19,2,'#8e644d');
  pixel(ctx,-7,-27,15,4,'#9a6259');
  pixel(ctx,-3,-29,6,8,'#744b50');
  pixel(ctx,-1,-26,2,2,'#e7bf87');
  pixel(ctx,-4,1,9,2,'#ecf1e4');
  ctx.restore();
}
