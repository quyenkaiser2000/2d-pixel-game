import {rooms} from './layout.js';

export const iceBoss = {
  id:'ice-boss',
  name:'Hàn Băng Huyền Thú',
  home:{x:rooms.lake.x,y:rooms.lake.y},
  maxHp:4200,
  hitRadius:52,
  bite:{windup:300,cooldown:1250,recovery:490,range:106,halfAngle:.70,multiplier:.70},
  swipe:{windup:650,cooldown:10_000,recovery:950,range:292,halfAngle:.82,multiplier:1.12},
  charge:{windup:1000,cooldown:14_000,recovery:1250,range:620,halfWidth:110,speed:445,multiplier:1.66},
  leap:{windup:900,cooldown:12_000,recovery:1200,range:360,radius:119,duration:620,height:145,multiplier:1.85}
};

export function iceBossHits(attack, target, x=attack.x, y=attack.y) {
  const rule=iceBoss[attack.kind];
  if (attack.kind==='leap') return Math.hypot(target.x-attack.landing.x,target.y-attack.landing.y)<=rule.radius;
  const dx=target.x-attack.x, dy=target.y-attack.y;
  const forward=dx*attack.dx+dy*attack.dy;
  if (attack.kind==='swipe' || attack.kind==='bite') {
    const distance=Math.hypot(dx,dy);
    return distance<=rule.range && forward>=distance*Math.cos(rule.halfAngle);
  }
  const side=dx*attack.dy-dy*attack.dx;
  const traveled=(x-attack.x)*attack.dx+(y-attack.y)*attack.dy;
  return forward>=-18 && forward<=traveled+iceBoss.hitRadius && Math.abs(side)<=iceBoss.charge.halfWidth;
}
