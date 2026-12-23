import {directions} from '../../characters/directions.js';
import {mountNameplateHeight} from '../../characters/con-swim.js';
import {equippedFlightId,lotusId} from '../../characters/artifact-catalog.js';
import {isCrane} from '../../characters/mounts.js';
import {playerScale} from '../../characters/player-scale.js';
import {graphics} from '../../engine/graphics.js';
import {clamp,randomFrom} from '../../engine/pixels.js';
import {wash} from '../tong-mon/inlay-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {projectY} from './layout.js';

// The walk sheet's mouth sits 37 source pixels above the sole at .82 scale.
// Riders use their animated seat offset, independent of the on-foot scale.
function mouth(hero){
  const {x,y,direction,stride,player,flightLift,mounted}=hero;
  const axis=directions[flightLift&&stride?hero.moveDirection??direction:direction]??directions[2];
  const seated=hero.meditating||flightLift>0&&player&&equippedFlightId(player)===lotusId;
  const lotus=player?.skin==='thanh-lien'&&!hero.bodyStance&&!hero.talismanStance;
  const height=mounted?(isCrane(mounted)?39:24):playerScale*(lotus?51:seated?20:30.4);
  const lift=mountNameplateHeight(hero)??0;
  return {x:x+axis.x*height*.13,y:projectY(x,y)-lift-height+axis.y*1.6,axis};
}

// Three soft, ragged silhouettes shared by every exhale. Pearl in the
// middle, blue on the lower edge where the vapour picks up the ice.
const wisps=[9,243,918].map(seed=>smallSprite(32,16,16,g=>{
  const rng=randomFrom(seed);
  wash(g,0,1,15,10,'#a6dffb9e');
  for(let i=0;i<11;i++){
    const x=rng()*18-9,y=Math.sin(x*.41+seed)*2+rng()*5-3;
    wash(g,x,y,4+3*rng(),3+3*rng(),i%3?'#efffffa1':'#caecff81');
  }
  // Preserve the pearl tint at the feathery edges over bright snow.
  g.globalCompositeOperation='source-in';
  const ice=g.createLinearGradient(0,-5,0,7);
  ice.addColorStop(0,'#f6ffff');ice.addColorStop(.56,'#cdf2ff');ice.addColorStop(1,'#94cef0');
  g.fillStyle=ice;g.fillRect(-16,-16,32,32);
},{density:1.5}));

export function createBreathPuffs(){
  const puffs=[],rng=randomFrom(23567);
  let previous,effort=0,wait=.33,index=0;
  return ({hero,dt,time,reduced})=>{
    const muted=reduced||!graphics.mist||!graphics.particles||hero.ko||hero.hp<=0||hero.cultivationRite;
    const head=mouth(hero);
    if(muted||!previous||dt>.25||time<previous.time||time-previous.time>.4||
      Math.hypot(head.x-previous.x,head.y-previous.y)>82){
      puffs.length=0;effort=0;wait=.33;index=0;
      previous=muted?null:{...head,time};
      return puffs;
    }
    const dx=head.x-previous.x,dy=head.y-previous.y;
    const moving=hero.stride>0&&!hero.mounted&&!hero.flightLift;
    effort+=(Number(moving)-effort)*(1-Math.exp(-dt*(moving?1.5:.65)));
    // Overshoot is the age of an emission between two render frames. Capture
    // its world position once. Turning or jumping must not tow the old mist.
    wait-=dt;
    while(wait<=0){
      const lag=-wait,frac=lag/dt;
      const {axis}=head;
      const pressure=Math.sin(Math.PI*(index+.5)/10);
      const speed=54+36*pressure+18*effort;
      if((index*37)%100<graphics.particles&&!hero.airDashing&&!hero.stunned){
        puffs.push({
          ox:head.x-dx*frac,oy:head.y-dy*frac,
          vx:axis.x*speed+clamp(dx/dt,-130,130)*.76,
          vy:axis.y*speed*(axis.y>0?.72:.51)+clamp(dy/dt,-100,100)*.76,
          breeze:12+Math.sin(time*.81)*7,phase:rng()*6.28,
          strength:(.155+.265*pressure)*(axis.y<0?.71:1),
          age:lag-dt,life:.83+rng()*.4,art:wisps[index%3]
        });
      }
      index=(index+1)%10;
      wait+=index?.061-.021*effort:2.46+rng()*.44-1.13*effort;
    }
    previous={...head,time};
    for(let j=puffs.length-1;j>=0;j--){
      const p=puffs[j],age=p.age+=dt;
      if(age>=p.life){puffs.splice(j,1);continue;}
      const f=age/p.life,travel=(1-Math.exp(-4*age))*.25;
      const roll=age*4+p.phase;
      p.x=p.ox+p.vx*travel+age*(p.breeze+4*Math.cos(roll));
      p.y=p.oy+p.vy*travel-17*age**1.6+age*5*Math.sin(roll);
      p.size=.2+.91*Math.sqrt(f);
      p.tilt=.46*Math.sin(roll)+p.vy*.004;
      const offset=p.y-head.y,side=Math.abs(p.x-head.x);
      const clearFace=clamp((Math.hypot(side,offset)-2.5)/6,0,1);
      const clearName=clamp((offset+17)/9+Math.max(0,side-42)*.1,0,1);
      p.alpha=p.strength*clearFace*clearName*Math.min(1,age*9)*(1-f*f)**2;
    }
    return puffs;
  };
}

export function createColdBreath(){
  const update=createBreathPuffs();
  return function drawBreath(g,env){
    for(const p of update(env)){
      if(p.alpha<.005)continue;
      g.save();
      g.translate(p.x,p.y);g.rotate(p.tilt);g.scale(p.size*1.12,p.size);
      g.globalAlpha*=p.alpha;
      p.art(g,0,0);
      g.restore();
    }
  };
}
