import {directions} from '../characters/directions.js';
import {cultivationTiers} from '../characters/cultivation-tiers.js';

const baseProfile = {
  scale:1, duration:10, interval:1, firstShot:.85,
  range:135, flight:.22, returnTime:.49, damageMultiplier:.9
};
const realmOrder = [...new Set(cultivationTiers.map(tier=>tier.realmId))];
const profiles = realmOrder.map((_,index)=>Object.freeze({...baseProfile,rank:index+1,bladeCount:index+1}));

export function getGuardianSwordProfile(rank=1) {
  return profiles[rank-1] ?? profiles[0];
}

export function getGuardianSwordProfileForTier(tier) {
  return getGuardianSwordProfile(realmOrder.indexOf(tier?.realmId)+1);
}

export const guardianSwordSkill = Object.freeze({
  id:'linh-kiem-ho-than', name:'Linh Kiếm Hộ Thân', action:'guardian-sword', kind:'active',
  icon:'linh-kiem-ho-than', qiCost:20, cooldown:16, effect:getGuardianSwordProfile(),
  description:'Triệu hồi linh kiếm từ sau gáy, tỏa kiếm khí quanh người trong 10 giây. Mỗi đại cảnh giới tăng thêm một thanh. Mỗi thanh phóng một lần mỗi giây, bám mục tiêu rồi quay về. ' +
    'Ưu tiên mục tiêu khóa, hoặc tự tìm quái và cọc tập trong tầm 135. Đấu người chơi chỉ khi khóa mục tiêu.',
  damageStages:Object.freeze([
    Object.freeze({name:'Linh kiếm phóng',damageMultiplier:baseProfile.damageMultiplier,
      description:'Mỗi lượt phóng gây sát thương một lần nếu mục tiêu còn hợp lệ khi kiếm chạm.'})
  ])
});

const lerp = (from,to,t) => from+(to-from)*t;
const unit = t => Math.max(0,Math.min(1,t));
const smooth = t => t*t*(3-2*t);
const turnTowards = (from,to,weight) => {
  const difference = to-from;
  return from+Math.atan2(Math.sin(difference),Math.cos(difference))*weight;
};

function ownerHeading(owner) {
  const {x,y} = directions[owner.direction] ?? directions[2];
  return Math.atan2(y,x);
}

function trailingSlot(owner, heading, age, index, count) {
  const forwardX = Math.cos(heading), forwardY = Math.sin(heading);
  // Một kiếm bám qua vai; nhiều kiếm mở thành cung cân xứng ở nửa sau.
  const spread = Math.min(.87,(count-1)*.49);
  const fan = count===1 ? .37 : (2*index/(count-1)-1)*spread;
  const radius = count===1 ? 25 : 39+Math.max(0,count-3)*6;
  const back = Math.cos(fan)*radius;
  const side = Math.sin(fan)*radius+Math.sin(age*3.4+index*.8)*1.7;
  return {
    x:owner.x-forwardX*back-forwardY*side,
    y:owner.y-forwardY*back+forwardX*side,
    z:27+(1-Math.abs(fan))*3+(owner.jumpHeight ?? 0)*.82+Math.sin(age*4.1+index*.9)*2.5,
    angle:-1.12+(forwardX-.35*forwardY)*.17+fan*.19+Math.sin(age*3+index)*.08
  };
}

export function createGuardianSwordCast(owner, profile=getGuardianSwordProfile()) {
  const heading = ownerHeading(owner);
  const blades = Array.from({length:profile.bladeCount},(_,index)=>({
    ...trailingSlot(owner,heading,0,index,profile.bladeCount), index, phase:'hover', trail:[],
    nextShot:profile.firstShot+profile.interval*index/profile.bladeCount
  }));
  return {owner,profile,age:0,heading,blades};
}

function nearestTarget(owner, targets, range) {
  let nearest, bestDistance=range;
  for (const target of targets) {
    const distance = Math.hypot(target.x-owner.x,target.y-owner.y);
    if (distance>range) continue;
    if (target.preferred) return target;
    if (distance<=bestDistance) { nearest=target; bestDistance=distance; }
  }
  return nearest;
}

function position(blade) {
  return {x:blade.x,y:blade.y,z:blade.z};
}

// The key stays fixed for this shot. Spectators follow a live actor without dealing damage.
export function launchGuardianSword(cast, index, goal, follow) {
  const blade = cast.blades[index];
  if (!blade || blade.phase==='out') return false;
  blade.goal = {x:goal.x,y:goal.y,key:goal.key};
  blade.follow = follow;
  blade.from = position(blade);
  blade.phase = 'out';
  blade.elapsed = 0;
  const {interval} = cast.profile;
  const scheduled = cast.age-blade.nextShot;
  // Giữ lệch pha ban đầu, nhưng không bắn dồn nếu một lượt bị lỡ.
  blade.nextShot = scheduled>=0 && scheduled<.10 ? blade.nextShot+interval : cast.age+interval;
  blade.trail.length = 0;
  blade.angle = Math.atan2(goal.y-7-blade.y+blade.z,goal.x-blade.x);
  return true;
}

function moveFlight(blade, goal, t, arc, lift, dt, bend) {
  const {from} = blade;
  const last = position(blade);
  const dx = goal.x-from.x, dy = goal.y-from.y;
  const crest = Math.sin(t*Math.PI);
  const curve = bend===undefined ? arc*crest : arc*crest**.64;
  const axis = bend ?? Math.atan2(dy,dx);
  blade.x = lerp(from.x,goal.x,t)-Math.sin(axis)*curve;
  blade.y = lerp(from.y,goal.y,t)+Math.cos(axis)*curve;
  blade.z = lerp(from.z,goal.z,t)+crest*lift;
  if (dt>0) {
    blade.trail.unshift(last);
    if (blade.trail.length>16) blade.trail.pop();
  }
  const screenDx = blade.x-last.x, screenDy = blade.y-blade.z-last.y+last.z;
  if (Math.hypot(screenDx,screenDy)>.01) {
    blade.angle = turnTowards(blade.angle,Math.atan2(screenDy,screenDx),1-Math.exp(-dt*26));
  }
}

function startReturn(blade, slot) {
  blade.from = position(blade);
  blade.phase = 'return';
  blade.returnHeading = Math.atan2(slot.y-blade.y,slot.x-blade.x);
  blade.elapsed = 0;
  blade.follow = undefined;
}

export function advanceGuardianSword(cast, dt, getTargets, onHit, onLaunch) {
  const {owner,profile,blades} = cast;
  cast.age += dt;
  if (cast.age>=profile.duration || owner.ko || owner.hp<=0) return true;
  cast.heading = turnTowards(cast.heading,ownerHeading(owner),1-Math.exp(-dt*12));

  for (const blade of blades) {
    if (blade.impact) {
      blade.impact.age += dt;
      if (blade.impact.age>.28) blade.impact = undefined;
    }
    const slot = trailingSlot(owner,cast.heading,cast.age,blade.index,blades.length);
    if (blade.phase==='hover') {
      const follow = 1-Math.exp(-dt*13);
      blade.x = lerp(blade.x,slot.x,follow);
      blade.y = lerp(blade.y,slot.y,follow);
      blade.z = lerp(blade.z,slot.z,follow);
      blade.angle = turnTowards(blade.angle,slot.angle,follow);
      if (cast.age<blade.nextShot || cast.age+profile.flight>profile.duration) continue;
      const target = nearestTarget(owner,getTargets(blade),profile.range);
      if (target) {
        launchGuardianSword(cast,blade.index,target);
        onLaunch?.(blade,cast);
      } else blade.nextShot += profile.interval;
      continue;
    }

    blade.elapsed += dt;
    if (blade.phase==='out') {
      const key = blade.goal.key;
      const target = key===undefined ? blade.follow?.() : getTargets(blade).find(candidate => candidate.key===key);
      if (key!==undefined && !target) {
        startReturn(blade,slot);
        continue;
      }
      if (target) {
        blade.goal.x = target.x;
        blade.goal.y = target.y;
      }
      const t = unit(blade.elapsed/profile.flight);
      moveFlight(blade,{...blade.goal,z:7},t*(.7+.3*t),blade.index%2 ? -5 : 5,4,dt);
      if (t<1) continue;
      if (target || !blade.follow) blade.impact = {x:blade.goal.x,y:blade.goal.y,age:0};
      if (target && key!==undefined) onHit?.(target,blade);
      startReturn(blade,slot);
    } else {
      const t = unit(blade.elapsed/profile.returnTime);
      moveFlight(blade,slot,smooth(t),blade.index%2 ? 18 : -18,12,dt,blade.returnHeading);
      blade.angle = turnTowards(blade.angle,slot.angle,smooth(unit((t-.62)/.38)));
      if (t<1) continue;
      blade.phase = 'hover';
      blade.trail.length = 0;
    }
  }
  return false;
}
