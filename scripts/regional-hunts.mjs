import {pveSwordOffense} from './sword-dao.mjs';
import {allies,recordTeamHit} from './field-party.mjs';
import {recordImpact} from '../src/effects/battle-readout.js';
import {huntStats} from '../src/npcs/hunt-balance.js';
import {pursuitPoint} from '../src/npcs/hunt-tactics.js';
import {artifactStrike} from './artifact-combat.mjs';
import {kunHit} from './mount-combat.mjs';
import {randomUUID} from 'node:crypto';
import {huntCamps,huntAttackContains,huntLeash} from '../src/maps/regional-hunts.js';
import {inStrikeArea} from '../src/net/pvp-rules.js';
import {blastBlocked, strikeBlocked, traceWalk} from '../src/engine/walk-collision.js';
import {calculateHitDamage} from '../src/skills/combat-stats.js';
import {elementHit} from './five-elements.mjs';
import {lootSources} from '../src/characters/loot-catalog.js';
import {mapLandings} from '../src/maps/travel.js';

const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const radiusFor=species=>species.elite?27:species.leader?20:13;
const leash=huntLeash;
// Uy áp: quái lùi ra khỏi vòng trong, rồi đứng nhìn chứ không quay lại chừng nào người còn trong vòng ngoài.
const aweRadius=58, aweWatch=84;
// Người chơi đánh trúng được quái từ ngoài tầm giữ thêm chừng này, và cách quái không quá strikeRange.
const strikeMargin=85, strikeRange=320;
// Quái bí cảnh đang bị thương chỉ bỏ cuộc và hồi máu sau chừng này không còn giao tranh, như Hàn Băng Huyền Thú.
const trialGraceMs=6500;
// Vùng an toàn quanh điểm chuyển bản đồ (máy chủ cho đổi bản đồ trong 64 px): quái vùng không nhắm
// người đứng đây, để vừa tới nơi không bị kéo vào giao tranh và luôn rời bản đồ được.
export const landingSafeRadius=72;
const atLanding=(map,state)=>{
  const point=mapLandings.get(map);
  return point && Math.hypot(state.x-point[0],state.y-point[1])<=landingSafeRadius;
};

export function createHunt(base,home,{index,slot},canWalk,defeated,hitPlayer,awaitingReward,pack,playerMultiplier) {
  const trial=!!base.trial;
  // Boss ngoài đồng: người bị thương nó thì nó nhắm xa và chờ như boss bí cảnh, nhưng tự hồi sinh và không đuổi khách qua đường.
  const field=!!base.field;
  const dragon=base.theme==='storm';
  // Boss có bộ chiêu: mỗi chiêu hồi riêng, giữa hai chiêu có quãng chỉ đánh thường.
  const {rotation}=base;
  const readyAt=rotation?new Map():null;
  const basic=rotation?base.attacks.findIndex(a=>a.basic):-1;
  let skillAt=0, leapFrom;
  const clear=base.swim?.clear??canWalk;
  const patrol=base.swim?.patrol;
  const travel=base.swim?.move??canWalk;
  const leash=base.leash??(base.rank==='boss'?430:base.rank==='mini'?220:huntLeash);
  let kills=0,spawnAt, species=huntStats(base,kills,index);
  const key=species.id+':'+(index+1), radius=dragon?76:base.rank==='boss'?54:radiusFor(species);
  const state={x:home.x,y:home.y,hp:species.hp,phase:'idle',dx:0,dy:1,...(base.rotation && {lift:0})};
  let respawnAt=0, deadline=0, hitAt=0, foughtAt=0, castId=0, sequence=0, generation=0, downAt=0, retreatAt=0;
  let attack, impact, zones, attackIndex, enraged=false, tideUntil=0;
  // Freeze all marks at cast time. Overlapping rays and party marks only hit once.
  const contains=point=>zones
    ? zones.some(zone=>huntAttackContains(attack,zone,zone,point))
    : huntAttackContains(attack,impact,state,point);
  const hazardHits=new Set();
  const contributions=new Map(),teamDamage=new Map();
  const releaseAttack=()=>pack.delete(key);
  const minShare=trial?0:lootSources[species.id].minShare;

  // Người và quái dùng chung một phép xét vật chặn, tới mép người con quái như Auto trên màn hình.
  // Xét tới tâm thì hai bên đứng sát nhau quanh chân cột đèn, gốc cây mà mãi không ai trúng ai.
  const covered=point=>strikeBlocked(clear,point,state,radius);
  let slowUntil=0, slowFraction=0, pace=1;

  function reset(now) {
    slowUntil=0;
    if (!state.hp) {
      species=huntStats(base,++kills,index);
      spawnAt=now;
    }
    releaseAttack();
    contributions.clear();
    teamDamage.clear();
    tideUntil=0;
    retreatAt=0;
    sequence=0;
    enraged=false;
    readyAt?.clear();
    skillAt=0;
    Object.assign(state,home,{...(rotation && {lift:0}),hp:species.hp,phase:'idle',dx:0,dy:1});
    generation++;
  }

  function move(to,speed,dt) {
    const gap=distance(state,to);
    if (gap<1) return;
    const step=Math.min(speed*pace*dt,gap);
    const bearing=Math.atan2(to.y-state.y,to.x-state.x);
    for (const angle of [0,.65,-.65,1.2,-1.2]) {
      const next=traceWalk(travel,state.x,state.y,Math.cos(bearing+angle)*step,Math.sin(bearing+angle)*step);
      if (distance(next,state)<step*.45) continue;
      if (base.id==='phu-anh') {
        const length=distance(next,state);
        state.dx=(next.x-state.x)/length;
        state.dy=(next.y-state.y)/length;
      }
      Object.assign(state,{x:next.x,y:next.y});
      return true;
    }
  }

  // Choáng cắt đòn đang vận và giữ quái đứng yên. Boss không bị choáng.
  function stun(now,duration) {
    if (!state.hp || species.rank==='boss' || dragon) return false;
    releaseAttack();
    attack=undefined;
    zones=undefined;
    deadline=state.phase==='stunned' ? Math.max(deadline,now+duration) : now+duration;
    state.phase='stunned';
    return true;
  }

  // Chậm chân, không kéo dài đòn đánh. Boss không bị chậm.
  function slow(now,duration,fraction) {
    if (!state.hp || species.rank==='boss' || dragon) return false;
    slowUntil=Math.max(slowUntil,now+duration);
    slowFraction=fraction;
    return true;
  }

  // Lấy đà rồi nhảy tới điểm đã báo, đáp xuống đúng lúc ra đòn.
  function leap(now) {
    const air=attack.windup*.45, t=Math.max(0,Math.min(1,1-(deadline-now)/air));
    const far=distance(leapFrom,impact), reach=far ? Math.max(0,far-34)/far*t : 0;
    state.x=leapFrom.x+(impact.x-leapFrom.x)*reach;
    state.y=leapFrom.y+(impact.y-leapFrom.y)*reach;
    state.lift=4*95*t*(1-t);
  }

  const rangeOf=skill=>skill.aim ?? (skill.shape==='circle'?skill.reach*.82:skill.reach-7);

  function tick(players,now,dt) {
    pace=now<slowUntil ? 1-slowFraction : 1;
    if (!state.hp) { if (!trial && now>=respawnAt && !awaitingReward(key)) reset(now); return; }
    if (state.phase==='stunned') {
      if (now<deadline) return;
      state.phase='idle';
    }
    if (state.phase==='windup') {
      if (attack.leap) leap(now);
      if (now<deadline) return;
      for (const player of players) {
        if (contains(player.state) && !covered(player.state)) {
          const power=(attack.power??1)*(dragon?1+.65*(1-state.hp/species.hp):1);
          if(hitPlayer(player,species,power,key,Boolean(attack.aim),castId) && species.theme==='poison')
            state.hp=Math.min(species.hp,state.hp+Math.ceil(species.hp*(attack.basic?.005:.015)));
          hazardHits.add(player.accountId);
        }
      }
      if (attack.charge) {
        const next=traceWalk(travel,state.x,state.y,state.dx*attack.charge,state.dy*attack.charge);
        Object.assign(state,{x:next.x,y:next.y});
      }
      releaseAttack();
      state.phase='recovery';
      deadline=now+attack.recovery;
      return;
    }
    if (state.phase==='recovery') {
      if (now<deadline) {
        if (attack.linger && deadline-now>attack.recovery-attack.linger) {
          for (const player of players) {
            if (hazardHits.has(player.accountId) || !contains(player.state)) continue;
            if (hitPlayer(player,species,.55,key,false,castId)) hazardHits.add(player.accountId);
          }
        }
        return;
      }
      state.phase='idle';
    }
    if (rotation && !enraged && state.hp<=species.hp/2) {
      enraged=true;
      skillAt=now;
      sequence=0;
    }
    let slotIndex=sequence;
    attackIndex=sequence%species.attacks.length;
    if(rotation){
      // Re-evaluate while pursuing. Take the next ready skill that already reaches someone, or walk in for the first one.
      attackIndex=basic;
      if(now>=skillAt){
        const order=enraged?rotation.rage:rotation.calm;
        const near=Math.min(...players.map(p=>distance(p.state,state)));
        const ready=order.map((_,offset)=>sequence+offset).filter(slot=>(readyAt.get(order[slot%order.length])??0)<=now);
        const pick=ready.find(slot=>rangeOf(species.attacks[order[slot%order.length]])>=near) ?? ready[0];
        if(pick!==undefined){
          attackIndex=order[pick%order.length];
          slotIndex=pick;
        }
      }
    }
    const nextAttack=species.attacks[attackIndex];
    // Quái bí cảnh bị thương nhắm được mọi người đủ gần để đánh nó, không đứng yên chịu đòn.
    const wounded=(trial || field) && state.hp<species.hp;
    const reach=wounded ? leash+strikeMargin : leash;
    const aggro=wounded ? Math.max(strikeRange,reach) : base.passive && state.hp===species.hp ? 0 : base.aggro ?? (species.elite || state.hp<species.hp ? leash : Math.max(85,(nextAttack.aim??nextAttack.reach)+10));
    // Uy áp chỉ đẩy lùi quái thường chưa tham chiến, không vô hiệu hóa tinh anh.
    const suppressed=p=>!trial && p.realmId==='truc-co' && !species.elite && !species.mutant && state.hp===species.hp;
    const target=players.filter(player=>!suppressed(player) && distance(player.state,home)<=reach && distance(player.state,state)<=aggro && !covered(player.state))
      .sort((a,b)=>distance(a.state,state)-distance(b.state,state))[0]?.state;
    if (!target) {
      if (wounded && now-foughtAt<trialGraceMs) { state.phase='idle'; return; }
      const source=players.filter(p=>suppressed(p) && distance(p.state,state)<aweWatch)
        .sort((a,b)=>distance(a.state,state)-distance(b.state,state))[0]?.state;
      if (source) {
        const dx=state.x-source.x,dy=state.y-source.y;
        if (distance(source,state)<aweRadius && distance(state,home)<leash-8) {
          state.phase='chase';
          move({x:state.x+(dx||1),y:state.y+dy},48,dt);
          return;
        }
        // Về ổ mà phải đi ngược vào người thì thôi, không thì cứ lùi ra lại chạy vào mãi.
        if (dx*(home.x-state.x)+dy*(home.y-state.y)<0) {
          state.phase='idle';
          retreatAt=0;
          const gap=Math.hypot(dx,dy);
          state.dx=-dx/gap;
          state.dy=-dy/gap;
          return;
        }
      }
      state.phase='idle';
      if(patrol && state.hp===species.hp){
        const wave=Math.sin(now/1450+index);
        const to={x:home.x+(patrol.x-home.x)*wave,y:home.y+(patrol.y-home.y)*wave};
        if(move(to,14,dt)){
          state.dx=(patrol.x-home.x)*Math.sign(Math.cos(now/1450+index))/15;
          state.dy=(patrol.y-home.y)*Math.sign(Math.cos(now/1450+index))/15;
        }
        return;
      }
      if (distance(state,home)>2) {
        state.phase='chase';
        retreatAt ||= now;
        if (now-retreatAt>4500) reset();
        else move(home,83,dt);
      } else if (state.hp<species.hp) reset();
      return;
    }
    retreatAt=0;
    foughtAt=now;
    const gap=distance(state,target);
    const range=rangeOf(nextAttack);
    if (gap>range && !patrol) {
      state.phase='chase';
      if(rotation){
        state.dx=(target.x-state.x)/gap;
        state.dy=(target.y-state.y)/gap;
      }
      move(pursuitPoint(state,target,slot,range,travel),rotation?rotation.speed*(enraged?1.2:1):species.mutant?82:species.elite?74:61,dt*(now<tideUntil ? .8 : 1));
      return;
    }
    if (gap>range) return;
    if (pack.size>=(species.id==='han-nha-thu'?2:1)) return;
    if (gap>1) {
      state.dx=(target.x-state.x)/gap;
      state.dy=(target.y-state.y)/gap;
    }
    attack=nextAttack;
    castId++;
    hazardHits.clear();
    impact=attack.aim?{x:target.x,y:target.y}:{x:state.x,y:state.y};
    zones=undefined;
    if (attack.rays) {
      const angle=Math.atan2(state.dy,state.dx);
      zones=Array.from({length:attack.rays},(_,i)=>{
        const a=angle+2*Math.PI*i/attack.rays;
        return {...impact,dx:Math.cos(a),dy:Math.sin(a)};
      });
    } else if (attack.scatter) {
      // Một điểm dưới chân mục tiêu, các điểm còn lại tản đều quanh đó, chừa khe để né ra.
      const turn=castId*.9;
      zones=[{...impact},...Array.from({length:attack.scatter},(_,i)=>{
        const a=turn+2*Math.PI*i/attack.scatter;
        return {x:impact.x+attack.spread*Math.cos(a),y:impact.y+attack.spread*Math.sin(a)};
      })];
    } else if (attack.party) {
      zones=players.filter(p=>distance(p.state,home)<=reach && distance(p.state,state)<=attack.aim && !covered(p.state))
        .map(({state:{x,y}})=>({x,y}));
    }
    if(rotation){
      if(!attack.basic){
        readyAt.set(attackIndex,now+attack.cooldown);
        skillAt=now+attack.windup+attack.recovery+(enraged?rotation.rageGap:rotation.gap);
        sequence=slotIndex+1;
      }
      if(attack.leap)leapFrom={x:state.x,y:state.y};
    }else sequence++;
    pack.add(key);
    state.phase='windup';
    deadline=now+attack.windup;
  }

  function hit(player,multiplier,now,{direct=true,opening=direct,from=player.state,over,reflected}={}) {
    if (!state.hp || !from || player.accountId==null || player.health.deadUntil ||
        distance(from,home)>leash+strikeMargin || distance(from,state)>strikeRange ||
        // Trong bí cảnh vẫn xét từ người ra chiêu, để không đánh vọng qua cửa phong ấn.
        (over && !trial ? blastBlocked(clear,over,state,radius) : covered(from))) return false;
    const life=generation;
    const apply=(damage,at,critical=false)=>{
      if (generation!==life || !state.hp || damage<=0) return;
      hitAt=foughtAt=at;
      const accountId=Number(player.accountId);
      const dealt=Math.min(state.hp,damage);
      state.hp-=dealt;
      recordImpact(player,at,dealt,critical);
      tideUntil=Math.max(tideUntil,at+kunHit(player,dealt,at));
      if(trial)base.contribute(player,dealt);
      else recordTeamHit(teamDamage,player,dealt);
      if (minShare) contributions.set(accountId,(contributions.get(accountId)??0)+dealt);
      if (!state.hp) {
        releaseAttack();
        state.phase='down';
        if(state.lift)state.lift=0;
        downAt=at;
        respawnAt=at+(base.respawn??(species.elite?75_000:species.leader?45_000:18_000));
        const recipients=minShare ? [...contributions].filter(([,total])=>total>=species.hp*minShare).map(([id])=>id) : [accountId];
        const shared=trial?[]:allies(teamDamage,player,species.hp).map(a=>Number(a.accountId));
        defeated(species,key,player,[...new Set([...recipients,...shared])],at);
      }
    };
    if (reflected) { apply(reflected,now); return true; }
    const strike=pveSwordOffense(player,{id:key,x:state.x,y:state.y,hp:state.hp,maxHp:species.hp},multiplier);
    multiplier=strike.multiplier;
    const damage=elementHit(player,apply,pierce=>calculateHitDamage(multiplier*playerMultiplier(player,key),player.stats.attack,species.defense*(1-pierce),{
      attackerRoots:player.spiritRoots,targetHp:state.hp,targetMaxHp:species.hp,direct,opening
    }));
    apply(artifactStrike(player,state,now,damage,species.defense,species.hp),now,strike.critical);
    return true;
  }

  function melee(player,from,axis,technique,now) {
    const near=distance(from,state), edge=near?Math.min(.8,radius/near):0;
    const x=state.x+(from.x-state.x)*edge,y=state.y+(from.y-state.y)*edge;
    return inStrikeArea(from,axis,technique,x,y,5) && hit(player,technique.damageMultiplier,now,{from});
  }

  function pull(point) {
    if (!state.hp) return;
    const stand=(x,y)=>distance(home,{x,y})<=leash && travel(x,y);
    const {x,y}=traceWalk(stand,state.x,state.y,point.x-state.x,point.y-state.y,1);
    Object.assign(state,{x,y});
  }

  return {key,elite:species.elite,home,sight:field?760:430,tick,hit,melee,...(!field && base.rank!=='boss' && {pull}),stun,slow,lureReady:()=>!species.elite && !state.hp && !awaitingReward(key),lure:()=>reset(Date.now()),generation:()=>generation,
    target:()=>state.hp?{x:state.x,y:state.y,radius}:undefined,
    snapshot:now=>({...state,...(base.swim?.waterAt(state.x,state.y)&&{swimming:true}),x:round2(state.x),y:round2(state.y),dx:round3(state.dx),dy:round3(state.dy),mutant:species.mutant||undefined,
      spawnAge:now-spawnAt<500?now-spawnAt:undefined,
      ...((trial || field || species.mutant) && {attackPower:species.attack,defense:species.defense}),id:key,species:species.id,maxHp:species.hp,radius,flash:now-hitAt<140||undefined,attack:attack && (state.phase==='windup' || state.phase==='recovery') ? {
      ...((trial || field) && {duration:state.phase==='windup'?attack.windup:attack.recovery}),
      index:attackIndex,...(zones && {zones}),x:impact.x,y:impact.y,remaining:Math.max(0,deadline-now)
    } : undefined, downAge:state.hp?undefined:now-downAt})};
}

const round2=value=>Number.isFinite(value)?Math.round(value*100)/100:value;
const round3=value=>Number.isFinite(value)?Math.round(value*1000)/1000:value;

export function createRegionalHunts(walkable,{store,notify,hitPlayer,delivered,craneProof,playerMultiplier=()=>1}) {
  const byMap=new Map();
  const pending=new Map();
  // Thưởng của nhiều con quái ghi song song (tối đa maxWrites), mỗi con một lần. Con quái chỉ hồi sinh khi thưởng của nó đã ghi xong.
  const maxWrites=4, writing=new Map();
  let nextWrite=0;
  const defeated=(species,key,killer,recipients,now)=>{
    const crane=craneProof?.(species,killer,now);
    if (store && (recipients.length || crane)) pending.set(key,{source:species.id,mutant:species.mutant,event:'hunt:'+randomUUID(),recipients,now,crane});
    notify(species,key,[Number(killer.accountId)]);
  };
  for (const [map,camps] of huntCamps) {
    const canWalk=walkable.get(map);
    if (!canWalk) continue;
    byMap.set(map,camps.flatMap(species=>{
      // A pack shares attack slots only with neighbours at the same site.
      let index=0;
      return (species.sites ?? [{spawns:species.points}]).flatMap(site=>{
        const pack=new Set();
        return site.spawns.flatMap(([x,y],slot)=>{
          const spawn={index:index++,slot};
          return canWalk(x,y) ?
            [createHunt(species,{x,y},spawn,canWalk,defeated,hitPlayer,key=>pending.has(key),pack,playerMultiplier)]:[];
        });
      });
    }));
  }
  function tick(players,now,dt) {
    const groups=new Map();
    for (const player of players) {
      if (!byMap.has(player.map) || !player.state || player.health.deadUntil || player.accountId==null ||
          player.disconnectUntil || player.state.mt || atLanding(player.map,player.state)) continue;
      if (!groups.has(player.map)) groups.set(player.map,[]);
      groups.get(player.map).push(player);
    }
    for (const [map,hunts] of byMap) {
      const living=groups.get(map)??[];
      for (const hunt of hunts) hunt.tick(living,now,dt);
    }
    void flush(now);
  }
  function flush(now=Date.now()) {
    if (now===Infinity) return drain();
    if (now>=nextWrite) {
      for (const [key,entry] of pending) {
        if (writing.size>=maxWrites) break;
        if (!writing.has(key)) writing.set(key,write(key,entry));
      }
    }
    return writing.size ? Promise.all(writing.values()).then(()=>{}) : undefined;
  }
  async function write(key,entry) {
    const {source,event,recipients,now,crane,mutant}=entry;
    try {
      const results=await store(source,event,recipients,now,crane,mutant);
      if (pending.get(key)===entry) pending.delete(key);
      for (const result of results??[]) delivered?.(result);
      return true;
    } catch (error) {
      nextWrite=Date.now()+1000;
      console.error('Không lưu được thưởng săn quái',error);
      return false;
    } finally { writing.delete(key); }
  }
  // Lúc tắt máy chủ: ghi hết những gì còn chờ, dừng khi gặp lỗi như trước.
  async function drain() {
    while (pending.size || writing.size) {
      for (const [key,entry] of pending) {
        if (writing.size>=maxWrites) break;
        if (!writing.has(key)) writing.set(key,write(key,entry));
      }
      if (!(await Promise.all(writing.values())).every(Boolean)) return;
    }
  }
  const nearby=(map,position)=>(byMap.get(map)??[]).filter(hunt=>position && distance(hunt.home,position)<=hunt.sight);
  return {tick,flush,nearby,lure:(map,position)=>nearby(map,position).find(hunt=>
    hunt.lureReady() && distance(hunt.home,position)<=100),snapshots:(map,position,now)=>nearby(map,position).map(hunt=>hunt.snapshot(now))};
}
