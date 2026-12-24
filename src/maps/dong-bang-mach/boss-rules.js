import {rooms} from './layout.js';

export const iceBoss = {
  id:'ice-boss',
  name:'Hàn Băng Huyền Thú',
  home:{x:rooms.lake.x,y:rooms.lake.y},
  maxHp:4200,
  respawnMs:45_000,
  hitRadius:52,
  shelter:{name:'Tụ vào vùng xanh',windup:4300,recovery:1200,radius:185,multiplier:1.65},
  shards:{name:'Rời vùng đỏ',windup:2300,recovery:1200,radius:122,multiplier:1.85},
  bite:{windup:300,cooldown:1250,recovery:490,range:106,halfAngle:.70,multiplier:.70},
  swipe:{windup:650,cooldown:16_000,recovery:950,range:292,halfAngle:.82,multiplier:1.12},
  charge:{windup:1000,cooldown:22_000,recovery:1250,range:620,halfWidth:110,speed:445,multiplier:1.66},
  leap:{windup:900,cooldown:18_000,recovery:1200,range:360,radius:119,duration:620,height:145,multiplier:1.85}
};

export function iceBossHits(attack, target, x=attack.x, y=attack.y) {
  const rule=iceBoss[attack.kind];
  if (attack.kind==='shelter') return Math.hypot(target.x-attack.x,target.y-attack.y)>rule.radius;
  if (attack.kind==='shards') return attack.marks.some(m=>Math.hypot(target.x-m.x,target.y-m.y)<=rule.radius);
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

// Evaluate local movement against the same fixed geometry the server resolves.
export function iceRitualCue(boss,hero) {
  const cast=boss.attack;
  if (cast?.kind!=='shelter' && cast?.kind!=='shards') return;
  if (boss.phase==='broken') return ['break','Hợp lực · Phá thế',1-boss.phaseAgeMs/2000];
  if (boss.phase!=='windup') return;
  const danger=iceBossHits(cast,hero);
  const instruction=danger?iceBoss[cast.kind].name:'Đã an toàn';
  const left=boss.windupMs;
  return [danger?'danger':'open',instruction+' · '+Math.ceil(left/1000)+'s',1-left/iceBoss[cast.kind].windup];
}
