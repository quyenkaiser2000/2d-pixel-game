import {convergence,fiveElements,hasAwakenedConvergence} from './five-elements.js';

export function duringElementCast(player,cast,now,action,{accumulates=true}={}) {
  const before=player.elementCast;
  player.elementCast={cast,now,accumulates};
  try { return action(); }
  finally { player.elementCast=before; }
}

export function clearElements(player) {
  player.elementCycle=undefined;
  player.elementCast=undefined;
}

export function elementCount(player) {
  return player.elementCycle?.count || undefined;
}

const tickMs=1000;
const readyAt=player=>player.elementCooldowns?.get(player.accountId) ?? player.elementReadyAt ?? 0;
const remaining=(until,now)=>Math.max(0,(until??0)-now);
const periodic=(now,duration,amount)=>({until:now+duration,next:now+tickMs,amount});

export function elementHit(player,target,calculate) {
  const context=player.elementCast;
  if (!context?.cast || player.accountId==null || player.health.deadUntil || !hasAwakenedConvergence(player.spiritRoots)) {
    return calculate(0);
  }
  const {cast,now,accumulates}=context;
  const pierce=player.elementCycle?.pierceUntil>now?convergence.pierce:0;
  if (!accumulates) return calculate(pierce);
  const cycle=player.elementCycle ??= {count:0,next:0,used:new WeakSet(),burns:[]};
  if (cycle.used.has(cast)) return calculate(pierce);
  // A hit confirmed during cooldown cannot count later in the same cast.
  cycle.used.add(cast);
  if (now<cycle.next || now<readyAt(player) || cycle.burst) return calculate(pierce);
  const id=fiveElements[cycle.count].id;
  if (id==='kim') cycle.pierceUntil=now+convergence.pierceMs;
  const damage=calculate(id==='kim'?convergence.pierce:pierce);
  cycle.next=now+convergence.stepMs;
  cycle.count++;
  if (id==='moc') cycle.heal=periodic(now,convergence.healMs,player.stats.maxHp*convergence.heal);
  if (id==='hoa') {
    const amount=damage*convergence.burn/(convergence.burnMs/tickMs);
    cycle.burns.push({...periodic(now,convergence.burnMs,amount),target});
  }
  if (id==='tho') cycle.shield={until:now+convergence.shieldMs,amount:player.stats.maxHp*convergence.shield};
  if (id==='thuy') {
    cycle.qi={...periodic(now,convergence.qiMs,convergence.qi),at:now,ticks:0};
    const {x,y}=player.state;
    cycle.burst={x,y,at:now,impact:now+convergence.windupMs};
  }
  return damage;
}

export function absorbElementShield(player,damage,now) {
  const shield=player.elementCycle?.shield;
  if (!shield || shield.until<=now || shield.amount<=0) return damage;
  const used=Math.min(shield.amount,damage);
  shield.amount-=used;
  return damage-used;
}

function applyTicks(effect,now,apply) {
  if (!effect) return;
  while (effect.next<=now && effect.next<=effect.until) {
    apply(effect.amount);
    effect.next+=tickMs;
  }
}

export function tickElements(player,now,explode) {
  const cycle=player.elementCycle;
  if (!cycle) return;
  if (player.health.deadUntil || !hasAwakenedConvergence(player.spiritRoots)) {
    clearElements(player);
    return;
  }
  applyTicks(cycle.heal,now,amount=>{
    player.health.hp=Math.min(player.stats.maxHp,player.health.hp+amount);
  });
  cycle.burns=cycle.burns.filter(burn=>{
    applyTicks(burn,now,amount=>burn.target(amount,now));
    return burn.next<=burn.until;
  });
  applyTicks(cycle.qi,now,amount=>{
    player.restoreElementQi?.(amount);
    player.wolfBattle?.restoreQi(amount);
    player.bossSkills?.restoreQi(amount);
    cycle.qi.ticks++;
  });
  if (cycle.burst && now>=cycle.burst.impact) {
    const burst=cycle.burst;
    cycle.burst=undefined;
    cycle.visual=burst;
    cycle.count=0;
    const deadline=now+convergence.cooldownMs;
    if (player.elementCooldowns) player.elementCooldowns.set(player.accountId,deadline);
    else player.elementReadyAt=deadline;
    explode(burst);
  }
}

export function elementSnapshot(player,now,{self=false}={}) {
  const cycle=player.elementCycle;
  const burst=cycle?.burst ?? cycle?.visual;
  const snapshot={
    ng:elementCount(player),
    ngBurst:burst && now-burst.at<convergence.lifeMs ? [burst.x,burst.y,burst.at,now-burst.at] : undefined
  };
  if (!self || !hasAwakenedConvergence(player.spiritRoots)) return snapshot;
  const effects=[
    remaining(cycle?.heal?.until,now),
    cycle?.burns.reduce((ms,burn)=>Math.max(ms,remaining(burn.until,now)),0) ?? 0,
    cycle?.shield?.amount>0 ? remaining(cycle.shield.until,now) : 0,
    remaining(cycle?.pierceUntil,now),
    remaining(cycle?.qi?.until,now)
  ];
  return {...snapshot,ngCooldown:remaining(readyAt(player),now)||undefined,
    ngEffects:effects.some(Boolean)?effects:undefined,
    ngQi:cycle?.qi?[cycle.qi.at,cycle.qi.ticks]:undefined};
}
