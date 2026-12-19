import {updatePetReadout} from '../effects/pet-readout.js';
import {directions,directionFromVector} from './directions.js';

// Each local or remote renderer owns one follower in world coordinates.
// Aim along the path actually travelled, independent of attack facing.
export function createMountFollower() {
  let actor,previous,trail=[],length=0,heading,lastMove;
  return (hero,now)=>{
    const kind=hero.kunCompanion?'kun':hero.craneCompanion?'crane':hero.tigerCompanion?'tiger':hero.deerCompanion?'deer':undefined;
    if (!kind || hero.ko || hero.hp<=0) { actor=undefined; return; }
    const gap=hero.mounted?122:90;
    const {x,y}=hero;
    const moved=previous?Math.hypot(x-previous.x,y-previous.y):0;
    if (!actor || actor.kind!==kind || moved>300) {
      heading=directions[hero.direction]??directions[2];
      trail=[{x:x-heading.x*gap,y:y-heading.y*gap},{x,y}];
      actor={kind,arrived:now,x:trail[0].x+heading.lx*(hero.mounted?70:46),y:trail[0].y,direction:hero.direction,stride:0};
      length=gap;
      lastMove=now;
    } else {
      const dt=Math.min(.08,Math.max(0,now-previous.time));
      const last=trail.at(-1);
      const segment=Math.hypot(x-last.x,y-last.y);
      if (segment>=1) {
        heading=directions[directionFromVector(x-last.x,y-last.y)];
        lastMove=now;
        length+=segment;
        trail.push({x,y});
      }
      while (trail.length>1 && length>gap) {
        const a=trail[0],b=trail[1];
        const size=Math.hypot(b.x-a.x,b.y-a.y);
        if (size<=length-gap) { trail.shift(); length-=size; }
        else {
          const t=(length-gap)/size;
          a.x+=(b.x-a.x)*t;
          a.y+=(b.y-a.y)*t;
          length=gap;
        }
      }
      // After a short U-turn the old trail may run straight through the rider.
      // Approach the new rear position at a bounded speed, even after the rider stops.
      const along=(x-trail[0].x)*heading.x+(y-trail[0].y)*heading.y;
      if (along<gap*.2 || (now-lastMove>.2 && along<gap*.95)) {
        trail=[{x:x-heading.x*gap,y:y-heading.y*gap},{x,y}];
        length=gap;
      }
      const side=heading.lx*(hero.mounted?70:46);
      const dx=trail[0].x+side-actor.x,dy=trail[0].y-actor.y;
      const distance=Math.hypot(dx,dy);
      const speed=hero.mounted ? 165+Math.min(distance*4,245) : Math.min(410,120+distance*4);
      const step=Math.min(distance,speed*dt);
      actor.kunChasing=kind==='kun' && step>dt*200;
      if (distance>.5 && step>0) {
        actor.direction=directionFromVector(dx,dy);
        actor.x+=dx*step/distance;
        actor.y+=dy*step/distance;
        actor.stride+=step;
      } else if (dt>0) actor.stride=0;
    }
    previous={x,y,time:now};
    actor.kunCompanion=hero.kunCompanion;
    actor.tigerCompanion=hero.tigerCompanion;
    actor.deerCompanion=hero.deerCompanion;
    actor.tigerBoost=hero.tigerBoost;
    actor.deerBoost=hero.deerBoost;
    updatePetReadout(actor,hero.spiritPet?.events,now);
    const fx=hero.spiritPet?.fx;
    if(fx && actor.fx?.at!==fx.at){
      actor.fx=fx;
      actor.cast=now;
    }
    return actor;
  };
}
