import {traceWalk} from './walk-collision.js';

function hitDistance(from,target) {
  return Math.max(0,Math.hypot(target.x-from.x,target.y-from.y)-(target.radius??0));
}

export function chooseAutoTarget(hero,targets,preferred,excluded) {
  let nearest, distance=Infinity;
  for (const target of targets) {
    if (target.ko || target.hp<=0 || target.protected || target.id===excluded) continue;
    if (target.id===preferred) return target;
    const range=hitDistance(hero,target);
    if (range<distance) {
      nearest=target;
      distance=range;
    }
  }
  return nearest;
}

export function createAutoCombat(paint) {
  let current, targetId, unreachable, blockedUntil=0, next=0, approach, moving=false, revision=0;

  function cancelWalk() {
    revision++;
    if (moving) current?.cancelRun?.();
    moving=false;
    approach=undefined;
  }

  function stop({keepTarget = false} = {}) {
    if (!current) return;
    cancelWalk();
    if (!keepTarget) current.clearAutoTarget?.();
    current=targetId=unreachable=undefined;
    paint(false);
  }

  function toggle(session) {
    if (current) { stop(); return false; }
    if (!session?.canAutoCombat?.()) return false;
    current=session;
    next=0;
    paint(true);
    return true;
  }

  function tick(now,session,hero,blocked,cast) {
    if (!current) return;
    if (session!==current || hero?.hp<=0 || !hero || !session.canAutoCombat() || blocked) {
      stop();
      return;
    }
    if (now<next) return;
    next=now+170;
    const target=session.autoTarget(targetId,now<blockedUntil?unreachable:undefined);
    if (!target) {
      cancelWalk();
      session.clearAutoTarget();
      targetId=undefined;
      return;
    }
    if (targetId!==target.id) cancelWalk();
    targetId=target.id;
    const distance=Math.hypot(hero.x-target.x,hero.y-target.y);
    const radius=target.radius??0;
    const reach=46;
    const edge=hitDistance(hero,target);
    const {canWalk}=session.world;
    const wall=edge>0 && traceWalk(canWalk,hero.x,hero.y,
      (target.x-hero.x)*edge/distance,(target.y-hero.y)*edge/distance).blocked;
    if (!wall && cast(target,edge)) {
      cancelWalk();
      return;
    }
    if (edge<=reach && !wall) {
      cancelWalk();
      session.attack();
      return;
    }
    if (approach && now<approach.retryAt && Math.hypot(target.x-approach.x,target.y-approach.y)<38) return;
    if (approach && hero.destination && Math.hypot(target.x-approach.x,target.y-approach.y)<26) return;
    approach={x:target.x,y:target.y,retryAt:now+620};
    const bearing=Math.atan2(hero.y-target.y,hero.x-target.x);
    const approachRadius=radius+reach-12;
    const point=[0,.65,-.65,1.35,-1.35,Math.PI].map(offset=>({
      x:target.x+Math.cos(bearing+offset)*approachRadius,y:target.y+Math.sin(bearing+offset)*approachRadius
    })).find(({x,y})=>canWalk(x,y));
    const token=++revision;
    moving=Boolean(point);
    const reject=()=>{
      if (token!==revision) return;
      moving=false;
      unreachable=target.id;
      blockedUntil=now+1800;
    };
    if (!point) reject();
    else void session.goTo(point.x,point.y,{arrivalRadius:7}).then(found=>{ if (!found) reject(); },reject);
  }

  return {toggle,stop,tick};
}
