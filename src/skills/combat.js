import { clamp } from '../engine/pixels.js';
import { directions, directionFromVector, directionReach } from '../characters/directions.js';
import { strikeTrainingTarget, tickTrainingTargets } from '../npcs/training-target.js';
import { calculateCombatPower, dashStaminaCost } from './combat-stats.js';
import { techniques } from './sword-combo.js';
import { createSpiritDefense, spiritAreaCenter } from './spirit-root-combat.js';
import { createSpiritRootEffects } from '../effects/spirit-root-effects.js';
import { spareEffect } from '../effects/pool.js';

const staminaRecoveryDelay = 1;
const staminaPerSecond = 20;
const qiRecoveryDelay = 3;
const qiRecoveryPerSecond = .035;

export function createCombat({hero, move, stopSliding}, world, input, effects, hud, {
  canAct=()=>true,
  targetDirection=()=>0,
  hitEnemy=()=>false,
  hitSpiritSkill=()=>{},
  spiritTarget=()=>undefined,
  healOnline=()=>undefined,
  idleTitle=()=>world.title
}={}) {
  const {canWalk, emitsDashDust=world.leavesFootprint, trainingPosts} = world;
  const {beginSwordWind, burst, scatterPowder, impact, reducedEffects} = effects;
  const {showStatus, showHero, dashButton, dashCountdown, comboCount} = hud;
  const fight = { index:-1, age:0, queued:[], direction:hero.direction, freeze:0, hits:0 };
  const afterimages = Array.from({length:4}, () => ({age:0, life:0}));
  const dashGhosts = Array.from({length:12}, () => ({age:0, life:0}));
  const spiritEffects = createSpiritRootEffects(reducedEffects);
  const spiritDefense = createSpiritDefense(hero, spiritEffects.emit);
  let qiDelay = 0, spiritNotice = 0;

  const dashDuration=.225, dashCooldown=.58, dashAttackWindow=.115;

  const dash={
    active:false,age:0,cooldown:0,direction:1,requested:0,requestedDirection:0,
    attacks:[],resumeIndex:0,resumeUntil:0,ghostTick:0,staminaDelay:0
  };

  function directedInput() {
    const {x,y}=input.axes();
    return directionFromVector(x,y);
  }

  function requestDash() {
    if (!canAct() || hero.stamina < dashStaminaCost || dash.active || dash.cooldown>.12) return;
    dash.requested=.55;
    // Không bấm hướng (vd. đang chạy bằng chuột): lướt theo hướng nhân vật đang đi/đang quay mặt.
    dash.requestedDirection=directedInput() || hero.direction || fight.direction;
    if (fight.index<0 || (fight.age>=techniques[fight.index].release && fight.freeze<=0)) {
      if (!dash.cooldown) startDash();
    }
  }

  function dashDust(x,y,direction,count) {
    if (!emitsDashDust(x,y)) return;
    scatterPowder(x,y,0,-direction,count,30);
  }

  function startDash() {
    dash.requested=0;
    if (!canAct() || hero.stamina < dashStaminaCost) return false;
    hero.stamina-=dashStaminaCost;
    spiritNotice=0;
    dash.staminaDelay=staminaRecoveryDelay;
    stopSliding();
    dash.active=true;
    dash.age=0;
    dash.cooldown=dashCooldown;
    dash.direction=dash.requestedDirection;
    dash.resumeIndex=fight.index>=0 && fight.index<techniques.length-1 ? fight.index+1:0;
    dash.resumeUntil=.54;
    dash.attacks.length=0;
    dash.ghostTick=0;
    fight.index=-1;
    fight.freeze=0;
    fight.queued.length=0;
    fight.direction=dash.direction;
    hero.direction=dash.direction;
    hero.stride=0;
    dashDust(hero.x,hero.y,dash.direction,reducedEffects.matches?2:9);
    showStatus(`Lướt · ${directions[dash.direction].label}`);
    return true;
  }

  function finishDash() {
    dash.active=false;
    if (dash.attacks.length) {
      const index=dash.resumeUntil>0?dash.resumeIndex:0;
      beginAttack(index,dash.attacks.shift() || dash.direction);
      fight.queued.push(...dash.attacks);
      dash.attacks.length=0;
      dash.resumeUntil=0;
    } else showStatus(idleTitle());
  }

  function dashProgress(age) {
    const t=clamp(age/dashDuration,0,1);
    return t*t*(3-2*t);
  }

  function updateDash(dt) {
    dash.cooldown=Math.max(0,dash.cooldown-dt);
    dash.requested=Math.max(0,dash.requested-dt);
    dash.resumeUntil=Math.max(0,dash.resumeUntil-dt);
    for (const ghost of dashGhosts) ghost.age+=dt;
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

  function beginAttack(index,direction) {
    stopSliding();
    spiritNotice=0;
    fight.direction=targetDirection() || direction || directedInput() || hero.direction || fight.direction;
    fight.index = index;
    fight.age = 0;
    hero.stride = 0;
    hero.direction=fight.direction;
    showStatus(`${index+1}/${techniques.length} · ${techniques[index].name} · ${directions[fight.direction].label}`);
  }

  function attackInput() {
    if (!canAct()) return false;
    if (dash.active) {
      if (dash.attacks.length>=techniques.length-dash.resumeIndex) return false;
      dash.attacks.push(directedInput());
    } else if (fight.index===-1) {
      beginAttack(dash.resumeUntil>0?dash.resumeIndex:0);
      dash.resumeUntil=0;
    } else {
      if (fight.queued.length>=techniques.length-1-fight.index) return false;
      fight.queued.push(directedInput());
    }
    return true;
  }

  function castSpiritSkill(skill) {
    if (!canAct() || hero.hp <= 0 || dash.active || fight.index >= 0) return false;
    const {effect} = skill;
    let axis, center;
    if (effect.type === 'heal') {
      if (hero.hp >= hero.player.stats.maxHp) {
        spiritNotice = 1.6;
        showStatus('Sinh lực đã đầy');
        return false;
      }
      const online = healOnline();
      if (!(online ?? spiritDefense.cast(effect))) {
        spiritNotice = 1.6;
        showStatus('Chưa thể hồi máu bằng Linh căn ở trạng thái hiện tại');
        return false;
      }
    } else if (effect.type === 'shield') spiritDefense.cast(effect);
    else {
      const target = spiritTarget();
      const dx = target ? target.x - hero.x : 0;
      const dy = target ? target.y - hero.y : 0;
      const distance = Math.hypot(dx,dy);
      hero.direction = directionFromVector(dx,dy) || targetDirection() || directedInput() || hero.direction;
      axis = directions[hero.direction];
      if (distance > 0) axis = {x:dx/distance, y:dy/distance, lx:-dy/distance, ly:dx/distance};
      if (effect.type === 'area') center = spiritAreaCenter(effect, hero, axis, target);
    }
    spiritEffects.emit({phase:'cast', type:effect.type, effect, hero, x:hero.x, y:hero.y, axis, direction:hero.direction,
      centerX:center?.x, centerY:center?.y});
    if (axis) hitSpiritSkill(effect, axis, center);
    stopSliding();
    qiDelay = qiRecoveryDelay;
    spiritNotice = 1.6;
    showStatus(skill.name);
    return true;
  }

  function updateSpirit(dt) {
    spiritDefense.update(dt);
    spiritEffects.update(dt);
    if (spiritNotice > 0) {
      spiritNotice = Math.max(0, spiritNotice - dt);
      if (!spiritNotice) showStatus(idleTitle());
    }
    if (!canAct() || hero.hp <= 0) return;
    const recoveryTime = Math.max(0, dt - qiDelay);
    qiDelay = Math.max(0, qiDelay - dt);
    const {maxQi} = hero.player.stats;
    if (hero.qi < maxQi) hero.qi = Math.min(maxQi, hero.qi + maxQi * qiRecoveryPerSecond * recoveryTime);
  }

  function landStrike(technique) {
    beginSwordWind(technique, fight.direction, fight.index);
    if (technique.afterimage && !reducedEffects.matches) {
      const image=spareEffect(afterimages);
      image.x=hero.x; image.y=hero.y; image.direction=fight.direction;
      image.age=0; image.life=.26; image.spriteRow=technique.spriteRow;
    }
    const axis=directions[fight.direction];
    burst(hero.x+axis.x*12,hero.y+axis.y*12,0,fight.direction,12,true);
    if (hitEnemy(technique,axis)) {
      fight.hits++;
      fight.freeze=technique.hit.freeze;
      impact.force+=technique.hit.shake;
    }
    for (const target of trainingPosts) {
      const dx=target.x-hero.x, dy=target.y-hero.y;
      const forward=dx*axis.x+dy*axis.y;
      const sideways=dx*axis.lx+dy*axis.ly;
      if (forward<3 || forward>technique.reach*directionReach(axis) || Math.abs(sideways)>technique.lane) continue;
      strikeTrainingTarget(target, axis);
      target.hitDirection=fight.direction;
      target.hitTechnique=fight.index;
      fight.hits++;
      fight.freeze = technique.hit.freeze;
      impact.force += technique.hit.shake;
      scatterPowder(target.x,target.y,6,fight.direction,reducedEffects.matches?4:13,98);
      burst(target.x,target.y,25,fight.direction,technique.hit.particles,false);
    }
  }

  function update(dt) {
    updateSpirit(dt);
    const {maxStamina} = hero.player.stats;
    if (hero.stamina < maxStamina && canAct()) {
      const recoveryTime = Math.max(0, dt - dash.staminaDelay);
      dash.staminaDelay = Math.max(0, dash.staminaDelay - dt);
      hero.stamina = Math.min(maxStamina, hero.stamina + recoveryTime * staminaPerSecond);
    }
    effects.update(dt);
    for (const image of afterimages) image.age+=dt;
    tickTrainingTargets(trainingPosts, dt);
    if (updateDash(dt)) return;
    if (!canAct()) return;
    if (fight.index < 0) {
      move(dt);
      const direction=targetDirection() || directedInput();
      if (direction) fight.direction=hero.direction=direction;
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
    if (dash.requested && !dash.cooldown && fight.age>=technique.release && fight.freeze<=0 && startDash()) return;
    if (fight.queued.length && fight.age>=technique.chain) {
      beginAttack(fight.index+1,fight.queued.shift());
      return;
    }
    if (fight.age<technique.end) return;
    fight.index=-1;
    fight.queued.length=0;
    showStatus(idleTitle());
  }

  function updateHUD() {
    showHero(hero, calculateCombatPower(hero.player.stats));
    const dashUnavailable = String(hero.stamina < dashStaminaCost);
    if (dashButton.getAttribute('aria-disabled') !== dashUnavailable) {
      dashButton.setAttribute('aria-disabled', dashUnavailable);
      dashButton.title = dashUnavailable === 'true' ? `Lướt cần ${dashStaminaCost} thể lực` : 'Lướt';
    }
    const cooling = dash.cooldown > 0;
    const charge = `${Math.round((1 - dash.cooldown / dashCooldown) * 100)}%`;
    if (dashButton.style.getPropertyValue('--charge') !== charge) {
      dashButton.style.setProperty('--charge', charge);
    }
    dashButton.classList.toggle('cooldown', cooling);
    const hideCountdown = !cooling;
    if (dashCountdown.hidden !== hideCountdown) dashCountdown.hidden = hideCountdown;
    if (cooling) {
      const seconds = (Math.ceil(dash.cooldown * 10) / 10).toFixed(1).replace('.', ',');
      const countdown = seconds + 's';
      if (dashCountdown.textContent !== countdown) dashCountdown.textContent = countdown;
    }
    const hideCombo = fight.index < 0;
    if (comboCount.hidden !== hideCombo) comboCount.hidden = hideCombo;
    if (!hideCombo) {
      const combo = `${fight.index + 1}/${techniques.length}`;
      if (comboCount.textContent !== combo) comboCount.textContent = combo;
    }
  }

  return {fight,dash,dashDuration,afterimages,dashGhosts,burst,update,updateHUD,attack:attackInput,requestDash,
    castSpiritSkill, absorbMonsterDamage:spiritDefense.absorb, emitSpiritEffect:spiritEffects.emit,
    drawSpiritEffects:spiritEffects.draw, spiritCasterPose:spiritEffects.casterPose, spiritTargetRecoil:spiritEffects.targetRecoil,
    clearSpiritEffects() { spiritDefense.clear(); spiritEffects.clear(); },
    hasSpiritNotice:()=>spiritNotice>0};
}
