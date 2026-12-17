import {huntStats} from './hunt-balance.js';
import {pursuitPoint} from './hunt-tactics.js';
import {traceWalk} from '../engine/walk-collision.js';

const species = {
  'han-nha-thu': {name:'Hàn Nha Thử', maxHp:22, attack:5, defense:1, speed:68, reach:22, windup:.42, recovery:.64, defeatDuration:.44},
  'tuyet-dinh-trung': {name:'Tuyết Đinh Trùng', maxHp:26, attack:4, defense:3, speed:56, reach:20, windup:.48, recovery:.68, defeatDuration:.55},
  'suong-bi-tru': {name:'Sương Bì Trư', maxHp:34, attack:7, defense:4, speed:60, reach:26, windup:.62, recovery:.84, defeatDuration:.64},
  // Quái của phần Rừng Tuyết mở rộng (bản chơi không máy chủ).
  'bach-vi-thu': {name:'Bạch Vĩ Thử', maxHp:30, attack:6, defense:2, speed:74, reach:24, windup:.46, recovery:.62, defeatDuration:.44},
  'bang-tam': {name:'Băng Tàm', maxHp:46, attack:8, defense:5, speed:50, reach:22, windup:.55, recovery:.72, defeatDuration:.55},
  'han-son-tru': {name:'Hàn Sơn Trư Vương', maxHp:165, attack:14, defense:7, speed:58, reach:32, windup:.74, recovery:.96, defeatDuration:.8}
};
const noticeRange = 68;
const leashRange = 114;
const strikeDuration = .16;
const respawnDelay = 18;
const respawnGrace = .88;
const staggerDuration = .19;
const detourAngles = [0, Math.PI / 5, -Math.PI / 5, Math.PI / 2, -Math.PI / 2];

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function setState(mob, state) {
  mob.state = state;
  mob.age = 0;
}

export function createSnowCamps(world, hero, {onDefeat, damageHero} = {}) {
  const {canWalk, chapterCamps = {}} = world;
  const mobs = Object.entries(species).flatMap(([campId, stats]) => {
    const chapter = chapterCamps[campId];
    if (!chapter) return [];
    let index=0;
    return (chapter.sites ?? [chapter]).flatMap(camp=>(camp.spawns??[]).map(([x, y], slot) => {
      const spawnId = String(++index);
      return {
        ...stats,kills:0, campId, id:`${campId}:${spawnId}`, spawnId, camp, home:{x, y}, x, y, hp:stats.maxHp,
        slot, faceX:slot === 1 ? -1 : 1, state:'idle', age:0, hurt:0, moving:false, gait:0, strikeDuration,
        cooldown:0, detourSide:slot === 1 ? -1 : 1
      };
    }));
  }).filter(mob=>canWalk(mob.x,mob.y));
  const active = mob => Boolean(mob && mob.hp > 0);

  function closest(x, y, max = Infinity) {
    let found;
    for (const mob of mobs) {
      if (!active(mob)) continue;
      const gap = Math.hypot(mob.x - x, mob.y - y);
      if (gap > max || (found && gap === max)) continue;
      found = mob;
      max = gap;
    }
    return found;
  }

  function clearPath(x, y, toX, toY) {
    const count = Math.max(1, Math.ceil(Math.hypot(toX - x, toY - y) / 3));
    for (let step = 1; step <= count; step++) {
      const portion = step / count;
      if (!canWalk(x + (toX - x) * portion, y + (toY - y) * portion)) return false;
    }
    return true;
  }

  function faceToward(mob, x) {
    if (Math.abs(x - mob.x) > 1) mob.faceX = Math.sign(x - mob.x);
  }

  function moveToward(mob, goal, step) {
    const gap = distance(mob, goal);
    if (gap <= 0 || step <= 0) return;
    const heading = Math.atan2(goal.y - mob.y, goal.x - mob.x);
    const travel = Math.min(step, gap);
    for (const angle of detourAngles) {
      const direction = heading + angle * mob.detourSide;
      const x = mob.x + Math.cos(direction) * travel;
      const y = mob.y + Math.sin(direction) * travel;
      if (Math.hypot(x - mob.camp.x, y - mob.camp.y) > leashRange ||
          !clearPath(mob.x, mob.y, x, y)) continue;
      if (mobs.some(other => other !== mob && active(other) &&
          Math.hypot(x - other.x, y - other.y) < Math.min(10, distance(mob, other)))) continue;
      faceToward(mob, x);
      mob.x = x;
      mob.y = y;
      mob.gait += travel;
      mob.moving = true;
      return;
    }
  }

  // A vortex may move an idle creature. Keep it inside its patrol area so
  // it can still walk home, even when a wall crosses the field.
  function pull(mob, point) {
    if (!active(mob)) return;
    const inside=(x,y)=>Math.hypot(x-mob.camp.x,y-mob.camp.y)<=leashRange && canWalk(x,y);
    const {x,y}=traceWalk(inside,mob.x,mob.y,point.x-mob.x,point.y-mob.y,1);
    faceToward(mob,x);
    mob.x=x;
    mob.y=y;
    if (mob.state==='idle') setState(mob,'chase');
  }

  function reset(mob) {
    if (!mob.hp) {
      const base=species[mob.campId];
      const next=huntStats({...base,area:'rung-tuyet',hp:base.maxHp},++mob.kills,Number(mob.spawnId)-1);
      Object.assign(mob,{maxHp:next.hp,attack:next.attack,defense:next.defense,mutant:next.mutant,
        name:base.name+(next.mutant?' Biến Dị':''),speed:base.speed*(next.mutant?1.2:1),spawnAge:0});
    }
    mob.x = mob.home.x;
    mob.y = mob.home.y;
    mob.hp = mob.maxHp;
    mob.hurt = 0;
    mob.cooldown = 0;
    mob.gait = 0;
    setState(mob, 'idle');
  }

  function stagger(mob, seconds = staggerDuration) {
    if (!active(mob) || !(seconds > 0)) return;
    mob.hurt = Math.max(mob.hurt, seconds);
    mob.moving = false;
    mob.cooldown = 0;
    setState(mob, 'chase');
  }

  function hit(mob, amount) {
    if (!active(mob) || !Number.isFinite(amount) || amount <= 0) return false;
    mob.hp = Math.max(0, mob.hp - amount);
    if (mob.hp > 0) stagger(mob);
    else {
      mob.hurt = 0;
      mob.moving = false;
      setState(mob, 'down');
      onDefeat?.(mob);
    }
    return true;
  }

  function updateMob(mob, dt) {
    mob.age += dt;
    if (mob.spawnAge<.5) mob.spawnAge+=dt;
    mob.moving = false;
    if (mob.state === 'down') {
      if (mob.age >= mob.defeatDuration) setState(mob, 'respawn');
      return;
    }
    if (mob.state === 'respawn') {
      if (mob.age >= respawnDelay) reset(mob);
      return;
    }

    mob.hurt = Math.max(0, mob.hurt - dt);
    if (mob.hurt > 0) return;

    const nearCamp = hero.hp > 0 && distance(hero, mob.camp) <= leashRange;
    if (!nearCamp && mob.state !== 'idle' && mob.state !== 'return') setState(mob, 'return');
    const gap = distance(hero, mob);
    switch (mob.state) {
      case 'idle':
        if (nearCamp && gap <= noticeRange && mob.age >= respawnGrace) setState(mob, 'chase');
        break;
      case 'chase':
        faceToward(mob, hero.x);
        if (gap <= mob.reach && clearPath(mob.x, mob.y, hero.x, hero.y)) setState(mob, 'windup');
        else moveToward(mob, pursuitPoint(mob,hero,mob.slot,mob.reach,canWalk), mob.speed * dt);
        break;
      case 'windup':
        if (mob.age < mob.windup) break;
        faceToward(mob,hero.x);
        mob.attackX=(hero.x-mob.x)/(gap || 1);
        mob.attackY=(hero.y-mob.y)/(gap || 1);
        setState(mob, 'strike');
        if (gap <= mob.reach + 3 && clearPath(mob.x, mob.y, hero.x, hero.y)) damageHero?.(mob.attack, mob);
        break;
      case 'strike':
        if (mob.age >= strikeDuration) {
          mob.cooldown = mob.recovery + (mob.slot+1) * .08;
          setState(mob, 'recover');
        }
        break;
      case 'recover':
        if (mob.age >= mob.cooldown) setState(mob, 'chase');
        break;
      case 'return':
        if (distance(mob, mob.home) < 1 || (mob.age >= 6 && distance(hero, mob.home) > noticeRange)) reset(mob);
        else moveToward(mob, mob.home, mob.speed * .74 * dt);
        break;
    }
  }

  function update(dt) {
    if (!(dt > 0)) return;
    for (const mob of mobs) updateMob(mob, dt);
  }

  return {mobs, update, hit, pull, closest, active, stagger};
}
