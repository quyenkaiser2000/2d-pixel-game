import {equippedFlightLevel,equippedFlightId,flightBonus} from './artifact-catalog.js';
import {isMounted, mountTravelRate} from './mounts.js';
import {directionFromVector} from './directions.js';
import {createPlayer} from './player.js';

const walkSpeedX = 136.5, walkSpeedY = 102;
// 245.7 map units in 2.5 seconds on level ground.
const groundWalkRate = .72;

export function createSwordsman([x, y], terrain, leavesFootprint, input, isSlippery,
  player = createPlayer(), movementSpeedAt, autoRun, slideAlong, smoothMovement = () => false, arenaMovement = () => false) {
  // Simple maps need only a walk predicate. Curved rails can resolve a
  // full step before the usual per-axis fallback on both client and server.
  const {canWalk,resolveStep}=typeof terrain==='function'?{canWalk:terrain}:terrain;
  const {maxHp, maxQi, maxStamina} = player.stats;
  const hero = {
    player,
    x, y, direction:2, stride:0, moved:0,
    hp:maxHp, qi:maxQi, stamina:maxStamina
  };
  const feet = [];
  const { axes } = input;
  let vx=0, vy=0, walkIntent;
  function stopSliding() {
    vx=0;
    vy=0;
  }
  function move(dt, rate = 1, preserveFacing = false) {
    let {x: dx, y: dy} = axes();
    if(dx || dy) autoRun?.cancel(hero);
    let waypoint=dx || dy ? undefined : autoRun?.target(hero);
    if(waypoint && autoRun.watch?.(hero,waypoint,dt*rate)) waypoint=undefined;
    walkIntent=waypoint ? {to:[waypoint.x,waypoint.y]} : {move:[dx,dy]};
    if(waypoint){
      dx=(waypoint.x-hero.x)/walkSpeedX;
      dy=(waypoint.y-hero.y)/walkSpeedY;
    }
    const length = Math.hypot(dx,dy) || 1;
    const x = hero.x, y = hero.y;
    const level=equippedFlightLevel(player);
    const flying=level>0 && !isMounted(hero.mounted) && !hero.meditating && !hero.ko;
    const groundBoost=(hero.deerBoost??1)*(hero.tigerBoost??1);
    const walkRate=player.skin!=='thanh-lien' && !flying && !isMounted(hero.mounted) ? groundWalkRate : 1;
    const flightRate=flying ? 1+flightBonus(level,equippedFlightId(player))/100 : 0;
    const speed=(flying ? flightRate : movementSpeedAt?.(x,y) ?? 1)*(hero.speedScale ?? 1)*(hero.lootSpeedBoost?1.12:1)*(hero.craneRate??1)*groundBoost*(hero.craneSlow?.78:1)*rate*walkRate*mountTravelRate(hero);
    const targetX=dx/length*walkSpeedX*speed, targetY=dy/length*walkSpeedY*speed;
    if (waypoint) {
      stopSliding();
      // Spend the same time budget across turns on both client and server.
      // Consume a reached point before network reconciliation can move us off it.
      let budget=dt*speed, point=waypoint;
      while(point){
        const u=hero.x,v=hero.y;
        dx=(point.x-u)/walkSpeedX;
        dy=(point.y-v)/walkSpeedY;
        const cost=Math.hypot(dx,dy);
        const fraction=cost ? Math.min(budget/cost,1) : 1;
        const endX=fraction===1 ? point.x : u+(point.x-u)*fraction;
        const endY=fraction===1 ? point.y : v+(point.y-v)*fraction;
        const steps=Math.max(1,Math.ceil(Math.hypot(endX-u,endY-v)));
        for(let i=1;i<=steps;i++){
          const nx=i===steps ? endX : u+(endX-u)*i/steps;
          const ny=i===steps ? endY : v+(endY-v)*i/steps;
          if(!canWalk(nx,ny)){
            if(!autoRun.blocked?.(hero)) autoRun.cancel(hero);
            walkIntent={move:[0,0]};
            break;
          }
          hero.x=nx;
          hero.y=ny;
        }
        if(fraction<1 || hero.x!==point.x || hero.y!==point.y) break;
        budget-=cost;
        const next=autoRun.target(hero);
        if(!next || next===point) break;
        point=next;
        if(budget<=0) break;
      }
      if(walkIntent.to && autoRun.ahead){
        walkIntent={to:[point.x,point.y],ahead:autoRun.ahead()};
      }
    } else if (!flying && isSlippery?.(x,y)) {
      const grip=1-Math.exp(-dt*(dx || dy ? 9 : 5));
      vx+=(targetX-vx)*grip;
      vy+=(targetY-vy)*grip;
      if (!(dx || dy) && Math.hypot(vx,vy)<2) stopSliding();
    } else if (arenaMovement()) {
      const driven = Boolean(dx || dy);
      // Discard opposing momentum before starting the new step, then blend in speed.
      if (driven && vx * targetX + vy * targetY < 0) stopSliding();
      const response = 1 - Math.exp(-dt / (driven ? .025 : .024));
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
    if(!waypoint) {
      if (!vx && !vy) { hero.stride = 0; return; }
      const nx=x+vx*dt, ny=y+vy*dt;
      const step=resolveStep?.(x,y,nx-x,ny-y,canWalk);
      if(step){
        [hero.x,hero.y]=step;
      }else{
        if (canWalk(nx,y)) hero.x = nx;
        else vx=0;
        if (canWalk(hero.x,ny)) hero.y = ny;
        else vy=0;
      }
      if(!step && hero.x===x && hero.y===y && slideAlong){
        const step=slideAlong(x,y,nx-x,ny-y);
        if(step && canWalk(...step) && canWalk((x+step[0])/2,(y+step[1])/2)) [hero.x,hero.y]=step;
      }
    }
    if (!preserveFacing && (dx || dy)) hero.direction=directionFromVector(dx,dy);
    const traveled = Math.hypot(hero.x-x, hero.y-y);
    if (!traveled) { hero.stride = 0; return; }
    hero.moveDirection = directionFromVector(hero.x-x, hero.y-y);
    hero.stride += traveled;
    hero.moved += traveled;
    if (hero.moved < 8) return;
    hero.moved = 0;
    if (flying || isMounted(hero.mounted) || !leavesFootprint(hero.x,hero.y)) return;
    feet.push({ x: x + (feet.length % 2 ? 2 : -2), y: y + 2, age: 0, angle: Math.atan2(dy, dx) - Math.PI/2 });
    if (feet.length > 80) feet.shift();
  }
  return {hero, feet, move, stopSliding, cancelRun:()=>autoRun?.cancel(hero),
    get walkIntent(){return walkIntent;}, clearWalkIntent(){walkIntent=undefined;}};
}
