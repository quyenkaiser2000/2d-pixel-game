import {conMount,getMount,isMounted} from '../characters/mounts.js';
import { spiritRootModifiers } from '../characters/spirit-root-passives.js';
import {playCombatCue} from '../effects/combat-sound.js';
import {createBodyCombat} from './body-combat.js';
import {createBodyCombatFx, drawBodyAim} from '../effects/body-combat-fx.js';
import {createBodyDomainFx} from '../effects/body-domain-fx.js';
import { createTalismanCombat, returnTalisman } from './talisman.js';
import { clamp } from '../engine/pixels.js';
import { directions, directionFromVector, directionReach } from '../characters/directions.js';
import { strikeTrainingTarget, tickTrainingTargets, trainingTargetKey } from '../npcs/training-target.js';
import { calculateCombatPower, calculateHitDamage, dashStaminaCost } from './combat-stats.js';
import { techniques } from './sword-combo.js';
import { spareEffect } from '../effects/pool.js';
import { recoverEnvironment } from '../effects/background-recovery.js';
import { createMeditation, meditationCombatWait } from './meditation.js';
import { createFlyingSwordCast, flyingSwordEffect, flyingSwordTiming, pickFlyingSwordTarget } from './flying-sword.js';
import { applySwordDomainStatus, createStatus, createSwordDomainCast, swordDomainCasterPose, swordDomainEffect, swordDomainTiming } from './sword-domain.js';
import { createSwordDomainFx } from '../effects/sword-domain-fx.js';
import { swordGuardEffect } from './sword-guard.js';
import { createSwordGuardFx } from '../effects/sword-guard-fx.js';
import { createFlyingSwordFx, seedEvents } from '../effects/flying-sword-fx.js';
import { createHeavenBladeCast, heavenBladeAim, heavenBladeLockEnd, heavenBladeTiming } from './heaven-blade.js';
import { createHeavenBladeFx } from '../effects/heaven-blade-fx.js';
import { moonSwordSkill, moonSwordLife, moonSwordSweepStages, moonSwordRecallStage, advanceMoonSword } from './moon-sword.js';
import { createMoonSwordFx } from '../effects/moon-sword-fx.js';
import { advanceHeavenSword, getHeavenSwordProfile, heavenSwordSeed, heavenSwordSkill } from './heaven-sword.js';
import { createHeavenSwordFx } from '../effects/heaven-sword-fx.js';
import {advanceGoldenWolf, goldenWolfContains, goldenWolfEffect, goldenWolfSkill} from './golden-wolf.js';
import {drawGoldenWolf} from '../effects/golden-wolf-fx.js';
import { advanceGuardianSword, createGuardianSwordCast, getGuardianSwordProfile, getGuardianSwordProfileForTier, guardianSwordSkill, launchGuardianSword } from './guardian-sword.js';
import { createGuardianSwordFx } from '../effects/guardian-sword-fx.js';
import { phaPhongKiemEffect, phaPhongKiemSkill, swordLungeHits } from './pha-phong-kiem.js';
import { traceWalk } from '../engine/walk-collision.js';
import { knockdownRecoveryMs, dashDistance, dashDodgeSeconds, dashProgress } from '../net/pvp-rules.js';

const staminaRecoveryDelay = 1;
const staminaPerSecond = 20;
const qiRecoveryDelay = 3;
const qiRecoveryPerSecond = .035;
const jumpDuration = .48;
const jumpApex = 22;
const landingDuration = .12;
const dashRecoveryDuration = .14;
const trainingCriticalChance = .15;
const trainingCriticalMultiplier = 1.5;
const swordActionBuffers = new Map([
  ['sword-lunge',.15], ['golden-wolf',.16], ['sword-domain',.16], ['heaven-blade',.18],
  ['heaven-sword',.16], ['flying-sword',.15], ['moon-sword',.12]
]);

export function createCombat({hero, move, stopSliding, cancelRun}, world, input, effects, hud, {
  canAct:canActBase=()=>true,
  targetDirection=()=>0,
  acquireBasicAttackTarget=()=>{},
  hitEnemy=()=>false,
  onlineHealth=()=>false,
  meditateOnline=()=>undefined,
  // Ngự Kiếm Phi Hồng: mục tiêu ngoài cọc tập ({key,x,y,hit(multiplier,formation)}), mục tiêu đang khóa,
  // và báo lên máy chủ khi thi triển (trả về mã lần thi triển, hoặc undefined khi chơi một mình).
  flyingSwordTargets=()=>[],
  flyingSwordLock=()=>undefined,
  announceFlyingSword=()=>undefined,
  // Kiếm Vực: mục tiêu tính tại chỗ (quái), và báo máy chủ khi thi triển (người chơi do máy chủ tính).
  domainTargets=()=>[],
  talismanMonster=()=>undefined,
  bodyMonster=()=>undefined,
  announcePveCast=()=>{},
  talismanLock=()=>undefined,
  announceSwordDomain=()=>undefined,
  // Hộ thể và choáng của người khác (để vẽ), và báo máy chủ khi bật hộ thể.
  remoteGuards=()=>[],
  remoteStunned=()=>[],
  announceGuard=()=>undefined,
  // Thiên Kiếm Trảm: báo máy chủ khi thi triển (người chơi do máy chủ tính).
  announceHeavenBlade=()=>undefined,
  arenaCombat=()=>false,
  arenaNow=()=>NaN,
  announceMoonSword=()=>{},
  announceHeavenSword=()=>{},
  announceGoldenWolf=()=>undefined, goldenWolfArt, goldenWolfSeal, goldenWolfImpact,
  announceGuardianSword=()=>{},
  announceSwordLunge=()=>{},
  announceDash=()=>{},
  announceJump=()=>{},
  stepInOnStrike=()=>true,
  fluidSwordMovement=()=>false,
  hasPvpOpponent=()=>false,
  guardianPlayerLocked=()=>false,
  rollTrainingCritical=Math.random,
  idleTitle=()=>world.title
}={}) {
  const {canWalk, movementSpeedAt, emitsDashDust=world.leavesFootprint, trainingPosts} = world;
  const {beginSwordWind, burst, scatterPowder, impact, reducedEffects} = effects;
  const {showStatus, showHero, dashButton, dashCountdown, comboCount, meditateButton, meditateCountdown} = hud;
  // Choáng: không đi, không chạy nhảy, không đánh, không dùng chiêu nào. Chậm: giảm tốc độ đi.
  const heroStatus = createStatus();
  const clock = () => performance.now() / 1000;
  let knockedDown = false, recoveryAction;
  const canAct = () => canActBase() && !heroStatus.stunned(clock());
  const spiritRoots=()=>onlineHealth() ? hero.player.spiritRoots : hero.player.testSpiritRoots ?? hero.player.spiritRoots;
  const meditation=createMeditation(hero,{canAct,send:meditateOnline,showStatus,idleTitle,spiritRoots});
  const fight = { index:-1, age:0, queued:[], direction:hero.direction, freeze:0, hits:0 };
  const afterimages = Array.from({length:4}, () => ({age:0, life:0}));
  const dashGhosts = Array.from({length:12}, () => ({age:0, life:0}));
  const swordCasts = [];                     // phi kiếm đang bay: của mình và của người khác cùng map
  const moonCasts = [];
  const heavenCasts = [];
  const goldenWolves = [];
  const goldenWolfSprites = {wolf:goldenWolfArt,seal:goldenWolfSeal,impact:goldenWolfImpact};
  let guardianCast;
  const remoteGuardians = new Map();
  let slowAbilityFrames = 0;
  const abilityDetail = {get matches() { return reducedEffects.matches || slowAbilityFrames >= 4; }};
  const swordFx = createFlyingSwordFx(abilityDetail);
  const domainCasts = [];
  const domainFx = createSwordDomainFx(abilityDetail);
  const bodyDomainFx = createBodyDomainFx();
  const bodyFx = createBodyCombatFx();
  let localDomainId = 0;
  const bladeCasts = [];
  const bladeFx = createHeavenBladeFx(reducedEffects);
  let localBladeId = 0, bladeFreeze = 0;
  const guardFx = createSwordGuardFx(reducedEffects);
  let guardUntil = 0;
  const moonFx = createMoonSwordFx(reducedEffects);
  const heavenFx = createHeavenSwordFx(reducedEffects);
  const guardianFx = createGuardianSwordFx(reducedEffects);
  let swordFreeze = 0, localCastId = 0;
  let qiDelay = 0, spiritNotice = 0, healingWindow = 0;
  const lungeHits = new Set();

  const dashDuration=dashDodgeSeconds, dashCooldown=.58, dashAttackWindow=.115;

  const dash={
    active:false,age:0,cooldown:0,direction:1,requested:0,requestedDirection:0,
    attacks:[],resumeIndex:0,resumeUntil:0,ghostTick:0,staminaDelay:0,
    swordLunge:false,duration:dashDuration
  };
  const jump = {direction:0, speed:1, usedDash:false, attack:undefined};

  function sampleRenderFrame(elapsed) {
    if (!Number.isFinite(elapsed) || elapsed > 250 || !(swordCasts.length || domainCasts.length)) slowAbilityFrames = 0;
    else if (elapsed > 29) slowAbilityFrames = Math.min(16,slowAbilityFrames+1);
    else slowAbilityFrames = Math.max(0,slowAbilityFrames-.25);
  }

  function dismount() {
    if (!isMounted(hero.mounted)) return;
    hero.mounted = undefined;
    hero.stride = 0;
    hero.moved = 0;
    stopSliding();
  }

  function toggleMount(id=conMount.id) {
    if (isMounted(hero.mounted)) {
      const mount=getMount(hero.mounted);
      dismount();
      showStatus(`Đã xuống ${mount.name}`);
      return true;
    }
    if (!canAct() || hero.hp <= 0 || hero.meditating || hero.cultivationRite ||
        hero.jumpProgress !== undefined || dash.active || dash.requested || fight.index >= 0 ||
        windingUp() || body.busy()) return false;
    stopSliding();
    hero.mounted = id;
    hero.stride = 0;
    hero.moved = 0;
    showStatus(`Đang cưỡi ${getMount(id).name}`);
    return true;
  }

  function markCombat(contact = false) {
    dismount();
    meditation.markCombat();
    if (contact) healingWindow = meditationCombatWait;
  }

  function directedInput() {
    const {x,y}=input.axes();
    return directionFromVector(x,y);
  }

  function windingUp() {
    return goldenWolves.some(cast => cast.local && cast.age < goldenWolfEffect.recoveryAt) ||
      heavenCasts.some(cast => cast.local && cast.age < cast.profile.releaseAt) ||
      moonCasts.some(cast => cast.local && cast.stage === 0) ||
      swordCasts.some(cast => cast.owner === 'local' && cast.busy()) ||
      domainCasts.some(cast => cast.owner === 'local' && cast.busy()) ||
      bladeCasts.some(cast => cast.owner === 'local' && cast.busy());
  }

  function stepAlong(dx,dy,stepSize) {
    const next = traceWalk(canWalk, hero.x, hero.y, dx, dy, stepSize);
    hero.x = next.x;
    hero.y = next.y;
    return !next.blocked;
  }

  function bufferKnockdownRecovery(action) {
    const remaining = knockedDown ? heroStatus.status.stunUntil - clock() : 0;
    if (remaining <= 0) return false;
    if (remaining <= knockdownRecoveryMs / 1000) recoveryAction = action;
    return true;
  }

  function requestJump() {
    if (bufferKnockdownRecovery(requestJump)) return false;
    if (body.busy()) return false;
    if (!canAct() || hero.hp<=0 || hero.jumpProgress!==undefined || hero.jumpLanding>.04 || dash.active || windingUp() ||
        (fight.index>=0 && (fight.freeze>0 || fight.age<techniques[fight.index].release))) return false;
    meditation.stop();
    stopSliding();
    dismount();
    jump.direction=directedInput();
    jump.speed=movementSpeedAt?.(hero.x,hero.y) ?? 1;
    jump.usedDash=false;
    jump.attack=undefined;
    hero.direction=jump.direction || hero.direction;
    hero.jumpProgress=0;
    hero.jumpHeight=0;
    hero.jumpLanding=0;
    hero.dashRecovery=0;
    hero.stride=0;
    hero.moved=0;
    dash.requested=0;
    dash.resumeUntil=0;
    fight.index=-1;
    fight.freeze=0;
    fight.queued.length=0;
    announceJump(jump.direction);
    return true;
  }

  function resetJump() {
    endSwordLunge();
    if (hero.airDashing) {
      dash.active=false;
      dash.attacks.length=0;
    }
    hero.airDashing=false;
    hero.jumpProgress=undefined;
    hero.jumpHeight=0;
    hero.jumpLanding=0;
    hero.dashRecovery=0;
    jump.attack=undefined;
  }

  function updateJump(dt, dashing) {
    const previous=hero.jumpProgress;
    const progress=Math.min(1,previous+dt/jumpDuration);
    const axis=directions[jump.direction];
    if (!dashing && !jump.usedDash && axis) {
      const travel=(progress-previous)*jumpDuration*jump.speed*.82;
      stepAlong(axis.x*91*travel,axis.y*68*travel,1);
    }
    hero.jumpProgress=progress;
    hero.jumpHeight=4*jumpApex*progress*(1-progress);
    if (progress<1) return;

    if (hero.airDashing) finishDash();
    hero.jumpProgress=undefined;
    hero.jumpLanding=landingDuration;
    const splashed=effects.splashAt?.(hero.x,hero.y,hero.direction);
    if (!splashed) dashDust(hero.x,hero.y,hero.direction,reducedEffects.matches?2:6);
    if (jump.attack!==undefined) {
      beginAttack(0,jump.attack);
      jump.attack=undefined;
    }
  }

  function requestDash() {
    if (bufferKnockdownRecovery(requestDash)) return;
    if (body.busy()) return;
    if (!canAct() || hero.stamina < dashStaminaCost || dash.active || dash.cooldown>.12) return;
    if (fluidSwordMovement() && castLockLeft() > .18) return;
    meditation.stop();
    // Không bấm hướng (vd. đang chạy bằng chuột): lướt theo hướng nhân vật đang đi/đang quay mặt.
    dash.requestedDirection=directedInput() || hero.direction || fight.direction;
    if (hero.jumpProgress!==undefined) {
      if (!jump.usedDash && !dash.cooldown && (1-hero.jumpProgress)*jumpDuration>=.06) startDash(true);
      return;
    }
    dash.requested=.55;
    if (!windingUp() && (fight.index<0 || (fight.age>=techniques[fight.index].release && fight.freeze<=0))) {
      if (!dash.cooldown) startDash();
    }
  }

  function dashDust(x,y,direction,count) {
    if (!emitsDashDust(x,y)) return;
    scatterPowder(x,y,0,-direction,count,30);
  }

  function startDash(inAir=false) {
    dash.requested=0;
    if (!canAct() || hero.stamina < dashStaminaCost) return false;
    hero.stamina-=dashStaminaCost;
    spiritNotice=0;
    dash.staminaDelay=staminaRecoveryDelay;
    dash.cooldown=dashCooldown;
    dash.resumeIndex=fight.index>=0 && fight.index<techniques.length-1 ? fight.index+1:0;
    dash.resumeUntil=.54;
    beginDash(dash.requestedDirection,inAir);
    announceDash();
    hud.onTrainingAction?.('lesson-dash');
    if (!inAir) dashDust(hero.x,hero.y,dash.direction,reducedEffects.matches?2:9);
    showStatus(`${inAir?'Lướt trên không':'Lướt'} · ${directions[dash.direction].label}`);
    return true;
  }

  function beginDash(direction,inAir,swordLunge=false) {
    dismount();
    stopSliding();
    dash.active=true;
    dash.swordLunge=swordLunge;
    dash.duration=swordLunge ? phaPhongKiemEffect.duration : dashDuration;
    hero.airDashing=inAir;
    hero.dashRecovery=0;
    if (inAir) jump.usedDash=true;
    dash.age=0;
    dash.direction=direction;
    dash.attacks.length=0;
    dash.ghostTick=swordLunge ? phaPhongKiemEffect.windup : 0;
    fight.index=-1;
    fight.freeze=0;
    fight.queued.length=0;
    fight.direction=dash.direction;
    hero.direction=dash.direction;
    hero.stride=0;
  }

  function castSwordLunge() {
    if (!canAct() || hero.hp<=0 || dash.active || hero.jumpProgress!==undefined || windingUp() ||
        (fight.index>=0 && (fight.freeze>0 || fight.age<techniques[fight.index].release))) return false;
    const locked=flyingSwordLock();
    const aimX=locked ? locked.x-hero.x : 0;
    const aimY=locked ? locked.y-hero.y : 0;
    const targetDistance=Math.hypot(aimX,aimY);
    const aimAtLock=Number.isFinite(targetDistance) && targetDistance>1;
    const direction=(aimAtLock && directionFromVector(aimX,aimY)) || targetDirection() || directedInput() || hero.direction || 1;
    const axis=aimAtLock ? {x:aimX/targetDistance,y:aimY/targetDistance} : directions[direction];
    if (!canWalk(hero.x+axis.x*2,hero.y+axis.y*2)) return false;

    meditation.stop();
    markCombat();
    qiDelay=qiRecoveryDelay;
    spiritNotice=0;
    dash.requested=0;
    dash.resumeIndex=0;
    dash.resumeUntil=0;
    beginDash(direction,false,true);
    const {distance,passDistance}=phaPhongKiemEffect;
    dash.swordAim=axis;
    dash.swordTravel=aimAtLock && targetDistance<=distance ? Math.max(distance,targetDistance+passDistance) : distance;
    announceSwordLunge(direction,axis);
    showStatus(phaPhongKiemSkill.name);
    return true;
  }

  function castLockLeft() {
    let remaining = 0;
    for (const cast of goldenWolves) if (cast.local) remaining = Math.max(remaining,goldenWolfEffect.recoveryAt-cast.age);
    for (const cast of heavenCasts) if (cast.local) remaining = Math.max(remaining, cast.profile.releaseAt-cast.age);
    for (const cast of moonCasts) if (cast.local && cast.stage === 0) remaining = Math.max(remaining, moonSwordSweepStages[0].at-cast.age);
    for (const cast of swordCasts) if (cast.owner === 'local') remaining = Math.max(remaining, flyingSwordTiming.busy-cast.t);
    for (const cast of domainCasts) if (cast.owner === 'local') remaining = Math.max(remaining, swordDomainTiming.busy-cast.t);
    for (const cast of bladeCasts) if (cast.owner === 'local') remaining = Math.max(remaining, heavenBladeLockEnd(cast)-cast.t);
    return remaining;
  }

  function swordActionBuffer(action) {
    const window = swordActionBuffers.get(action);
    if (!window || !canAct() || hero.hp <= 0 || hero.jumpProgress !== undefined || body.busy()) return 0;
    const technique = techniques[fight.index];
    const remaining = Math.max(castLockLeft(), dash.active ? dash.duration-dash.age : 0, technique ?
      (action === 'sword-lunge' ? technique.release : technique.end)-fight.age+Math.max(0,fight.freeze) : 0);
    return remaining > 0 && remaining <= window ? window : 0;
  }

  function endSwordLunge() {
    if (!dash.swordLunge) return;
    dash.active=false;
    dash.swordLunge=false;
    dash.swordAim=undefined;
    lungeHits.clear();
    announceSwordLunge(null);
  }

  function finishDash() {
    const ordinaryDash = !dash.swordLunge;
    endSwordLunge();
    dash.active=false;
    hero.airDashing=false;
    hero.dashRecovery=1;
    if (dash.attacks.length) {
      const index=dash.resumeUntil>0?dash.resumeIndex:0;
      beginAttack(index,dash.attacks.shift() || dash.direction);
      fight.queued.push(...dash.attacks);
      dash.attacks.length=0;
      dash.resumeUntil=0;
    } else showStatus(idleTitle());
    if (ordinaryDash) announceDash();
  }

  function activeDashProgress(age) {
    if (dash.swordLunge) {
      const {windup,duration}=phaPhongKiemEffect;
      const launch=clamp((age-windup)/(duration-windup),0,1);
      return 1-(1-launch)**2;
    }
    return dashProgress(age);
  }

  function swordPathClear(from,target) {
    const dx=target.x-from.x, dy=target.y-from.y;
    const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/2.5));
    for (let i=1; i<=steps; i++) {
      if (!canWalk(from.x+dx*i/steps,from.y+dy*i/steps)) return false;
    }
    return true;
  }

  function hitTrainingPost(post, axis, multiplier, techniqueIndex) {
    // Match the skill panel's 0-defense reference on dummies with no health or defenses.
    const attack = hero.player.stats.attack;
    const damaging = multiplier > 0 && attack > 0;
    const critical = post.type !== 'rune' && damaging && rollTrainingCritical() < trainingCriticalChance;
    const amount = calculateHitDamage(multiplier * (critical ? trainingCriticalMultiplier : 1),attack,0);
    strikeTrainingTarget(post,axis,techniqueIndex,{damaging,amount,critical});
  }

  function strikeAlongLunge(from,axis) {
    for (const target of pveSwordTargets()) {
      if (lungeHits.has(target.key) || !swordLungeHits(from,hero,axis,target) || !swordPathClear(from,target)) continue;
      lungeHits.add(target.key);
      if (target.post) hitTrainingPost(target.post,axis,phaPhongKiemEffect.damageMultiplier);
      else if (target.hitDirect) target.hitDirect(phaPhongKiemEffect.damageMultiplier);
      else target.hit?.(phaPhongKiemEffect.damageMultiplier);
      impact.force+=1.9;
      burst(target.x,target.y,18,dash.direction,reducedEffects.matches?3:8,true);
    }
  }

  function updateDash(dt) {
    dash.cooldown=Math.max(0,dash.cooldown-dt);
    dash.requested=Math.max(0,dash.requested-dt);
    dash.resumeUntil=Math.max(0,dash.resumeUntil-dt);
    if (!dash.active && dash.requested && !dash.cooldown && fight.freeze<=0 && !windingUp()
        && (fight.index<0 || fight.age>=techniques[fight.index].release)) startDash();
    if (!dash.active) return false;
    if (dash.swordLunge && (!canAct() || hero.hp<=0)) {
      endSwordLunge();
      dash.attacks.length=0;
      return false;
    }

    const previous=dash.age;
    const inAir=hero.airDashing;
    dash.age+=inAir ? Math.min(dt,(1-hero.jumpProgress)*jumpDuration) : dt;
    if (dash.swordLunge && previous < phaPhongKiemEffect.windup &&
        dash.age >= phaPhongKiemEffect.windup && fluidSwordMovement()) playCombatCue('sword-swish');
    const axis=dash.swordAim ?? directions[dash.direction];
    const distance=dash.swordLunge ? dash.swordTravel : dashDistance(axis);
    const length=distance*(activeDashProgress(dash.age)-activeDashProgress(previous))*(inAir?jump.speed:1);
    const from=dash.swordLunge && length>0 ? {x:hero.x,y:hero.y} : undefined;
    const blocked=!stepAlong(axis.x*length,axis.y*length,inAir?1:2.5);
    if (from && (hero.x!==from.x || hero.y!==from.y)) strikeAlongLunge(from,axis);
    if (length>0.2 && !blocked && dash.age>=dash.ghostTick) {
      dash.ghostTick+=.028;
      const ghost=spareEffect(dashGhosts);
      ghost.x=hero.x; ghost.y=hero.y; ghost.direction=dash.direction;
      ghost.z=inAir ? hero.jumpHeight : 0;
      ghost.swordLunge=dash.swordLunge;
      ghost.swordAim=dash.swordAim;
      ghost.age=0; ghost.life=dash.swordLunge ? .22 : .19;
      if (!inAir && !dash.swordLunge) dashDust(hero.x,hero.y,dash.direction,reducedEffects.matches?1:3);
    }
    if (blocked || dash.age>=dash.duration || (!dash.swordLunge && dash.attacks.length && dash.age>=dashAttackWindow)) {
      if (!inAir && !dash.swordLunge) dashDust(hero.x,hero.y,dash.direction,reducedEffects.matches?2:8);
      finishDash();
    }
    return true;
  }

  function beginAttack(index,direction) {
    acquireBasicAttackTarget();
    markCombat();
    stopSliding();
    spiritNotice=0;
    fight.direction=targetDirection() || direction || directedInput() || hero.direction || fight.direction;
    fight.stepIn = fight.index < 0 ? hero.stride : 0;
    fight.stepOut = 0;
    fight.index = index;
    fight.age = 0;
    hero.stride = 0;
    hero.dashRecovery=0;
    hero.direction=fight.direction;
    showStatus(`${index+1}/${techniques.length} · ${techniques[index].name} · ${directions[fight.direction].label}`);
  }

  function attackInput() {
    if (!canAct() || windingUp()) return false;
    meditation.stop();
    if (hero.jumpProgress!==undefined) {
      if (jump.attack!==undefined) return false;
      jump.attack=directedInput();
      return true;
    }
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

  function swordTargetsFor(cast) {
    const posts = trainingPosts.map((post, index) => ({key:trainingTargetKey(index), x:post.x, y:post.y - 2, radius:13, post}));
    return cast.owner === 'local' ? posts.concat(flyingSwordTargets()) : cast.remoteTargets?.() ?? [];
  }

  function castGoldenWolf() {
    if (hero.player.classId !== 'kiem-tu' || hero.bodyStance || hero.talismanStance) return false;
    if (!canAct() || hero.hp <= 0 || dash.active || fight.index >= 0 || hero.jumpProgress !== undefined || windingUp()) return false;
    const {range,defaultReach,life} = goldenWolfEffect;
    const direction = directedInput() || hero.direction || 2;
    const facing = directions[direction];
    const locked = flyingSwordLock();
    if (locked && Math.hypot(locked.x-hero.x,locked.y-hero.y) > range) {
      spiritNotice=1.6;
      showStatus('Mục tiêu ở ngoài tầm Kim Lang Phệ');
      return false;
    }
    const x=Math.round(clamp(locked?.x ?? hero.x+facing.x*defaultReach,0,(world.mapWidth ?? Infinity)-1));
    const y=Math.round(clamp(locked?.y ?? hero.y+facing.y*defaultReach,0,(world.mapHeight ?? Infinity)-1));
    const cast={x,y,age:0,local:true,direction:directionFromVector(x-hero.x,y-hero.y) || direction};
    hero.direction=cast.direction;
    goldenWolves.push(cast);
    stopSliding();
    markCombat();
    hero.stride=0;
    hero.dashRecovery=0;
    qiDelay=qiRecoveryDelay;
    spiritNotice=life;
    cast.serverId=announceGoldenWolf(cast);
    if (cast.serverId && arenaCombat()) cast.awaitStartUntil=clock()+.5;
    showStatus(goldenWolfSkill.name);
    return true;
  }

  function syncGoldenWolf(event, local) {
    if (local) {
      const cast=goldenWolves.find(entry => entry.local && entry.serverId === event.c);
      if (cast && Number.isFinite(event.at)) Object.assign(cast,{startAt:event.at,awaitStartUntil:0});
      return;
    }
    if (goldenWolves.filter(cast => !cast.local).length >= 12) {
      goldenWolves.splice(goldenWolves.findIndex(cast => !cast.local),1);
    }
    goldenWolves.push({x:event.x,y:event.y,direction:event.d,age:0,startAt:event.at});
  }

  function updateGoldenWolves(dt, active=true) {
    for (let i=goldenWolves.length-1;i>=0;i--) {
      const cast=goldenWolves[i];
      if (cast.local && hero.hp <= 0) {
        goldenWolves.splice(i,1);
        continue;
      }
      const syncedAge=(arenaNow()-cast.startAt)/1000;
      if (Number.isFinite(syncedAge)) cast.age=Math.max(0,syncedAge);
      else if (!(cast.awaitStartUntil > clock())) cast.age+=dt;
      advanceGoldenWolf(cast,cast.age,() => {
        if (!active) return;
        if (Math.hypot(hero.x-cast.x,hero.y-cast.y) < 280) playCombatCue('golden-wolf-bite');
        if (!cast.local) return;
        for (const target of domainTargetsFor()) {
          if (!goldenWolfContains(cast,target)) continue;
          if (target.post) hitTrainingPost(target.post,directions[cast.direction],goldenWolfEffect.damageMultiplier);
          else if (target.hitDirect) target.hitDirect(goldenWolfEffect.damageMultiplier);
          else target.hit?.(goldenWolfEffect.damageMultiplier);
        }
      });
      if (cast.age >= goldenWolfEffect.life) goldenWolves.splice(i,1);
    }
  }

  function castHeavenSword() {
    if (!canAct() || hero.hp <= 0 || dash.active || fight.index >= 0 || hero.jumpProgress !== undefined || windingUp()) return false;
    const profile = getHeavenSwordProfile();
    const direction = directedInput() || hero.direction;
    const facing = directions[direction];
    const locked = flyingSwordLock();
    if (locked && Math.hypot(locked.x-hero.x,locked.y-hero.y) > profile.range) {
      spiritNotice = 1.6;
      showStatus('Mục tiêu ở ngoài tầm Thiên Kiếm');
      return false;
    }
    const x = clamp(locked?.x ?? hero.x+facing.x*profile.defaultReach,0,(world.mapWidth ?? Infinity)-1);
    const y = clamp(locked?.y ?? hero.y+facing.y*profile.defaultReach,0,(world.mapHeight ?? Infinity)-1);
    hero.direction = directionFromVector(x-hero.x,y-hero.y) || direction;
    const cast = {x,y,profile,seed:heavenSwordSeed(x,y),age:0,local:true,direction:hero.direction};
    heavenCasts.push(cast);
    stopSliding();
    markCombat();
    hero.stride = 0;
    hero.dashRecovery = 0;
    qiDelay = qiRecoveryDelay;
    spiritNotice = profile.shockAt+.3;
    announceHeavenSword(cast);
    showStatus(heavenSwordSkill.name);
    return true;
  }

  function updateHeavenSwords(dt) {
    for (let i=heavenCasts.length-1;i>=0;i--) {
      const cast = heavenCasts[i];
      const {profile} = cast;
      if (cast.local && (!canAct() || hero.hp <= 0)) {
        heavenCasts.splice(i,1);
        continue;
      }
      const previous = cast.age;
      cast.age += dt;
      if (cast.local) {
        if (previous < profile.impactAt && cast.age >= profile.impactAt) {
          Object.assign(impact,{age:0,life:.39,direction:cast.direction,force:8*profile.intensity});
        }
        advanceHeavenSword(cast,cast.age,pveSwordTargets,(target,stage) => {
          if (target.post) hitTrainingPost(target.post,{x:0,y:-1},stage.damageMultiplier);
          else if (!stage.isShock && target.hitDirect) target.hitDirect(stage.damageMultiplier);
          else target.hit?.(stage.damageMultiplier);
        });
      }
      if (cast.age >= profile.life) heavenCasts.splice(i,1);
    }
  }

  function pveSwordTargets() {
    return swordTargetsFor({owner:'local'}).filter(target => !target.key.startsWith('p:'));
  }

  function practiceTargets(monster) {
    const posts = trainingPosts.map((post, index) => ({
      key:trainingTargetKey(index), x:post.x, y:post.y, radius:13,
      hit:(multiplier,axis) => hitTrainingPost(post,axis ?? directions[hero.direction],multiplier,0)
    }));
    return monster ? posts.concat(monster) : posts;
  }

  function practiceImpact(force) {
    if (reducedEffects?.matches || (impact.age < impact.life && impact.force >= force)) return;
    Object.assign(impact, {age:0, life:.27, direction:hero.direction, force});
  }
  const talisman = createTalismanCombat(hero, world, () => practiceTargets(talismanMonster()), talismanLock,
    {reducedEffects, onImpact:practiceImpact});
  const body = createBodyCombat(hero,world,() => practiceTargets(bodyMonster()),{onImpact:practiceImpact,notice:showStatus,playCue:playCombatCue});
  let skillAim, talismanGesture;
  function castBody(skill, point) {
    if (!hero.bodyStance || !canAct() || hero.hp<=0 || dash.active || fight.index>=0 ||
        hero.jumpProgress!==undefined || windingUp() || !body.cast(skill,point)) return false;
    stopSliding();
    hero.stride=0;
    hero.dashRecovery=0;
    dash.requested=0;
    markCombat();
    qiDelay=qiRecoveryDelay;
    spiritNotice=.85;
    announcePveCast(skill.id, point);
    showStatus(skill.name);
    return true;
  }
  function castTalisman(skill, point) {
    const {x,y} = hero;
    if (!canAct() || hero.hp <= 0 || dash.active || fight.index >= 0 ||
        hero.jumpProgress !== undefined || windingUp() || !talisman.cast(skill, point)) return false;
    stopSliding();
    hero.stride = 0;
    hero.dashRecovery = 0;
    markCombat();
    qiDelay = qiRecoveryDelay;
    spiritNotice = 1.4;
    let target = point;
    if (skill === returnTalisman) target = hero;
    if (skill.id === 'truy-phu') {
      const locked = talismanLock();
      if (locked && Math.hypot(locked.x-x,locked.y-y) <= skill.range) target = locked;
    }
    const heading = target && directionFromVector(target.x-x,target.y-y);
    talismanGesture = {direction:heading || hero.direction, until:clock() + (skill.area?.shape === 'triangle' ? .65 : .32)};
    announcePveCast(skill.id, point, talismanLock()?.key === 'wolf');
    showStatus(skill === returnTalisman ? 'Đã trở về điểm đặt phù' : skill.name);
    return true;
  }

  function castGuardianSword() {
    if (!canAct() || hero.hp<=0 || guardianCast) return false;
    guardianCast = createGuardianSwordCast(hero,getGuardianSwordProfileForTier(hero.player.tier));
    markCombat();
    qiDelay = qiRecoveryDelay;
    spiritNotice = 1.25;
    announceGuardianSword();
    showStatus(guardianSwordSkill.name);
    return true;
  }

  function updateGuardianSwords(dt, active=true) {
    if (guardianCast) {
      const targetFor = blade => {
        if (!active || (blade.phase==='hover' && (hero.meditating || guardianPlayerLocked()))) return [];
        const locked = flyingSwordLock();
        return pveSwordTargets().map(target=>target.key===locked?.key ? {...target,preferred:true} : target);
      };
      if (!canAct() || advanceGuardianSword(guardianCast,dt,targetFor,(target,blade) => {
        markCombat();
        if (target.post) {
          const dx = target.x-blade.from.x, dy = target.y-blade.from.y;
          const length = Math.hypot(dx,dy) || 1;
          hitTrainingPost(target.post,{x:dx/length,y:dy/length},guardianCast.profile.damageMultiplier);
        } else target.hit?.(guardianCast.profile.damageMultiplier);
      })) guardianCast = undefined;
    }
    for (const [id, remote] of remoteGuardians) {
      const actor = remote.owner();
      if (actor) Object.assign(remote.cast.owner,actor);
      if (advanceGuardianSword(remote.cast,dt,()=>[])) remoteGuardians.delete(id);
    }
  }

  function addRemoteGuardianSword(id, owner, rank, age=0) {
    const actor = owner();
    if (!actor) return;
    const profile = getGuardianSwordProfile(rank);
    const cast = createGuardianSwordCast({...actor},profile);
    cast.age = Math.max(0,age);
    remoteGuardians.set(id,{cast,owner});
  }

  function castMoonSword() {
    if (!canAct() || hero.hp <= 0 || dash.active || fight.index >= 0 || hero.jumpProgress !== undefined || windingUp()) return false;
    stopSliding();
    markCombat();
    hero.stride = 0;
    hero.dashRecovery = 0;
    qiDelay = qiRecoveryDelay;
    spiritNotice = moonSwordLife;
    moonCasts.push({x:hero.x, y:hero.y, direction:hero.direction, stage:0, age:0, local:true});
    announceMoonSword();
    showStatus(moonSwordSkill.name);
    return true;
  }

  function updateMoonSwords(dt) {
    for (let i = moonCasts.length - 1; i >= 0; i--) {
      const cast = moonCasts[i];
      cast.age += dt;
      if (cast.local && canAct() && hero.hp > 0) {
        let force = 0;
        advanceMoonSword(cast,cast.age,pveSwordTargets,(target,stage) => {
          const dx = target.x - cast.x, dy = target.y - cast.y, length = Math.hypot(dx,dy) || 1;
          if (target.post) hitTrainingPost(target.post,{x:dx/length,y:dy/length},stage.damageMultiplier);
          else if (target.hitDirect) hitFromCast(cast,target,stage.damageMultiplier);
          else target.hit?.(stage.damageMultiplier);
          force = Math.max(force, stage === moonSwordRecallStage ? 4 : 2);
        });
        if (force) Object.assign(impact, {age:0, life:force===4 ? .23 : .16, direction:cast.direction, force});
      }
      if (cast.age >= moonSwordLife || (cast.local && hero.hp <= 0)) moonCasts.splice(i,1);
    }
  }

  function hitFromCast(cast,target,multiplier) {
    const hit = cast.directHits ??= new Set();
    target.hitDirect(multiplier,!hit.has(target.key));
    hit.add(target.key);
  }

  function castFlyingSword() {
    if (!canAct() || hero.hp <= 0 || dash.active || fight.index >= 0 || hero.jumpProgress!==undefined || windingUp()) return false;
    meditation.stop();
    const facing = directions[targetDirection() || directedInput() || hero.direction];
    const origin = {x:hero.x, y:hero.y};
    const probe = {owner:'local'};
    const candidates = swordTargetsFor(probe);
    const locked = flyingSwordLock();
    if (locked && Math.hypot(locked.x - hero.x, locked.y - hero.y) > flyingSwordEffect.range) {
      spiritNotice = 1.6;
      showStatus('Mục tiêu ở ngoài tầm Ngự Kiếm');
      return false;                                // không tốn chân khí, không vào hồi chiêu
    }
    const chosen = locked ?? pickFlyingSwordTarget(origin, facing, candidates);
    const chosenKey = chosen?.key;
    const follow = () => {
      if (!chosenKey) return undefined;
      return swordTargetsFor(probe).find(candidate => candidate.key === chosenKey) ?? (locked?.key === chosenKey ? flyingSwordLock() : undefined);
    };
    const dx = chosen ? chosen.x - hero.x : facing.x, dy = chosen ? chosen.y - hero.y : facing.y;
    hero.direction = directionFromVector(dx, dy) || hero.direction;
    const cast = createFlyingSwordCast({x:hero.x, y:hero.y, axis:{x:dx, y:dy}, direction:hero.direction,
      target:follow, id:++localCastId, owner:'local'});
    cast.targetKey = chosenKey;
    cast.pvp = fluidSwordMovement() && Boolean(chosenKey?.startsWith('p:'));
    cast.serverId = announceFlyingSword(cast);
    swordCasts.push(cast);
    markCombat();
    hero.stride = 0;
    hero.dashRecovery = 0;
    stopSliding();
    qiDelay = qiRecoveryDelay;
    spiritNotice = 1.6;
    showStatus('Ngự Kiếm Phi Hồng');
    return true;
  }

  // Phi kiếm của người khác: chỉ để nhìn, sát thương do máy chủ tính.
  function addRemoteFlyingSword({id, x, y, direction, axis, target, caster, pvp}) {
    const aim = axis ?? directions[direction] ?? directions[1];
    const cast = createFlyingSwordCast({x, y, axis:aim, direction, target, id, owner:'remote'});
    cast.remoteTargets = () => { const goal = target(); return goal ? [goal] : []; };
    cast.caster = caster;
    cast.pvp = pvp;
    cast.startedAt = performance.now();
    swordCasts.push(cast);
    if (swordCasts.length > 8) swordCasts.shift();
  }

  function updateFlyingSwords(dt) {
    if (!swordCasts.length) return;
    if (swordFreeze > 0) { swordFreeze -= dt; return; }       // khựng hình khi trúng
    for (let index = swordCasts.length - 1; index >= 0; index--) {
      const cast = swordCasts[index];
      const local = cast.owner === 'local';
      // Chiêu của người khác chạy theo đồng hồ thật từ lúc nhận tin: tab bị ẩn hay khựng hình thì đuổi kịp, không tụt lại.
      if (!local) {
        const behind = (performance.now() - cast.startedAt) / 1000 - cast.t - dt;
        for (let step = 0; step < 240 && behind - step / 60 > 1 / 60; step++) cast.update(1 / 60, swordTargetsFor(cast), {});
      }
      cast.update(dt, swordTargetsFor(cast), {
        hit(blade, target) {
          if (!cast.pvp) {
            swordFreeze = Math.max(swordFreeze, .018);
            impact.force += local ? .7 : .3;
          }
          if (!local) return;
          const axis = {x:blade.to.x - blade.from.x, y:blade.to.y - blade.from.y};
          const length = Math.hypot(axis.x, axis.y) || 1;
          axis.x /= length; axis.y /= length;
          if (target.post) hitTrainingPost(target.post,axis,flyingSwordEffect.bladeMultiplier);
          else if (target.hitDirect) hitFromCast(cast,target,flyingSwordEffect.bladeMultiplier);
          else target.hit?.(flyingSwordEffect.bladeMultiplier, false, blade, cast);
        },
        explode(explosion, caught) {
          if (!cast.pvp) {
            swordFreeze = Math.max(swordFreeze, .12);
            impact.force += local ? 6 : 2.5;
          }
          if (!local) return;
          for (const target of caught) {
            if (target.post) hitTrainingPost(target.post,{x:0,y:-1},flyingSwordEffect.explosionMultiplier);
            else target.hit?.(flyingSwordEffect.explosionMultiplier, true, undefined, cast, explosion);
          }
        }
      });
      seedEvents(cast);
      if (cast.done() || (local && hero.hp <= 0 && cast.busy())) swordCasts.splice(index, 1);
    }
  }

  function castSwordDomain() {
    if (!canAct() || hero.hp <= 0 || dash.active || fight.index >= 0 || hero.jumpProgress!==undefined || windingUp()) return false;
    meditation.stop();
    hero.direction = directedInput() || hero.direction;
    const cast = createSwordDomainCast({x:hero.x, y:hero.y, direction:hero.direction, id:++localDomainId});
    cast.pvp = fluidSwordMovement() && hasPvpOpponent(swordDomainEffect.radius+65);
    domainCasts.push(cast);
    markCombat();
    hero.stride = 0;
    stopSliding();
    announceSwordDomain(cast);
    qiDelay = qiRecoveryDelay;
    spiritNotice = 1.6;
    showStatus('Kiếm Vực');
    return true;
  }

  // Kiếm Khí Hộ Thể: bật tức thì, vẫn đi lại và đánh bình thường; máy chủ quyết định đỡ, ở đây chỉ vẽ.
  function castSwordGuard() {
    if (!canAct() || hero.hp <= 0) return false;
    dismount();
    guardUntil = clock() + swordGuardEffect.duration;
    announceGuard();
    spiritNotice = 1.2;
    showStatus('Kiếm Khí Hộ Thể');
    return true;
  }

  /** Hộ thể vỡ (đỡ được một chiêu): of là {x,y} người bị đánh, from là chỗ người ra chiêu. */
  function guardBroken(of, from) {
    if (of === hero) guardUntil = 0;
    const aim = from && Number.isFinite(from.x) ? Math.atan2(from.y - of.y, from.x - of.x) : -Math.PI / 2;
    guardFx.addBreak(of.x, of.y, aim, clock(), of.jumpHeight ?? 0);
    impact.force += of === hero ? 2.5 : 1;
  }

  function addRemoteSwordDomain({id, x, y, pvp}) {
    domainCasts.push(Object.assign(createSwordDomainCast({x, y, id, owner:'remote'}), {pvp, startedAt:performance.now()}));
    if (domainCasts.length > 6) domainCasts.shift();
  }

  function domainTargetsFor(includeMonsters = true) {
    const posts = trainingPosts.map((post, index) => ({key:trainingTargetKey(index), x:post.x, y:post.y, post}));
    return includeMonsters ? posts.concat(domainTargets()) : posts;
  }

  function updateSwordDomains(dt) {
    for (let index = domainCasts.length - 1; index >= 0; index--) {
      const cast = domainCasts[index];
      const local = cast.owner === 'local';
      const previous = cast.t;
      const elapsed = local ? dt : Math.max(dt,(performance.now()-cast.startedAt)/1000-previous);
      // Người chơi bị chém do máy chủ tính; ở đây chỉ cọc tập và quái (khi chính mình thi triển).
      cast.update(elapsed, local ? domainTargetsFor() : [], {
        pulse(target, index, first) {
          impact.force += .25;
          if (target.post) hitTrainingPost(target.post,{x:index % 2 ? 1 : -1,y:0},swordDomainEffect.pulseMultiplier);
          else target.hit?.(swordDomainEffect.pulseMultiplier, first);
        },
        explode(caught) {
          for (const target of caught) {
            if (target.post) hitTrainingPost(target.post,{x:0,y:-1},swordDomainEffect.explosionMultiplier);
            else target.hit?.(swordDomainEffect.explosionMultiplier, false, false);
          }
        }
      });
      if (previous < swordDomainTiming.release && cast.t >= swordDomainTiming.release) impact.force += local ? 3 : 1;
      if (previous < swordDomainTiming.explosion && cast.exploded) impact.force += local ? 5 : 2;
      if (cast.done()) domainCasts.splice(index, 1);
    }
  }

  function swordDomainPose() {
    const cast = domainCasts.findLast(entry => entry.owner === 'local' && entry.busy());
    if (cast && hero.hp>0 && !hero.stunned) return swordDomainCasterPose(cast.direction,cast.t);
  }

  // Thiên Kiếm Trảm: đứng yên vận chiêu, cự kiếm bổ xuống dải thẳng theo mục tiêu đang khóa hoặc hướng nhìn.
  function castHeavenBlade() {
    if (!canAct() || hero.hp <= 0 || dash.active || fight.index >= 0 || hero.jumpProgress!==undefined || windingUp()) return false;
    meditation.stop();
    const facing = directions[targetDirection() || directedInput() || hero.direction];
    const locked = flyingSwordLock();
    const aim = heavenBladeAim(hero, facing, locked && Math.hypot(locked.x - hero.x, locked.y - hero.y) > 4 ? locked : undefined);
    hero.direction = directionFromVector(aim.x, aim.y) || hero.direction;
    const cast = createHeavenBladeCast({x:hero.x, y:hero.y, aim, id:++localBladeId, owner:'local'});
    cast.direction = hero.direction;
    cast.pvp = arenaCombat() || fluidSwordMovement() && hasPvpOpponent(240);
    markCombat();
    cast.serverId = announceHeavenBlade(cast);
    if (cast.serverId && arenaCombat()) cast.awaitStartUntil = clock() + .45;
    bladeCasts.push(cast);
    hero.stride = 0;
    stopSliding();
    qiDelay = qiRecoveryDelay;
    spiritNotice = 1.6;
    showStatus('Thiên Kiếm Trảm');
    return true;
  }

  function addRemoteHeavenBlade({id, x, y, aim, pvp, caster, startAt}) {
    bladeCasts.push(Object.assign(createHeavenBladeCast({x, y, aim, id, owner:'remote'}),
      {pvp, caster, startAt, direction:directionFromVector(aim.x,aim.y), startedAt:performance.now()}));
    const oldestRemote = bladeCasts.findIndex(cast => cast.owner === 'remote');
    if (bladeCasts.length > 4 && oldestRemote >= 0) bladeCasts.splice(oldestRemote, 1);
  }

  function updateHeavenBlades(dt) {
    if (bladeFreeze > 0) { bladeFreeze -= dt; return; }       // khựng hình lúc cự kiếm chạm đất
    for (let index = bladeCasts.length - 1; index >= 0; index--) {
      const cast = bladeCasts[index];
      const local = cast.owner === 'local';
      const syncedAge = (arenaNow() - cast.startAt) / 1000;
      let elapsed = dt;
      if (Number.isFinite(syncedAge)) elapsed = Math.max(0, syncedAge - cast.t);
      else if (cast.awaitStartUntil > clock()) elapsed = Math.max(0, Math.min(dt, .08 - cast.t));
      else if (!local) elapsed = Math.max(dt, (performance.now() - cast.startedAt) / 1000 - cast.t);
      const wasStruck = cast.struck;
      cast.update(elapsed, local ? domainTargetsFor(!Number.isFinite(cast.startAt)) : [], {
        strike(target, multiplier) {
          if (target.post) hitTrainingPost(target.post,{x:cast.aim.x,y:cast.aim.y},multiplier);
          else if (target.hitDirect) target.hitDirect(multiplier);
          else target.hit?.(multiplier);
        }
      });
      if (!wasStruck && cast.struck) {
        impact.force += cast.pvp ? 1.8 : local ? 9 : 3.5;
        if (Number.isFinite(cast.startAt) && (local || Math.hypot(hero.x-cast.x,hero.y-cast.y) < 280)) {
          playCombatCue('heaven-blade-land');
        }
        if (local && !cast.pvp) bladeFreeze = .1;
      }
      if (cast.done() || (local && hero.hp <= 0 && cast.busy())) bladeCasts.splice(index, 1);
    }
  }

  function heavenBladePose(caster) {
    const cast = bladeCasts.findLast(entry => entry.busy() && (caster ? entry.pvp && entry.caster === caster : entry.owner === 'local'));
    if (!cast) return;
    const {gather, raised, strike} = heavenBladeTiming;
    if (cast.t < raised) return {type:'line', direction:cast.direction, frame:cast.t < gather * .5 ? 0 : 1, lean:-(Math.min(1, cast.t / raised) ** 1.5)};
    const follow = (cast.t - raised) / (strike - raised + .12);
    return {type:'line', direction:cast.direction, frame:follow < .5 ? 2 : 3, lean:Math.max(0, 1 - follow) ** 2};
  }

  /** Máy chủ báo mình dính Kiếm Vực: choáng (giây) và chậm (giây). */
  function applyStatus({stun = 0, slow = 0, fraction = swordDomainEffect.slowFraction} = {}) {
    const now = clock();
    if (stun > 0) {
      dismount();
      heroStatus.stun(now, stun);
      endSwordLunge();
      meditation.stop(false);
      fight.index = -1;
      fight.queued.length = 0;
      dash.requested = 0;
      dash.attacks.length = 0;
      stopSliding();
      if (hero.jumpProgress !== undefined) resetJump();
      showStatus('Bị choáng');
    }
    if (slow > 0) heroStatus.slow(now, slow, fraction);
  }

  function applyKnockdown(duration) {
    if (!(duration > 0) || hero.hp <= 0) return;
    knockedDown = true;
    recoveryAction = undefined;
    applyStatus({stun:duration});
    dash.active = false;
    hero.dashRecovery = 0;
    hero.stride = 0;
    cancelRun?.();
  }

  function heavenSwordPose() {
    const cast = heavenCasts.findLast(entry => entry.local && entry.age < entry.profile.releaseAt);
    if (!cast) return;
    const t = cast.age/cast.profile.releaseAt;
    return {type:'line',direction:cast.direction,frame:t<.39 ? 0 : t<.72 ? 1 : 2,lean:-Math.sin(Math.PI*t)};
  }

  function moonSwordPose() {
    const sweepAt = moonSwordSweepStages[0].at;
    const cast = moonCasts.findLast(entry => entry.local);
    if (!cast) return;
    if (cast.age < sweepAt) {
      const build = cast.age / sweepAt;
      return {type:'line', direction:cast.direction, frame:build < .42 ? 0 : 1, lean:-(build ** 1.5), articulated:cast.pvp};
    }
    const follow = (cast.age - sweepAt) / .18;
    if (follow < 1 && hero.x === cast.x && hero.y === cast.y && hero.direction === cast.direction) {
      return {type:'line', direction:cast.direction, frame:follow < .42 ? 2 : 3, lean:(1 - follow) ** 2};
    }
  }

  function flyingSwordPose(caster) {
    const cast = swordCasts.findLast(entry => entry.busy() && (caster ? entry.pvp && entry.caster === caster : entry.owner === 'local'));
    if (!cast) return;
    const {summon} = flyingSwordEffect;
    if (cast.t < summon) {
      const build = cast.t / summon;
      return {type:'line', direction:cast.direction, frame:build < .42 ? 0 : 1, lean:-(build ** 1.5)};
    }
    if (cast.pvp) {
      const elapsed = cast.t - summon;
      const settle = clamp((flyingSwordTiming.busy-cast.t)/.18,0,1);
      const beat = Math.sin(Math.PI*clamp(elapsed/.13,0,1)/2) * (.7+.3*Math.cos(elapsed/.18*Math.PI*2));
      return {type:'line', direction:cast.direction, frame:settle < .65 ? 3 : 2, lean:beat*settle, articulated:true};
    }
    const follow = (cast.t - summon) / .3;
    return {type:'line', direction:cast.direction, frame:follow < .42 ? 2 : 3, lean:Math.max(0, 1 - follow) ** 2};
  }

  function updateResources(dt, ambient = false) {
    if (spiritNotice > 0) {
      spiritNotice = Math.max(0, spiritNotice - dt);
      if (!spiritNotice && !hero.meditating) showStatus(idleTitle());
    }
    if (hero.hp <= 0) {
      healingWindow = 0;
      return;
    }
    const healingTime = Math.min(dt, healingWindow);
    healingWindow = Math.max(0, healingWindow - dt);
    if (hero.meditating) return;
    const {maxHp, maxQi} = hero.player.stats;
    const {combatHealingRate, qiRecoveryBonus} = spiritRootModifiers(spiritRoots());
    if (healingTime > 0 && combatHealingRate > 0 && !onlineHealth() && hero.hp < maxHp) {
      hero.hp = Math.min(maxHp, hero.hp + maxHp * combatHealingRate * healingTime);
    }
    if (ambient || !canAct()) return;
    const recoveryTime = Math.max(0, dt - qiDelay);
    qiDelay = Math.max(0, qiDelay - dt);
    if (hero.qi < maxQi) {
      hero.qi = Math.min(maxQi, hero.qi + maxQi * qiRecoveryPerSecond * (1 + qiRecoveryBonus) * recoveryTime);
    }
  }

  function landStrike(technique) {
    markCombat();
    if (fluidSwordMovement()) playCombatCue('sword-swish');
    beginSwordWind(technique, fight.direction, fight.index, arenaCombat());
    if (technique.afterimage && !reducedEffects.matches) {
      const image=spareEffect(afterimages);
      image.x=hero.x; image.y=hero.y; image.direction=fight.direction;
      image.age=0; image.life=.26; image.spriteRow=technique.spriteRow;
    }
    const axis=directions[fight.direction];
    burst(hero.x+axis.x*12,hero.y+axis.y*12,0,fight.direction,reducedEffects.matches?3:7,true);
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
      hitTrainingPost(target,axis,technique.damageMultiplier,fight.index);
      if (fight.index === techniques.length - 1) hud.onTrainingAction?.('lesson-sword');
      fight.hits++;
      fight.freeze = technique.hit.freeze;
      impact.force += technique.hit.shake;
      scatterPowder(target.x,target.y,6,fight.direction,reducedEffects.matches?3:9,98);
      if (target.type === 'rune') burst(target.x,target.y,25,fight.direction,technique.hit.particles,false);
    }
  }

  function recoverStamina(dt) {
    const {maxStamina} = hero.player.stats;
    if (hero.stamina >= maxStamina || !canAct()) return;
    const recoveryTime = Math.max(0, dt - dash.staminaDelay);
    dash.staminaDelay = Math.max(0, dash.staminaDelay - dt);
    hero.stamina = Math.min(maxStamina, hero.stamina + recoveryTime * staminaPerSecond);
  }

  function ageTrails(dt) {
    for (const image of afterimages) image.age+=dt;
    for (const ghost of dashGhosts) ghost.age+=dt;
  }

  function advanceAmbient(dt) {
    if (!(dt>0)) return;
    talisman.update(dt, hero.hp > 0);
    if (hero.bodyStance) body.update(dt,hero.hp>0 && canAct());
    updateGuardianSwords(dt,false);
    updateGoldenWolves(dt,false);
    recoverStamina(dt);
    // Suspended tabs must also age the finite combat recovery window.
    updateResources(dt,true);
    meditation.update(dt);
    recoverEnvironment(effects,dt);
    ageTrails(dt);
    tickTrainingTargets(trainingPosts,dt);
  }

  function toggleMeditation() {
    if (body.busy()) return false;
    if (hero.meditating) return meditation.stop();
    if (!canAct() || hero.hp<=0 || dash.active || fight.index>=0 || hero.jumpProgress!==undefined || windingUp()) return false;
    if (directedInput()) {
      showStatus('Dừng di chuyển để ngồi thiền');
      return false;
    }
    stopSliding();
    dash.requested=0;
    if (!meditation.start()) return false;
    dismount();
    return true;
  }

  function update(dt) {
    if (hero.hp <= 0 || hero.cultivationRite) dismount();
    if (hero.meditating && directedInput()) meditation.stop();
    talisman.update(dt, hero.hp > 0);
    if (hero.bodyStance) body.update(dt,hero.hp>0 && canAct());
    updateGuardianSwords(dt);
    updateHeavenSwords(dt);
    updateGoldenWolves(dt);
    updateMoonSwords(dt);
    updateFlyingSwords(dt);
    updateSwordDomains(dt);
    updateHeavenBlades(dt);
    hero.speedScale = heroStatus.speedScale(clock());
    hero.stunned = heroStatus.stunned(clock());
    updateResources(dt);
    recoverStamina(dt);
    meditation.update(dt);
    effects.update(dt);
    ageTrails(dt);
    tickTrainingTargets(trainingPosts, dt);
    if (!canAct() && hero.jumpProgress!==undefined) resetJump();
    hero.dashRecovery=Math.max(0,(hero.dashRecovery ?? 0)-dt/dashRecoveryDuration);
    if (knockedDown && !heroStatus.stunned(clock())) {
      const act = recoveryAction;
      knockedDown = false;
      recoveryAction = undefined;
      act?.();
    }
    if (body.busy()) return;
    const dashing=updateDash(dt);
    if (hero.jumpProgress!==undefined) {
      updateJump(dt,dashing);
      return;
    }
    hero.jumpLanding=Math.max(0,(hero.jumpLanding ?? 0)-dt);
    if (dashing) return;
    if (!canAct() || hero.meditating || windingUp()) return;
    if (fight.index < 0) {
      const fromX=hero.x, fromY=hero.y;
      move(dt);
      // Đang đi (bằng phím, bấm chuột phải hay tự chạy trên bản đồ) thì giữ hướng đi mà move() vừa đặt;
      // chỉ khi đứng yên mới quay về phía mục tiêu đang khóa.
      const moving=hero.x!==fromX || hero.y!==fromY || Boolean(hero.destination);
      const direction=moving ? hero.direction : directedInput() || targetDirection();
      if (direction) fight.direction=hero.direction=direction;
      return;
    }
    if (fight.freeze > 0) { fight.freeze -= dt; return; }
    const technique = techniques[fight.index], fluid = fluidSwordMovement();
    const previous = fight.age;
    fight.age += dt;
    const start=Math.max(0,(previous-technique.strike)/(technique.release-technique.strike));
    const finish=clamp((fight.age-technique.strike)/(technique.release-technique.strike),0,1);
    const eased=finish>start ? (1-start)**2-(1-finish)**2 : 0;
    const axis=directions[fight.direction];
    const prep = age => clamp((age - technique.cue) / (technique.strike - technique.cue),0,1)**2;
    const progress = fluid ? .78*eased + .22*(prep(fight.age)-prep(previous)) : eased;
    const advance=technique.move*progress*directionReach(axis);
    if (advance > 0 && stepInOnStrike()) stepAlong(axis.x*advance,axis.y*advance);
    if (previous < technique.strike && fight.age >= technique.strike) landStrike(technique);
    if (dash.requested && !dash.cooldown && fight.age>=technique.release && fight.freeze<=0 && startDash()) return;
    if (fight.queued.length && fight.age>=technique.chain) {
      beginAttack(fight.index+1,fight.queued.shift());
      return;
    }
    if (fluid && fight.age > technique.release && (directedInput() || hero.destination)) {
      const recoveryTime = fight.age - Math.max(previous,technique.release);
      const recovery = clamp((fight.age-technique.release)/(technique.end-technique.release),0,1);
      move(recoveryTime,.35+.65*recovery,true);
      fight.stepOut = directedInput();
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
    if (meditateButton) {
      const wait = hero.meditating ? 0 : meditation.remaining();
      const waiting = wait > 0;
      meditateButton.classList.toggle('cooldown', waiting);
      const meditateCharge = `${Math.round((1 - wait / meditationCombatWait) * 100)}%`;
      if (meditateButton.style.getPropertyValue('--charge') !== meditateCharge) meditateButton.style.setProperty('--charge', meditateCharge);
      if (meditateCountdown.hidden === waiting) meditateCountdown.hidden = !waiting;
      if (waiting) {
        const text = `${Math.ceil(wait)}s`;
        if (meditateCountdown.textContent !== text) meditateCountdown.textContent = text;
      }
    }
    const hideCombo = fight.index < 0;
    if (comboCount.hidden !== hideCombo) comboCount.hidden = hideCombo;
    if (!hideCombo) {
      const combo = `${fight.index + 1}/${techniques.length}`;
      if (comboCount.textContent !== combo) comboCount.textContent = combo;
    }
  }

  return {fight,dash,dashDuration,afterimages,dashGhosts,burst,update,updateHUD,recoverStamina,attack:attackInput,requestDash,requestJump,resetJump,
    activeSpiritRoots:spiritRoots,
    castSwordLunge, swordActionBuffer, sampleRenderFrame,
    advanceAmbient,toggleMeditation,meditationReady:meditation.ready,combatRecovery:meditation.remaining,
    stopMeditation:meditation.stop,acknowledgeMeditation:meditation.acknowledge,markCombat,toggleMount,dismount,
    absorbMonsterDamage:body.guardDamage,
    castTalisman, hasTalismanAnchor:talisman.hasAnchor,
    castBody, bodyPose:body.pose, bodyEmpowered:body.empowered, bodySeals:body.seals, bodyForm:body.form,
    setSkillAim(getAim) { skillAim = getAim; },
    talismanCastingDirection() {
      if (talismanGesture?.until > clock()) return talismanGesture.direction;
    },
    clearPracticeSkills() { skillAim = talismanGesture = undefined; talisman.clear(); body.clear(); },
    drawSpiritEffects(ctx, project, layer) {
      const aim = layer === 'back' ? skillAim?.(ctx) : undefined;
      if (hero.bodyStance) {
        if (aim) drawBodyAim(ctx,project,hero,world,aim,body.seals(),body.empowered());
        const state = body.visual();
        bodyDomainFx.draw(ctx,project,layer,state,reducedEffects?.matches);
        bodyFx.draw(ctx,project,hero,state,layer,reducedEffects?.matches);
      } else talisman.draw(ctx,project,layer,aim);
      swordFx.draw(ctx, project, layer, swordCasts);
      const now = clock();
      const stunned = remoteStunned().concat(hero.stunned && hero.hp > 0 ? [hero] : []);
      domainFx.draw(ctx, project, layer, domainCasts, stunned, now);
      bladeFx.draw(ctx, project, layer, bladeCasts);
      const guards = [...remoteGuards()];
      if (guardUntil > now && hero.hp > 0) guards.push({x:hero.x, y:hero.y, direction:hero.direction,
        jumpHeight:hero.jumpHeight ?? 0, until:guardUntil});
      guardFx.draw(ctx, project, layer, guards, now);
      moonFx.draw(ctx, project, layer, moonCasts);
      heavenFx.draw(ctx, project, layer, heavenCasts);
      drawGoldenWolf(ctx,project,layer,goldenWolves,goldenWolfSprites,reducedEffects?.matches);
      if (guardianCast || remoteGuardians.size) {
        const casts = [...remoteGuardians.values()].map(remote=>remote.cast);
        if (guardianCast) casts.push(guardianCast);
        guardianFx.draw(ctx,project,layer,casts);
      }
    },
    spiritCasterPose:() => swordDomainPose() ?? heavenBladePose() ?? flyingSwordPose() ?? moonSwordPose() ?? heavenSwordPose(),
    remoteCasterPose:id => heavenBladePose(id) ?? flyingSwordPose(id),
    pvpMotion:fluidSwordMovement,
    syncHeavenBlade({id, x, y, aim, startAt}) {
      const cast = bladeCasts.find(entry => entry.owner === 'local' && entry.serverId === id);
      if (!cast || !Number.isFinite(startAt) || cast.struck) return;
      Object.assign(cast, {x, y, aim, startAt, direction:directionFromVector(aim.x, aim.y)});
    },
    settleHeavenBlade(id,result,caster) {
      const cast = bladeCasts.find(entry => entry.pvp && (caster ?
        entry.owner === 'remote' && entry.caster === caster && entry.id === id :
        entry.owner === 'local' && entry.serverId === id));
      if (!cast) return;
      cast.result = result;
      if (!caster && cast.busy() && result !== 'hit') {
        showStatus(result === 'blocked' ? 'Thiên Kiếm Trảm · Bị đỡ · Hở thế' : 'Thiên Kiếm Trảm · Trượt · Hở thế');
      }
    },
    castHeavenSword, castGoldenWolf, syncGoldenWolf,
    castGuardianSword, addRemoteGuardianSword,
    launchLocalGuardianSword(index,x,y,follow) {
      if (guardianCast) launchGuardianSword(guardianCast,index,{x,y},follow);
    },
    launchRemoteGuardianSword(id,index,x,y,follow) {
      const remote = remoteGuardians.get(id);
      if (remote) launchGuardianSword(remote.cast,index,{x,y},follow);
    },
    removeRemoteGuardianSword:id=>remoteGuardians.delete(id),
    addRemoteHeavenSword(x,y,seed,rank) {
      if (heavenCasts.filter(cast => !cast.local).length >= 8) {
        heavenCasts.splice(heavenCasts.findIndex(cast => !cast.local),1);
      }
      heavenCasts.push({x,y,seed,age:0,profile:getHeavenSwordProfile(rank),local:false});
    },
    castSwordDomain, addRemoteSwordDomain, applyStatus, applyKnockdown, castSwordGuard, guardBroken, castHeavenBlade, addRemoteHeavenBlade,
    clearSlow:heroStatus.clearSlow,
    applyLocalStatus:(first)=>applySwordDomainStatus(heroStatus, clock(), first),
    castMoonSword, addRemoteMoonSword(x,y) { moonCasts.push({x,y,age:0,local:false}); },
    castFlyingSword, addRemoteFlyingSword,
    clearSpiritEffects() { skillAim = talismanGesture = undefined; talisman.clear(); body.clear(); swordCasts.length=0; moonCasts.length=0; heavenCasts.length=0; goldenWolves.length=0; guardianCast=undefined; domainCasts.length=0; bladeCasts.length=0; heroStatus.clear(); knockedDown=false; recoveryAction=undefined; guardUntil=0; healingWindow=0; },
    hasSpiritNotice:()=>spiritNotice>0};
}
