import {groundBranches,groundByMount,groundByKind} from './mount-stable.js';
import {craneMountIds,craneSkills,craneGearLevel} from './crane.js';

const slots=['ride','companion'];
const rideOf=player=>player.state?.mt??player.combatRide?.mount;

function available(player) {
  return player.state && !player.mapChanging && !player.health.deadUntil && !player.health.meditator && !player.craneFlight;
}

function rider(player) {
  const mount=rideOf(player);
  if (!mount) return;
  const branch=groundByMount(mount);
  const kind=branch?.kind??'crane';
  const animal=player[kind];
  if (animal && (branch?.mountIds??craneMountIds)[animal.tier-1]===mount &&
      (!player.combatRide || player.combatRide.id===animal.id)) return {kind,animal};
}

export function companion(player) {
  if (!available(player)) return;
  const other=player.otherCompanion;
  if (other?.animal.deployed && other.animal.id!==player[other.kind]?.id && other.animal.tier>=(groundByKind(other.kind)?.companionTier??3)) return other;
  const mount=rideOf(player);
  if (player.crane?.deployed && player.crane.tier>=3 && !craneMountIds.includes(mount)) {
    return {kind:'crane',animal:player.crane};
  }
  for (const {kind,companionTier,mountIds} of groundBranches) {
    const animal=player[kind];
    if (animal?.deployed && animal.tier>=companionTier && !mountIds.includes(mount)) return {kind,animal};
  }
}

export function rememberRide(player,previous,input,until) {
  if (player.state.mt || !input.cm) player.combatRide=undefined;
  else if (previous?.mt && previous.mt===input.cm) {
    const kind=groundByMount(previous.mt)?.kind??'crane';
    if (player[kind]) player.combatRide={mount:previous.mt,id:player[kind].id,until};
  }
  pruneEffects(player);
}

function equipped(player,slot) {
  if (!available(player)) return;
  const pet=slot==='ride'?rider(player):companion(player);
  if (!pet) return;
  const {kind,animal}=pet;
  const branch=groundByKind(kind);
  if (branch && slot==='companion' && !branch.canUseDeployedSkill) return;
  const id=branch?animal.skill:animal.support;
  if (!id || !animal.skills?.includes(id) || id==='dan-phong' && player.caveMotion) return;
  const skill=(branch?.skills??craneSkills).find(move=>move.id===id && animal.tier>=move.tier);
  if (skill) return {kind,animal,branch,skill};
}

export function pruneEffects(player,now=Date.now()) {
  if (!player.mountEffects) return;
  for (const slot of slots) {
    const effect=player.mountEffects[slot];
    if (!effect) continue;
    const pet=equipped(player,slot);
    if (!pet || effect.until<=now || pet.animal.id!==effect.owner || pet.skill.id!==effect.id) {
      delete player.mountEffects[slot];
    }
  }
}

function heal(player,amount) {
  if (player.health.hp>0 && !player.health.deadUntil) player.health.hp=Math.min(player.stats.maxHp,player.health.hp+amount);
}

export function tickKunRecovery(player,now) {
  for (const effect of Object.values(player.mountEffects??{})) {
    if (effect.id!=='thuy-linh') continue;
    while (effect.nextHeal<=Math.min(effect.until,now)) {
      heal(player,Math.ceil(player.stats.maxHp*.01));
      effect.nextHeal+=1000;
    }
  }
}

// Only actual HP removed by a hit can be converted into health.
export function kunHit(player,dealt,now) {
  let slow=0;
  if (!(dealt>0)) return slow;
  for (const effect of Object.values(player.mountEffects??{})) {
    if (now<effect.started || now>=effect.until) continue;
    // One reaction per cast, even for area and multi-hit skills.
    if (effect.path && !effect.reacted && now>=(effect.nextHit??0)) {
      effect.nextHit=now+300;
      effect.hits=(effect.hits??0)+1;
      if (effect.hits===3) {
        effect.reacted=true;
        const offensive=effect.path===1;
        if (effect.kind==='deer') heal(player,Math.ceil(player.stats.maxHp*(offensive ? .02:.04)));
        if (effect.kind==='tiger') effect.boost+=offensive ? .08:.04;
        if (effect.kind==='crane') effect.until+=offensive?1000:600;
        if (effect.kind==='kun') heal(player,Math.min(dealt,player.stats.maxHp*(offensive ? .03:.015)));
      }
    }
    if (effect.id==='hai-trieu') slow=Math.max(slow,effect.until-now);
    if (effect.id==='bac-minh-thon-phe') {
      const restored=Math.min(effect.remainingHeal,dealt*.08);
      effect.remainingHeal-=restored;
      heal(player,restored);
    }
  }
  return slow;
}

export function absorbCraneShield(player,damage,at) {
  let absorbed=Object.values(player.mountEffects??{}).some(effect=>
    effect.id==='con-bang-ngu-hai' && effect.started<=at && at<effect.until)?Math.floor(damage*.25):0;
  const link=player.linkState;
  if (link?.shield>0 && link.shieldUntil>at && player.spiritLink?.enabled && link.owner===player.spiritLink?.id) {
    const blocked=Math.min(damage-absorbed,link.shield);
    absorbed+=blocked; link.shield-=blocked;
  }
  for (const slot of slots) {
    const effect=player.mountEffects?.[slot];
    if (!effect?.shield || at<effect.started || at>=effect.until) continue;
    const amount=Math.min(effect.shield,damage-absorbed);
    absorbed+=amount;
    effect.shield-=amount;
    if (!effect.shield) delete player.mountEffects[slot];
  }
  return absorbed;
}

export function returnMark(player,now) {
  for (const slot of slots) {
    const effect=player.mountEffects?.[slot];
    if (effect?.id==='dan-phong' && effect.until>now && effect.map===player.map) return effect;
  }
}

export function mountBoost(player,kind,now) {
  let multiplier=1;
  for (const slot of slots) {
    const effect=player.mountEffects?.[slot];
    if (effect?.kind===kind && effect.boost && effect.started<=now && now<effect.until) multiplier*=effect.boost;
  }
  return multiplier;
}

function makeEffect(player,{animal,skill,branch,kind},now) {
  const effect={owner:animal.id,id:skill.id,kind,started:now};
  if (branch) {
    const {duration,cooldown}=branch.skillTiming(animal,skill);
    if (skill.id==='huyen-thuy-giap') effect.shield=Math.ceil(player.stats.maxHp*.1);
    if (skill.id==='thuy-linh') effect.nextHeal=now+1000;
    if (skill.id==='bac-minh-thon-phe') effect.remainingHeal=player.stats.maxHp*.1;
    if (skill.id==='con-bang-ngu-hai') heal(player,Math.ceil(player.stats.maxHp*.08));
    return {...effect,boost:skill.boost,until:now+duration,cooldown};
  }
  const plume=craneGearLevel(animal,'vu');
  const extra=animal.highTalent===2?1250:0;
  effect.cooldown=skill.cooldown-(animal.highTalent===1?2500:0);
  if (skill.id==='thanh-phong') {
    effect.boost=1.15;
    effect.until=now+3200+extra+plume*320;
  } else if (skill.id==='vu-ho') {
    effect.shield=Math.ceil(player.stats.maxHp*(.08+(animal.attributes.life??0)*.002+plume*.012));
    effect.until=now+4700+extra;
  } else {
    Object.assign(effect,{map:player.map,x:player.state.x,y:player.state.y,until:now+5500+extra+plume*450});
  }
  return effect;
}

export function createMountCombat() {
  // Lock both the role and the individual across swaps and reconnects.
  const timers=new Map();
  function keys(player,slot,animal) {
    return [player.accountId+':slot:'+slot,player.accountId+':pet:'+animal.id];
  }
  function timer(player,slot,animal) {
    const [role,pet]=keys(player,slot,animal).map(key=>timers.get(key));
    return (role?.readyAt??0)>(pet?.readyAt??0)?role:pet;
  }
  function cast(player,now) {
    let cleanse=false;
    for (const slot of slots) {
      const pet=equipped(player,slot);
      if (!pet || timer(player,slot,pet.animal)?.readyAt>now) continue;
      const threshold=[1,.75,.5,.25][pet.animal.spirit?.threshold??0];
      if (threshold<1 && player.health.hp>player.stats.maxHp*threshold) continue;
      if (pet.skill.id==='con-bang-ngu-hai' && player.health.hp>=player.stats.maxHp*.35) continue;
      const effect=makeEffect(player,pet,now);
      if (pet.animal.spirit?.path) effect.path=pet.animal.spirit.path;
      (player.mountEffects??={})[slot]=effect;
      const rank=pet.animal.spirit?.rank??0;
      const trained=pet.animal.spirit?.ranks?.[pet.skill.id]??0;
      const milestones=Number(trained>=2)+Number(trained>=5)+Number(trained===9);
      effect.until+=trained*60+milestones*120;
      const duration=Math.round(effect.cooldown*(1-rank*.01-trained*.005));
      const entry={accountId:player.accountId,readyAt:now+duration,duration};
      for (const key of keys(player,slot,pet.animal)) timers.set(key,entry);
      if (effect.id==='thanh-phong') cleanse=true;
    }
    return cleanse;
  }
  function snapshot(player,now) {
    const result={};
    for (const slot of slots) {
      const pet=equipped(player,slot);
      if (!pet) continue;
      const active=player.mountEffects?.[slot];
      const cooldown=timer(player,slot,pet.animal);
      const effect=active?.until>now ? {id:active.id,remaining:active.until-now,
        duration:active.until-active.started,shield:active.shield} : undefined;
      const key=pet.kind+'Support';
      result[result[key]?'secondSupport':key]={id:pet.skill.id,remaining:Math.max(0,(cooldown?.readyAt??now)-now),
        duration:cooldown?.duration??0,blocked:player.stunUntil>now || undefined,returning:effect?.id==='dan-phong',effect};
    }
    return result;
  }
  function expire(now) {
    for (const [key,timer] of timers) if (timer.readyAt<=now) timers.delete(key);
  }
  function reset(player) {
    for(const [key,entry] of timers) if(entry.accountId===player.accountId) timers.delete(key);
    player.mountEffects=player.supportPending=player.craneReturnedAt=undefined;
  }
  return {cast,snapshot,expire,reset};
}
