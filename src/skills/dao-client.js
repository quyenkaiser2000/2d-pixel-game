import {directionFromVector,directions} from '../characters/directions.js';
import {playCombatCue} from '../effects/combat-sound.js';
import {traceWalk} from '../engine/walk-collision.js';
import {syncDao} from './dao-modifiers.js';
import {daoLevel} from './sword-dao.js';
import {daoSkills} from './dao-catalog.js';
import {swordForm} from './sword-forms.js';
import {recordSwordDash,recordSwordHit} from './sword-practice.js';
import {canCastDao,createDaoState,daoActive,daoAim,daoDefense,daoImpact,daoRangeScale,daoStatus,
  isDaoSkill,releaseDaoGuard,startDaoCast,tickDao} from './dao-combat.js';

const point=({x,y})=>({x,y});
const actorId=key=>typeof key==='string' && key.startsWith('p:') ? key.slice(2) : key;
const guard='ban-thach-kiem-the';
const moves=id=>id==='phong-loi-bo-kiem' || id==='kinh-hong-nhat-thuan';

// Local enemies and training posts use the same timeline as presence. Network
// targets participate in aiming and prediction only, never in local rewards.
export function createDaoClient({hero,world,hud,now,targets,resolvePlayer,resolveAim,aimedTarget,aimedFacing,
    announce,hitSwordTarget,canPracticeOnPosts,canAct,commit,reduceDash}) {
  let state=createDaoState(), authoritative;
  const effects=[];
  const options=()=>{
    const archive=hero.player.skillBook?.sword;
    return {now:now(),dao:archive?.dao,level:daoLevel(hero.player),equipped:id=>archive?.equipped?.(id)};
  };
  const scale=()=>daoRangeScale(options());
  function actors() {
    return targets().filter(t=>!t.ko && !t.protected && !(t.hp<=0)).map(t=>({...t,id:actorId(t.key)}));
  }
  function resolveActor(id) {
    if (id==null) return hero;
    return resolvePlayer(id) ?? targets().find(t=>actorId(t.key)===id);
  }
  function emit(event) {
    if (effects.length>=128) effects.shift();
    effects.push({...event,at:performance.now()});
  }
  function rewards({refundQi,reduceDashMs,rain,critical,reflect},target) {
    if (refundQi>0) hero.qi=Math.min(hero.player.stats.maxQi,hero.qi+refundQi);
    if (reduceDashMs>0) reduceDash(reduceDashMs);
    if (!target || !Number.isFinite(target.x) || !Number.isFinite(target.y)) return;
    const event={origin:point(hero),...point(target),targetId:target.id ?? actorId(target.key)};
    if (rain) emit({...event,action:'dao-rain',scale:scale()});
    if (critical) emit({...event,action:'dao-crit'});
    if (reflect) emit({...event,action:'dao-reflect'});
  }
  function impact(id,cast,target,multiplier,critical) {
    const result=daoImpact(state,{...options(),id,cast,target,multiplier,critical});
    rewards(result,target);
    return result;
  }
  function defend(damage,{attackerId,reflect,...incoming}={}) {
    const result=daoDefense(state,{...options(),...incoming,damage,attackerId,
      hp:hero.hp,maxHp:hero.player.stats.maxHp});
    if (result.cast) recordSwordHit(hero,result.cast.swordId,result.cast,{targetKey:attackerId ?? 'guard'});
    if (result.reflect>0 && reflect) {
      rewards(result,resolveActor(attackerId));
      reflect(result.reflect);
    }
    return result.damage;
  }
  function move(destination,cast) {
    const origin=point(hero);
    if (canAct()) {
      const next=traceWalk(world.canWalk,hero.x,hero.y,destination.x-hero.x,destination.y-hero.y,1);
      hero.x=next.x;
      hero.y=next.y;
      if (Math.hypot(hero.x-origin.x,hero.y-origin.y)>=1) {
        emit({action:'dao-step',skill:cast.swordId,index:cast.index,origin,...point(hero)});
      }
    }
    return point(hero);
  }
  function hit({cast,target,multiplier,critical,push,dx,dy}) {
    if (!cast.rain) emit({action:'dao-hit',skill:cast.swordId,index:cast.index,chain:cast.chain,origin:point(hero),
      ...point(target),targetId:target.id});
    if (target.serverOwned || String(target.key).startsWith('p:') ||
        !(target.post || target.hit || target.hitSkill || target.hitDirect)) return true;
    const axis={x:dx ?? 0,y:dy ?? 0};
    const landed=hitSwordTarget(cast.swordId,cast,target,axis,multiplier,{critical,direct:!cast.rain});
    if (landed && push && !target.boss) target.pull?.({x:target.x+push*dx,y:target.y+push*dy});
    return landed;
  }
  function cast(id,manual) {
    const profile=daoAim(id), opts=options();
    if (!profile || !canCastDao(id,opts)) {
      hud.showStatus('Cần chọn đúng Kiếm Đạo và hoàn thành thử luyện');
      return false;
    }
    const selected=manual && resolveAim(id,manual);
    if (manual && !selected) return false;
    const origin=point(hero), {type,range}=profile;
    const target=selected || (type!=='self' && aimedTarget(range));
    const facing=directions[aimedFacing()];
    let aim=origin;
    if (type==='direction') {
      const dx=selected?.x ?? (target ? target.x-hero.x : facing.x);
      const dy=selected?.y ?? (target ? target.y-hero.y : facing.y);
      const length=Math.hypot(dx,dy) || 1;
      aim={x:hero.x+dx*range/length,y:hero.y+dy*range/length};
      if (moves(id)) aim=point(traceWalk(world.canWalk,hero.x,hero.y,aim.x-hero.x,aim.y-hero.y,1));
    } else if (type==='target' && target) aim=point(target);
    const form=swordForm(hero.player.skillBook.sword,id);
    const targetId=actorId(target?.key);
    const context={...opts,origin,targets:actors,move,hit};
    const entry=startDaoCast(state,{...context,id,aim,targetId,form});
    if (!entry) {
      hud.showStatus('Không có mục tiêu hợp lệ trong tầm');
      return false;
    }
    const event={action:id,origin,...(type==='direction' ? aim : entry.aim),targetId:entry.targetId ?? targetId,form,scale:scale()};
    hero.direction=directionFromVector(event.x-origin.x,event.y-origin.y) || aimedFacing();
    commit(id,daoSkills.find(skill=>skill.id===id).name);
    if (moves(id)) recordSwordDash(hero);
    event.c=announce(event);
    emit(event);
    tickDao(state,context);
    return true;
  }
  function release() {
    if (!releaseDaoGuard(state,now())) return false;
    const event={action:guard,origin:point(hero),...point(hero),phase:'release'};
    announce(event);
    emit(event);
    return true;
  }
  function clear() {
    state=createDaoState();
    authoritative=undefined;
    effects.length=0;
  }
  function update() {
    while (effects.length && performance.now()-effects[0].at>6500) effects.shift();
    if (hero.hp<=0 || hero.bodyStance || hero.talismanStance) {
      if (state.stacks || state.guard || authoritative || daoActive(state,now())) clear();
      return;
    }
    if (!daoActive(state,now())) return;
    tickDao(state,{...options(),origin:point(hero),targets:actors,hit,move});
  }
  function suspend() {
    // A hidden tab must not apply queued movement or all missed hits on resume.
    state.casts.length=0;
    if (hero.hp<=0) clear();
  }
  function sync(event,local) {
    if (event.t==='dao-status') {
      const {at,move,x,y,targetId}=event;
      if (move && Number.isFinite(move.x) && Number.isFinite(move.y) && world.canWalk(move.x,move.y)) {
        Object.assign(hero,point(move));
      }
      const offset=performance.now()-at;
      const marks=(event.marks ?? []).map(m=>({...m,until:m.until+offset}));
      authoritative={...event,until:event.until+offset,marks};
      rewards(event,{x,y,id:targetId});
    } else if (!local && (isDaoSkill(event.action) ||
        ['dao-hit','dao-step','dao-rain','dao-crit','dao-reflect'].includes(event.action))) {
      if (isDaoSkill(event.action)) playCombatCue(event.action,{...(event.origin ?? event),gain:.85});
      emit(event);
    }
  }
  function status() {
    const time=performance.now(), opts=options();
    if (opts.dao!==state.dao) syncDao(state,opts);
    if (authoritative && authoritative.dao===state.dao && (authoritative.tower || !canPracticeOnPosts())) {
      const {until}=authoritative;
      return {...authoritative,marks:authoritative.marks.filter(m=>m.until>time),
        ...(until<=time && {defense:null})};
    }
    const snapshot=daoStatus(state,opts.now), offset=time-opts.now;
    return {...snapshot,until:snapshot.until ? snapshot.until+offset : 0,
      marks:snapshot.marks.map(m=>({...m,until:m.until+offset}))};
  }
  return {effects,status,update,cast,release,clear,suspend,sync,resolveActor,impact,defend,scale};
}
