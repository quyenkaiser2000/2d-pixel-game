import {pveSwordOffense} from './sword-dao.mjs';
import {artifactStrike} from './artifact-combat.mjs';
import {elementHit} from './five-elements.mjs';
import {canWalk,mapWidth,mapHeight} from '../src/maps/dong-bang-mach/layout.js';
import {iceBatCampEntrance,iceBatIds,inIceBatCamp} from '../src/maps/dong-bang-mach/bat-rules.js';
import {traceWalk} from '../src/engine/walk-collision.js';
import {findWalkingRoute} from '../src/engine/walking-route.js';
import {inStrikeArea} from '../src/net/pvp-rules.js';
import {calculateHitDamage} from '../src/skills/combat-stats.js';

const {x,y}=iceBatCampEntrance;
const roosts=[
  {x,y,maxHp:480,radius:43,attack:32},
  {x:x+268,y:y+23,maxHp:320,radius:33,attack:24},
  {x:x+410,y:y+43,maxHp:320,radius:33,attack:24}
];
const windupMs=750, diveMs=420, recoveryMs=720, respawnMs=28_000;
const leash=440, aggro=325, keepTarget=395, chaseSpeed=162;
const routeRefreshMs=450, routeTargetDrift=52;
const diveRange=168, minDive=39, halfWidth=25;
const biteTrigger=40, biteRange=58, biteHalfAngle=.76;
const biteWindupMs=340, biteContactMs=140, biteRecoveryMs=310, biteCooldownMs=1100;
const bleedTickMs=900, bleedTicks=3;
const stand=(x,y)=>inIceBatCamp(x,y) && canWalk(x,y);
const clear=(from,to)=>!traceWalk(canWalk,from.x,from.y,to.x-from.x,to.y-from.y).blocked;

function inRange(from,to,radius) {
  return Math.hypot(from.x-to.x,from.y-to.y)<=radius;
}

function createIceBat(home,index,onStrike,onDefeat,canRespawn) {
  const id=iceBatIds[index];
  const {maxHp,radius,speed=1,defense=10}=home;
  let state,phaseAt,deadline,diveReadyAt,biteReadyAt,flashAt,generation=0,attack,hitPlayers,sequence=0;
  let stunnedUntil=0, slowUntil=0, slowFraction=0;
  let trackedHealth,route=[],routeGoal,pathSearch,nextSearchAt=0;
  const canFly=(x,y)=>stand(x,y) && inRange(home,{x,y},leash);
  const initialFacing=index===0?1:-1;
  // Restrict each route search to the local hunting area, even if a camp lies near a map edge.
  const originX=Math.max(0,home.x-leash),originY=Math.max(0,home.y-leash);
  const localWorld={mapWidth:Math.min(mapWidth,home.x+leash+1)-originX,
    mapHeight:Math.min(mapHeight,home.y+leash+1)-originY,
    canWalk:(x,y)=>canFly(x+originX,y+originY)};

  function clearRoute() {
    pathSearch?.abort();
    pathSearch=routeGoal=undefined;
    route=[];
  }

  function reset(now) {
    state={x:home.x,y:home.y,hp:maxHp,phase:'idle',facing:initialFacing,
      heading:initialFacing===1?0:Math.PI,lift:32};
    phaseAt=now;
    diveReadyAt=biteReadyAt=now;
    flashAt=-Infinity;
    stunnedUntil=slowUntil=0;
    attack=hitPlayers=undefined;
    trackedHealth=undefined;
    clearRoute();
    generation++;
  }
  reset(0);

  function phase(next,now,duration=0) {
    if(state.phase!==next) phaseAt=now;
    state.phase=next;
    deadline=now+duration;
  }

  function requestRoute(target,now) {
    if(pathSearch || now<nextSearchAt) return;
    const pending=pathSearch=new AbortController();
    nextSearchAt=now+routeRefreshMs;
    routeGoal={x:target.x,y:target.y};
    const start={x:state.x-originX,y:state.y-originY};
    const goal={x:target.x-originX,y:target.y-originY};
    void findWalkingRoute(localWorld,start,goal,pending.signal).then(waypoints=>{
      if(pathSearch!==pending) return;
      pathSearch=undefined;
      route=waypoints?.map(({x,y})=>({x:x+originX,y:y+originY})) ?? [];
    });
  }

  function pursue(target,dt,now,lineOfSight) {
    if(lineOfSight) clearRoute();
    else {
      while(route.length && inRange(state,route[0],1)) route.shift();
      if(!route.length || !inRange(routeGoal,target,routeTargetDrift)) requestRoute(target,now);
    }
    const waypoint=lineOfSight?target:route[0];
    if(!waypoint) return;
    const dx=waypoint.x-state.x,dy=waypoint.y-state.y;
    const distance=Math.hypot(dx,dy);
    if(!distance) return;
    const fraction=Math.min(1,dt*chaseSpeed*(now<slowUntil ? 1-slowFraction : 1)/distance);
    const next=traceWalk(canFly,state.x,state.y,dx*fraction,dy*fraction);
    const movedX=next.x-state.x,movedY=next.y-state.y;
    if(Math.abs(movedX)>.35) state.facing=Math.sign(movedX);
    if(movedX || movedY) state.heading=Math.atan2(movedY,movedX);
    state.x=next.x;
    state.y=next.y;
    state.lift=32;
    phase('chase',now);
    if(next.blocked) {
      clearRoute();
      requestRoute(target,now);
    }
  }

  function pickTarget(players) {
    let target,nearest=aggro;
    for(const player of players) {
      if(player.health.deadUntil || !inIceBatCamp(player.state.x,player.state.y) ||
          !inRange(home,player.state,leash)) continue;
      const distance=Math.hypot(player.state.x-state.x,player.state.y-state.y);
      if(player.health===trackedHealth && distance<=keepTarget) return player;
      if(distance<nearest) { target=player; nearest=distance; }
    }
    if(target?.health!==trackedHealth) {
      trackedHealth=target?.health;
      clearRoute();
    }
    return target;
  }

  function aimAt(target) {
    const {x,y}=state;
    const distance=Math.hypot(target.x-x,target.y-y);
    const dx=distance?(target.x-x)/distance:state.facing;
    const dy=distance?(target.y-y)/distance:0;
    return {x,y,dx,dy,distance};
  }

  function beginAttack(profile,phaseName,windup,now) {
    if(Math.abs(profile.dx)>.05) state.facing=Math.sign(profile.dx);
    state.heading=Math.atan2(profile.dy,profile.dx);
    attack={id:++sequence,...profile};
    hitPlayers=new Set();
    clearRoute();
    phase(phaseName,now,windup);
  }

  function windupDive(target,now) {
    const {x,y,dx,dy,distance}=aimAt(target);
    const reach=Math.max(minDive,Math.min(diveRange,distance+22));
    const {x:lx,y:ly}=traceWalk(canFly,x,y,dx*reach,dy*reach);
    const length=Math.hypot(lx-x,ly-y);
    if(length<minDive*.5 || length+halfWidth<distance) return false;
    beginAttack({kind:'dive',x,y,dx,dy,length,halfWidth,landing:{x:lx,y:ly}},'windup',windupMs/speed,now);
    return true;
  }

  function windupBite(target,now) {
    const {x,y,dx,dy}=aimAt(target);
    const reach=traceWalk(canWalk,x,y,dx*biteRange,dy*biteRange);
    const length=Math.hypot(reach.x-x,reach.y-y);
    beginAttack({kind:'bite',x,y,dx,dy,length,halfAngle:biteHalfAngle,
      halfWidth:length*Math.sin(biteHalfAngle),landing:{x:reach.x,y:reach.y}},'bite-windup',biteWindupMs/speed,now);
  }

  function strikeable(player) {
    return !hitPlayers.has(player.health) && !player.health.deadUntil && !player.state.da && !(player.state.j?.[0]>8);
  }

  function strike(player,multiplier,now) {
    hitPlayers.add(player.health);
    const damage=calculateHitDamage(multiplier,home.attack,player.stats.defense,{defenderRoots:player.spiritRoots});
    onStrike(player,damage,now,id,attack);
  }

  function bite(players,now) {
    const {dx,dy,length,halfAngle}=attack;
    for(const player of players) {
      if(!strikeable(player)) continue;
      const x=player.state.x-attack.x, y=player.state.y-attack.y;
      const distance=Math.hypot(x,y);
      if(distance>length || x*dx+y*dy<distance*Math.cos(halfAngle) || !clear(state,player.state)) continue;
      strike(player,.76,now);
    }
    biteReadyAt=now+biteCooldownMs+index*115;
    state.lift=23;
    phase('bite',now,biteContactMs);
  }

  function dive(players,now) {
    const progress=Math.min(1,(now-phaseAt)/diveMs);
    const segmentStart=Math.hypot(state.x-attack.x,state.y-attack.y);
    const traveled=attack.length*progress;
    state.x=attack.x+attack.dx*traveled;
    state.y=attack.y+attack.dy*traveled;
    state.lift=32-28*Math.sin(progress*Math.PI);
    for(const player of players) {
      if(!strikeable(player)) continue;
      const x=player.state.x-attack.x,y=player.state.y-attack.y;
      const along=x*attack.dx+y*attack.dy;
      const ahead=along-Math.max(segmentStart,Math.min(traveled,along));
      const across=x*attack.dy-y*attack.dx;
      if(along<0 || along>attack.length || Math.hypot(ahead,across)>halfWidth ||
          !clear(state,player.state)) continue;
      strike(player,1.12,now);
    }
    if(progress===1) {
      phase('recovery',now,recoveryMs/speed);
      diveReadyAt=now+3500+index*230;
    }
  }

  function tick(dt,now,players) {
    if(state.phase==='defeated') {
      if(now>=deadline && canRespawn(id)) reset(now);
      return;
    }
    if(now<stunnedUntil) return;
    if(state.phase==='bite-windup') {
      if(now>=deadline) bite(players,now);
      return;
    }
    if(state.phase==='bite') {
      state.lift=23+9*Math.min(1,(now-phaseAt)/biteContactMs);
      if(now>=deadline) phase('recovery',now,biteRecoveryMs/speed);
      return;
    }
    if(state.phase==='windup') {
      if(now>=deadline) phase('dive',now,diveMs);
      return;
    }
    if(state.phase==='dive') { dive(players,now); return; }
    if(state.phase==='recovery' && now<deadline) return;
    attack=undefined;
    const target=pickTarget(players)?.state;
    if(target) {
      const nearest=Math.hypot(target.x-state.x,target.y-state.y);
      const lineOfSight=clear(state,target);
      if(lineOfSight && nearest<=biteTrigger && now>=biteReadyAt) {windupBite(target,now); return;}
      if(lineOfSight && nearest>biteTrigger && now>=diveReadyAt && nearest<=146 && windupDive(target,now)) return;
      if(nearest>biteTrigger || !lineOfSight) pursue(target,dt,now,lineOfSight);
      else phase('idle',now);
    } else if(inRange(state,home,4)) {
      state.x=home.x;
      state.y=home.y;
      state.lift=32;
      phase('idle',now);
    } else pursue(home,dt,now,clear(state,home));
  }

  function hit(player,multiplier,now,{direct=true,opening=direct,from=player.state,reflected}={}) {
    if(!state.hp || !from || player.health.deadUntil || !stand(from.x,from.y)) return false;
    if (reflected) { applyDamage(player,reflected,now); return true; }
    multiplier=pveSwordOffense(player,{id,x:state.x,y:state.y,hp:state.hp,maxHp},multiplier).multiplier;
    const life=generation;
    const damage=elementHit(player,(amount,at)=>{
      if (life===generation) applyDamage(player,amount,at);
    },pierce=>calculateHitDamage(multiplier,player.stats.attack,defense*(1-pierce),{
      attackerRoots:player.spiritRoots,targetHp:state.hp,targetMaxHp:maxHp,direct,opening
    }));
    applyDamage(player,artifactStrike(player,state,now,damage,defense,maxHp),now);
    return true;
  }

  function applyDamage(player,damage,now) {
    if (!state.hp) return;
    state.hp=Math.max(0,state.hp-damage);
    flashAt=now;
    if(!state.hp) {
      phase('defeated',now,respawnMs);
      onDefeat?.(id,generation,player,now);
      attack=hitPlayers=undefined;
      state.lift=0;
      clearRoute();
    }

  }

  function stun(now,duration) {
    if (!state.hp) return;
    stunnedUntil=Math.max(stunnedUntil,now+duration);
    attack=hitPlayers=undefined;
    clearRoute();
    phase('stunned',now,duration);
  }

  function slow(now,duration,fraction) {
    if (!state.hp) return;
    slowUntil=Math.max(slowUntil,now+duration);
    slowFraction=fraction;
  }

  function melee(player,from,axis,technique,now) {
    const dx=state.x-from.x,dy=state.y-from.y;
    const distance=Math.hypot(dx,dy);
    const ratio=distance?Math.min(.8,radius/distance):0;
    const edge={x:state.x-dx*ratio,y:state.y-dy*ratio};
    return state.hp>0 && inStrikeArea(from,axis,technique,edge.x,edge.y,14) &&
      clear(from,edge) && hit(player,technique.damageMultiplier,now);
  }

  function pull(point) {
    if (!state.hp) return;
    const {x,y}=traceWalk(canFly,state.x,state.y,point.x-state.x,point.y-state.y,1);
    // Keep the announced dive or bite aligned with the bat after displacement.
    if (attack && ['windup','dive','bite-windup'].includes(state.phase)) {
      const startX=attack.x+x-state.x, startY=attack.y+y-state.y;
      const end=traceWalk(canFly,startX,startY,attack.dx*attack.length,attack.dy*attack.length,1);
      Object.assign(attack,{x:startX,y:startY,length:Math.hypot(end.x-startX,end.y-startY),landing:{x:end.x,y:end.y}});
    }
    Object.assign(state,{x,y});
    clearRoute();
  }

  return {id,tick,hit,melee,stun,slow,pull,generation:()=>generation,
    target:()=>state.hp?{x:state.x,y:state.y,radius}:undefined,
    snapshot:now=>({id,...state,maxHp,radius,generation,attack,phaseAgeMs:Math.max(0,now-phaseAt),
      windupMs:state.phase==='windup' || state.phase==='bite-windup'?Math.max(0,deadline-now):undefined,
      respawnMs:state.phase==='defeated'?Math.max(0,deadline-now):undefined,
      flash:now-flashAt<160})
  };
}

export const createIceBatCamp=(onStrike,onDefeat,canRespawn=()=>true,{hp=1,damage=1,speed=1,armor=1}={})=>
  roosts.map((home,index)=>createIceBat({...home,maxHp:Math.round(home.maxHp*hp),attack:home.attack*damage,speed,defense:10*armor},index,onStrike,onDefeat,canRespawn));

export function applyIceBatBleed(previous,damage,now) {
  return {at:now,nextAt:previous?.nextAt ?? now+bleedTickMs,ticks:bleedTicks,
    damage:Math.max(previous?.damage ?? 0,Math.round(damage*.19),1)};
}

export function advanceIceBatBleed(wound,now,applyDamage) {
  if (!wound || now<wound.nextAt) return wound;
  let {nextAt,ticks}=wound;
  while(ticks>0 && now>=nextAt) {
    if(!applyDamage(wound.damage)) return undefined;
    nextAt+=bleedTickMs;
    ticks--;
  }
  return ticks>0?{...wound,nextAt,ticks}:undefined;
}

export function iceBatBleedSnapshot(wound,now) {
  if (!wound) return undefined;
  return {remainingMs:Math.max(0,wound.nextAt+(wound.ticks-1)*bleedTickMs-now),ageMs:Math.max(0,now-wound.at)};
}
