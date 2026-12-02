import {directionFromVector} from './directions.js';
import {createPlayer} from './player.js';

export function createSwordsman([x, y], canWalk, leavesFootprint, input, isSlippery,
  player = createPlayer(), movementSpeedAt) {
  const {maxHp, maxQi, maxStamina} = player.stats;
  const hero = {
    player,
    x, y, direction:2, stride:0, moved:0,
    hp:maxHp, qi:maxQi, stamina:maxStamina
  };
  const feet = [];
  const { axes } = input;
  let vx=0, vy=0;
  function stopSliding() {
    vx=0;
    vy=0;
  }
  function move(dt) {
    const {x: dx, y: dy} = axes();
    const length = Math.hypot(dx,dy) || 1;
    const x = hero.x, y = hero.y;
    const speed=movementSpeedAt?.(x,y) ?? 1;
    const targetX=dx/length*91*speed, targetY=dy/length*68*speed;
    if (isSlippery?.(x,y)) {
      const grip=1-Math.exp(-dt*(dx || dy ? 9 : 5));
      vx+=(targetX-vx)*grip;
      vy+=(targetY-vy)*grip;
      if (!(dx || dy) && Math.hypot(vx,vy)<2) stopSliding();
    } else {
      vx=targetX;
      vy=targetY;
    }
    if (!vx && !vy) { hero.stride = 0; return; }
    const nx=x+vx*dt, ny=y+vy*dt;
    if (canWalk(nx,y)) hero.x = nx;
    else vx=0;
    if (canWalk(hero.x,ny)) hero.y = ny;
    else vy=0;
    if (dx || dy) hero.direction=directionFromVector(dx,dy);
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
  return { hero, feet, move, stopSliding };
}
