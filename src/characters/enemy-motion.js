// Six square cells per row. The first strip contains the two strides, passing
// pose, windup, strike and collapse. Further rows carry pairs of three-key casts.
import {enemyStrips} from './enemy-strips.js';

const cache=new Map();
const walk=[0,1,2,1], idle=[0,1,2,1];
// The last row is always rest, recoil and defeat.
const rest=Object.fromEntries(Object.entries(enemyStrips).map(([key,slots])=>
  [key,6*(1+Math.ceil(Math.max(...slots)/2))]));
export const huntArtKey=species=>species.id==='dong-bang-mach-normal-1'?'bang-tam':species.skin??species.id;

export function enemyImage(key) {
  if((key!=='loi-long' && !Object.hasOwn(enemyStrips,key)) || typeof Image==='undefined') return;
  let image=cache.get(key);
  if(!image){
    // Keep the previous sprite as a fallback on a failed download.
    image=new Image();
    image.src=new URL('../../assets/enemies/'+key+'.webp',import.meta.url).href;
    cache.set(key,image);
  }
  if(image.naturalWidth) return image;
}

// Windup is normalized by combat. Recovery and hit age are wall time in ms.
// No local timer for damage: even a late render goes directly to the right pose.
export function enemyPose(key,now,{moving=false,reduced=false,windup,release,skill=0,fallen,hit,stunned=false}={}) {
  const base=rest[key];
  if(fallen!=null) return base+(fallen<65?3:fallen<155?4:5);
  if(stunned) return base+4;
  const slot=enemyStrips[key]?.[skill]??0;
  const start=slot?6+(slot-1)*3:0;
  if(windup!=null){
    if(start && windup>=.76) return start+1;
    if(windup>=.96) return start?start+1:4;
    if(windup>=.36) return start||3;
    return windup<.16?0:1;
  }
  if(release!=null && release<360){
    if(start) return release<210?start+2:base;
    if(release<145) return 4;
    if(release<280) return 2;
    return 0;
  }
  if(hit>=0 && hit<120 && !reduced) return base+3;
  if(reduced) return base;
  return moving?walk[Math.floor(now/108)%4]:base+idle[Math.floor(now/240)%4];
}

export function huntPose(key,hunt,now,reduced,hit,move){
  const {phase,attack}=hunt;
  const duration=attack?.duration??(phase==='windup'?move?.windup:move?.recovery);
  const elapsed=attack?duration-attack.remaining:0;
  return enemyPose(key,now,{
    reduced,hit,moving:phase==='chase',skill:attack?.index,
    fallen:hunt.hp?undefined:hunt.downAge,stunned:phase==='stunned',
    windup:phase==='windup'&&attack?elapsed/duration:undefined,
    release:phase==='recovery'?elapsed:undefined
  });
}

export function enemyRect(image,pose,size,baseline=0) {
  const cell=image.naturalWidth/6, side=Math.round(size);
  return [pose%6*cell,Math.floor(pose/6)*cell,cell,cell,-Math.round(side/2),
    Math.round(baseline-side+4*side/cell),side,side];
}
