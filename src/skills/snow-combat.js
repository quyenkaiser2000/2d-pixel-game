import {clamp, polygon} from '../engine/pixels.js';
import {directions, directionFromVector, directionReach} from '../characters/directions.js';
import {strikeTrainingTarget,tickTrainingTargets} from '../npcs/training-target.js';
import {techniques} from './sword-combo.js';

export function createSnowCombat(ctx, world, character, practice, effects, sprites, input, hud, reducedEffects, renderPixel, {canAct, targetDirection, hitWolf, drawReadySword}) {
  const {status,dashButton}=hud;
  const {hero,move}=character;
  const {canWalk,riverX,surfaceHeightAt}=world;
  const {fight,motes,fxRandom,trainingPosts}=practice;
  const {scatterPowder,afterimages,impact,spareEffect,beginSwordWind,updateSwordWind}=effects;
  const {heroAtlas,heroRows,drawSpriteFrame}=sprites;

  const dashDuration=.225, dashCooldown=.58, dashAttackWindow=.115;
  const dash={
    active:false,age:0,cooldown:0,direction:1,requested:0,requestedDirection:0,
    attacks:[],resumeIndex:0,resumeUntil:0,ghostTick:0
  };
  const dashGhosts=Array.from({length:12},()=>({age:0,life:0}));

  function requestDash() {
    if (!canAct() || dash.active || dash.cooldown>.12) return;
    dash.requested=.55;
    dash.requestedDirection=directedInput() || fight.direction;
    if (fight.index<0 || (fight.age>=techniques[fight.index].release && fight.freeze<=0)) {
      if (!dash.cooldown) startDash();
    }
  }

  function dashDust(x,y,direction,count) {
    if (Math.abs(x-riverX(y))<32) return;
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
    hero.flip=directions[dash.direction].x<0;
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
    } else status.textContent='Bãi luyện kiếm';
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
    const length=(65-16*axis.y*axis.y)*(dashProgress(dash.age)-dashProgress(previous));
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

  function dashPose(direction,t) {
    const axis=directions[direction], tuck=Math.sin(Math.PI*clamp(t,0,1));
    const frame=t<.18?1:t<.82?3:2;
    ctx.save();
    if (axis.x<0) ctx.scale(-1,1);
    if (axis.x) ctx.rotate(.14*tuck);
    else ctx.translate(0,axis.y*3*tuck);
    ctx.scale(1,1-.12*tuck);
    if (axis.y<0) drawReadySword(frame);
    drawSpriteFrame(heroAtlas,frame,heroRows[axis.face],-24,-56,true);
    if (axis.y>=0) drawReadySword(frame);
    ctx.restore();
  }

  function drawDashGhosts() {
    if (reducedEffects.matches || !heroAtlas.ready) return;
    for (const ghost of dashGhosts) {
      if (ghost.age>=ghost.life) continue;
      const alpha=1-ghost.age/ghost.life;
      const axis=directions[ghost.direction];
      ctx.save();
      ctx.translate(renderPixel(ghost.x),renderPixel(ghost.y-surfaceHeightAt(ghost.x,ghost.y)));
      ctx.globalAlpha=alpha*.23;
      dashPose(ghost.direction,.53);
      ctx.transform(axis.x,axis.y,axis.lx,axis.ly,0,0);
      ctx.globalAlpha=alpha*.58;
      polygon(ctx,'#b4e6eb',[[-19,-3],[5,-4],[13,-2],[3,0],[-15,0],[-7,-2]]);
      polygon(ctx,'#eaffef',[[-12,4],[2,3],[7,4],[2,5],[-16,6]]);
      ctx.restore();
    }
  }

  function directedInput() {
    const {x,y}=input.axes();
    return directionFromVector(x,y);
  }

  function beginAttack(index,direction) {
    fight.direction=targetDirection() || direction || directedInput() || fight.direction;
    fight.index = index;
    fight.age = 0;
    hero.stride = 0;
    hero.facing = directions[fight.direction].face;
    hero.flip = directions[fight.direction].x<0;
    status.textContent = `${index+1}/3 · ${techniques[index].name} · ${directions[fight.direction].label}`;
  }

  function attackInput() {
    if (!canAct()) return;
    if (dash.active) {
      if (dash.attacks.length<techniques.length-dash.resumeIndex) dash.attacks.push(directedInput());
    } else if (fight.index===-1) {
      beginAttack(dash.resumeUntil>0?dash.resumeIndex:0);
      dash.resumeUntil=0;
    } else if (fight.queued.length<techniques.length-1-fight.index) fight.queued.push(directedInput());
  }

  function burst(x, y, height, direction, count, ice) {
    let emitted = 0;
    for (const mote of motes) {
      if (emitted >= count) break;
      if (mote.age < mote.life) continue;
      mote.x = x; mote.y = y; mote.z = height;
      const axis=directions[direction], speed=13+fxRandom()*73, sideways=(fxRandom()-.5)*63;
      mote.vx=axis.x*speed+axis.lx*sideways;
      mote.vy=axis.y*speed+axis.ly*sideways;
      mote.vz = 10+fxRandom()*53;
      mote.life = .22+fxRandom()*.20;
      mote.age = 0;
      mote.color = ice ? '#d8f7fb' : fxRandom()<.5 ? '#fff0bb' : '#ffc56f';
      emitted++;
    }
  }

  function landStrike(technique) {
    beginSwordWind(technique);
    if (fight.index===2 && !reducedEffects.matches) {
      const image=spareEffect(afterimages);
      image.x=hero.x; image.y=hero.y; image.direction=fight.direction;
      image.age=0; image.life=.26;
    }
    const axis=directions[fight.direction];
    burst(hero.x+axis.x*12,hero.y+axis.y*12,0,fight.direction,12,true);
    if (hitWolf(technique,axis)) {
      fight.hits++;
      fight.freeze=technique.hit.freeze;
      impact.force+=technique.hit.shake;
    }
    for (const target of trainingPosts) {
      const dx=target.x-hero.x, dy=target.y-hero.y;
      const forward=dx*axis.x+dy*axis.y;
      const sideways=dx*axis.lx+dy*axis.ly;
      if (forward<3 || forward>technique.reach*directionReach(axis) || Math.abs(sideways)>technique.lane) continue;
      strikeTrainingTarget(target,axis);
      target.hitDirection=fight.direction;
      target.hitTechnique=fight.index;
      fight.hits++;
      fight.freeze = technique.hit.freeze;
      impact.force += technique.hit.shake;
      scatterPowder(target.x,target.y,6,fight.direction,reducedEffects.matches?4:13,98);
      burst(target.x,target.y,25,fight.direction,technique.hit.particles,false);
    }
  }

  function updateCombat(dt) {
    updateSwordWind(dt);
    for (const mote of motes) mote.age += dt;
    tickTrainingTargets(trainingPosts,dt);
    if (updateDash(dt)) return;
    if (!canAct()) return;
    if (fight.index < 0) {
      move(dt);
      const direction=targetDirection() || directedInput();
      if (direction) {
        fight.direction=direction;
        hero.facing=directions[direction].face;
        hero.flip=directions[direction].x<0;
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
    const advance=technique.move*eased*directionReach(axis);
    const x=hero.x+axis.x*advance, y=hero.y+axis.y*advance;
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
    status.textContent = 'Bãi luyện kiếm';
  }

  return {dash, dashDuration, dashGhosts, requestDash, attackInput, burst, updateCombat, dashPose, drawDashGhosts};
}
