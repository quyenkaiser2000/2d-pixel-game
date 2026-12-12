import { clamp } from './pixels.js';
import { createSwordsman } from '../characters/swordsman.js';
import { createSwordsmanRenderer } from '../characters/render-swordsman.js';
import { createSwordEffects } from '../effects/sword-environment.js';
import { createCombat } from '../skills/combat.js';
import { createAutoRun } from './walking-route.js';
import { createPvp } from '../net/pvp.js';
import { createSwordActionBuffer } from '../skills/sword-action-buffer.js';

export function createGame(ctx, world, atlases, input, hud, reducedEffects, player, manualZoom) {
  const autoRun=createAutoRun(world);
  const character = createSwordsman(world.spawn, world.canWalk, world.leavesFootprint, input,
    undefined, player, world.movementSpeedAt, autoRun, world.slideAlong, () => pvp.active(), () => pvp.arena());
  const {hero} = character;
  const idleTitle = () => world.zoneAt?.(hero.x, hero.y) ?? world.title;
  const effects = createSwordEffects(ctx, world, hero, reducedEffects);
  const pvp = createPvp({ctx, atlases, effects, hero, hud, canWalk:world.canWalk, canSee:world.fog?.isExplored,
    walkIntent:()=>character.walkIntent,trainingPosts:world.trainingPosts,canLockTraining:world.canLockTraining,
    wildCranes:world.wildCranes});
  const combat = createCombat(character, world, input, effects, hud, {
    idleTitle, canAct:()=>!pvp.knockedOut(), hitEnemy:pvp.hitPlayers, targetDirection:pvp.targetDirection,
    acquireBasicAttackTarget:pvp.acquireBasicAttackTarget,
    talismanLock:pvp.lockedTrainingTarget,
    flyingSwordTargets:pvp.flyingSwordTargets, flyingSwordLock:pvp.flyingSwordLock, announceFlyingSword:pvp.announceFlyingSword,
    announcePveCast:(...args)=>pvp.announcePveCast(...args),
    announceSwordLunge:pvp.announceSwordLunge, announceDash:pvp.announceDash, announceJump:pvp.announceJump,
    stepInOnStrike:()=>!pvp.serverMotion(),
    fluidSwordMovement:pvp.active,
    hasPvpOpponent:pvp.hasPvpOpponent,
    announceSwordDomain:pvp.announceSwordDomain, announceGuard:pvp.announceGuard, announceHeavenBlade:pvp.announceHeavenBlade,
    arenaCombat:pvp.arena, arenaNow:pvp.arenaNow,
    remoteGuards:() => pvp.remoteGuards(), remoteStunned:() => pvp.remoteStunned(),
    onlineHealth:pvp.online,
    announceMoonSword:pvp.announceMoonSword,
    announceHeavenSword:pvp.announceHeavenSword,
    announceGoldenWolf:pvp.announceGoldenWolf, goldenWolfArt:atlases.goldenWolfArt,
    goldenWolfSeal:atlases.goldenWolfSeal, goldenWolfImpact:atlases.goldenWolfImpact,
    announceGuardianSword:pvp.announceGuardianSword,
    guardianPlayerLocked:pvp.guardianPlayerLocked,
    meditateOnline:pvp.meditate
  });
  const renderer = pvp.attach(combat, createSwordsmanRenderer(ctx, atlases, hero, combat, effects));
  const swordActions = createSwordActionBuffer(combat, () => pvp.active() && !pvp.knockedOut());
  const draw = world.createRenderer(character, renderer, effects, manualZoom, pvp.lockedWildCrane);
  const activities = world.createActivities?.(character, hud, combat);

  let last, displayedZone;
  function advance(dt) {
    character.clearWalkIntent();
    if (pvp.knockedOut()) {
      swordActions.clear();
      autoRun.cancel(hero);
      combat.resetJump();
      combat.advanceAmbient(dt);
      return;
    }
    const steps = pvp.active() ? Math.max(1, Math.ceil(dt / (1 / 60))) : 1;
    for (let step = 0; step < steps; step++) combat.update(dt / steps);
    world.fog?.reveal(hero.x,hero.y,performance.now()<hero.lootLightUntil);
    swordActions.flush();
    activities?.update(dt);
  }

  function frame(now, resumed = false) {
    const dt = resumed || last === undefined ? 0 : clamp((now-last)/1000, 0, .05);
    if (!resumed) combat.sampleRenderFrame(now-last);
    last = now;
    advance(dt);
    if (world.zoneAt && !hero.meditating && !pvp.knockedOut() && !combat.hasSpiritNotice() && !combat.dash.active && combat.fight.index < 0) {
      const zone = idleTitle();
      if (zone !== displayedZone) {
        displayedZone = zone;
        hud.showStatus(zone);
      }
    }
    pvp.update(now, dt);
    combat.updateHUD();
    draw(dt, now / 1000);
  }

  function start() {
    world.fog?.reveal(hero.x,hero.y,performance.now()<hero.lootLightUntil);
    displayedZone = idleTitle();
    hud.showStatus(displayedZone);
    combat.updateHUD();
    activities?.update(0);
    draw(0, 0);
  }

  function blur() {
    swordActions.clear();
    combat.dash.requested = 0;
    combat.dash.attacks.length = 0;
  }

  const cancelRun=()=>autoRun.cancel(hero);
  return {world, start, frame, advance, blur, cancelRun, advanceAmbient:combat.advanceAmbient,
    autoTarget:pvp.autoTarget, canAutoCombat:pvp.canAutoCombat, clearAutoTarget:pvp.unlockPlayer,
    meditationReady:combat.meditationReady,
    combatRecovery:combat.combatRecovery,
    toggleMount:combat.toggleMount,
    toggleMeditation(){ cancelRun(); return combat.toggleMeditation(); },
    stopMeditation:combat.stopMeditation,
    setPracticePath(path) { hero.talismanStance=path==='talisman'; hero.bodyStance=path==='body'; },
    setSkillAim:combat.setSkillAim, clearPracticeSkills:combat.clearPracticeSkills,
    bodyEmpowered:combat.bodyEmpowered, bodySeals:combat.bodySeals,
    castBody(skill,point) {
      if (pvp.knockedOut() || !combat.castBody(skill,point)) return false;
      cancelRun();
      return true;
    },
    hasTalismanAnchor:combat.hasTalismanAnchor,
    castTalisman(skill, point) {
      if (pvp.knockedOut() || !combat.castTalisman(skill, point)) return false;
      cancelRun();
      return true;
    },
    restorePosition(x,y){
      if (!(x>=0 && y>=0 && x<world.mapWidth && y<world.mapHeight && world.canWalk(x,y))) return;
      combat.stopMeditation();
      combat.resetJump();
      Object.assign(hero,{x,y});
    },
    goTo(x,y,options){ combat.stopMeditation(); return autoRun.goTo(hero,x,y,options); },
    attack(){ cancelRun(); return combat.attack(); },
    castSwordGuard(){ return !pvp.knockedOut() && combat.castSwordGuard(); },
    castSwordDomain(){
      if (pvp.knockedOut() || !combat.castSwordDomain()) return false;
      cancelRun();
      return true;
    },
    castHeavenBlade(){
      if (pvp.knockedOut() || !combat.castHeavenBlade()) return false;
      cancelRun();
      return true;
    },
    castGuardianSword:combat.castGuardianSword,
    castGoldenWolf(){
      if (pvp.knockedOut() || !combat.castGoldenWolf()) return false;
      cancelRun();
      return true;
    },
    castHeavenSword(){
      if (pvp.knockedOut() || !combat.castHeavenSword()) return false;
      cancelRun();
      return true;
    },
    castMoonSword(){
      if (pvp.knockedOut() || !combat.castMoonSword()) return false;
      cancelRun();
      return true;
    },
    castSwordLunge(){
      if (pvp.knockedOut() || !combat.castSwordLunge()) return false;
      cancelRun();
      return true;
    },
    swordActions,
    castFlyingSword(){
      if (pvp.knockedOut() || !combat.castFlyingSword()) return false;
      cancelRun();
      return true;
    },
    target:() => pvp.cycleTarget(),
    // Điều khiển chuột: đổi điểm trên canvas ra toạ độ map, bấm vào người để khoá.
    pointAt:(px, py) => pvp.toWorld(px, py),
    pick:(x, y) => pvp.lockAt(x, y),
    pickTrainingTarget:pvp.lockTrainingAt,pickWildCrane:pvp.lockWildCraneAt,lockedWildCrane:pvp.lockedWildCrane,
    dash(){ swordActions.clear(); cancelRun(); combat.requestDash(); },
    jump(){ if (combat.requestJump()) { cancelRun(); hud.onTrainingAction?.('lesson-jump'); } },
    interact: activities?.interact,
    dispose(){ cancelRun(); combat.stopMeditation(); pvp.dispose(); world.dispose?.(); }};
}
