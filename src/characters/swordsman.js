import {directionFromVector} from './directions.js';
import {createPlayer} from './player.js';

export function createSwordsman([x, y], canWalk, leavesFootprint, input, isSlippery,
  player = createPlayer(), movementSpeedAt, autoRun) {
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
    let {x: dx, y: dy} = axes();
    if(dx || dy) autoRun?.cancel(hero);
    const waypoint=dx || dy ? undefined : autoRun?.target(hero);
    if(waypoint){
      dx=(waypoint.x-hero.x)/91;
      dy=(waypoint.y-hero.y)/68;
    }
    const length = Math.hypot(dx,dy) || 1;
    const x = hero.x, y = hero.y;
    const speed=movementSpeedAt?.(x,y) ?? 1;
    const targetX=dx/length*91*speed, targetY=dy/length*68*speed;
    if (waypoint) {
      const time=Math.min(dt*speed,length);
      const fraction=time/length;
      const steps=Math.max(1,Math.ceil(Math.hypot(waypoint.x-x,waypoint.y-y)*fraction/2));
      stopSliding();
      for(let i=1;i<=steps;i++){
        const nx=x+(waypoint.x-x)*fraction*i/steps, ny=y+(waypoint.y-y)*fraction*i/steps;
        if(!canWalk(nx,ny)) {
          autoRun.cancel(hero);
          break;
        }
        hero.x=nx;
        hero.y=ny;
      }
    } else if (isSlippery?.(x,y)) {
      const grip=1-Math.exp(-dt*(dx || dy ? 9 : 5));
      vx+=(targetX-vx)*grip;
      vy+=(targetY-vy)*grip;
      if (!(dx || dy) && Math.hypot(vx,vy)<2) stopSliding();
    } else {
      vx=targetX;
      vy=targetY;
    }
    if(!waypoint) {
      if (!vx && !vy) { hero.stride = 0; return; }
      const nx=x+vx*dt, ny=y+vy*dt;
      if (canWalk(nx,y)) hero.x = nx;
      else vx=0;
      if (canWalk(hero.x,ny)) hero.y = ny;
      else vy=0;
    }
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
