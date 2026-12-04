import {directionFromVector, directions} from '../characters/directions.js';
import {validGroundAim, inSkillArea} from './ground-aim.js';

export const bodySkills = [
  {id:'pha-son-quyen', name:'Phá Sơn Quyền', icon:'pha-son-quyen', aim:'instant', qiCost:0, cooldown:0},
  {id:'tan-bo-chan-quyen', name:'Tấn Bộ Chấn Quyền', icon:'tan-bo-chan-quyen',
    aim:'direction', range:94, halfWidth:12, qiCost:4, cooldown:5},
  {id:'kim-cuong-the', name:'Kim Cương Thể', icon:'kim-cuong-the', aim:'instant', qiCost:3, cooldown:8},
  {id:'tran-nhac', name:'Trấn Nhạc', icon:'tran-nhac',
    aim:'ground', range:75, area:{shape:'circle',radius:43}, qiCost:9, cooldown:12}
];
export const bodyBook = {skillAt:slot => bodySkills[slot-1]};
const [combo, rush, guard, slam] = bodySkills;
const comboSteps = [
  {strike:.10, next:.22, end:.36, multiplier:.75, reach:26},
  {strike:.11, next:.24, end:.39, multiplier:1, reach:28},
  {strike:.17, next:.36, end:.47, multiplier:1.45, reach:34}
];
export const bodyTiming = Object.freeze({guard:.45, rushWindup:.12, slamImpact:.48, slamEnd:.72});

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
  if (skill !== slam || !validGroundAim(skill,hero,point,world)) return {end:point,valid:false};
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

export function createBodyCombat(hero, world, targets, {onImpact=()=>{}, notice=()=>{}}={}) {
  let action, empowered=0;
  const hits=[];
  const origin=()=>({x:hero.x,y:hero.y});

  function cast(skill, point) {
    if (action) {
      if (skill !== combo || action.skill !== combo || action.step+action.queued>=2) return false;
      action.queued++;
      return true;
    }
    const aim=skill.aim==='instant' ? undefined : bodyAim(skill,hero,point,world);
    if (skill.aim!=='instant' && !aim?.valid) return false;
    const from=origin();
    const axis=aim?.axis ?? directions[hero.direction] ?? directions[2];
    if (aim) hero.direction=directionFromVector(aim.end.x-from.x,aim.end.y-from.y) || hero.direction;
    action={skill,age:0,from,axis,end:aim?.end,direction:hero.direction};
    if (skill===combo) Object.assign(action,{step:0,queued:0});
    return true;
  }

  function power() {
    if (empowered<=0) return false;
    empowered=0;
    return true;
  }

  function impact(point, kind, force, charged=false) {
    hits.push({x:point.x,y:point.y,kind,age:0,charged});
    onImpact(force);
  }

  function advanceCombo(previous) {
    const {age,step,axis}=action;
    const phase=comboSteps[step];
    if (previous < phase.strike && age >= phase.strike) {
      const contact=contactAlong(targets(),hero,axis,phase.reach,10);
      if (contact) {
        const charged=power();
        const target=contact.target;
        target.hit(phase.multiplier*(charged?1.35:1),axis,step===2?{push:12}:undefined);
        impact(target,'fist',step===2?4:2,charged);
      }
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
        contact.target.hit(1.35,axis,{stun:.4});
        impact(contact.target,'fist',4);
      } else Object.assign(hero,{x:reach.x,y:reach.y});
      if (contact || actual>=max-.001 || actual<distance-.001) action.struck=action.age;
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
          target.hit(charged?2.65:2.05,outward,control);
        }
        impact(hero,'slam',charged?9:6,charged);
      }
    }
    if (age>=bodyTiming.slamEnd) action=undefined;
  }

  function update(dt, active) {
    if (!active) return clear();
    empowered=Math.max(0,empowered-dt);
    for (let i=hits.length-1;i>=0;i--) {
      hits[i].age+=dt;
      if (hits[i].age>=.52) hits.splice(i,1);
    }
    if (!action) return;
    const previous=action.age;
    action.age+=dt;
    if (action.skill===combo) advanceCombo(previous);
    else if (action.skill===rush) advanceRush();
    else if (action.skill===slam) advanceSlam(previous);
    else if (action.age>=bodyTiming.guard) action=undefined;
  }

  function guardDamage(damage) {
    if (!action || action.skill!==guard || action.blocked || damage<=0) return damage;
    action.blocked=true;
    empowered=6;
    notice('Kim Cương Thể · Sẵn sàng phản công');
    impact(hero,'guard',2.5,true);
    return Math.max(1,Math.ceil(damage*.35));
  }

  function pose() {
    if (!action) return undefined;
    const {skill,age,direction,step,struck}=action;
    const column=skill===combo ? 7+step : skill===guard ? 11 : skill===rush ?
      struck!==undefined?10:age<bodyTiming.rushWindup?11:5 : age<bodyTiming.slamImpact?4:12;
    const phase=Math.max(0,Math.min(1,(age-.08)/(bodyTiming.slamImpact-.08)));
    const lift=skill===slam ? Math.sin(phase*Math.PI)*23 : 0;
    return {column,direction,lift};
  }

  function clear() {
    action=undefined;
    empowered=0;
    hits.length=0;
  }

  return {cast,update,clear,guardDamage,pose,hits,busy:()=>Boolean(action),empowered:()=>empowered>0};
}
