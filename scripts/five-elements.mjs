import {convergence,fiveElements,hasFiveElements} from '../src/skills/five-elements.js';

export function duringElementCast(player,cast,now,action) {
  const before=player.elementCast;
  player.elementCast={cast,now};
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

export function elementHit(player,target,calculate) {
  const context=player.elementCast;
  if (!context?.cast || player.accountId==null || player.health.deadUntil || !hasFiveElements(player.spiritRoots)) {
    return calculate(0);
  }
  const {cast,now}=context;
  const cycle=player.elementCycle ??= {count:0,next:0,used:new WeakSet(),burns:[]};
  if (cycle.used.has(cast)) return calculate(0);
  // The first confirmed hit is the only eligible hit of this cast.
  cycle.used.add(cast);
  if (now<cycle.next || cycle.burst) return calculate(0);
  const id=fiveElements[cycle.count].id;
  const damage=calculate(id==='kim'?convergence.pierce:0);
  cycle.next=now+convergence.stepMs;
  cycle.count++;
  if (id==='moc') cycle.heal={remaining:3,next:now+1000,amount:player.stats.maxHp*convergence.heal/3};
  if (id==='hoa') cycle.burns.push({remaining:3,next:now+1000,amount:damage*convergence.burn/3,target});
  if (id==='tho') cycle.shield={until:now+4000,amount:player.stats.maxHp*convergence.shield};
  if (id==='thuy') {
    const amount=player.stats.maxQi*convergence.qi;
    player.wolfBattle?.restoreQi(amount);
    player.bossSkills?.restoreQi(amount);
    cycle.qiAt=now;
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

export function tickElements(player,now,explode) {
  const cycle=player.elementCycle;
  if (!cycle) return;
  if (player.health.deadUntil || !hasFiveElements(player.spiritRoots)) {
    clearElements(player);
    return;
  }
  const heal=cycle.heal;
  if (heal && now>=heal.next) {
    player.health.hp=Math.min(player.stats.maxHp,player.health.hp+heal.amount);
    heal.next+=1000;
    if (!--heal.remaining) cycle.heal=undefined;
  }
  for (let i=cycle.burns.length-1;i>=0;i--) {
    const burn=cycle.burns[i];
    if (now<burn.next) continue;
    burn.target(burn.amount,now);
    burn.next+=1000;
    if (!--burn.remaining) cycle.burns.splice(i,1);
  }
  if (cycle.burst && now>=cycle.burst.impact) {
    const burst=cycle.burst;
    cycle.burst=undefined;
    cycle.visual=burst;
    cycle.count=0;
    explode(burst);
  }
}

export function elementSnapshot(player,now) {
  const cycle=player.elementCycle;
  const burst=cycle?.burst ?? cycle?.visual;
  return {
    ng:elementCount(player),
    ngBurst:burst && now-burst.at<convergence.lifeMs ? [burst.x,burst.y,burst.at,now-burst.at] : undefined
  };
}
