import {directionFromVector} from '../src/characters/directions.js';
import {traceWalk} from '../src/engine/walk-collision.js';
import {sharedPveMaps} from '../src/maps/shared-pve.js';
import {pullPoint,riftProgress,riftRange,swordArts} from '../src/skills/sword-arts.js';

// Use the movement sample from before session verification. The client may
// already have sent a predicted dash by the time verification completes.
export function resolveSwordArt(input,state,startedAt,receivedAt,canWalk) {
  const {action,c,x,y}=input;
  if (typeof action!=='string' || !Object.hasOwn(swordArts,action) ||
      !Number.isSafeInteger(c) || c<1 || !Number.isFinite(state?.x) || !Number.isFinite(state?.y) ||
      !Number.isFinite(x) || !Number.isFinite(y) || x<0 || y<0) return;
  const {effect}=swordArts[action], origin={x:state.x,y:state.y};
  const dx=x-origin.x, dy=y-origin.y, distance=Math.hypot(dx,dy);
  if (distance>effect.range+2) return;
  const direction=directionFromVector(dx,dy) || state.d || 2;
  const cast={action,c,origin,x,y,direction,charge:0};
  if (action!=='rift-slash') {
    const map=sharedPveMaps.get(input.m);
    if (map && (x>=map.mapWidth || y>=map.mapHeight)) return;
    return cast;
  }
  const charge=input.charge??0;
  if (!canWalk || distance<1 || state.j || state.da || state.f ||
      !Number.isFinite(charge) || charge<0 || charge>1 || (charge && !Number.isFinite(startedAt))) return;
  // A tap needs no start packet. Cap the claimed hold using server time.
  const held=Math.max(0,receivedAt-(startedAt??receivedAt));
  cast.charge=Math.min(charge,held/(effect.chargeTime*1000));
  const ratio=riftRange(cast.charge)/distance;
  const end=traceWalk(canWalk,origin.x,origin.y,dx*ratio,dy*ratio,1);
  if (Math.hypot(end.x-origin.x,end.y-origin.y)<1) return;
  return {...cast,x:end.x,y:end.y};
}

export function advanceRift(player,cast,age,now) {
  const t=riftProgress(age);
  if (!t || cast.progress===t) return;
  const {origin,x,y}=cast;
  const next={x:origin.x+(x-origin.x)*t,y:origin.y+(y-origin.y)*t};
  const segment={origin:cast.previous??origin,...next};
  cast.progress=t;
  cast.previous=next;
  player.caveMotion?.relocate(next,now);
  Object.assign(player.state,next,{st:0,mt:undefined,d:cast.direction});
  player.stateAt=now;
  player.trail.push({...next,at:now});
  if (t===1) player.riftDash=undefined;
  return segment;
}

export function pullPlayer(cast,victim,dt,canWalk,now) {
  return displacePlayer(victim,pullPoint(cast,victim.state,dt,true),canWalk,now);
}

export function displacePlayer(victim,to,canWalk,now) {
  const {state}=victim;
  if (!canWalk || victim.riftDash || victim.craneFlight || victim.groundDash?.endsAt>now ||
      victim.knockdownUntil>now || state.j?.[0]>8) return;
  const {x,y}=traceWalk(canWalk,state.x,state.y,to.x-state.x,to.y-state.y,1);
  const dx=x-state.x, dy=y-state.y;
  if (!dx && !dy) return;
  Object.assign(state,{x,y});
  const q=victim.pullSequence=(victim.pullSequence??0)+1;
  (victim.pulls??=[]).push({q,dx,dy,at:now});
  victim.trail.push({x,y,at:now});
  return {t:'sword-pull',m:victim.map,q,dx,dy};
}

// Movement packets already in flight describe the position before the pull.
// Add only displacements the client has not yet applied, preserving its walk.
export function reconcilePull(player,input,now) {
  if (!player.pulls?.length) return;
  const ack=Number.isSafeInteger(input.pull) ? input.pull : 0;
  player.pulls=player.pulls.filter(delta=>delta.q>ack && now-delta.at<1000);
  if (!Number.isFinite(input.x) || !Number.isFinite(input.y)) return;
  for (const {dx,dy} of player.pulls) {
    input.x+=dx;
    input.y+=dy;
  }
}
