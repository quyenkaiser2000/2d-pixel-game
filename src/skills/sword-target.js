import {traceWalk} from '../engine/walk-collision.js';

// One cast only. An explicit lock is resolved by the caller and never changed here.
export function pickSwordTarget(origin, axis, candidates, range, canWalk, allowTraining = false) {
  const length = Math.hypot(axis?.x, axis?.y);
  if (!Number.isFinite(length) || !length || !(range > 0)) return;
  const x = axis.x / length, y = axis.y / length;
  let chosen, nearest = Infinity;
  for (const target of candidates) {
    if (!target || target.ko || target.hp <= 0 || target.protected || target.playerTarget) continue;
    const key = typeof target.key === 'string' ? target.key : '';
    if (key.startsWith('p:') || (!allowTraining && (target.post || key.startsWith('post:')))) continue;
    const dx = target.x - origin.x, dy = target.y - origin.y;
    const distance = Math.hypot(dx, dy);
    if (!Number.isFinite(distance) || distance < 1 || distance > range || distance >= nearest) continue;
    // A ±45° cone measured from the actual input, including diagonal movement.
    if (dx*x + dy*y < Math.abs(dx*y - dy*x)) continue;
    // A training post can be solid. Test the path up to its edge.
    const fraction = target.post ? Math.max(0, 1 - (target.radius ?? 0) / distance) : 1;
    const clear=target.crossWater?(u,v)=>canWalk(u,v)||target.crossWater(u,v):canWalk;
    if (canWalk && traceWalk(clear,origin.x,origin.y,dx*fraction,dy*fraction).blocked) continue;
    nearest = distance;
    chosen = target;
  }
  return chosen;
}
