import {rooms} from './layout.js';

export const iceBoss = {
  id:'ice-boss',
  name:'Hàn Băng Huyền Thú',
  home:{x:rooms.lake.x,y:rooms.lake.y},
  maxHp:4200,
  hitRadius:52,
  swipe:{windup:650,range:438,halfAngle:.82},
  charge:{windup:1000,range:930,halfWidth:165,speed:445}
};

export function iceBossHits(attack, target, x=attack.x, y=attack.y) {
  const dx=target.x-attack.x, dy=target.y-attack.y;
  const forward=dx*attack.dx+dy*attack.dy;
  if (attack.kind==='swipe') {
    const distance=Math.hypot(dx,dy);
    return distance<=iceBoss.swipe.range && forward>=distance*Math.cos(iceBoss.swipe.halfAngle);
  }
  const side=dx*attack.dy-dy*attack.dx;
  const traveled=(x-attack.x)*attack.dx+(y-attack.y)*attack.dy;
  return forward>=-18 && forward<=traveled+iceBoss.hitRadius && Math.abs(side)<=iceBoss.charge.halfWidth;
}
