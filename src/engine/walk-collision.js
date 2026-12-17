export function traceWalk(canWalk, x, y, dx, dy, stepSize = 2.5) {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / stepSize));
  const stepX = dx / steps, stepY = dy / steps;
  for (let index = 0; index < steps; index++) {
    const nextX = x + stepX, nextY = y + stepY;
    if (!canWalk(nextX, nextY)) return {x,y,blocked:true};
    x = nextX;
    y = nextY;
  }
  return {x,y,blocked:false};
}

// A network step can include a turn along an obstacle between two updates.
export function clearAxisTurn(canWalk, previous, dx, dy) {
  for (const xFirst of [true, false]) {
    const first = traceWalk(canWalk, previous.x, previous.y, xFirst ? dx : 0, xFirst ? 0 : dy, 1);
    if (!first.blocked && !traceWalk(canWalk, first.x, first.y, xFirst ? 0 : dx, xFirst ? dy : 0, 1).blocked) {
      return true;
    }
  }
  return false;
}
