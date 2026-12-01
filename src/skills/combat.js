import { clamp } from '../engine/pixels.js';
import { directions } from '../characters/directions.js';
import { strikeTrainingTarget, tickTrainingTargets } from '../npcs/training-target.js';
import { techniques } from './sword-combo.js';
import { spareEffect } from '../effects/pool.js';

export function createCombat({hero, move}, world, input, effects, hud) {
  const {canWalk, emitsDashDust, title, trainingPosts} = world;
  const {direction: directedInput} = input;
  const {beginSwordWind, burst, scatterPowder, impact, afterimages, dashGhosts, reducedEffects} = effects;
  const {status, dashButton} = hud;
  const fight = { index:-1, age:0, queued:[], direction:1, freeze:0, hits:0 };

  const dashDuration=.225, dashCooldown=.58, dashAttackWindow=.115;

  const dash={
    active:false,age:0,cooldown:0,direction:1,requested:0,requestedDirection:0,
    attacks:[],resumeIndex:0,resumeUntil:0,ghostTick:0
  };

  function requestDash() {
    if (dash.active || dash.cooldown>.12) return;
    dash.requested=.55;
    dash.requestedDirection=directedInput() || fight.direction;
    if (fight.index<0 || (fight.age>=techniques[fight.index].release && fight.freeze<=0)) {
      if (!dash.cooldown) startDash();
    }
  }

  function dashDust(x,y,direction,count) {
    if (!emitsDashDust(x,y)) return;
    scatterPowder(x,y,0,-direction,count,30);
  }

  function startDash() {
    dash.active=true;
    dash.age=0;
    dash.cooldown=dashCooldown;
    dash.direction=dash.requestedDirection;
    dash.requested=0;
    dash.resumeIndex=fight.index>=0 && fight.index<techniques.length-1 ? fight.index+1:0;
    dash.resumeUntil=.54;
    dash.attacks.length=0;
    dash.ghostTick=0;
    fight.index=-1;
    fight.freeze=0;
    fight.queued.length=0;
    fight.direction=dash.direction;
    hero.facing=directions[dash.direction].face;
    hero.flip=dash.direction===-1;
    hero.stride=0;
    dashDust(hero.x,hero.y,dash.direction,reducedEffects.matches?2:9);
    status.textContent=`Lướt · ${directions[dash.direction].label}`;
  }

  function finishDash() {
    dash.active=false;
    if (dash.attacks.length) {
      const index=dash.resumeUntil>0?dash.resumeIndex:0;
      beginAttack(index,dash.attacks.shift() || dash.direction);
      fight.queued.push(...dash.attacks);
      dash.attacks.length=0;
      dash.resumeUntil=0;
    } else status.textContent=title;
  }

  function dashProgress(age) {
    const t=clamp(age/dashDuration,0,1);
    return t*t*(3-2*t);
  }

  function updateDash(dt) {
    const wasCooling=dash.cooldown>0;
    dash.cooldown=Math.max(0,dash.cooldown-dt);
    dash.requested=Math.max(0,dash.requested-dt);
    dash.resumeUntil=Math.max(0,dash.resumeUntil-dt);
    for (const ghost of dashGhosts) ghost.age+=dt;
    if (wasCooling) {
      dashButton.style.setProperty('--charge',`${Math.round((1-dash.cooldown/dashCooldown)*100)}%`);
    }
    dashButton.classList.toggle('cooldown',dash.cooldown>0);
    if (!dash.active && dash.requested && !dash.cooldown && fight.freeze<=0
        && (fight.index<0 || fight.age>=techniques[fight.index].release)) startDash();
    if (!dash.active) return false;

    const previous=dash.age;
    dash.age+=dt;
    const axis=directions[dash.direction];
    const length=(axis.x?65:49)*(dashProgress(dash.age)-dashProgress(previous));
    const steps=Math.max(1,Math.ceil(length/2.5));
    let blocked=false;
    for (let step=0;step<steps;step++) {
      const x=hero.x+axis.x*length/steps,y=hero.y+axis.y*length/steps;
      if (!canWalk(x,y)) { blocked=true; break; }
      hero.x=x;
      hero.y=y;
    }
    if (length>0.2 && !blocked && dash.age>=dash.ghostTick) {
      dash.ghostTick+=.028;
      const ghost=spareEffect(dashGhosts);
      ghost.x=hero.x; ghost.y=hero.y; ghost.direction=dash.direction;
      ghost.age=0; ghost.life=.19;
      dashDust(hero.x,hero.y,dash.direction,reducedEffects.matches?1:3);
    }
    if (blocked || dash.age>=dashDuration || (dash.attacks.length && dash.age>=dashAttackWindow)) {
      dashDust(hero.x,hero.y,dash.direction,reducedEffects.matches?2:8);
      finishDash();
    }
    return true;
  }

  function beginAttack(index,direction) {
    fight.direction=direction || directedInput() || fight.direction;
    fight.index = index;
    fight.age = 0;
    hero.stride = 0;
    hero.facing = directions[fight.direction].face;
    hero.flip = fight.direction === -1;
    status.textContent = `${index+1}/${techniques.length} · ${techniques[index].name} · ${directions[fight.direction].label}`;
  }

  function attackInput() {
    if (dash.active) {
      if (dash.attacks.length<techniques.length-dash.resumeIndex) dash.attacks.push(directedInput());
    } else if (fight.index===-1) {
      beginAttack(dash.resumeUntil>0?dash.resumeIndex:0);
      dash.resumeUntil=0;
    } else if (fight.queued.length<techniques.length-1-fight.index) fight.queued.push(directedInput());
  }

  function landStrike(technique) {
    beginSwordWind(technique, fight.direction);
    if (technique.afterimage && !reducedEffects.matches) {
      const image=spareEffect(afterimages);
      image.x=hero.x; image.y=hero.y; image.direction=fight.direction;
      image.age=0; image.life=.26; image.spriteRow=technique.spriteRow;
    }
    const axis=directions[fight.direction];
    burst(hero.x+axis.x*12,hero.y+axis.y*12,0,fight.direction,12,true);
    for (const target of trainingPosts) {
      const dx=target.x-hero.x, dy=target.y-hero.y;
      const forward=dx*axis.x+dy*axis.y;
      const sideways=dx*axis.lx+dy*axis.ly;
      if (forward<3 || forward>technique.reach*(axis.x?1:.8) || Math.abs(sideways)>technique.lane) continue;
      strikeTrainingTarget(target, axis);
      fight.hits++;
      fight.freeze = technique.hit.freeze;
      impact.force += technique.hit.shake;
      scatterPowder(target.x,target.y,6,fight.direction,reducedEffects.matches?4:13,98);
      burst(target.x,target.y,25,fight.direction,technique.hit.particles,false);
    }
  }

  function update(dt) {
    effects.update(dt);
    tickTrainingTargets(trainingPosts, dt);
    if (updateDash(dt)) return;
    if (fight.index < 0) {
      move(dt);
      const direction=directedInput();
      if (direction) {
        fight.direction=direction;
        hero.facing=directions[direction].face;
        hero.flip=direction===-1;
      }
      return;
    }
    if (fight.freeze > 0) { fight.freeze -= dt; return; }
    const technique = techniques[fight.index];
    const previous = fight.age;
    fight.age += dt;
    const start=Math.max(0,(previous-technique.strike)/(technique.release-technique.strike));
    const finish=clamp((fight.age-technique.strike)/(technique.release-technique.strike),0,1);
    const eased=finish>start ? (1-start)**2-(1-finish)**2 : 0;
    const axis=directions[fight.direction];
    const x=hero.x+axis.x*technique.move*eased, y=hero.y+axis.y*technique.move*eased*.8;
    if (canWalk(x,y)) { hero.x=x; hero.y=y; }
    if (previous < technique.strike && fight.age >= technique.strike) landStrike(technique);
    if (dash.requested && !dash.cooldown && fight.age>=technique.release && fight.freeze<=0) {
      startDash();
      return;
    }
    if (fight.queued.length && fight.age>=technique.chain) {
      beginAttack(fight.index+1,fight.queued.shift());
      return;
    }
    if (fight.age<technique.end) return;
    fight.index=-1;
    fight.queued.length=0;
    status.textContent = title;
  }
  return { fight, dash, dashDuration, update, attack: attackInput, requestDash };
}
