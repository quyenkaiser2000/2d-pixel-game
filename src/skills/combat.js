import {totalCombatPower} from '../characters/character-power.js';
import {drawDaoEffects} from '../effects/dao-fx.js';
import {createDaoClient} from './dao-client.js';
import {isDaoGuard} from './dao-combat.js';
import { swordSkillPower } from './sword-study.js';
import { comprehensionEarly } from './comprehension.js';
import { cultivationPoints } from './skill-grades.js';
import {appendRemoteCast,createSwordCrowdFx} from '../effects/sword-crowd-fx.js';
import {graphics} from '../engine/graphics.js';
import {isMounted} from '../characters/mounts.js';
import { spiritRootModifiers } from '../characters/spirit-root-passives.js';
import {endCombatCue,playCombatCue} from '../effects/combat-sound.js';
import {swordFighter,swordKick} from '../effects/sword-response.js';
import {createBodyCombat} from './body-combat.js';
import {createBodyCombatFx, drawBodyAim} from '../effects/body-combat-fx.js';
import {createBodyDomainFx} from '../effects/body-domain-fx.js';
import { createTalismanCombat, returnTalisman } from './talisman.js';
import { clamp } from '../engine/pixels.js';
import { directions, directionFromVector, directionReach } from '../characters/directions.js';
import { strikeTrainingTarget, tickTrainingTargets, trainingTargetKey } from '../npcs/training-target.js';
import { calculateHitDamage, dashStaminaCost } from './combat-stats.js';
import { castFoundationEffect, foundationDashCost, foundationSwift, foundationValues, tickFoundation } from './foundation-skills.js';
import {castLockDuration, castMoveRate, dashAttackWindow, meleeMoveRate, swordInputWindow as inputWindow} from './sword-motion.js';
import {swordCastPose, castPoseDuration, riftChargePose} from './sword-poses.js';
import {advanceSwordArt, artContains, pullPoint, riftContains, riftProgress, riftRange, swordArts} from './sword-arts.js';
import {swordForm} from './sword-forms.js';
import {drawSwordArts} from '../effects/sword-arts-fx.js';
import {pickSwordTarget} from './sword-target.js';
import {createSwordAim} from './sword-aim.js';
import {drawSwordAim} from '../effects/sword-aim.js';
import { swordRestartDelays, techniques } from './sword-combo.js';
import { recordSwordDash, recordSwordHit, resetSwordPassives } from './sword-practice.js';
import { spareEffect } from '../effects/pool.js';
import { recoverEnvironment } from '../effects/background-recovery.js';
import { createMeditation, meditationCombatWait } from './meditation.js';
import { createFlyingSwordCast, flyingSwordEffect, flyingSwordSkillId, pickFlyingSwordTarget } from './flying-sword.js';
import { applySwordDomainStatus, createStatus, createSwordDomainCast, swordDomainEffect, swordDomainSkillId, swordDomainTiming } from './sword-domain.js';
import { domainGrade, domainRank } from './tuyet-hoc.js';
import { combatThreats } from './combat-threats.js';
import { createSwordDomainFx } from '../effects/sword-domain-fx.js';
import { swordGuardEffect, swordGuardSkillId } from './sword-guard.js';
import { createSwordGuardFx, guardSwordScale } from '../effects/sword-guard-fx.js';
import { createFlyingSwordFx, flyingSwordScales, seedEvents } from '../effects/flying-sword-fx.js';
import { createHeavenBladeCast, heavenBladeAim, heavenBladeEffect, heavenBladeLockEnd, heavenBladeSkillId, heavenBladeTiming } from './heaven-blade.js';
import { createHeavenBladeFx, heavenBladeSwordScales } from '../effects/heaven-blade-fx.js';
import { warmSwordSprites } from '../effects/sword-sprite.js';
import { qiArt, riteArt, stamp } from '../effects/qi-art.js';
import { moonSwordSkill, moonSwordLife, moonSwordRecallStage, advanceMoonSword } from './moon-sword.js';
import { createMoonSwordFx } from '../effects/moon-sword-fx.js';
import { advanceHeavenSword, getHeavenSwordProfile, heavenSwordSeed, heavenSwordSkill } from './heaven-sword.js';
import { createHeavenSwordFx } from '../effects/heaven-sword-fx.js';
import {advanceSwordSweep, swordSweepContains, swordSweepEffect, swordSweepSkill} from './sword-sweep.js';
import {createSwordSweepFx} from '../effects/sword-sweep-fx.js';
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

export function createCombat({hero, move, stopSliding, cancelRun}, world, input, effects, hud, {
  clock=()=>performance.now()/1000,
  canAct:canActBase=()=>true,
  inSwordCastZone=()=>true,
  targetDirection=()=>0,
  acquireBasicAttackTarget=()=>{},
  // Trả về danh sách mục tiêu trúng ở máy hoặc boolean cho bản đồ chỉ có một quái.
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
  announceFoundation=()=>undefined,
  // Thiên Kiếm Trảm: báo máy chủ khi thi triển (người chơi do máy chủ tính).
  announceHeavenBlade=()=>undefined,
  arenaCombat=()=>false,
  arenaNow=()=>NaN,
  announceMoonSword=()=>{},
  announceHeavenSword=()=>{},
  announceDao=()=>undefined, daoActor=()=>undefined, daoNow=()=>performance.now(),
  reduceSwordDash=ms=>hud.reduceSwordDash?.(hero.player,ms),
  announceSwordArt=()=>undefined, swordArtVictim=()=>false, swordArtAtlas, swordImpactAtlas, daoAtlases,
  beginRiftCharge:announceCharge=()=>{}, cancelRiftCharge:announceCancel=()=>{},
  announceSwordSweep=()=>undefined,
  announceGuardianSword=()=>{},
  announceSwordLunge=()=>{},
  announceDash=()=>{},
  announceJump=()=>{},
  stepInOnStrike=()=>true,
  fluidSwordMovement=()=>false,
  pvpActive=fluidSwordMovement,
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
  let knockedDown = false, recoveryAction;
  const canAct = () => canActBase() && !heroStatus.stunned(clock());
  const spiritRoots=()=>onlineHealth() ? hero.player.spiritRoots : hero.player.testSpiritRoots ?? hero.player.spiritRoots;
  const meditation=createMeditation(hero,{canAct,send:meditateOnline,showStatus,idleTitle,spiritRoots});
  // Truy Phong Bộ giảm thể lực mỗi lần lướt.
  const dashCost = () => foundationDashCost(hero.player, dashStaminaCost);
  const fight = { index:-1, age:0, queued:[], direction:hero.direction, freeze:0, hits:0 };
  let comboAge=0, nextOpening=0;
  const openerDelay = () => hero.bodyStance || hero.talismanStance ? 0 : Math.max(0,nextOpening-comboAge);
  const afterimages = Array.from({length:4}, () => ({age:0, life:0}));
  const dashGhosts = Array.from({length:12}, () => ({age:0, life:0}));
  const swordCasts = [];                     // phi kiếm đang bay: của mình và của người khác cùng map
  const moonCasts = [];
  const heavenCasts = [];
  const artCasts = [];
  // Move the gold shockwaves and cracks below actors on contact. Until
  // then the fan needs to stay above scenery, just behind the caster.
  const groundArt = c => c.action==='star-vortex' ||
    (c.action==='myriad-swords' && c.age>=swordArts[c.action].effect.impactAt);
  let riftCharge;
  const swordSweeps = [];
  let guardianCast;
  const remoteGuardians = new Map();
  let slowAbilityFrames = 0;
  const drawCrowd = createSwordCrowdFx();
  const abilityDetail = {get matches() {
    return reducedEffects.matches || graphics.skills === 'low' ||
      (graphics.skills === 'auto' && slowAbilityFrames >= 4);
  }};
  const swordFx = createFlyingSwordFx(abilityDetail);
  const domainCasts = [];
  const domainFx = createSwordDomainFx(abilityDetail);
  const bodyDomainFx = createBodyDomainFx();
  const bodyFx = createBodyCombatFx();
  let localDomainId = 0;
  const bladeCasts = [];
  const bladeFx = createHeavenBladeFx(abilityDetail);
  let localBladeId = 0;
  const guardFx = createSwordGuardFx(reducedEffects);
  let guardUntil = 0;
  const qiAtlases = {qi:daoAtlases?.pixel, rite:swordArtAtlas};
  const moonFx = createMoonSwordFx(abilityDetail);
  const sweepFx = createSwordSweepFx(abilityDetail);
  const heavenFx = createHeavenSwordFx(abilityDetail);
  const guardianFx = createGuardianSwordFx(abilityDetail);
  warmSwordSprites([...heavenBladeSwordScales, ...flyingSwordScales, guardSwordScale]);
  let localCastId = 0;
  let qiDelay = 0, spiritNotice = 0, healingWindow = 0;
  let lungeHits;
  const practicingSword = () => hero.player.classId === 'kiem-tu' && swordFighter(hero);
  // Cọc trên bản đồ PK có thể nằm giữa quái và người chơi. Chỉ tính thực chiến
  // từ máy chủ ở đây, tránh một chiêu nhận thưởng từ cả hai nguồn.
  const canPracticeOnPosts = () => !onlineHealth() || !pvpActive();

  const dashDuration=dashDodgeSeconds, dashCooldown=.58;

  const dash={
    active:false,age:0,cooldown:0,direction:1,requested:0,requestedDirection:0,
    attacks:[],resumeIndex:0,resumeUntil:0,ghostTick:0,staminaDelay:0,
    swordLunge:false,duration:dashDuration
  };
  const jump = {direction:0, speed:1, usedDash:false, attack:undefined};
  const resumingCombo = () => dash.resumeUntil>0 && dash.resumeIndex>0;

  function sampleRenderFrame(elapsed) {
    if (!Number.isFinite(elapsed) || elapsed > 250 || !(swordCasts.length || domainCasts.length || bladeCasts.length || moonCasts.length || heavenCasts.length || artCasts.length || swordSweeps.length || guardianCast || remoteGuardians.size)) slowAbilityFrames = 0;
    else if (elapsed > 29) slowAbilityFrames = Math.min(16,slowAbilityFrames+1);
    else slowAbilityFrames = Math.max(0,slowAbilityFrames-.25);
  }

  function dismount(combat=false) {
    if (!isMounted(hero.mounted)) return;
    hero.combatMount = combat ? hero.mounted : undefined;
    hero.mounted = undefined;
    hero.stride = 0;
    hero.moved = 0;
    stopSliding();
  }

  function markCombat(contact = false) {
    dismount(true);
    meditation.markCombat();
    if (contact) healingWindow = meditationCombatWait;
  }

  function directedInput() {
    const {x,y}=input.axes();
    return directionFromVector(x,y);
  }

  // Pin aim when an input is buffered, but resolve the target position at release.
  // A changed/expired lock must not redirect a queued shot to a different actor.
  let bufferedAim;
  function captureSwordAim() {
    const direction=directedInput();
    return {direction, facing:hero.direction, key:flyingSwordLock(direction)?.key};
  }

  function withSwordAim(aim,perform) {
    if (aim.key !== flyingSwordLock(aim.direction)?.key) return false;
    bufferedAim=aim;
    try { return perform(); }
    finally { bufferedAim=undefined; }
  }

  const aimedInput = () => bufferedAim?.direction ?? directedInput();
  const aimedFacing = () => aimedInput() || bufferedAim?.facing || hero.direction || 2;
  function aimedTarget(range) {
    return flyingSwordLock(aimedInput()) ??
      pickSwordTarget(hero,directions[aimedFacing()],flyingSwordTargets(),range,canWalk);
  }
  const {previewSwordAim,quickSwordAim,lockedPlayerPoint,resolve:resolveAim}=createSwordAim(hero,world,
    ()=>swordTargetsFor({owner:'local',includePlayers:true}),flyingSwordLock,riftAxis);

  // One committed cast governs movement and the gesture. Its projectiles can
  // outlive it. Shields and companions never displace a major cast.
  let casting, quickGesture;
  const castAge = cast => cast.t ?? cast.age;
  function commitCast(action,cast) {
    casting={action,cast};
    // Hoành Tảo chỉ lấy đà lúc này, tiếng quét vang đúng lúc kiếm lướt qua.
    if (!cast.dao) playCombatCue(action==='sword-sweep' ? 'sword-swing-heavy' : action);
    meditation.stop();
    fight.index=-1;
    fight.queued.length=0;
    fight.freeze=0;
    dash.requested=0;
    dash.resumeUntil=0;
    hero.dashRecovery=0;
    if (!castMoveRate(action,0)) {
      stopSliding();
      hero.stride=0;
    }
  }

  function castLockLeft() {
    if (!casting) return 0;
    const {action,cast}=casting;
    const end=cast.dao ? cast.lock ?? .2 : action==='heaven-blade' ? heavenBladeLockEnd(cast) : castLockDuration[action];
    return Math.max(0,end-castAge(cast));
  }
  const windingUp = () => castLockLeft()>0;
  const recovering = () => fight.index>=0 && fight.age<techniques[fight.index].release;
  const canStartAction = () => canAct() && hero.hp>0 && !dash.active && !recovering() &&
    hero.jumpProgress===undefined && !windingUp();

  function checkSwordZone() {
    if (inSwordCastZone()) return true;
    spiritNotice=1.2;
    showStatus('Vào khu giao chiến để dùng kiếm kỹ');
    return false;
  }
  const canStartCast = () => canStartAction() && checkSwordZone();

  function spiritCasterPose() {
    if (hero.hp<=0 || hero.stunned) return;
    if (casting) {
      const {action,cast}=casting;
      const pose=swordCastPose(action,castAge(cast),cast.direction);
      if (pose) return pose;
    }
    if (riftCharge) return riftChargePose(clock()-riftCharge.at,riftCharge.direction || hero.direction);
    if (quickGesture) return swordCastPose(quickGesture.action,clock()-quickGesture.at,quickGesture.direction);
  }

  const dao=createDaoClient({hero,world,hud,now:daoNow,resolvePlayer:daoActor,reduceDash:reduceSwordDash,
    targets:()=>swordTargetsFor({owner:'local',includePlayers:true}),resolveAim,aimedTarget,aimedFacing,
    canAct,canPracticeOnPosts,announce:announceDao,hitSwordTarget,
    commit(id,name) {
      const blocking=isDaoGuard(id);
      const thrust=id==='luu-tinh-kiem' || id==='kinh-hong-nhat-thuan' || id==='phong-loi-bo-kiem';
      markCombat();
      const cleave=id==='nhat-kiem-khai-thien';
      commitCast(blocking ? 'sword-guard' : cleave ? 'heaven-blade' : thrust ? 'moon-sword' : 'guardian-sword',
        {dao:true,age:0,direction:hero.direction,...(cleave && {lock:heavenBladeTiming.busy})});
      qiDelay=qiRecoveryDelay;
      spiritNotice=1.2;
      playCombatCue(id);
      showStatus(name);
    }
  });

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
    if (!canStartAction() || hero.jumpLanding>.04) return false;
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
    if (bufferKnockdownRecovery(requestDash)) return true;
    const sword=!hero.bodyStance && !hero.talismanStance;
    if (body.busy() || !canAct() || hero.hp<=0 || hero.stamina<dashCost() || dash.active || dash.cooldown>(sword ? inputWindow : .12)) return false;
    if (castLockLeft()>inputWindow) return false;
    meditation.stop();
    // Không bấm hướng (vd. đang chạy bằng chuột): lướt theo hướng nhân vật đang đi/đang quay mặt.
    dash.requestedDirection=directedInput() || hero.direction || fight.direction;
    if (hero.jumpProgress!==undefined) {
      return !jump.usedDash && !dash.cooldown && (1-hero.jumpProgress)*jumpDuration>=.06 && startDash(true);
    }
    dash.requested=sword ? Math.max(inputWindow+.02, recovering() ? techniques[fight.index].release-fight.age+.05 : 0) : .55;
    if (!windingUp() && !recovering() && !dash.cooldown) return startDash();
    return true;
  }

  function dashDust(x,y,direction,count) {
    if (!emitsDashDust(x,y)) return;
    scatterPowder(x,y,0,-direction,count,30);
  }

  function startDash(inAir=false) {
    dash.requested=0;
    if (!canAct() || hero.stamina < dashCost()) return false;
    hero.stamina-=dashCost();
    spiritNotice=0;
    dash.staminaDelay=staminaRecoveryDelay;
    dash.cooldown=dashCooldown;
    dash.resumeIndex=fight.index>=0 && fight.index<techniques.length-1 ? fight.index+1:0;
    dash.resumeUntil=.54;
    beginDash(dash.requestedDirection,inAir);
    if (swordFighter(hero)) {
      dash.localStart=performance.now();
      dash.arenaStart=arenaCombat() ? arenaNow() : undefined;
      if (practicingSword()) recordSwordDash(hero);
      playCombatCue('sword-dash');
    }
    announceDash();
    hud.onTrainingAction?.('lesson-dash');
    if (!inAir) dashDust(hero.x,hero.y,dash.direction,reducedEffects.matches?2:9);
    showStatus(`${inAir?'Lướt trên không':'Lướt'} · ${directions[dash.direction].label}`);
    return true;
  }

  function beginDash(direction,inAir,swordLunge=false) {
    dismount(swordLunge);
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

  function castSwordLunge(manual) {
    if (!canStartCast()) return false;
    const selected=manual && resolveAim('sword-lunge',manual);
    if (manual && !selected) return false;
    const locked=!manual && aimedTarget(phaPhongKiemEffect.distance);
    const aimX=locked ? locked.x-hero.x : 0;
    const aimY=locked ? locked.y-hero.y : 0;
    const targetDistance=Math.hypot(aimX,aimY);
    const aimAtLock=Number.isFinite(targetDistance) && targetDistance>1;
    const direction=selected ? directionFromVector(selected.x,selected.y) :
      (aimAtLock && directionFromVector(aimX,aimY)) || targetDirection() || aimedFacing();
    const axis=selected || (aimAtLock ? {x:aimX/targetDistance,y:aimY/targetDistance} : directions[direction]);
    if (!canWalk(hero.x+axis.x*2,hero.y+axis.y*2)) return false;

    meditation.stop();
    markCombat();
    qiDelay=qiRecoveryDelay;
    spiritNotice=0;
    dash.requested=0;
    dash.resumeIndex=0;
    dash.resumeUntil=0;
    beginDash(direction,false,true);
    lungeHits=new Set();
    const {distance,passDistance}=phaPhongKiemEffect;
    dash.swordAim=axis;
    dash.swordTravel=aimAtLock && targetDistance<=distance ? Math.max(distance,targetDistance+passDistance) : distance;
    announceSwordLunge(direction,axis,manual ? true : undefined);
    showStatus(phaPhongKiemSkill.name);
    return true;
  }

  function swordActionBuffer(action,cooldown=0) {
    if (!canAct() || hero.hp<=0 || body.busy() || hero.bodyStance || hero.talismanStance) return 0;
    if (action==='basic-attack' && !windingUp()) {
      // Reserve one fresh J throughout the finisher's recovery. The shared
      // buffer rechecks the target and discards the input on blur or stun.
      const finishing=fight.index===techniques.length-1 && !recovering();
      if ((fight.index>=0 && !finishing) || hero.jumpProgress!==undefined || resumingCombo()) return 0;
      const delay=openerDelay();
      return delay>0 ? Math.max(inputWindow,delay)+.05 : 0;
    }
    const instant = action==='guardian-sword' || action==='sword-guard';
    const remaining = instant ? cooldown : Math.max(cooldown,castLockLeft(),
      dash.active ? dash.duration-dash.age : 0,
      hero.jumpProgress!==undefined ? (1-hero.jumpProgress)*jumpDuration : 0,
      recovering() ? techniques[fight.index].release-fight.age : 0);
    // A press near the end of a lock survives one more simulation step.
    return remaining>0 && remaining<=inputWindow ? inputWindow+.02 : 0;
  }

  function endSwordLunge() {
    if (!dash.swordLunge) return;
    dash.active=false;
    dash.swordLunge=false;
    dash.swordAim=undefined;
    lungeHits=undefined;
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

  function hitTrainingPost(post, axis, multiplier, techniqueIndex, forcedCritical=false) {
    // Match the skill panel's 0-defense reference on dummies with no health or defenses.
    const attack = hero.player.stats.attack;
    const damaging = multiplier > 0 && attack > 0;
    const critical = post.type !== 'rune' && damaging && (forcedCritical || rollTrainingCritical() < trainingCriticalChance);
    const amount = calculateHitDamage(multiplier * (critical && !forcedCritical ? trainingCriticalMultiplier : 1),attack,0);
    strikeTrainingTarget(post,axis,techniqueIndex,{damaging,amount,critical});
    if (critical && swordFighter(hero)) {
      const direction=directionFromVector(axis.x,axis.y) || hero.direction;
      effects.accent?.(post.x-axis.x*8,post.y-axis.y*4,30,direction,'critical');
      swordKick(effects,'critical',direction);
      playCombatCue('sword-critical');
    }
    return damaging;
  }

  // Một lần thi triển có thể trúng nhiều mục tiêu và nhiều nhịp. Chỉ ghi nhận
  // sát thương xử lý tại đây. Mục tiêu mạng chờ xác nhận riêng từ máy chủ.
  function hitSwordTarget(skillId,cast,target,axis,multiplier,{direct=true,precision=false,args=[],critical=false}={}) {
    let accepted;
    if (practicingSword() && !target.serverOwned && !(typeof target.key==='string' && target.key.startsWith('p:')) &&
        (target.post ? canPracticeOnPosts() : target.hit || target.hitSkill || target.hitDirect)) {
      ({multiplier,critical}=dao.impact(skillId,cast,target,multiplier,critical));
    }
    // Lực bất tòng tâm: chiêu học trước mốc phát huy đủ chỉ ra một phần uy lực.
    multiplier*=swordSkillPower(cultivationPoints(hero.player?.tier),skillId,comprehensionEarly(hero.player));
    // Pass the original cast through every pulse and target of a tower skill.
    let opening=direct;
    if (direct && (target.hitDirect || target.hitSkill) &&
        (skillId===moonSwordSkill.id || skillId===flyingSwordSkillId || cast.swordId || Object.hasOwn(swordArts,cast.action))) {
      const hits=cast.directHits ??= new Set();
      opening=!hits.has(target.key);
      hits.add(target.key);
    }
    if (target.post) accepted=hitTrainingPost(target.post,axis,multiplier,undefined,critical);
    else if (target.hitSkill) accepted=target.hitSkill(cast,multiplier,direct,opening,critical);
    else if (direct && target.hitDirect) accepted=critical ? target.hitDirect(multiplier,opening,true) : target.hitDirect(multiplier,opening);
    else if (target.hit) accepted=target.hit(multiplier,...args);
    else return;
    if (accepted===false) return false;
    if ((!target.post || canPracticeOnPosts()) && !target.serverOwned && typeof target.key==='string' &&
        !target.key.startsWith('p:') && practicingSword()) {
      recordSwordHit(hero,skillId,cast.source ?? cast,{targetKey:target.key,training:Boolean(target.post) || onlineHealth(),
        precision,empowered:Boolean(cast.empowered)});
    }
    return true;
  }

  // Phá Phong xuyên qua ai thì để lại trên người đó một nhát cắt.
  const lungeCuts = [];
  function drawLungeCuts(ctx, project) {
    const now = performance.now();
    while (lungeCuts.length && now-lungeCuts[0].at>=300) lungeCuts.shift();
    for (const {x,y,angle,at} of lungeCuts) {
      const u = (now-at)/300, [sx,sy] = project(x,y,18);
      stamp(ctx,qiAtlases.qi,qiArt.burst(Math.floor(u*8)),sx,sy,74,74,{angle,alpha:1-u*u});
      stamp(ctx,qiAtlases.rite,riteArt.cut,sx,sy,104,22*(1-u),{angle:angle-.75,alpha:1-u,light:true});
    }
  }

  function strikeAlongLunge(from,axis) {
    for (const target of pveSwordTargets()) {
      if (lungeHits.has(target.key) || !swordLungeHits(from,hero,axis,target) || !swordPathClear(from,target)) continue;
      lungeHits.add(target.key);
      hitSwordTarget(phaPhongKiemSkill.id,lungeHits,target,axis,phaPhongKiemEffect.damageMultiplier);
      swordKick(effects,'sword-lunge',dash.direction);
      lungeCuts.push({x:target.x,y:target.y,angle:Math.atan2(axis.y,axis.x),at:performance.now()});
      playCombatCue('sword-heavy');
      burst(target.x,target.y,18,dash.direction,reducedEffects.matches?3:8,true);
    }
  }

  function updateDash(dt) {
    dash.cooldown=Math.max(0,dash.cooldown-dt);
    dash.requested=Math.max(0,dash.requested-dt);
    dash.resumeUntil=Math.max(0,dash.resumeUntil-dt);
    if (!dash.active && dash.requested && !dash.cooldown && !windingUp()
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
        dash.age >= phaPhongKiemEffect.windup) playCombatCue('sword-lunge');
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
      ghost.progress=activeDashProgress(dash.age);
      ghost.poseTime=dash.swordLunge ? clamp((dash.age-phaPhongKiemEffect.windup)/(dash.duration-phaPhongKiemEffect.windup),0,1)
        : clamp(dash.age/dash.duration,0,1);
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
    // Preserve the intent of each queued swing even if Auto stops before impact.
    fight.huntOnly=direction?.huntOnly===true;
    if (fight.huntOnly) direction=direction.facing;
    if (index===0) comboAge=0;
    nextOpening=swordRestartDelays[index];
    const inputDirection = direction || aimedInput();
    acquireBasicAttackTarget(inputDirection);
    markCombat();
    spiritNotice=0;
    const facing=inputDirection || bufferedAim?.facing || hero.direction || fight.direction;
    const lock=targetDirection();
    const soft=!lock && pickSwordTarget(hero,directions[facing],flyingSwordTargets(),techniques[index].reach,canWalk);
    fight.direction=lock || (soft && directionFromVector(soft.x-hero.x,soft.y-hero.y)) || facing;
    fight.stepIn = fight.index < 0 ? hero.stride : 0;
    fight.stepOut = 0;
    fight.index = index;
    fight.age = 0;
    fight.freeze = 0;
    hero.dashRecovery=0;
    hero.direction=fight.direction;
    showStatus(`${index+1}/${techniques.length} · ${techniques[index].name} · ${directions[fight.direction].label}`);
  }

  function attackInput(options) {
    const huntOnly=options?.huntOnly===true;
    const queuedAim=()=>huntOnly ? {huntOnly,facing:aimedInput()} : aimedInput();
    if (!canAct() || hero.hp<=0 || windingUp()) return false;
    // A dash can continue an existing combo. A fresh opener, even after a
    // dash into a wall, must wait. Aerial input is executed only on landing.
    const landingIn=hero.jumpProgress===undefined ? 0 : (1-hero.jumpProgress)*jumpDuration;
    if (fight.index<0 && !resumingCombo() && openerDelay()>landingIn) return false;
    meditation.stop();
    if (hero.jumpProgress!==undefined) {
      if (jump.attack!==undefined) return false;
      jump.attack=queuedAim();
      return true;
    }
    if (dash.active) {
      if (dash.attacks.length>=techniques.length-dash.resumeIndex) return false;
      dash.attacks.push(queuedAim());
    } else if (fight.index===-1) {
      beginAttack(dash.resumeUntil>0?dash.resumeIndex:0,huntOnly?{huntOnly}:undefined);
      dash.resumeUntil=0;
    } else {
      if (fight.queued.length>=techniques.length-1-fight.index) return false;
      fight.queued.push(queuedAim());
    }
    return true;
  }

  function swordTargetsFor(cast) {
    if (cast.owner!=='local') return cast.remoteTargets?.() ?? [];
    const actors=flyingSwordTargets(cast.x===undefined ? hero : cast,cast.includePlayers);
    if (!trainingPosts.length) return actors;
    const posts=trainingPosts.map((post,index)=>({key:trainingTargetKey(index),x:post.x,y:post.y-2,radius:13,post}));
    return posts.concat(actors);
  }

  function beginRiftCharge() {
    if (!canAct() || hero.hp<=0 || !swordFighter(hero) || hero.player.classId!=='kiem-tu') return false;
    riftCharge={at:clock()};
    playCombatCue('rift-charge');
    announceCharge();
    return true;
  }

  function cancelRiftCharge() {
    if (!riftCharge) return;
    riftCharge=undefined;
    endCombatCue('rift-charge');
    announceCancel();
  }

  function riftAxis() {
    const target=aimedTarget(swordArts['rift-slash'].effect.range);
    if (target) {
      const dx=target.x-hero.x, dy=target.y-hero.y;
      const length=Math.hypot(dx,dy);
      if (length>=1) return {x:dx/length,y:dy/length};
    }
    return directions[targetDirection() || aimedFacing()];
  }

  // Giữ dòng báo một lúc, nếu không tên địa danh sẽ thay nó ngay khung hình sau.
  function showOutOfReach(name) {
    spiritNotice=1.6;
    showStatus(`Mục tiêu ngoài tầm ${name}`);
  }

  function castSwordArt(action,manual,empowered=false) {
    if (!Object.hasOwn(swordArts,action) || !swordFighter(hero) ||
        hero.player.classId!=='kiem-tu' || !canStartCast()) return false;
    const {id,name,effect}=swordArts[action];
    const aim=manual && resolveAim(action,manual);
    if (manual && !aim) return false;
    let x,y,charge=0;
    if (action==='rift-slash') {
      const axis=aim || riftAxis();
      if (!Number.isFinite(manual?.charge ?? 0)) return false;
      charge=clamp(manual?.charge ?? 0,0,1);
      const reach=riftRange(charge);
      ({x,y}=traceWalk(canWalk,hero.x,hero.y,axis.x*reach,axis.y*reach,1));
      if (Math.hypot(x-hero.x,y-hero.y)<2) return false;
      riftCharge=undefined;
      endCombatCue('rift-charge');
    } else {
      const target=aim || aimedTarget(effect.range);
      const facing=directions[aimedFacing()];
      x=target?.x ?? clamp(hero.x+facing.x*effect.defaultReach,0,(world.mapWidth ?? Infinity)-1);
      y=target?.y ?? clamp(hero.y+facing.y*effect.defaultReach,0,(world.mapHeight ?? Infinity)-1);
      if (Math.hypot(x-hero.x,y-hero.y)>effect.range) {
        spiritNotice=1.6;
        showStatus(`Mục tiêu ở ngoài tầm ${name}`);
        return false;
      }
    }
    hero.direction=directionFromVector(x-hero.x,y-hero.y) || aimedFacing();
    // A volley keeps its form even if the player later changes loadouts.
    const form=swordForm(hero.player.skillBook.sword,id);
    const cast={action,scale:dao.scale(),age:0,local:true,origin:{x:hero.x,y:hero.y},x,y,direction:hero.direction,charge,
      form,empowered:empowered===true};
    artCasts.push(cast);
    markCombat();
    commitCast(action,cast);
    qiDelay=qiRecoveryDelay;
    spiritNotice=effect.impactAt+.25;
    cast.serverId=announceSwordArt(cast);
    showStatus(cast.empowered ? name+' · Kiếm Ý' : name);
    return true;
  }

  function syncSwordArt(event,local) {
    const {action,c,a,origin,x,y,direction,charge,at,empowered=false,form=null}=event;
    if (!Object.hasOwn(swordArts,action)) return;
    if (local) {
      const cast=artCasts.find(entry=>entry.local && entry.serverId===c && entry.action===action);
      if (cast && !cast.impacted) Object.assign(cast,{x,y,direction,charge,startAt:at,empowered,form});
      return;
    }
    playCombatCue(action,{...(origin ?? {x,y}),gain:.85});
    appendRemoteCast(artCasts,{action,age:0,origin,x,y,direction,charge,startAt:at,caster:a,local:false,empowered,form});
  }

  // Mark the part of the path actually crossed this step. The delayed cut
  // follows those same actors, even if they leave the lane before impact.
  function advanceRift(cast,previous) {
    if (cast.impacted) return;
    const start=riftProgress(previous), progress=riftProgress(cast.age);
    if (!progress) return;
    // A remote blade can warn this player. Only the server deals PvP damage.
    if (!cast.local && !swordArtVictim()) return;
    const targets=cast.local ? swordTargetsFor({owner:'local',includePlayers:true}) : [{key:'p:self',x:hero.x,y:hero.y}];
    const marks=cast.marks ??= new Set();
    if (progress>start && !cast.blocked && (!cast.local || canAct())) {
      const at=t=>({x:cast.origin.x+(cast.x-cast.origin.x)*t,y:cast.origin.y+(cast.y-cast.origin.y)*t});
      const origin=cast.local ? {x:hero.x,y:hero.y} : at(start);
      const segment={origin,...at(progress)};
      if (cast.local) {
        cast.blocked=!stepAlong(segment.x-hero.x,segment.y-hero.y,1);
        if (cast.blocked) {
          segment.x=cast.x=hero.x;
          segment.y=cast.y=hero.y;
        }
      }
      for (const target of targets) {
        if (target.protected || target.ko || target.hp<=0 || marks.has(target.key)) continue;
        // Network mob coordinates already describe the nearest hit point.
        const point=target.post ?? target;
        const extra=target.aimX!==undefined || target.key.startsWith('p:') ? 0 : target.radius;
        if (!riftContains(segment,point,extra)) continue;
        if (traceWalk(canWalk,origin.x,origin.y,point.x-origin.x,point.y-origin.y,1).blocked) continue;
        marks.add(target.key);
      }
    }
    cast.markedTargets=targets.filter(target=>marks.has(target.key));
  }

  function updateSwordArts(dt,active=true) {
    for (let i=artCasts.length-1;i>=0;i--) {
      const cast=artCasts[i];
      if (cast.local && hero.hp<=0) {
        if (casting?.cast===cast) casting=undefined;
        artCasts.splice(i,1);
        continue;
      }
      const {action,age:previous}=cast;
      const timing=swordArts[action].effect;
      const synced=(arenaNow()-cast.startAt)/1000;
      cast.age=Number.isFinite(synced) ? Math.max(previous,synced) : previous+dt;
      if (active && action==='rift-slash') advanceRift(cast,previous);
      if (active && cast.local && action==='star-vortex') {
        const pulling=Math.min(cast.age,timing.impactAt)-Math.max(previous,timing.pullAt);
        if (pulling>0) for (const target of pveSwordTargets()) {
          if (!target.pull || target.boss || !artContains(cast,target,target.radius)) continue;
          target.pull(pullPoint(cast,target,pulling));
        }
      }
      advanceSwordArt(cast,cast.age,(multiplier,final)=>{
        if (!active) return;
        playCombatCue(final ? action+'-hit' : 'sword-wave',cast);
        if (!cast.local) return;
        if (final) swordKick(effects,action,cast.direction);
        const rift=action==='rift-slash';
        for (const target of rift ? cast.markedTargets ?? [] : pveSwordTargets()) {
          if (target.key.startsWith('p:') || target.ko || target.hp<=0) continue;
          if (!rift && !artContains(cast,target.post ?? target,target.post ? 0 : target.radius)) continue;
          hitSwordTarget(swordArts[action].id,cast,target,directions[cast.direction],multiplier);
        }
      });
      if (cast.age>=timing.life) artCasts.splice(i,1);
    }
  }

  function castSwordSweep(manual) {
    if (hero.player.classId !== 'kiem-tu' || hero.bodyStance || hero.talismanStance) return false;
    if (!canStartCast()) return false;
    const {radius,life} = swordSweepEffect;
    let axis = manual && resolveAim('sword-sweep',manual);
    if (manual && !axis) return false;
    if (!axis) {
      const direction = aimedFacing(), locked = aimedTarget(radius+20);
      const dx = locked ? locked.x-hero.x : 0, dy = locked ? locked.y-hero.y : 0, distance = Math.hypot(dx,dy);
      axis = distance>4 ? {x:dx/distance,y:dy/distance} : heavenBladeAim(hero,directions[direction]);
      if (locked && !swordSweepContains(hero,axis,locked,locked.radius ?? 12)) {
        showOutOfReach(swordSweepSkill.name);
        return false;
      }
    }
    const cast={x:hero.x,y:hero.y,axis,age:0,local:true,direction:directionFromVector(axis.x,axis.y) || hero.direction};
    hero.direction=cast.direction;
    swordSweeps.push(cast);
    markCombat();
    qiDelay=qiRecoveryDelay;
    spiritNotice=life;
    commitCast('sword-sweep',cast);
    cast.serverId=announceSwordSweep(cast);
    if (cast.serverId && arenaCombat()) cast.awaitStartUntil=clock()+.5;
    showStatus(swordSweepSkill.name);
    return true;
  }

  function syncSwordSweep(event, local) {
    if (local) {
      const cast=swordSweeps.find(entry => entry.local && entry.serverId === event.c);
      if (cast && Number.isFinite(event.at)) Object.assign(cast,{x:event.x,y:event.y,startAt:event.at,awaitStartUntil:0});
      return;
    }
    const {ax,ay}=event, length=Math.hypot(ax,ay);
    if (!(length>0)) return;
    playCombatCue('sword-swing-heavy',{x:event.x,y:event.y,gain:.8});
    appendRemoteCast(swordSweeps,{x:event.x,y:event.y,axis:{x:ax/length,y:ay/length},direction:event.d,age:0,startAt:event.at});
  }

  function updateSwordSweeps(dt, active=true) {
    for (let i=swordSweeps.length-1;i>=0;i--) {
      const cast=swordSweeps[i];
      if (cast.local && hero.hp <= 0) {
        swordSweeps.splice(i,1);
        continue;
      }
      const syncedAge=(arenaNow()-cast.startAt)/1000;
      if (Number.isFinite(syncedAge)) cast.age=Math.max(0,syncedAge);
      else if (!(cast.awaitStartUntil > clock())) cast.age+=dt;
      advanceSwordSweep(cast,cast.age,() => {
        if (!active) return;
        playCombatCue('sword-sweep',cast);
        if (!cast.local) return;
        swordKick(effects,'sword-sweep',cast.direction);
        for (const target of domainTargetsFor()) {
          if (!swordSweepContains(cast,cast.axis,target,target.radius ?? 0)) continue;
          if (hitSwordTarget(swordSweepSkill.id,cast,target,cast.axis,swordSweepEffect.damageMultiplier)) {
            target.stun?.(swordSweepEffect.stunMs/1000);
          }
        }
      });
      if (cast.age >= swordSweepEffect.life) swordSweeps.splice(i,1);
    }
  }

  function castHeavenSword(manual) {
    if (!canStartCast()) return false;
    const profile = getHeavenSwordProfile();
    const direction = aimedFacing();
    const facing = directions[direction];
    const locked = manual ? resolveAim('heaven-sword',manual) : aimedTarget(profile.range);
    if (manual && !locked) return false;
    if (locked && Math.hypot(locked.x-hero.x,locked.y-hero.y) > profile.range) {
      spiritNotice = 1.6;
      showStatus('Mục tiêu ở ngoài tầm Thiên Kiếm');
      return false;
    }
    const x = manual ? locked.x : clamp(locked?.x ?? hero.x+facing.x*profile.defaultReach,0,(world.mapWidth ?? Infinity)-1);
    const y = manual ? locked.y : clamp(locked?.y ?? hero.y+facing.y*profile.defaultReach,0,(world.mapHeight ?? Infinity)-1);
    hero.direction = directionFromVector(x-hero.x,y-hero.y) || direction;
    const cast = {x,y,profile,seed:heavenSwordSeed(x,y),age:0,local:true,direction:hero.direction};
    heavenCasts.push(cast);
    markCombat();
    qiDelay = qiRecoveryDelay;
    spiritNotice = profile.shockAt+.3;
    commitCast('heaven-sword',cast);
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
      if (previous < profile.impactAt && cast.age >= profile.impactAt) playCombatCue('heaven-sword-hit',cast);
      if (cast.local) {
        if (previous < profile.impactAt && cast.age >= profile.impactAt) {
          swordKick(effects,'heaven-sword',2,profile.intensity);
        }
        advanceHeavenSword(cast,cast.age,pveSwordTargets,(target,stage) => {
          hitSwordTarget(heavenSwordSkill.id,cast,target,{x:0,y:-1},stage.damageMultiplier,
            {direct:!stage.isShock,precision:!stage.isShock});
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
    Object.assign(impact, {age:0, life:.27, direction:hero.direction, force, sword:false});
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
    if (!canAct() || hero.hp<=0 || guardianCast || !checkSwordZone()) return false;
    guardianCast = createGuardianSwordCast(hero,getGuardianSwordProfileForTier(hero.player.tier));
    markCombat();
    qiDelay = qiRecoveryDelay;
    spiritNotice = 1.25;
    quickGesture={action:'guardian-sword',at:clock(),direction:hero.direction};
    playCombatCue('guardian-sword');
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
        const dx = target.x-blade.from.x, dy = target.y-blade.from.y;
        swordKick(effects,'guardian-sword',directionFromVector(dx,dy));
        const length = Math.hypot(dx,dy) || 1;
        hitSwordTarget(guardianSwordSkill.id,guardianCast,target,{x:dx/length,y:dy/length},
          guardianCast.profile.damageMultiplier,{direct:false});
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
    if (age<.4) playCombatCue('guardian-sword',{x:actor.x,y:actor.y,gain:.6});
    const profile = getGuardianSwordProfile(rank);
    const cast = createGuardianSwordCast({...actor},profile);
    cast.age = Math.max(0,age);
    remoteGuardians.set(id,{cast,owner});
  }

  function castMoonSword() {
    if (!canStartCast()) return false;
    markCombat();
    qiDelay = qiRecoveryDelay;
    spiritNotice = moonSwordLife;
    hero.direction=targetDirection() || aimedFacing();
    const cast={x:hero.x, y:hero.y, direction:hero.direction, stage:0, age:0, local:true};
    moonCasts.push(cast);
    commitCast('moon-sword',cast);
    announceMoonSword();
    showStatus(moonSwordSkill.name);
    return true;
  }

  function updateMoonSwords(dt) {
    for (let i = moonCasts.length - 1; i >= 0; i--) {
      const cast = moonCasts[i];
      const before = cast.age;
      cast.age += dt;
      if (before < moonSwordRecallStage.at && cast.age >= moonSwordRecallStage.at) playCombatCue('moon-recall',cast);
      if (cast.local && canAct() && hero.hp > 0) {
        let force = 0;
        advanceMoonSword(cast,cast.age,pveSwordTargets,(target,stage) => {
          const dx = target.x - cast.x, dy = target.y - cast.y, length = Math.hypot(dx,dy) || 1;
          hitSwordTarget(moonSwordSkill.id,cast,target,{x:dx/length,y:dy/length},stage.damageMultiplier);
          force = Math.max(force, stage === moonSwordRecallStage ? 4 : 2);
        });
        if (force) swordKick(effects,force===4?'moon-recall':'moon-sword',force===4?-cast.direction:cast.direction);
      }
      if (cast.age >= moonSwordLife || (cast.local && hero.hp <= 0)) moonCasts.splice(i,1);
    }
  }

  function castFlyingSword(manual) {
    if (!canStartCast()) return false;
    const locked = manual ? resolveAim('flying-sword',manual) : flyingSwordLock(aimedInput());
    if (manual && !locked) return false;
    const facing = manual ? undefined : directions[targetDirection() || aimedFacing()];
    const origin = {x:hero.x, y:hero.y};
    const probe = {owner:'local', ...origin,includePlayers:Boolean(manual && locked.key.startsWith('p:'))};
    if (locked && Math.hypot(locked.x - hero.x, locked.y - hero.y) > flyingSwordEffect.range) {
      spiritNotice = 1.6;
      showStatus('Mục tiêu ở ngoài tầm Ngự Kiếm');
      return false;                                // không tốn chân khí, không vào hồi chiêu
    }
    const chosen = locked ?? pickFlyingSwordTarget(origin, facing, swordTargetsFor(probe), flyingSwordEffect.range, canWalk);
    const chosenKey = chosen?.key;
    const follow = () => {
      if (!chosenKey) return undefined;
      const candidate=swordTargetsFor(probe).find(entry=>entry.key===chosenKey);
      if (manual) return candidate && !candidate.protected && !candidate.ko && !(candidate.hp<=0) ? candidate : undefined;
      if (candidate) return candidate;
      const current=flyingSwordLock();
      return current?.key===chosenKey ? current : undefined;
    };
    const dx = chosen ? chosen.x - hero.x : facing.x, dy = chosen ? chosen.y - hero.y : facing.y;
    hero.direction = directionFromVector(dx, dy) || hero.direction;
    const cast = createFlyingSwordCast({x:hero.x, y:hero.y, axis:{x:dx, y:dy}, direction:hero.direction,
      target:follow, id:++localCastId, owner:'local'});
    cast.targetKey = chosenKey;
    cast.includePlayers=probe.includePlayers;
    cast.pvp = (manual ? pvpActive() : fluidSwordMovement()) && Boolean(chosenKey?.startsWith('p:'));
    markCombat();
    commitCast('flying-sword',cast);
    cast.serverId = announceFlyingSword(cast);
    swordCasts.push(cast);
    qiDelay = qiRecoveryDelay;
    spiritNotice = 1.6;
    showStatus('Ngự Kiếm Phi Hồng');
    return true;
  }

  // Phi kiếm của người khác: chỉ để nhìn, sát thương do máy chủ tính.
  function addRemoteFlyingSword({id, x, y, direction, axis, target, caster, pvp}) {
    playCombatCue('flying-sword',{x,y,gain:.8});
    const aim = axis ?? directions[direction] ?? directions[1];
    const cast = createFlyingSwordCast({x, y, axis:aim, direction, target, id, owner:'remote'});
    cast.remoteTargets = () => { const goal = target?.(); return goal ? [goal] : []; };
    cast.caster = caster;
    cast.pvp = pvp;
    cast.startedAt = performance.now();
    appendRemoteCast(swordCasts,cast);
  }

  function updateFlyingSwords(dt) {
    if (!swordCasts.length) return;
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
          playCombatCue('flying-plant',blade.to);
          if (!local) return;
          if (!cast.pvp && blade.index%5===0) swordKick(effects,'flying-sword',2);
          const axis = {x:blade.to.x - blade.from.x, y:blade.to.y - blade.from.y};
          const length = Math.hypot(axis.x, axis.y) || 1;
          axis.x /= length; axis.y /= length;
          hitSwordTarget(flyingSwordSkillId,cast,target,axis,flyingSwordEffect.bladeMultiplier,
            {args:[false,blade,cast]});
        },
        explode(explosion, caught) {
          playCombatCue('flying-blast',explosion);
          if (!local) return;
          if (!cast.pvp) swordKick(effects,'flying-blast',2);
          for (const target of caught) {
            hitSwordTarget(flyingSwordSkillId,cast,target,{x:0,y:-1},flyingSwordEffect.explosionMultiplier,
              {direct:false,args:[true,undefined,cast,explosion]});
          }
        }
      });
      seedEvents(cast);
      if (cast.done() || (local && hero.hp <= 0 && cast.busy())) swordCasts.splice(index, 1);
    }
  }

  function castSwordDomain() {
    if (!canStartCast()) return false;
    hero.direction = aimedFacing();
    const grade = domainGrade(domainRank(hero.player));
    const cast = createSwordDomainCast({x:hero.x, y:hero.y, scale:dao.scale()*grade.scale, grade, direction:hero.direction, id:++localDomainId});
    cast.pvp = fluidSwordMovement() && hasPvpOpponent(swordDomainEffect.radius+65);
    domainCasts.push(cast);
    markCombat();
    commitCast('sword-domain',cast);
    announceSwordDomain(cast);
    qiDelay = qiRecoveryDelay;
    spiritNotice = 1.6;
    showStatus('Kiếm Vực');
    return true;
  }

  // Kiếm Khí Hộ Thể: bật tức thì, vẫn đi lại và đánh bình thường; máy chủ quyết định đỡ, ở đây chỉ vẽ.
  function castSwordGuard() {
    if (!canAct() || hero.hp <= 0 || !checkSwordZone()) return false;
    dismount();
    guardUntil = clock() + swordGuardEffect.duration;
    quickGesture={action:'sword-guard',at:clock(),direction:hero.direction};
    playCombatCue('guard-raise');
    announceGuard();
    spiritNotice = 1.2;
    showStatus('Kiếm Khí Hộ Thể');
    return true;
  }

  // Căn Cơ: bật tức thì, không dừng bước. Online máy chủ tính khiên và hồi máu, ở đây giữ bản sao để hiển thị.
  function castFoundationArt(skill) {
    if (!canAct() || hero.hp <= 0 || !skill?.action) return false;
    if (skill.action === 'can-co-scan') hero.foundationScanUntil = performance.now() + foundationValues.scanMs;
    else if (!castFoundationEffect(hero, skill.id, hero.player.stats.maxHp, clock() * 1000)) return false;
    announceFoundation(skill.id);
    spiritNotice = 1.2;
    showStatus(skill.name);
    return true;
  }

  /** Hộ thể vỡ (đỡ được một chiêu): of là {x,y} người bị đánh, from là chỗ người ra chiêu. */
  function guardBroken(of, from) {
    if (of === hero) {
      if (guardUntil > clock() && practicingSword() && !onlineHealth()) {
        dao.defend(0,{blocked:true,guardSince:daoNow()-(clock()+swordGuardEffect.duration-guardUntil)*1000});
        recordSwordHit(hero,swordGuardSkillId,{},{targetKey:'guard'});
      }
      guardUntil = 0;
    }
    const aim = from && Number.isFinite(from.x) ? Math.atan2(from.y - of.y, from.x - of.x) : -Math.PI / 2;
    guardFx.addBreak(of.x, of.y, aim, clock(), of.jumpHeight ?? 0);
    playCombatCue('guard-break',of);
    const incoming=directionFromVector(-Math.cos(aim),-Math.sin(aim));
    if (swordFighter(of)) {
      effects.accent?.(of.x+Math.cos(aim)*12,of.y+Math.sin(aim)*12,21+(of.jumpHeight??0),incoming,'guard');
      if (of===hero) swordKick(effects,'guard',incoming);
    }
  }

  function addRemoteSwordDomain({id, x, y, pvp, scale}) {
    playCombatCue('sword-domain',{x,y,gain:.85});
    appendRemoteCast(domainCasts,Object.assign(createSwordDomainCast({x, y, scale, id, owner:'remote'}), {pvp, startedAt:performance.now()}));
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
          // Pulses use only the cuts. Reserve camera motion for opening and collapse.
          const hit = hitSwordTarget(swordDomainSkillId,cast,target,{x:index % 2 ? 1 : -1,y:0},swordDomainEffect.pulseMultiplier*(cast.grade?.damage ?? 1),
            {direct:false,args:[first,true,cast.grade?.stunSeconds]});
          // Đối thủ lướt đúng nhịp đầu thì vẫn mất máu nhưng không bị giữ chân, như PK.
          if (hit && first && !target.dodgesDomain?.()) {
            const stun = (cast.grade ?? domainGrade(3)).stunSeconds;
            if (stun) target.stun?.(stun);
            target.slow?.(stun+swordDomainEffect.slowSeconds,swordDomainEffect.slowFraction);
          }
        },
        explode(caught) {
          for (const target of caught) {
            hitSwordTarget(swordDomainSkillId,cast,target,{x:0,y:-1},swordDomainEffect.explosionMultiplier*(cast.grade?.damage ?? 1),
              {direct:false,args:[false,false]});
          }
        }
      });
      if (previous < swordDomainTiming.release && cast.t >= swordDomainTiming.release) playCombatCue('domain-rain',cast);
      if (previous < swordDomainTiming.explosion && cast.exploded) playCombatCue('domain-blast',cast);
      if (local && previous < swordDomainTiming.release && cast.t >= swordDomainTiming.release) swordKick(effects,'sword-domain',-2);
      if (local && previous < swordDomainTiming.explosion && cast.exploded) swordKick(effects,'domain-blast',2);
      if (cast.done()) domainCasts.splice(index, 1);
    }
  }

  function castHeavenBlade(manual) {
    if (!canStartCast()) return false;
    let aim;
    if (manual) {
      aim=resolveAim('heaven-blade',manual);
      if (!aim) return false;
    } else {
      const locked = aimedTarget(heavenBladeEffect.length);
      const facing = directions[targetDirection() || aimedFacing()];
      aim = heavenBladeAim(hero, facing, locked && Math.hypot(locked.x - hero.x, locked.y - hero.y) > 4 ? locked : undefined);
    }
    hero.direction = directionFromVector(aim.x, aim.y) || hero.direction;
    const cast = createHeavenBladeCast({x:hero.x, y:hero.y, aim, id:++localBladeId, owner:'local'});
    cast.direction = hero.direction;
    cast.pvp = arenaCombat() || (manual ? pvpActive() : fluidSwordMovement()) && hasPvpOpponent(240);
    markCombat();
    commitCast('heaven-blade',cast);
    cast.serverId = announceHeavenBlade(cast);
    if (cast.serverId && arenaCombat()) cast.awaitStartUntil = clock() + .45;
    bladeCasts.push(cast);
    qiDelay = qiRecoveryDelay;
    spiritNotice = 1.6;
    showStatus('Thiên Kiếm Trảm');
    return true;
  }

  function addRemoteHeavenBlade({id, x, y, aim, pvp, caster, startAt}) {
    playCombatCue('heaven-blade',{x,y,gain:.85});
    appendRemoteCast(bladeCasts,Object.assign(createHeavenBladeCast({x, y, aim, id, owner:'remote'}),
      {pvp, caster, startAt, direction:directionFromVector(aim.x,aim.y), startedAt:performance.now()}));
  }

  function updateHeavenBlades(dt) {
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
          hitSwordTarget(heavenBladeSkillId,cast,target,cast.aim,multiplier,
            {precision:multiplier>heavenBladeEffect.multiplier});
        }
      });
      if (!wasStruck && cast.struck) {
        if (local) swordKick(effects,'heaven-blade',cast.direction,cast.pvp ? .6 : 1);
        playCombatCue('heaven-blade-land',cast);
      }
      if (cast.done() || (local && hero.hp <= 0 && cast.busy())) bladeCasts.splice(index, 1);
    }
  }

  /** Máy chủ báo mình dính Kiếm Vực: choáng (giây) và chậm (giây). */
  function applyStatus({stun = 0, slow = 0, fraction = swordDomainEffect.slowFraction} = {}) {
    const now = clock();
    if (stun > 0) {
      dismount(true);
      heroStatus.stun(now, stun);
      cancelRiftCharge();
      if (casting?.action==='rift-slash' && riftProgress(casting.cast.age)<1) {
        Object.assign(casting.cast,{blocked:true,x:hero.x,y:hero.y});
      }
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

  function remoteCasterPose(caster) {
    const art=artCasts.findLast(c=>!c.local && c.caster===caster && c.age<castPoseDuration[c.action]);
    if (art) return swordCastPose(art.action,art.age,art.direction);
    const blade=bladeCasts.findLast(c=>c.pvp && c.caster===caster && c.busy());
    if (blade) return swordCastPose('heaven-blade',blade.t,blade.direction);
    const volley=swordCasts.findLast(c=>c.pvp && c.caster===caster && c.busy());
    if (volley) return swordCastPose('flying-sword',volley.t,volley.direction);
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
    // Hồi Xuân Thuật khi chơi một mình. Online, máy chủ cộng máu và gửi về.
    const foundationHeal = tickFoundation(hero, clock() * 1000);
    if (foundationHeal > 0 && !onlineHealth()) hero.hp = Math.min(maxHp, hero.hp + foundationHeal);
    if (ambient || !canAct()) return;
    const recoveryTime = Math.max(0, dt - qiDelay);
    qiDelay = Math.max(0, qiDelay - dt);
    if (hero.qi < maxQi) {
      hero.qi = Math.min(maxQi, hero.qi + maxQi * qiRecoveryPerSecond * (1 + qiRecoveryBonus) * recoveryTime);
    }
  }

  function landStrike(technique) {
    markCombat();
    const previousHits=fight.hits;
    playCombatCue(technique.afterimage ? 'sword-thrust' : 'sword-swish');
    const arena=arenaCombat();
    beginSwordWind(technique, fight.direction, fight.index, arena);
    if (technique.afterimage && !reducedEffects.matches) {
      const image=spareEffect(afterimages);
      image.x=hero.x; image.y=hero.y; image.direction=fight.direction;
      image.age=0; image.life=.26; image.spriteRow=technique.spriteRow;
    }
    const axis=directions[fight.direction];
    burst(hero.x+axis.x*12,hero.y+axis.y*12,0,fight.direction,reducedEffects.matches?3:7,true);
    const swing=practicingSword() ? {} : undefined;
    const finisher=fight.index===techniques.length-1;
    const meleeImpact=target=>swing ? dao.impact('kiem-khi',swing,target,technique.damageMultiplier)
      : {multiplier:technique.damageMultiplier};
    const struck=hitEnemy(technique,axis,fight.huntOnly,meleeImpact);
    const enemyKeys=Array.isArray(struck) ? struck : struck ? ['enemy'] : [];
    if (enemyKeys.length) {
      if (swing) {
        for (const targetKey of enemyKeys) {
          recordSwordHit(hero,'kiem-khi',swing,{targetKey,training:onlineHealth(),finisher});
        }
      }
      fight.hits++;
      fight.freeze=technique.hit.freeze;
    }
    for (const [index,target] of trainingPosts.entries()) {
      const dx=target.x-hero.x, dy=target.y-hero.y;
      const forward=dx*axis.x+dy*axis.y;
      const sideways=dx*axis.lx+dy*axis.ly;
      if (forward<3 || forward>technique.reach*directionReach(axis) || Math.abs(sideways)>technique.lane) continue;
      const hit=canPracticeOnPosts() ? meleeImpact({...target,key:trainingTargetKey(index)}) : {multiplier:technique.damageMultiplier};
      const damaging=hitTrainingPost(target,axis,hit.multiplier,fight.index,hit.critical);
      if (swing && damaging && canPracticeOnPosts()) recordSwordHit(hero,'kiem-khi',swing,{targetKey:trainingTargetKey(index),training:true,finisher});
      if (finisher) hud.onTrainingAction?.('lesson-sword');
      fight.hits++;
      fight.freeze = technique.hit.freeze;
      scatterPowder(target.x,target.y,6,fight.direction,reducedEffects.matches?3:9,98);
      if (target.type === 'rune') burst(target.x,target.y,25,fight.direction,technique.hit.particles,false);
    }
    const landed=fight.hits>previousHits;
    const wind=technique.wind.shake*(arena ? .08 : .15);
    // A missed swing must not interrupt a stronger guard, hit or skill impulse.
    if (swordFighter(hero)) {
      if (landed) swordKick(effects,technique.id,fight.direction);
      else swordKick(effects,'wind',fight.direction,wind);
    } else if (impact) {
      Object.assign(impact,{age:0,life:.15,direction:fight.direction,sword:false,
        force:landed ? Math.max(wind,technique.hit.shake) : reducedEffects.matches ? 0 : wind});
    }
    if (landed) playCombatCue(technique.afterimage ? 'sword-heavy' : 'sword-hit');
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
    dao.suspend();
    if (casting?.cast.dao) casting=undefined;
    comboAge+=dt;
    talisman.update(dt, hero.hp > 0);
    if (hero.bodyStance) body.update(dt,hero.hp>0 && canAct());
    updateGuardianSwords(dt,false);
    updateSwordSweeps(dt,false);
    updateSwordArts(dt,false);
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

  function update(dt,finishing=false) {
    comboAge+=dt;
    if (hero.hp <= 0 || hero.cultivationRite) dismount();
    if (hero.meditating && directedInput()) meditation.stop();
    talisman.update(dt, hero.hp > 0);
    if (hero.bodyStance) body.update(dt,hero.hp>0 && canAct());
    updateGuardianSwords(dt);
    updateHeavenSwords(dt);
    updateSwordSweeps(dt);
    updateSwordArts(dt);
    updateMoonSwords(dt);
    updateFlyingSwords(dt);
    updateSwordDomains(dt);
    updateHeavenBlades(dt);
    dao.update();
    if (casting?.cast.dao) casting.cast.age+=dt;
    if (casting && (hero.hp<=0 || (casting.action==='heaven-sword' && !canAct()) ||
        !windingUp() && castAge(casting.cast)>=castPoseDuration[casting.action])) casting=undefined;
    if (quickGesture && clock()-quickGesture.at>=castPoseDuration[quickGesture.action]) quickGesture=undefined;
    // Khinh Thân Thuật: đã rời giao tranh đủ lâu thì chạy nhanh hơn. Máy chủ cho phép cùng mức này.
    const peaceful = meditation.remaining() <= 0 && foundationSwift(hero.player, -Infinity, 0);
    hero.speedScale = heroStatus.speedScale(clock()) * (peaceful ? foundationValues.swiftSpeed : 1);
    hero.stunned = heroStatus.stunned(clock());
    if(!finishing) {
      updateResources(dt);
      recoverStamina(dt);
      meditation.update(dt);
    }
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
    if (!canAct() || hero.hp<=0 || hero.meditating) return;
    if (windingUp()) {
      const rate=castMoveRate(casting.action,castAge(casting.cast));
      if (!rate) stopSliding();
      move(dt,rate,true);
      return;
    }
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
    // Impact accents only affect the rendered pose, never the simulation clock.
    fight.freeze = Math.max(0,fight.freeze-dt);
    const technique = techniques[fight.index];
    const previous = fight.age;
    fight.age += dt;
    const steering=directedInput() || hero.destination;
    move(dt,meleeMoveRate(fight.index,fight.age),true);
    fight.stepOut=hero.moveDirection;
    // An explicit movement command replaces the automatic step towards the enemy.
    const crossedStrike=previous<technique.strike && fight.age>=technique.strike;
    if (!steering && stepInOnStrike()) {
      const axis=directions[fight.direction];
      // Resolve the hit at exactly the same point on the step at 30, 60 and 120 Hz.
      const step = (from,to) => {
        const advance=technique.move*(to-from)*directionReach(axis);
        if (advance>0) stepAlong(axis.x*advance,axis.y*advance);
      };
      const progress = age => age<=technique.strike
        ? technique.plant*clamp((age-technique.cue)/(technique.strike-technique.cue),0,1)**2
        : 1-(1-technique.plant)*(1-clamp((age-technique.strike)/(technique.release-technique.strike),0,1))**2;
      if (crossedStrike) {
        step(progress(previous),technique.plant);
        landStrike(technique);
        step(technique.plant,progress(fight.age));
      } else step(progress(previous),progress(fight.age));
    } else if (crossedStrike) landStrike(technique);
    if (dash.requested && !dash.cooldown && fight.age>=technique.release && startDash()) return;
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
    showHero(hero, totalCombatPower(hero.player));
    const dashUnavailable = String(hero.stamina < dashCost());
    if (dashButton.getAttribute('aria-disabled') !== dashUnavailable) {
      dashButton.setAttribute('aria-disabled', dashUnavailable);
      dashButton.title = dashUnavailable === 'true' ? `Lướt cần ${dashCost()} thể lực` : 'Lướt';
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

  // Đòn đang bay của người này, để đối thủ do máy điều khiển đọc và né.
  const threats = () => combatThreats({hero,fight,dash,domainCasts,bladeCasts,heavenCasts,swordSweeps,artCasts,moonCasts,swordCasts,dao});
  const guarding = () => guardUntil>clock();

  return {threats,guarding,castLockLeft,statusLeft:()=>Math.max(0,heroStatus.status.stunUntil-clock()),fight,dash,dashDuration,afterimages,dashGhosts,burst,update,updateHUD,recoverStamina,attack:attackInput,requestDash,requestJump,resetJump,
    // A cast can outlive its gesture. Wait for projectiles and the last
    // explosion, but never for a shield or an idle hovering sword to expire.
    hasAttackAnimation() {
      return Boolean(fight.index>=0 || dash.active || hero.jumpProgress!==undefined || spiritCasterPose() ||
        swordCasts.length || domainCasts.length || bladeCasts.length || moonCasts.length ||
        heavenCasts.length || swordSweeps.length || artCasts.length ||
        guardianCast?.blades.some(blade=>blade.phase!=='hover'));
    },
    activeSpiritRoots:spiritRoots,
    castDao:(action,manual)=>practicingSword() && canStartCast() && dao.cast(action,manual),
    releaseDao:()=>practicingSword() && canAct() && hero.hp>0 && dao.release(),
    daoEffects:dao.effects,daoStatus:dao.status,syncDao:dao.sync,
    resetSkillTimers() {
      dao.clear();
      resetSwordPassives(hero.player.skillBook);
      resetJump();
      dash.active=false;
      dash.cooldown=dash.resumeUntil=0;
      fight.index=-1;
      fight.freeze=nextOpening=0;
      for(const ghost of dashGhosts) ghost.life=0;
      for(const image of afterimages) image.life=0;
    },
    castSwordLunge, swordActionBuffer, sampleRenderFrame, previewSwordAim,quickSwordAim,lockedPlayerPoint,showOutOfReach,
    castSwordArt, syncSwordArt, beginRiftCharge, cancelRiftCharge,
    attackQueued:()=>fight.queued.length>0 || dash.attacks.length>0 || jump.attack!==undefined,
    clearQueuedInputs() {
      cancelRiftCharge();
      dash.requested=0;
      dash.attacks.length=0;
      jump.attack=undefined;
      recoveryAction=undefined;
      fight.queued.length=0;
    },
    advanceAmbient,toggleMeditation,meditationReady:meditation.ready,combatRecovery:meditation.remaining,
    stopMeditation:meditation.stop,acknowledgeMeditation:meditation.acknowledge,markCombat,dismount,
    absorbMonsterDamage:(damage,incoming)=>practicingSword() ? dao.defend(damage,incoming) : body.guardDamage(damage),
    castTalisman, hasTalismanAnchor:talisman.hasAnchor,
    castBody, bodyPose:body.pose, bodyEmpowered:body.empowered, bodySeals:body.seals, bodyForm:body.form,
    setSkillAim(getAim) { skillAim = getAim; },
    talismanCastingDirection() {
      if (talismanGesture?.until > clock()) return talismanGesture.direction;
    },
    clearPracticeSkills() { skillAim = talismanGesture = undefined; talisman.clear(); body.clear(); },
    drawSwordGround(ctx,project) {
      if (!artCasts.length) return;
      const ground=artCasts.filter(groundArt);
      if (!ground.length) return;
      const {arts}=drawCrowd(ctx,project,'back',{arts:ground},abilityDetail.matches);
      drawSwordArts(ctx,project,'back',arts,swordArtAtlas,swordImpactAtlas,abilityDetail.matches);
    },
    drawSpiritEffects(ctx, project, layer) {
      drawDaoEffects(ctx,project,layer,hero,dao.effects,dao.status(),abilityDetail.matches,dao.resolveActor,swordImpactAtlas,daoAtlases);
      const aim = layer === 'back' ? skillAim?.(ctx) : undefined;
      if (aim?.sword) {
        if (riftCharge && aim.sword.action==='rift-slash' && aim.sword.axis) {
          riftCharge.direction=directionFromVector(aim.sword.axis.x,aim.sword.axis.y);
        }
        drawSwordAim(ctx,project,hero,aim.sword,swordArtAtlas);
      } else if (hero.bodyStance) {
        if (aim) drawBodyAim(ctx,project,hero,world,aim,body.seals(),body.empowered());
        const state = body.visual();
        bodyDomainFx.draw(ctx,project,layer,state,reducedEffects?.matches);
        bodyFx.draw(ctx,project,hero,state,layer,reducedEffects?.matches);
      } else talisman.draw(ctx,project,layer,aim);
      const now = clock();
      const guards = [...remoteGuards()];
      if (guardUntil > now && hero.hp > 0) guards.push({x:hero.x, y:hero.y, direction:hero.direction,
        jumpHeight:hero.jumpHeight ?? 0, until:guardUntil, local:true});
      const guardians=Array.from(remoteGuardians.values(),remote=>remote.cast);
      if (guardianCast) guardians.push(guardianCast);
      const rich=drawCrowd(ctx,project,layer,{
        flying:swordCasts, domain:domainCasts, cleave:bladeCasts, moon:moonCasts, heaven:heavenCasts,
        guard:guards, guardian:guardians, localGuardian:guardianCast,sweeps:swordSweeps,
        arts:layer==='front' || !artCasts.length ? artCasts : artCasts.filter(c=>!groundArt(c))
      },abilityDetail.matches);
      swordFx.draw(ctx, project, layer, rich.flying, qiAtlases);
      const stunned = layer==='front' ? remoteStunned().concat(hero.stunned && hero.hp > 0 ? [hero] : []) : [];
      domainFx.draw(ctx, project, layer, rich.domain, stunned, now, qiAtlases);
      bladeFx.draw(ctx, project, layer, rich.cleave, swordArtAtlas);
      guardFx.draw(ctx, project, layer, rich.guard, now);
      moonFx.draw(ctx, project, layer, rich.moon, qiAtlases);
      heavenFx.draw(ctx, project, layer, rich.heaven);
      sweepFx.draw(ctx,project,layer,rich.sweeps,qiAtlases);
      if (rich.arts.length) drawSwordArts(ctx,project,layer,rich.arts,swordArtAtlas,swordImpactAtlas,abilityDetail.matches);
      if (rich.guardian.length) guardianFx.draw(ctx,project,layer,rich.guardian,qiAtlases);
      if (layer==='front') drawLungeCuts(ctx,project);
    },
    spiritCasterPose, remoteCasterPose, captureSwordAim, withSwordAim,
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
    castHeavenSword, castSwordSweep, syncSwordSweep,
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
      playCombatCue('heaven-sword',{x,y,gain:.8});
      appendRemoteCast(heavenCasts,{x,y,seed,age:0,profile:getHeavenSwordProfile(rank),local:false});
    },
    castSwordDomain, addRemoteSwordDomain, applyStatus, applyKnockdown, castSwordGuard, castFoundationArt, guardBroken, castHeavenBlade, addRemoteHeavenBlade,
    clearSlow:heroStatus.clearSlow,
    applyLocalStatus:(first)=>applySwordDomainStatus(heroStatus, clock(), first),
    castMoonSword, addRemoteMoonSword(x,y) { playCombatCue('moon-sword',{x,y,gain:.8}); appendRemoteCast(moonCasts,{x,y,age:0,local:false}); },
    castFlyingSword, addRemoteFlyingSword,
    clearSpiritEffects() {
      dao.clear();
      cancelRiftCharge();
      casting=quickGesture=undefined;
      skillAim=talismanGesture=undefined;
      talisman.clear();
      body.clear();
      swordCasts.length=moonCasts.length=heavenCasts.length=swordSweeps.length=artCasts.length=0;
      guardianCast=undefined;
      domainCasts.length=bladeCasts.length=0;
      heroStatus.clear();
      knockedDown=false;
      recoveryAction=undefined;
      guardUntil=0;
      healingWindow=0;
    },
    hasSpiritNotice:()=>spiritNotice>0};
}
