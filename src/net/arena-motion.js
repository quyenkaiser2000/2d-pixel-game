import {clearAxisTurn, traceWalk} from '../engine/walk-collision.js';

export const arenaMap = 'lien-vu';

export function arenaPosition(canWalk, previous, requested, spawn) {
  if (!previous) return canWalk(requested.x, requested.y) ? requested : {x:spawn[0], y:spawn[1]};
  const dx = requested.x - previous.x, dy = requested.y - previous.y;
  if (Math.hypot(dx, dy) > 150) return {x:previous.x, y:previous.y};
  const direct = traceWalk(canWalk, previous.x, previous.y, dx, dy, 1);
  if (!direct.blocked) return requested;
  return clearAxisTurn(canWalk, previous, dx, dy) ? requested : direct;
}

export function createArenaPrediction() {
  const pending = new Map();
  let serial = 0, appliedX = 0, appliedY = 0, errorX = 0, errorY = 0;

  return {
    sent(x, y) {
      pending.set(++serial, {x, y, appliedX, appliedY});
      if (pending.size > 64) pending.delete(pending.keys().next().value);
      return serial;
    },
    acknowledge([seq, x, y] = []) {
      const predicted = pending.get(seq);
      if (!predicted) return;
      for (const key of pending.keys()) {
        if (key > seq) break;
        pending.delete(key);
      }
      errorX = x - predicted.x - (appliedX - predicted.appliedX);
      errorY = y - predicted.y - (appliedY - predicted.appliedY);
    },
    correct(hero, canWalk, dt, followingRoute=false) {
      const distance = Math.hypot(errorX, errorY);
      if (distance < .3 || dt <= 0) return;
      // Small differences in packet timing should not undo a step at a turn.
      const gentle=followingRoute && distance<16;
      const factor = distance >= 120 ? 1 : 1 - Math.exp(-dt / (gentle ? .18 : .055));
      const dx = errorX * factor, dy = errorY * factor;
      const x = hero.x + dx, y = hero.y + dy;
      if (!canWalk(x, y)) return;
      hero.x = x;
      hero.y = y;
      appliedX += dx;
      appliedY += dy;
      errorX -= dx;
      errorY -= dy;
    },
    reset() {
      pending.clear();
      appliedX = appliedY = errorX = errorY = 0;
    }
  };
}
