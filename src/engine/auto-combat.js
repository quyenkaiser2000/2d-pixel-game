import {strikeBlocked} from './walk-collision.js';

function hitDistance(from,target) {
  return Math.max(0,Math.hypot(target.x-from.x,target.y-from.y)-(target.radius??0));
}

// Chỗ đứng để đánh: trước hết là vòng quen thuộc quanh mục tiêu, gần phía mình nhất trước.
// Quái dưới hồ hay sát vách có thể không còn chỗ nào trên vòng đó, khi ấy dò thêm dọc bờ.
export function strikeSpots(hero,target,reach,canWalk,clear=canWalk) {
  const radius=target.radius??0, bearing=Math.atan2(hero.y-target.y,hero.x-target.x);
  const at=(offset,gap)=>({x:target.x+Math.cos(bearing+offset)*(radius+gap),y:target.y+Math.sin(bearing+offset)*(radius+gap)});
  const open=spot=>canWalk(spot.x,spot.y) && !strikeBlocked(clear,spot,target,radius);
  const ring=[0,.65,-.65,1.35,-1.35,Math.PI].map(offset=>at(offset,reach-12)).filter(open);
  if (ring.length) return ring;
  const shore=[];
  for (const gap of [reach-10,reach-22,reach-34]) for (let i=0;i<24;i++) shore.push(at(i*Math.PI/12,gap));
  return shore.filter(open).sort((a,b)=>Math.hypot(a.x-hero.x,a.y-hero.y)-Math.hypot(b.x-hero.x,b.y-hero.y));
}

// excluded: một id hoặc một nhóm id đang không tới được.
export function chooseAutoTarget(hero,targets,preferred,excluded,policy) {
  const skipped=id=>excluded instanceof Set ? excluded.has(id) : id===excluded;
  let nearest, distance=Infinity;
  for (const target of targets) {
    if (target.ko || target.hp<=0 || target.protected || skipped(target.id)) continue;
    if (policy && (target.playerTarget || Math.hypot(target.x-policy.x,target.y-policy.y)>policy.radius)) continue;
    if (target.id===preferred) return target;
    let range=hitDistance(hero,target);
    if (policy?.priority==='elite' && (target.elite || target.mutant || target.rank>0)) range-=10000;
    if (policy?.priority==='weak') range+=target.hp*1000;
    if (range<distance) {
      nearest=target;
      distance=range;
    }
  }
  return nearest;
}

const unreachableMs=1800, spotTries=4, spotStride=2;

// Auto is switched on and off only by the Auto button. Everything else (a skill, a click,
// manual movement, travel, a dialog, a hidden tab, a map change) only pauses it for a
// while; it resumes by itself as soon as fighting is possible again.
export function createAutoCombat(paint,getPolicy=()=>undefined) {
  let policy,resting=false,restRetry=0;
  function stopRest() {
    if (resting) current?.stopMeditation?.();
    resting=false;
  }
  // Các mục tiêu vừa không tới được, kèm lúc được thử lại.
  const unreachable=new Map();
  let enabled=false, current, targetId, next=0, approach, moving=false, revision=0;
  let ownDestination, holdUntil=0, holdRequest=0, retarget=false;

  function cancelWalk() {
    revision++;
    if (moving) current?.cancelRun?.();
    forgetWalk();
  }

  // Someone else now steers the hero (travel, a click, a quest route): drop the walk without cancelling theirs.
  function forgetWalk() {
    moving=false;
    approach=undefined;
    ownDestination=undefined;
  }

  function toggle(session) {
    if (enabled) {
      stopRest();
      cancelWalk();
      current?.clearAutoTarget?.();
      enabled=false;
      current=targetId=undefined;
      unreachable.clear();
      paint(false);
      return false;
    }
    policy=getPolicy(session);
    if (!session?.canAutoCombat?.() && !policy) return false;
    enabled=true;
    current=session;
    next=holdUntil=holdRequest=0;
    paint(true);
    return true;
  }

  // A manual action takes over for a moment. Auto stays on and picks up again afterwards;
  // with `retarget` it continues on the target the player just locked.
  function interrupt({retarget:follow=false,hold=1200}={}) {
    if (!enabled) return;
    if (moving) cancelWalk();
    // Converted on the next tick, on the same clock the caller passes to tick().
    holdRequest=Math.max(holdRequest,hold);
    if (follow) retarget=true;
  }

  function tick(now,session,hero,paused,cast) {
    if (!enabled) return;
    if (holdRequest) {
      holdUntil=Math.max(holdUntil,now+holdRequest);
      holdRequest=0;
    }
    if (session!==current) {
      // New map or session: keep Auto on and continue there.
      revision++;
      forgetWalk();
      stopRest();
      current=session;
      policy=getPolicy(session);
      targetId=undefined;
      unreachable.clear();
    }
    if (hero?.destination && hero.destination!==ownDestination) {
      if (moving) { revision++; forgetWalk(); }
      return;
    }
    if (!session || !hero || hero.hp<=0 || paused || now<holdUntil || (!policy && !session.canAutoCombat?.())) {
      if (moving) cancelWalk();
      return;
    }
    if (retarget) {
      retarget=false;
      targetId=session.lockedTargetId?.() ?? undefined;
      cancelWalk();
    }
    if (now<next) return;
    next=now+170;
    for (const [id,until] of unreachable) if (now>=until) unreachable.delete(id);
    const target=session.autoTarget(targetId,unreachable.size?new Set(unreachable.keys()):undefined,policy);
    if (policy?.heal) {
      const fraction=hero.hp/hero.player.stats.maxHp;
      if (resting && !hero.meditating) resting=false;
      if ((resting || fraction<policy.heal) && fraction<.9 && (!target || hitDistance(hero,target)>90)) {
        cancelWalk();
        session.clearAutoTarget();
        targetId=undefined;
        if (!resting && now>=restRetry && !session.combatRecovery?.() && !hero.meditating) {
          restRetry=now+1500;
          hero.cultivationIntent=false;
          resting=Boolean(session.toggleMeditation?.());
        }
        return;
      }
      stopRest();
    }
    if (policy && !target && Math.hypot(hero.x-policy.x,hero.y-policy.y)>32) {
      session.clearAutoTarget();
      targetId=undefined;
      if (moving && approach?.camp && (hero.destination || now<approach.retryAt)) return;
      cancelWalk();
      moving=true;
      approach={camp:true,retryAt:now+3000};
      const token=++revision;
      void session.goTo(policy.x,policy.y,{arrivalRadius:18,nearest:true}).then(ok=>{
        if (token===revision && ok) ownDestination=hero.destination;
      },()=>{});
      return;
    }
    if (!target) {
      cancelWalk();
      session.clearAutoTarget();
      targetId=undefined;
      return;
    }
    // Khi yếu máu, không tự kéo thêm quái xa. Vẫn tự vệ trong tầm kiếm.
    if (hero.hp<hero.player?.stats?.maxHp*.25 && target.id!==targetId && hitDistance(hero,target)>46) {
      cancelWalk();
      session.clearAutoTarget();
      targetId=undefined;
      return;
    }
    if (targetId!==target.id) cancelWalk();
    targetId=target.id;
    const radius=target.radius??0;
    const reach=46;
    const edge=hitDistance(hero,target);
    const {canWalk}=session.world;
    const clear=target.crossWater?(x,y)=>canWalk(x,y)||target.crossWater(x,y):canWalk;
    const wall=strikeBlocked(clear,hero,target,radius);
    const crowded=policy && session.nearbyPlayers?.(360);
    if (!wall && !crowded && cast(target,edge)) {
      cancelWalk();
      return;
    }
    if (edge<=reach && !wall) {
      cancelWalk();
      session.attack(policy ? {huntOnly:true} : undefined);
      return;
    }
    if (approach && now<approach.retryAt && Math.hypot(target.x-approach.x,target.y-approach.y)<38) return;
    if (approach && hero.destination && Math.hypot(target.x-approach.x,target.y-approach.y)<26) return;
    approach={x:target.x,y:target.y,retryAt:now+620};
    // Vướng vật chặn thì vòng sang chỗ đánh tới được, không quay lại đúng phía đang vướng.
    const spots=strikeSpots(hero,target,reach,canWalk,clear);
    const token=++revision;
    moving=Boolean(spots.length);
    const reject=()=>{
      if (token!==revision) return;
      moving=false;
      unreachable.set(target.id,now+unreachableMs);
    };
    // Chỗ đầu tiên có thể nằm trên mỏm đất không có lối vào, nên thử thêm vài chỗ khác.
    const walk=index=>{
      if (token!==revision) return;
      const spot=spots[index];
      if (!spot || index>=spotTries*spotStride) return reject();
      void session.goTo(spot.x,spot.y,{arrivalRadius:7}).then(found=>{
        if (!found) walk(index+spotStride);
        else if (token===revision) ownDestination=hero.destination;
      },reject);
    };
    walk(0);
  }

  return {toggle,interrupt,tick,get resting(){return resting;},get active(){ return enabled; }};
}
