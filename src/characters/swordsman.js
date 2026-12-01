export function createSwordsman([x, y], canWalk, leavesFootprint, input) {
  const hero = {x, y, facing:'down', flip:false, stride:0, moved:0};
  const feet = [];
  const { axes } = input;
  function move(dt) {
    const {x: dx, y: dy} = axes();
    if (!(dx || dy)) { hero.stride = 0; return; }
    const length = Math.hypot(dx,dy);
    const x = hero.x, y = hero.y;
    const nx = x + (dx/length) * 91 * dt;
    const ny = y + (dy/length) * 68 * dt;
    if (canWalk(nx,y)) hero.x = nx;
    if (canWalk(hero.x,ny)) hero.y = ny;
    hero.facing = dx ? 'side' : dy < 0 ? 'up' : 'down';
    hero.flip = dx < 0;
    const traveled = Math.hypot(hero.x-x, hero.y-y);
    if (!traveled) { hero.stride = 0; return; }
    hero.stride += traveled;
    hero.moved += traveled;
    if (hero.moved < 8) return;
    hero.moved = 0;
    if (!leavesFootprint(hero.x,hero.y)) return;
    feet.push({ x: x + (feet.length % 2 ? 2 : -2), y: y + 2, age: 0, angle: Math.atan2(dy, dx) - Math.PI/2 });
    if (feet.length > 80) feet.shift();
  }
  return { hero, feet, move };
}
