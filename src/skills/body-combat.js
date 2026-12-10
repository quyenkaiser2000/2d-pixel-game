import {directionFromVector, directions} from '../characters/directions.js';
import {validGroundAim, inSkillArea} from './ground-aim.js';

export const bodySkills = [
  {id:'pha-son-quyen', name:'Phá Sơn Quyền', icon:'pha-son-quyen', aim:'instant', qiCost:0, cooldown:0},
  {id:'tan-bo-chan-quyen', name:'Tấn Bộ Chấn Quyền', icon:'tan-bo-chan-quyen',
    aim:'direction', range:94, halfWidth:12, qiCost:4, cooldown:5},
  {id:'kim-cuong-the', name:'Kim Cương Thể', icon:'kim-cuong-the', aim:'instant', qiCost:3, cooldown:8},
  {id:'tran-nhac', name:'Trấn Nhạc', icon:'tran-nhac',
    aim:'ground', range:75, area:{shape:'circle',radius:43}, qiCost:9, cooldown:12},
  {id:'phi-long-quyen', name:'Phi Long Quyền', icon:'phi-long-quyen', aim:'instant', qiCost:7, cooldown:9},
  {id:'ban-long-vuc', name:'Bàn Long Vực', icon:'ban-long-vuc', aim:'instant', qiCost:12, cooldown:20},
  {id:'thang-long-giang-the', name:'Thăng Long Giáng Thế', icon:'thang-long-giang-the',
    aim:'ground', range:170, area:{shape:'circle',radius:54}, minimumSeals:3, qiCost:15, cooldown:16},
  {id:'long-hoa', name:'Long Hóa', icon:'long-hoa', aim:'instant', qiCost:16, cooldown:45}
];
export const bodyBook = {skillAt:slot => bodySkills[slot-1]};
const [combo, rush, guard, slam, flying, domain, ascent, form] = bodySkills;
const comboSteps = [
  {strike:.10, next:.22, end:.36, multiplier:.75, reach:26},
  {strike:.11, next:.24, end:.39, multiplier:1, reach:28},
  {strike:.17, next:.36, end:.47, multiplier:1.45, reach:34}
];
const flightTurnStart=.70, flightTurnEnd=1.10, flightFinish=1.92;
export const bodyTiming = Object.freeze({guard:.45, rushWindup:.12, slamImpact:.48, slamEnd:.72,
  flyingRelease:.36, domainRelease:.36, domainRecover:.62, domainEnd:.84,
  ascentRelease:.29, ascentImpact:1.31, formRelease:.25
});
export const longDomainArea=Object.freeze({shape:'circle',radius:130});
export function ascentArea(seals) {
  return {shape:'circle',radius:54+Math.max(0,seals-3)*15};
}

export function travelOnGround(world, from, to) {
  const steps = Math.max(1, Math.ceil(Math.hypot(to.x-from.x,to.y-from.y)/2));
  let result = from;
  for (let i=1;i<=steps;i++) {
    const x=from.x+(to.x-from.x)*i/steps, y=from.y+(to.y-from.y)*i/steps;
    if (!world.canWalk(x,y)) break;
    result = {x,y};
  }
  return result;
}

export function bodyAim(skill, hero, point, world) {
  if (!point) return undefined;
  const dx=point.x-hero.x, dy=point.y-hero.y, length=Math.hypot(dx,dy);
  if (skill === rush) {
    if (length < 2) return undefined;
    const axis={x:dx/length,y:dy/length};
    const origin={x:hero.x,y:hero.y};
    const end=travelOnGround(world,origin,{x:hero.x+axis.x*skill.range,y:hero.y+axis.y*skill.range});
    return {axis,end,valid:Math.hypot(end.x-origin.x,end.y-origin.y)>3};
  }
  if (!validGroundAim(skill,hero,point,world)) return {end:point,valid:false};
  if (skill===ascent) return {end:point,valid:true};
  if (skill!==slam) return {end:point,valid:false};
  const end=travelOnGround(world,hero,point);
  return {end:point,valid:world.canWalk(point.x,point.y) && Math.hypot(end.x-point.x,end.y-point.y)<.001};
}

function contactAlong(targets, from, axis, max, halfWidth, min=0) {
  let first, firstDistance=Infinity;
  for (const target of targets) {
    const dx=target.x-from.x, dy=target.y-from.y, radius=target.radius ?? 9;
    const along=dx*axis.x+dy*axis.y;
    const contact=Math.max(0,along-radius);
    if (along < 0 || along+radius < min || contact > max || contact >= firstDistance ||
        Math.abs(dx*axis.y-dy*axis.x) > halfWidth+radius) continue;
    first=target;
    firstDistance=contact;
  }
  return first && {target:first,distance:firstDistance};
}

export function createBodyCombat(hero, world, targets, {onImpact=()=>{}, notice=()=>{}, playCue=()=>{},strikeCast=(_cast,hit)=>hit()}={}) {
  let action, empowered=false, seals=0, formTime=0, recall=0;
  const hits=[], flights=[], fields=[];
  const scaled=damage => damage*(formTime>0 ? 1.28 : 1);
  const gain=()=>{ seals=Math.min(5,seals+(formTime>0 ? 2 : 1)); };
  const origin=()=>({x:hero.x,y:hero.y});

  function cast(skill, point) {
    if (action) {
      if (skill !== combo || action.skill !== combo || action.step+action.queued>=2) return false;
      action.queued++;
      return true;
    }
    if (recall>0 || seals<(skill.minimumSeals ?? 0)) return false;
    const aim=skill.aim==='instant' ? undefined : bodyAim(skill,hero,point,world);
    if (skill.aim!=='instant' && !aim?.valid) return false;
    const from=origin();
    const axis=aim?.axis ?? directions[hero.direction] ?? directions[2];
    if (aim) hero.direction=directionFromVector(aim.end.x-from.x,aim.end.y-from.y) || hero.direction;
    action={skill,age:0,from,axis:aim?.axis ?? directions[hero.direction] ?? axis,end:aim?.end,direction:hero.direction};
    if (skill===ascent) {
      action.seals=seals;
      seals=0;
    }
    if (skill===combo) Object.assign(action,{step:0,queued:0});
    return true;
  }

  function power() {
    const charged=empowered;
    empowered=false;
    return charged;
  }

  function impact(point,kind,force,charged=false,extras={}) {
    hits.push({x:point.x,y:point.y,kind,age:0,charged,seals,...extras});
    if (force) onImpact(force);
    playCue(kind);
  }

  function strike(target,multiplier,axis,control,opening=true,cast=action) {
    strikeCast(cast,()=>{
      if (target.hitDirect) target.hitDirect(scaled(multiplier),opening,axis,control);
      else target.hit(scaled(multiplier),axis,control);
    });
  }

  function advanceCombo(previous) {
    const {age,step,axis}=action;
    const phase=comboSteps[step];
    if (previous < phase.strike && age >= phase.strike) {
      const contact=contactAlong(targets(),hero,axis,phase.reach,10);
      const charged=contact ? power() : false;
      if (contact) {
        const target=contact.target;
        strike(target,phase.multiplier*(charged?1.35:1),axis,step===2?{push:12}:undefined);
      }
      const point=contact?.target ?? {x:hero.x+axis.x*phase.reach,y:hero.y+axis.y*phase.reach};
      impact(point,step===2||formTime>0?'dragon-palm':step===1?'elbow':'fist',contact?(step===2?4:2):0,
        charged||formTime>0,{axis,from:origin()});
      if (step===2) gain();
    }
    if (action.queued && age>=phase.next) {
      action={...action,age:0,step:step+1,queued:action.queued-1};
      return;
    }
    if (age>=phase.end) action=undefined;
  }

  function advanceRush() {
    if (action.struck === undefined && action.age >= bodyTiming.rushWindup) {
      const {from,end,axis}=action;
      const max=Math.hypot(end.x-from.x,end.y-from.y);
      const distance=Math.min(max,(action.age-bodyTiming.rushWindup)*290);
      const current=Math.hypot(hero.x-from.x,hero.y-from.y);
      const reach=travelOnGround(world,hero,{x:from.x+axis.x*distance,y:from.y+axis.y*distance});
      const actual=Math.hypot(reach.x-from.x,reach.y-from.y);
      const contact=contactAlong(targets(),from,axis,actual,rush.halfWidth,current);
      if (contact) {
        const stop=Math.max(current,contact.distance-3);
        Object.assign(hero,travelOnGround(world,hero,{x:from.x+axis.x*stop,y:from.y+axis.y*stop}));
        const pierce=seals>=3;
        strike(contact.target,1.35,axis,{stun:.4});
        let rear;
        if (pierce) {
          const behind=contact.distance+(contact.target.radius ?? 9)*2;
          rear=contactAlong(targets().filter(target=>target.key!==contact.target.key && target!==contact.target &&
            (target.x-contact.target.x)*axis.x+(target.y-contact.target.y)*axis.y>0),from,axis,behind+47,rush.halfWidth,behind);
          if (rear) strike(rear.target,.9,axis,{stun:.4});
        }
        impact(contact.target,'horn',4,pierce,{axis,from:origin(),rear:rear?.target});
        gain();
      } else Object.assign(hero,{x:reach.x,y:reach.y});
      if (contact || actual>=max-.001 || actual<distance-.001) {
        action.struck=action.age;
        if (!contact) impact(hero,'rush-stop',0,false,{axis});
      }
    }
    if (action.struck !== undefined && action.age >= action.struck+.24) action=undefined;
  }

  function advanceSlam(previous) {
    const {age,from,end,axis}=action;
    if (previous < bodyTiming.slamImpact) {
      const phase=Math.max(0,Math.min(1,(age-.08)/(bodyTiming.slamImpact-.08)));
      const destination={x:from.x+(end.x-from.x)*phase,y:from.y+(end.y-from.y)*phase};
      const reach=travelOnGround(world,hero,destination);
      Object.assign(hero,{x:reach.x,y:reach.y});
      if (age>=bodyTiming.slamImpact) {
        const charged=power();
        for (const target of targets()) {
          if (!inSkillArea(hero,slam.area,target)) continue;
          const dx=target.x-hero.x, dy=target.y-hero.y, distance=Math.hypot(dx,dy);
          const outward=distance ? {x:dx/distance,y:dy/distance} : axis;
          const control=charged ? distance<=20 ? {launch:.6} : {push:10} : undefined;
          strike(target,charged?2.65:2.05,outward,control);
        }
        impact(hero,'slam',charged?9:6,charged,{axis,radius:slam.area.radius});
      }
    }
    if (age>=bodyTiming.slamEnd) action=undefined;
  }

  function advanceSpecial(previous) {
    const {skill,age,axis,from,end,direction}=action;
    const timing=skill===flying ? [bodyTiming.flyingRelease,.57] : skill===domain ? [bodyTiming.domainRelease,bodyTiming.domainEnd] :
      skill===ascent ? [bodyTiming.ascentImpact,1.52] : [bodyTiming.formRelease,.58];
    if (previous<timing[0] && age>=timing[0]) {
      if (skill===flying) {
        flights.push({from,axis,age:0,x:from.x,y:from.y,trail:[from],out:new Set(),back:new Set()});
        impact(from,'dragon-launch',3,false,{axis});
      } else if (skill===domain) {
        fields.push({x:hero.x,y:hero.y,axis,direction,age:0,affected:new Set()});
        onImpact(8);
        playCue('field-start');
      } else if (skill===ascent) {
        const area=ascentArea(action.seals);
        for (const target of targets()) {
          if (inSkillArea(end,area,target)) strike(target,3.25+(action.seals-3)*.9,axis,{launch:1});
        }
        impact(end,'ascend',12,true,{seals:action.seals,radius:area.radius,axis});
      } else {
        formTime=10;
        for (const target of targets()) {
          const dx=target.x-hero.x,dy=target.y-hero.y,distance=Math.hypot(dx,dy);
          if (distance>36) continue;
          target.hit(0,distance?{x:dx/distance,y:dy/distance}:axis,{push:12});
        }
        impact(hero,'form-start',7,true,{axis,radius:42});
      }
    }
    if (age>=timing[1]) action=undefined;
  }

  function advanceFlights(dt) {
    for (let i=flights.length-1;i>=0;i--) {
      const flight=flights[i], {axis,from}=flight;
      const fromPoint={x:flight.x,y:flight.y};
      flight.age+=dt;
      const age=flight.age;
      const side={x:-axis.y,y:axis.x};
      const end={x:from.x+axis.x*260,y:from.y+axis.y*260};
      const u=Math.min(1,age/flightTurnStart);
      let pass;
      if (age<=flightTurnStart) {
        Object.assign(flight,{x:from.x+axis.x*260*u,y:from.y+axis.y*260*u});
        pass=flight.out;
      } else if (age<=flightTurnEnd) {
        const t=(age-flightTurnStart)/(flightTurnEnd-flightTurnStart)*Math.PI;
        Object.assign(flight,{x:end.x+axis.x*32*Math.sin(t)+side.x*32*(1-Math.cos(t)),
          y:end.y+axis.y*32*Math.sin(t)+side.y*32*(1-Math.cos(t))});
      } else {
        const t=Math.min(1,(age-flightTurnEnd)/(flightFinish-flightTurnEnd)), rx=end.x+side.x*64, ry=end.y+side.y*64;
        Object.assign(flight,{x:rx+(hero.x-rx)*t,y:ry+(hero.y-ry)*t});
        pass=flight.back;
      }
      const length=Math.hypot(flight.x-fromPoint.x,flight.y-fromPoint.y);
      if (length>.01) {
        flight.trail.unshift(fromPoint);
        if (flight.trail.length>48) flight.trail.pop();
      }
      if (pass && length>.01) {
        const heading={x:(flight.x-fromPoint.x)/length,y:(flight.y-fromPoint.y)/length};
        for (const target of targets()) {
          const key=target.key ?? target;
          const dx=target.x-fromPoint.x, dy=target.y-fromPoint.y;
          const along=Math.max(0,Math.min(length,dx*heading.x+dy*heading.y));
          if (pass.has(key) || Math.hypot(dx-heading.x*along,dy-heading.y*along)>13+(target.radius ?? 9)) continue;
          pass.add(key);
          const outbound=pass===flight.out;
          strike(target,outbound?1.85:1.35,heading,undefined,outbound || !flight.out.has(key),flight);
          impact(target,'dragon-hit',3,false,{axis:heading});
        }
      }
      if (age>=flightFinish) {
        flights.splice(i,1);
        recall=.5;
        impact(hero,'dragon-return',0,true,{axis});
      }
    }
  }

  function advanceFields(dt) {
    for (let i=fields.length-1;i>=0;i--) {
      const field=fields[i];
      field.age+=dt;
      if (field.age>=6) {
        fields.splice(i,1);
        continue;
      }
      for (const target of targets()) {
        const key=target.key ?? target;
        if (field.affected.has(key) || !inSkillArea(field,longDomainArea,target)) continue;
        field.affected.add(key);
        const dx=field.x-target.x, dy=field.y-target.y, dist=Math.hypot(dx,dy)||1;
        const push=Math.min(16,dist), axis={x:dx/dist,y:dy/dist};
        target.hit(0,axis,{push,stun:1.5,slow:2});
        impact(target,'field-stun',0,false,{targetKey:target.key});
      }
    }
  }

  function update(dt, active) {
    if (!active) return clear();
    while (dt>0 && (action || flights.length || fields.length)) {
      let step=Math.min(dt,1/30);
      const age=flights[0]?.age;
      if (age!==undefined) {
        for (const boundary of [flightTurnStart,flightTurnEnd,flightFinish]) {
          if (age<boundary) step=Math.min(step,boundary-age);
        }
      }
      advance(step);
      dt-=step;
    }
    if (dt>0) advance(dt);
  }

  function advance(dt) {
    recall=Math.max(0,recall-dt);
    const wasForm=formTime>0;
    formTime=Math.max(0,formTime-dt);
    if (wasForm && !formTime) impact(hero,'form-end',0,false,{radius:34});
    if (flights.length) advanceFlights(dt);
    if (fields.length) advanceFields(dt);
    for (let i=hits.length-1;i>=0;i--) {
      hits[i].age+=dt;
      const hit=hits[i];
      if (hit.kind==='field-stun' && hit.targetKey) {
        const target=targets().find(target=>target.key===hit.targetKey);
        if (target) Object.assign(hit,{x:target.x,y:target.y});
      }
      const life=hit.kind==='field-stun' || hit.kind==='ascend' || hit.kind==='slam' ? 1.5 : .60;
      if (hit.age>=life) hits.splice(i,1);
    }
    if (!action) return;
    const previous=action.age;
    action.age+=dt;
    if (action.skill===combo) advanceCombo(previous);
    else if (action.skill===rush) advanceRush();
    else if (action.skill===slam) advanceSlam(previous);
    else if (action.skill===guard) {
      if (action.age>=bodyTiming.guard) action=undefined;
    } else advanceSpecial(previous);
  }

  function guardDamage(damage) {
    const reduced=formTime>0 && damage>0 ? Math.max(1,Math.ceil(damage*.78)) : damage;
    if (!action || action.skill!==guard || action.blocked || damage<=0) return reduced;
    action.blocked=true;
    empowered=true;
    gain();
    notice('Kim Cương Thể · Sẵn sàng phản công');
    impact(hero,'guard',2.5,true,{axis:action.axis});
    return Math.max(1,Math.ceil(reduced*.35));
  }

  function pose() {
    if (!action) return recall>0 ? {column:13,direction:hero.direction,lift:0} : undefined;
    const {skill,age,direction,step,struck}=action;
    let column;
    if (skill===combo) {
      const phase=comboSteps[step];
      column=age<phase.strike*.68?13:age<phase.end-.06?7+step:0;
    } else if (skill===guard) column=age<.055 || age>.39 ? 13 : 11;
    else if (skill===rush) column=struck!==undefined?10:age<bodyTiming.rushWindup?13:5;
    else if (skill===slam) column=age<.08?13:age<bodyTiming.slamImpact?4:12;
    else if (skill===flying) column=age<bodyTiming.flyingRelease?13:7;
    else if (skill===domain) column=age<.14?13:age<bodyTiming.domainRelease?11:age<bodyTiming.domainRecover?15:11;
    else if (skill===ascent) column=age<bodyTiming.ascentRelease?13:age<.66?14:0;
    else column=age<bodyTiming.formRelease?13:age<.51?16:13;
    const phase=Math.max(0,Math.min(1,(age-.08)/(bodyTiming.slamImpact-.08)));
    const lift=skill===slam ? Math.sin(phase*Math.PI)*23 : 0;
    return {column,direction,lift};
  }

  function clear() {
    action=undefined;
    empowered=false;
    seals=formTime=recall=0;
    hits.length=flights.length=fields.length=0;
  }

  return {cast,update,clear,guardDamage,pose,busy:()=>Boolean(action)||recall>0,
    empowered:()=>empowered,seals:()=>seals,form:()=>formTime,
    visual:()=>({action,empowered,seals,formTime,hits,flights,fields})};
}
