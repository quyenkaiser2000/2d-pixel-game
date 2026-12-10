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

export function createWolfBattle(player, {hurt, defeated, onCombat}) {
  const hero = {x:player.state.x, y:player.state.y, hp:player.health.hp, qi:player.stats.maxQi, direction:player.state.d ?? 2,
    player:{name:player.name, get stats() { return player.stats; }, get spiritRoots() { return player.spiritRoots; }}};
  const fight = {index:-1, queued:[]};
  const dash = {attacks:[]};
  const enemy = createSnowWolf(world, hero, fight, {
    dash, absorbMonsterDamage:damage => body.guardDamage(damage), burst:noop, resetJump:noop, markCombat:onCombat
  }, {scatterPowder:noop}, {showStatus:noop}, null, {matches:true}, undefined, {onHurt:hurt, onDefeat:defeated,onElementHit:(burn,calculate)=>elementHit(player,burn,calculate)});
  let lastStrike = -Infinity, qiDelay = 0, locked = false;
  const cooldowns = new Map();
  const trail = [];
  const targets = select => {
    const target = select();
    return target ? [target] : [];
  };
  const strikeCast=(cast,action)=>duringElementCast(player,cast,clock,action);
  let clock=0;
  const body = createBodyCombat(hero,world,()=>targets(enemy.bodyTarget),{strikeCast});
  const talisman = createTalismanCombat(hero,world,()=>targets(enemy.talismanTarget),
    ()=>locked ? enemy.talismanTarget() : undefined,{reducedEffects,strikeCast});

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
    const {x,y,da,j,f} = player.state;
    if (!Number.isFinite(x) || !Number.isFinite(y) || !world.canWalk(x,y)) return;
    const previousX = hero.x, previousY = hero.y;
    const age = (now - player.stateAt) / 1000;
    Object.assign(hero, {x,y,hp:player.health.hp,jumpHeight:age <= .2 ? j?.[0] ?? 0 : 0});
    Object.assign(fight, {index:f && age < .2 ? f[0] : -1, direction:f?.[1], age:(f?.[2] ?? 0) + age});
    dash.active = Boolean(da && da[1] + age < dashDodgeSeconds);
    const recoveryTime = Math.max(0,dt-qiDelay);
    qiDelay = Math.max(0,qiDelay-dt);
    const {maxQi} = player.stats;
    if (recoveryTime && hero.qi < maxQi) {
      const {qiRecoveryBonus} = spiritRootModifiers(player.spiritRoots);
      hero.qi = Math.min(maxQi,hero.qi + maxQi * .035 * (1+qiRecoveryBonus) * recoveryTime);
    }
    body.update(dt,true);
    talisman.update(dt,true);
    enemy.updateWolf(dt, dash.active, previousX, previousY);
    const target = enemy.flyingSwordTarget();
    if (target) trail.push({x:target.x,y:target.y,at:now});
    while (trail.length > 1 && now-trail[0].at > 3000) trail.shift();
  }

  function targetAt(time) {
    const index = trail.findIndex(point => point.at >= time);
    if (index < 0) return trail.at(-1);
    const next = trail[index], previous = trail[index-1];
    if (!previous) return next;
    const fraction = (time-previous.at)/(next.at-previous.at || 1);
    return {x:previous.x+(next.x-previous.x)*fraction,y:previous.y+(next.y-previous.y)*fraction};
  }

  function strike(index, now) {
    const pose = player.state?.f;
    const technique = techniques[index];
    if (!pose || pose[0] !== index || !technique || player.health.deadUntil ||
        now - player.stateAt > 250 || now - lastStrike < 225 ||
        pose[2] < technique.strike - .08 || pose[2] > technique.strike + .2) return;
    Object.assign(hero, {x:player.state.x,y:player.state.y});
    lastStrike = now;
    return enemy.hitWolf(technique, directions[pose[1]]);
  }

  function snapshot() {
    const {x,y,hp,state,age,dx,dy,range,traveled,brakeX,brakeY,facing,recoil,moving,running,gait,defeatFrame,bodyLift} = enemy.wolf;
    const {outcome,hurt,dodged} = enemy.encounter;
    return {x,y,hp,state,age,dx,dy,range,traveled,brakeX,brakeY,facing,recoil,moving,running,gait,defeatFrame,bodyLift,
      outcome,hurt,dodged,tracking:Boolean(enemy.wolf.target)};
  }

  return {tick,strike,snapshot,cast,targetAt,stun:enemy.stun,target:enemy.flyingSwordTarget, domain:enemy.domainTarget,
    restoreQi:amount=>{hero.qi=Math.min(player.stats.maxQi,hero.qi+amount);}};
}
