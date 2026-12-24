import {daoAim} from './dao-combat.js';
import {traceWalk} from '../engine/walk-collision.js';
import {validGroundAim} from './ground-aim.js';
import {flyingSwordEffect} from './flying-sword.js';
import {swordSweepEffect} from './sword-sweep.js';
import {heavenBladeEffect} from './heaven-blade.js';
import {getHeavenSwordProfile} from './heaven-sword.js';
import {phaPhongKiemEffect} from './pha-phong-kiem.js';
import {riftRange,swordArts} from './sword-arts.js';

const profiles={
  'myriad-swords':{kind:'ground',range:swordArts['myriad-swords'].effect.range},
  'star-vortex':{kind:'ground',range:swordArts['star-vortex'].effect.range},
  'rift-slash':{kind:'direction',range:swordArts['rift-slash'].effect.range,chargeTime:swordArts['rift-slash'].effect.chargeTime},
  'sword-lunge':{kind:'direction',range:phaPhongKiemEffect.distance},
  'heaven-blade':{kind:'direction',range:heavenBladeEffect.length},
  'heaven-sword':{kind:'ground',range:getHeavenSwordProfile().range},
  'sword-sweep':{kind:'direction',range:swordSweepEffect.radius},
  'flying-sword':{kind:'target',range:flyingSwordEffect.range}
};

export function swordAimProfile(action) {
  if (Object.hasOwn(profiles,action)) return profiles[action];
  const dao=daoAim(action);
  if (dao && dao.type!=='self') return {kind:dao.type,range:dao.range,lane:dao.lane,radius:dao.radius};
}

const finite = p => Number.isFinite(p?.x) && Number.isFinite(p?.y);
const isPlayer = target => target.playerTarget || target.key.startsWith('p:');
const isPost = target => target.post || target.key.startsWith('post:');

// The network hit point can be on the near edge of a large mob. Display and
// pick its actual silhouette, then check range against that same hit point.
function marker(target) {
  return {key:target.key,x:target.aimX ?? target.x,y:target.aimY ?? target.y,radius:target.radius};
}

function pickDistance(point,target) {
  const {x,y,radius}=marker(target);
  const lift=isPost(target) ? 40 : isPlayer(target) ? 30 : 0;
  const d=Math.hypot(point.x-x,Math.max(0,y-lift-point.y,point.y-y));
  return d<=Math.max(18,radius ?? 0) ? d : Infinity;
}

// Aim does not change Q or retain a live actor. A queued shot carries only
// its chosen axis, fixed map position or actor key until the cast starts.
export function createSwordAim(hero,world,targets,lock,riftAxis) {
  function eligible(target,profile) {
    return finite(target) && typeof target.key==='string' && target.key &&
      !target.ko && !(target.hp<=0) && !target.protected &&
      (!isPost(target) || (world.canLockTraining?.()!==false && world.fog?.isExplored(target.x,target.y)!==false)) &&
      validGroundAim(profile,hero,target,world);
  }

  function clearPath(target) {
    const dx=target.x-hero.x,dy=target.y-hero.y;
    const distance=Math.hypot(dx,dy);
    const fraction=isPost(target) && distance ? Math.max(0,1-(target.radius ?? 0)/distance) : 1;
    return !traceWalk(world.canWalk,hero.x,hero.y,dx*fraction,dy*fraction).blocked;
  }

  function select(profile,point) {
    let nearest=Infinity, selected;
    for (const target of targets()) {
      if (!eligible(target,profile)) continue;
      // A quick tap never starts PvP or chooses a dummy for a ground spell.
      if (!point && (isPlayer(target) || (profile.kind==='ground' && isPost(target)))) continue;
      const score=point ? pickDistance(point,target) : Math.hypot(target.x-hero.x,target.y-hero.y);
      if (!(score<nearest) || !clearPath(target)) continue;
      nearest=score;
      selected=target;
    }
    return selected;
  }

  function previewSwordAim(action,point,charge=0) {
    const profile=swordAimProfile(action);
    if (!profile || !finite(point)) return;
    const {kind,range}=profile;
    const center={x:point.x,y:point.y};
    const aim={action,kind,center,valid:false};
    if (kind==='direction') {
      const dx=center.x-hero.x, dy=center.y-hero.y;
      const length=Math.hypot(dx,dy);
      if (!(length>=1)) return aim;
      const axis={x:dx/length,y:dy/length};
      const rift=action==='rift-slash';
      if (rift) {
        if (!Number.isFinite(charge)) return aim;
        aim.charge=Math.min(1,Math.max(0,charge));
      }
      const reach=rift ? riftRange(aim.charge) : range;
      const x=axis.x*reach, y=axis.y*reach;
      const end=rift || action==='phong-loi-bo-kiem' ? traceWalk(world.canWalk,hero.x,hero.y,x,y,1)
        : action==='sword-lunge' ? traceWalk(world.canWalk,hero.x,hero.y,x,y)
        : {x:hero.x+x,y:hero.y+y};
      return {...aim,axis,end,valid:Math.hypot(end.x-hero.x,end.y-hero.y)>=2};
    }
    if (kind==='ground') aim.valid=validGroundAim(profile,hero,center,world);
    else {
      const target=select(profile,center);
      if (target) return {...aim,target:marker(target),valid:true};
    }
    return aim;
  }

  function quickSwordAim(action,charge=0) {
    const profile=swordAimProfile(action);
    if (action==='rift-slash' && riftAxis) {
      // A stationary hold can still charge along the usual Q / movement axis.
      const axis=riftAxis();
      return previewSwordAim(action,{x:hero.x+axis.x*profile.range,y:hero.y+axis.y*profile.range},charge);
    }
    if (!profile || profile.kind==='direction') return;
    // Passing a movement direction here would clear the idle lock.
    const locked=lock();
    const target=locked ?? select(profile);
    if (!eligible(target,profile)) {
      // Đang khóa một người ở ngoài tầm: báo rõ, không chuyển sang chọn điểm bằng chuột giữa trận.
      return locked && isPlayer(locked) ? {action,kind:profile.kind,center:{x:locked.x,y:locked.y},valid:false,outOfReach:true} : undefined;
    }
    return {action,kind:profile.kind,center:{x:target.x,y:target.y},valid:true,
      locked:Boolean(locked),target:marker(target)};
  }

  // Chỗ đứng của người đang bị khóa, để giữ phím mà không rê chuột thì chiêu vẫn hướng vào họ.
  function lockedPlayerPoint() {
    const locked=lock();
    if (finite(locked) && typeof locked.key==='string' && isPlayer(locked)) return {x:locked.x,y:locked.y};
  }

  function resolve(action,aim) {
    const profile=swordAimProfile(action);
    if (!aim?.valid || aim.action!==action || aim.kind!==profile.kind) return;
    if (profile.kind==='direction') {
      if (!finite(aim.axis)) return;
      const length=Math.hypot(aim.axis.x,aim.axis.y);
      if (length>0) return {x:aim.axis.x/length,y:aim.axis.y/length};
    } else if (profile.kind==='ground' && !aim.target) {
      if (finite(aim.center) && validGroundAim(profile,hero,aim.center,world)) return aim.center;
    } else if (aim.target?.key) {
      const current=targets().find(entry=>entry.key===aim.target.key);
      const target=current ?? (aim.locked ? lock() : undefined);
      if (target?.key===aim.target.key && eligible(target,profile) && (aim.locked || clearPath(target))) return target;
    }
  }
  return {previewSwordAim,quickSwordAim,lockedPlayerPoint,resolve};
}
