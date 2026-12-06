import {getMount} from './mounts.js';
import {snowWolfId, wolfMountRunDistance} from './snow-wolf-motion.js';
import {directionFromVector, directions} from './directions.js';
import {createPlayer} from './player.js';

export function createSwordsman([x, y], canWalk, leavesFootprint, input, isSlippery,
  player = createPlayer(), movementSpeedAt, autoRun, slideAlong, smoothMovement = () => false, arenaMovement = () => false) {
  const {maxHp, maxQi, maxStamina} = player.stats;
  const hero = {
    player,
    x, y, direction:2, stride:0, moved:0,
    hp:maxHp, qi:maxQi, stamina:maxStamina
  };
  const feet = [];
  const { axes } = input;
  let vx=0, vy=0;
  let pendingFacing=0, pendingFacingAge=0;
  function stopSliding() {
    vx=0;
    vy=0;
  }
  function updateFacing(direction, dt, autoMoving) {
    const previous = directions[hero.direction], next = directions[direction];
    const releasingDiagonal = hero.mounted === snowWolfId && !autoMoving && previous?.x && previous.y &&
      next && (!next.x || !next.y) && previous.x*next.x + previous.y*next.y > 0;
    if (releasingDiagonal) {
      // The two keyup events can arrive on different frames when stopping a diagonal move.
      pendingFacingAge = pendingFacing === direction ? pendingFacingAge + dt : dt;
      pendingFacing = direction;
      if (pendingFacingAge < .05) return;
    }
    pendingFacing = 0;
    pendingFacingAge = 0;
    if (direction) hero.direction = direction;
  }

  function move(dt, rate = 1, preserveFacing = false) {
    let {x: dx, y: dy} = axes();
    if(dx || dy) autoRun?.cancel(hero);
    const waypoint=dx || dy ? undefined : autoRun?.target(hero);
    if(waypoint){
      dx=(waypoint.x-hero.x)/91;
      dy=(waypoint.y-hero.y)/68;
    }
    const length = Math.hypot(dx,dy) || 1;
    const x = hero.x, y = hero.y;
    const mountPace = getMount(hero.mounted)?.speedMultiplier ?? 1;
    const mountAcceleration = hero.mounted === snowWolfId ? .52 + .48 * Math.min(1, hero.stride/wolfMountRunDistance) : 1;
    const speed=(movementSpeedAt?.(x,y) ?? 1)*(hero.speedScale ?? 1)*rate*mountPace*mountAcceleration;
    const targetX=dx/length*91*speed, targetY=dy/length*68*speed;
    if (waypoint) {
      const fraction=Math.min(dt*speed/length,1);
      const endX=fraction===1 ? waypoint.x : x+(waypoint.x-x)*fraction;
      const endY=fraction===1 ? waypoint.y : y+(waypoint.y-y)*fraction;
      const steps=Math.max(1,Math.ceil(Math.hypot(endX-x,endY-y)));
      stopSliding();
      for(let i=1;i<=steps;i++){
        const nx=i===steps ? endX : x+(endX-x)*i/steps;
        const ny=i===steps ? endY : y+(endY-y)*i/steps;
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
    } else if (arenaMovement()) {
      const driven = Boolean(dx || dy);
      // Discard opposing momentum before starting the new step, then blend in speed.
      if (driven && vx * targetX + vy * targetY < 0) stopSliding();
      const response = 1 - Math.exp(-dt / (driven ? .025 : .032));
      vx += (targetX - vx) * response;
      vy += (targetY - vy) * response;
      if (!driven && Math.hypot(vx, vy) < 3) stopSliding();
    } else if ((dx || dy) && smoothMovement()) {
      const response = 1 - Math.exp(-dt / .035);
      vx += (targetX - vx) * response;
      vy += (targetY - vy) * response;
    } else {
      vx=targetX;
      vy=targetY;
    }
    if (preserveFacing || (!dx && !dy)) updateFacing(0, dt, Boolean(waypoint));
    if(!waypoint) {
      if (!vx && !vy) { hero.stride = 0; return; }
      const nx=x+vx*dt, ny=y+vy*dt;
      if (canWalk(nx,y)) hero.x = nx;
      else vx=0;
      if (canWalk(hero.x,ny)) hero.y = ny;
      else vy=0;
      if(hero.x===x && hero.y===y && slideAlong){
        const step=slideAlong(x,y,nx-x,ny-y);
        if(step && canWalk(...step) && canWalk((x+step[0])/2,(y+step[1])/2)) [hero.x,hero.y]=step;
      }
    }
    if (!preserveFacing && (dx || dy)) updateFacing(directionFromVector(dx,dy), dt, Boolean(waypoint));
    const traveled = Math.hypot(hero.x-x, hero.y-y);
    if (!traveled) { hero.stride = 0; return; }
    hero.stride += traveled;
    hero.moved += traveled;
    if (hero.moved < 8) return;
    hero.moved = 0;
    if (hero.mounted || !leavesFootprint(hero.x,hero.y)) return;
    feet.push({ x: x + (feet.length % 2 ? 2 : -2), y: y + 2, age: 0, angle: Math.atan2(dy, dx) - Math.PI/2 });
    if (feet.length > 80) feet.shift();
  }
  return { hero, feet, move, stopSliding };
}
