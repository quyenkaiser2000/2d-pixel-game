import {pveSwordOffense} from './sword-dao.mjs';
import {allies,recordTeamHit} from './field-party.mjs';
import {recordImpact} from '../src/effects/battle-readout.js';
import {calculateHitDamage} from '../src/skills/combat-stats.js';
import {inKingArt} from '../src/npcs/wolf-king.js';
import {wolfRanks} from '../src/npcs/hunt-tactics.js';
import {artifactStrike} from './artifact-combat.mjs';
import {kunHit} from './mount-combat.mjs';
import {duringElementCast,elementHit} from './five-elements.mjs';
import {directions} from '../src/characters/directions.js';
import {spiritRootModifiers} from '../src/characters/spirit-root-passives.js';
import {createMap} from '../src/maps/snow-forest.js';
import {createSnowWolf} from '../src/npcs/snow-wolf.js';
import {dashDodgeSeconds} from '../src/net/pvp-rules.js';
import {bodySkills, createBodyCombat} from '../src/skills/body-combat.js';
import {createTalismanCombat, returnTalisman, talismanSkills} from '../src/skills/talisman.js';
import {techniques} from '../src/skills/sword-combo.js';

const world = createMap();
export const snowCanWalk = world.canWalk;
const noop = () => {};
const reducedEffects = {matches:true};
const bodyById = new Map(bodySkills.map(skill=>[skill.id,skill]));
const talismanById = new Map([...talismanSkills,returnTalisman].map(skill=>[skill.id,skill]));
export const wolfMap = 'rung-tuyet';

export function createSharedWolf({hurt,defeated,onCombat,roar,dodge},canRespawn) {
  let actor, aiTarget, clock=0, respawnAt=0, enemy;
  const hero={x:world.wolfArena.home.x,y:world.wolfArena.home.y,hp:100,direction:2,
    player:{get stats(){return actor.stats;},get spiritRoots(){return actor.spiritRoots;}}};
  const fight = {index:-1,queued:[]};
  const dash = {attacks:[]};
  const trail=[];
  let rank=0, emptyFor=0, visitors=[];
  function dashAge(player) {
    return player.state.da ? player.state.da[1]+(clock-player.stateAt)/1000 : Infinity;
  }
  const contributions=new Map(),teamDamage=new Map();
  function reset() {
    contributions.clear();
    teamDamage.clear();
    emptyFor=0;
    const life=createSnowWolf(world,hero,fight,{
      dash,burst:noop,resetJump:noop,absorbMonsterDamage:damage=>actor?.wolfBattle?.guardDamage(damage)??damage,markCombat:()=>{if (actor) onCombat(actor,clock);}
    },{scatterPowder:noop},{showStatus:noop},null,reducedEffects,undefined,{
      onDodge(){ if (actor) dodge?.(actor,dashAge(actor)); },
      onArea(wolf,skill) {
        for (const player of visitors) {
          const {state,stats}=player;
          if (!world.wolfArena.contains(state.x,state.y) || !inKingArt(wolf,state)) continue;
          const age=dashAge(player);
          if (age<dashDodgeSeconds) { dodge?.(player,age); continue; }
          const raw=calculateHitDamage(skill.power,wolfRanks[rank].attack,stats.defense,{defenderRoots:player.spiritRoots});
          const damage=player.wolfBattle?.guardDamage(raw)??raw;
          if (damage && hurt(player,damage,clock) && wolf.art==='roar' && player.health.hp) roar?.(player,clock);
        }
      },
      rank,onHurt:damage=>actor && hurt(actor,damage,clock),
      onDefeat:()=>{respawnAt=clock+30_000;},
      onSword:(wolf,multiplier,stats)=>pveSwordOffense(actor,
        {id:'wolf',x:wolf.x,y:wolf.y,hp:wolf.hp,maxHp:stats.maxHp},multiplier),
      onStrike:(wolf,raw,stats)=>artifactStrike(actor,wolf,clock,raw,stats.defense,stats.maxHp),
      onElementHit(burn,calculate) {
        const source=actor;
        return elementHit(source,(amount,at)=>{
          if (enemy===life && alive(source)) withActor(source,at,()=>burn(amount));
        },calculate);
      }
    });
    enemy=life;
    trail.length=0;
  }
  reset();

  function withActor(player,now,action) {
    const saved=actor,previous={...hero};
    actor=player;
    clock=now;
    Object.assign(hero,player.state,{hp:player.health.hp,direction:player.state.d??2,
      jumpHeight:now-player.stateAt<=200 ? player.state.j?.[0]??0 : 0});
    const before=enemy.wolf.hp;
    try {
      const result=action();
      const damage=before-enemy.wolf.hp;
      if (damage>0) {
        const key=player.accountId??player;
        recordTeamHit(teamDamage,player,damage);
        contributions.set(key,{player,total:(contributions.get(key)?.total??0)+damage});
        if (!enemy.wolf.hp) {
          const eligible=[...contributions.values()].filter(c=>c.total>=wolfRanks[rank].maxHp*.10);
          const winners=rank===3 ? (eligible.length ? eligible : [...contributions.values()].sort((a,b)=>b.total-a.total).slice(0,1)) : [{player}];
          const awarded=new Map(winners.map(c=>[c.player.accountId??c.player,c.player]));
          for (const ally of allies(teamDamage,player,wolfRanks[rank].maxHp)) awarded.set(ally.accountId,ally);
          defeated(player,now,rank,[...awarded.values()]);
        }
      }
      recordImpact(player,now,damage,enemy.wolf.critical);
      kunHit(player,before-enemy.wolf.hp,now);
      return result;
    }
    finally { actor=saved;Object.assign(hero,previous); }
  }
  const alive=player=>player.state && !player.health.deadUntil && player.health.hp>0 && world.canWalk(player.state.x,player.state.y);
  function tick(players,dt,now) {
    if (!enemy.wolf.hp) {
      if (now>=respawnAt && canRespawn()) {
        rank=(rank+1)%wolfRanks.length;
        reset();
      }
      else {
        // Vẫn tăng tuổi trạng thái 'down' để client chạy hết hoạt ảnh tan biến rồi hiện mộ,
        // thay vì lặp mãi khung đầu (updateWolf tự dừng mọi hành vi khác khi trận đã kết thúc).
        enemy.updateWolf(dt,false,enemy.wolf.x,enemy.wolf.y);
        return;
      }
    }
    clock=now;
    const living=visitors=players.filter(alive);
    // An abandoned advanced encounter must not gate the next new player.
    if (rank && !living.some(p=>world.wolfArena.contains(p.state.x,p.state.y))) {
      emptyFor+=dt;
      if (emptyFor>=60) { rank=0; reset(); }
    } else emptyFor=0;
    const {wolf}=enemy;
    const locked=['art','windup','lunge','biteWindup'].includes(wolf.state);
    aiTarget=locked && living.includes(aiTarget) ? aiTarget : living
      .filter(player=>!player.state.mt && world.wolfArena.contains(player.state.x,player.state.y))
      .sort((a,b)=>Math.hypot(a.state.x-wolf.x,a.state.y-wolf.y)-Math.hypot(b.state.x-wolf.x,b.state.y-wolf.y))[0];
    if (aiTarget) {
      const player=aiTarget, age=(now-player.stateAt)/1000, {da,f}=player.state;
      Object.assign(fight,{index:f && age<.2?f[0]:-1,direction:f?.[1],age:(f?.[2]??0)+age});
      dash.active=Boolean(da && da[1]+age<dashDodgeSeconds);
      withActor(player,now,()=>enemy.updateWolf(dt,dash.active,player.trail.at(-2)?.x??hero.x,player.trail.at(-2)?.y??hero.y));
    } else {
      hero.x=world.spawn[0];hero.y=world.spawn[1];
      dash.active=false;
      enemy.updateWolf(dt,false,hero.x,hero.y);
    }
    if (wolf.hp) trail.push({x:wolf.x,y:wolf.y-4,at:now});
    while(trail.length>1 && now-trail[0].at>3000) trail.shift();
  }
  function targetAt(time) {
    const index = trail.findIndex(point => point.at >= time);
    if (index < 0) return trail.at(-1);
    const next = trail[index], previous = trail[index-1];
    if (!previous) return next;
    const fraction = (time-previous.at)/(next.at-previous.at || 1);
    return {x:previous.x+(next.x-previous.x)*fraction,y:previous.y+(next.y-previous.y)*fraction};
  }
  function targetFor(player,kind) {
    if (!alive(player)) return;
    const life=enemy;
    const target=life[kind]();
    if (!target) return;
    const bind=fn=>(...args)=>enemy===life && alive(player) && withActor(player,Date.now(),()=>fn(...args));
    return {...target,hit:bind(target.hit),hitDirect:bind(target.hitDirect),...(target.bind && {bind:bind(target.bind)})};
  }
  function snapshot(now) {
    const {x,y,hp,state,age,dx,dy,range,traveled,brakeX,brakeY,facing,recoil,moving,running,gait,defeatFrame,bodyLift} = enemy.wolf;
    const {outcome,hurt,dodged}=enemy.encounter;
    const {rank,poise,broken,impact,damage,critical}=enemy.wolf;
    return {art:enemy.wolf.art,chain:enemy.wolf.chain,rank,poise,broken,impact,damage,critical,x,y,hp,state,age,dx,dy,range,traveled,brakeX,brakeY,facing,recoil,moving,running,gait,defeatFrame,bodyLift,
      outcome,hurt,dodged,focus:enemy.wolf.target ? aiTarget?.name : undefined,tracking:Boolean(enemy.wolf.target),...(!hp && {respawnMs:Math.max(0,respawnAt-now)})};
  }
  return {tick,snapshot,forPlayer:player=>createWolfBattle(player,{withActor,targetFor,targetAt,enemy:()=>enemy})};
}

function createWolfBattle(player,{withActor,targetFor,targetAt,enemy}) {
  const hero = {x:player.state.x, y:player.state.y, hp:player.health.hp, qi:player.stats.maxQi, direction:player.state.d ?? 2,
    player:{name:player.name, get stats() { return player.stats; }, get spiritRoots() { return player.spiritRoots; }}};
  let lastStrike=-Infinity,qiDelay=0,locked=false,clock=0;
  const cooldowns=new Map();
  const select=kind=>targetFor(player,kind);
  const targets=kind=>{const target=select(kind);return target?[target]:[];};
  const strikeCast=(cast,action)=>duringElementCast(player,cast,clock,action);
  const body=createBodyCombat(hero,world,()=>targets('bodyTarget'),{strikeCast});
  const talisman=createTalismanCombat(hero,world,()=>targets('talismanTarget'),
    ()=>locked ? select('talismanTarget') : undefined,{reducedEffects,strikeCast});

  function cast({skill:id, x, y, lock}, now) {
    const bodySkill = bodyById.get(id);
    const skill = bodySkill ?? talismanById.get(id);
    const state = player.state;
    if (!skill || !state || player.health.deadUntil || now - player.stateAt > 350 ||
        state.f || state.j || state.da || hero.qi < skill.qiCost || now < (cooldowns.get(id) ?? 0)) return false;
    const point = Number.isFinite(x) && Number.isFinite(y) ? {x,y} : undefined;
    if (skill.aim && skill.aim !== 'instant' && !point) return false;
    Object.assign(hero,{x:state.x,y:state.y,direction:state.d ?? 2});
    locked = lock === true;
    if (!(bodySkill ? body.cast(skill,point) : talisman.cast(skill,point))) return false;
    hero.qi -= skill.qiCost;
    qiDelay = 3;
    cooldowns.set(id,now + skill.cooldown * 1000);
    return true;
  }

  function tick(dt, now) {
    clock=now;
    if (!player.state || player.health.deadUntil || !player.health.hp) return;
    const {x,y}=player.state;
    Object.assign(hero,{x,y,hp:player.health.hp});
    const recoveryTime = Math.max(0,dt-qiDelay);
    qiDelay = Math.max(0,qiDelay-dt);
    const {maxQi} = player.stats;
    if (recoveryTime && hero.qi < maxQi) {
      const {qiRecoveryBonus} = spiritRootModifiers(player.spiritRoots);
      hero.qi = Math.min(maxQi,hero.qi + maxQi * .035 * (1+qiRecoveryBonus) * recoveryTime);
    }
    body.update(dt,true);
    talisman.update(dt,true);
  }

  function strike(index, now) {
    const pose = player.state?.f;
    const technique = techniques[index];
    if (!pose || pose[0] !== index || !technique || player.health.deadUntil ||
        now - player.stateAt > 250 || now - lastStrike < 225 ||
        pose[2] < technique.strike - .08 || pose[2] > technique.strike + .2) return;
    Object.assign(hero, {x:player.state.x,y:player.state.y});
    lastStrike = now;
    return withActor(player,now,()=>enemy().hitWolf(technique,directions[pose[1]]));
  }

  function reflect(amount,now) {
    const life=enemy();
    if (!life.wolf.hp || player.health.deadUntil) return;
    const hp=life.wolf.hp;
    withActor(player,now,()=>{
      life.wolf.critical=false;
      life.damageWolf(amount);
    });
    return hp-life.wolf.hp;
  }

  return {tick,strike,cast,targetAt,reflect,guardDamage:body.guardDamage,stun:duration=>enemy().stun(duration),target:()=>select('flyingSwordTarget'),
    domain:()=>select('domainTarget'),qi:()=>hero.qi,restoreQi:amount=>{hero.qi=Math.min(player.stats.maxQi,hero.qi+amount);}};
}
