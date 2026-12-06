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
