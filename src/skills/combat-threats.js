import {swordDomainContains,swordDomainTiming} from './sword-domain.js';
import {heavenBladeMultiplier,heavenBladeTiming} from './heaven-blade.js';
import {swordSweepContains,swordSweepEffect} from './sword-sweep.js';
import {artContains,riftRange,swordArts} from './sword-arts.js';
import {moonSwordRecallStage,moonSwordSweepStages,moonSwordTilt,moonSwordVolley} from './moon-sword.js';
import {flyingSwordTiming} from './flying-sword.js';
import {phaPhongKiemEffect,swordLungeHits} from './pha-phong-kiem.js';
import {techniques} from './sword-combo.js';
import {directions} from '../characters/directions.js';

/* Đọc các đòn đang diễn ra của một người thành danh sách mối nguy:
   {kind, age, start, end, power, inside(point, slack), center, homing}
   start, end: còn bao nhiêu giây thì vùng bắt đầu và hết gây sát thương. */
const away = (a,b,tilt=1) => Math.hypot(a.x-b.x,(a.y-b.y)/tilt);
const grown = (center,point,slack) => {
  const d=Math.hypot(point.x-center.x,point.y-center.y) || 1, k=Math.max(0,1-slack/d);
  return {x:center.x+(point.x-center.x)*k,y:center.y+(point.y-center.y)*k};
};

export function combatThreats({hero,fight,dash,domainCasts,bladeCasts,heavenCasts,swordSweeps,artCasts,moonCasts,swordCasts,dao}) {
  const list=[];
  const add=threat=>{ if (threat.end>0) list.push({...threat,start:Math.max(0,threat.start)}); };
  for (const c of domainCasts) add({kind:'domain',age:c.t,start:swordDomainTiming.firstPulse-c.t,end:swordDomainTiming.explosion-c.t+.02,
    power:6*(c.grade?.damage ?? 1),center:c.point,inside:(p,slack=0)=>swordDomainContains(c.point,grown(c.point,p,slack))});
  for (const c of bladeCasts) if (!c.struck) {
    const wait=heavenBladeTiming.strike-c.t;
    add({kind:'blade',age:c.t,start:wait,end:wait+.05,power:4,center:c,inside:(p,slack=0)=>heavenBladeMultiplier(c,c.aim,p,slack)>0});
  }
  for (const c of heavenCasts) if (!c.shocked) {
    const {impactAt,shockAt,radius,tilt}=c.profile;
    add({kind:'heaven',age:c.age,start:impactAt-c.age,end:shockAt-c.age+.03,power:5,center:c,inside:(p,slack=0)=>away(p,c,tilt)<=radius+slack});
  }
  for (const c of swordSweeps) if (!c.struck) {
    const wait=swordSweepEffect.strikeAt-c.age;
    add({kind:'sweep',age:c.age,start:wait,end:wait+.05,power:4.5,center:c,inside:(p,slack=0)=>swordSweepContains(c,c.axis,p,slack)});
  }
  for (const c of artCasts) {
    const {effect}=swordArts[c.action];
    if (c.impacted) continue;
    if (c.action==='rift-slash') {
      // Vết chém chỉ nổ trên người đã bị lướt qua, nên phải né lúc lướt.
      const axis=c.axis ?? directions[c.direction], reach=riftRange(c.charge ?? 0), end=effect.windup+effect.duration-c.age;
      add({kind:'rift',age:c.age,start:0,end,power:3,center:c,inside:(p,slack=0)=>{
        const dx=p.x-hero.x,dy=p.y-hero.y,along=dx*axis.x+dy*axis.y;
        return along>-slack && along<reach+slack && Math.abs(dx*axis.y-dy*axis.x)<effect.lane+slack;
      }});
    } else {
      const first=effect.waveTimes?.[c.waveIndex ?? 0] ?? effect.impactAt;
      add({kind:c.action,age:c.age,start:first-c.age,end:effect.impactAt-c.age+.03,power:effect.waveTimes?9:3,center:c,
        inside:(p,slack=0)=>artContains(c,p,slack)});
    }
  }
  for (const c of moonCasts) {
    const d=(p)=>away(p,c,moonSwordTilt);
    for (const s of moonSwordSweepStages) add({kind:'moon',age:c.age,start:s.at-c.age,end:s.at-c.age+.02,power:.6,center:c,
      inside:(p,slack=0)=>d(p)<s.outer+slack && d(p)>=s.inner-slack});
    const wait=moonSwordRecallStage.at-c.age;
    add({kind:'moon',age:c.age,start:wait,end:wait+moonSwordVolley.duration,power:2.4,center:c,inside:(p,slack=0)=>d(p)<moonSwordRecallStage.outer+slack});
  }
  for (const c of swordCasts) if (c.t<flyingSwordTiming.explosion) add({kind:'flying',age:c.t,start:flyingSwordTiming.impact(0)-c.t,
    end:flyingSwordTiming.explosion-c.t,power:4.4,center:c,homing:true,inside:()=>true});
  for (const threat of dao?.threats() ?? []) add(threat);
  if (dash.active && dash.swordLunge && dash.swordAim) {
    const axis=dash.swordAim, to={x:hero.x+axis.x*dash.swordTravel,y:hero.y+axis.y*dash.swordTravel};
    add({kind:'lunge',age:dash.age,start:phaPhongKiemEffect.windup-dash.age,end:phaPhongKiemEffect.duration-dash.age,power:1.15,center:hero,
      inside:(p,slack=0)=>swordLungeHits(hero,to,axis,p,slack)});
  }
  if (fight.index>=0) {
    const t=techniques[fight.index], axis=directions[fight.direction], wait=t.strike-fight.age;
    add({kind:'melee',age:fight.age,start:wait,end:wait+.01,power:t.damageMultiplier,center:hero,inside:(p,slack=0)=>{
      const dx=p.x-hero.x,dy=p.y-hero.y;
      return dx*axis.x+dy*axis.y<=t.reach+slack && dx*axis.x+dy*axis.y>-slack && Math.abs(dx*axis.lx+dy*axis.ly)<=t.lane+slack;
    }});
  }
  return list;
}
