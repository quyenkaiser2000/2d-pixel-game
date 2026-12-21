import {playerTerrain} from './flight-terrain.js';
import {entrancePerson} from '../npcs/people.js';
import { clamp } from './pixels.js';
import { createSwordsman } from '../characters/swordsman.js';
import { createSwordsmanRenderer } from '../characters/render-swordsman.js';
import { createSwordEffects } from '../effects/sword-environment.js';
import { createCombat } from '../skills/combat.js';
import { createAutoRun } from './walking-route.js';
import { createPvp } from '../net/pvp.js';
import { createSwordControls } from '../skills/sword-action-buffer.js';

export function createGame(ctx, world, atlases, input, hud, reducedEffects, player, manualZoom, mapId) {
  if (['sa-mac','lien-vu'].includes(mapId)) world=playerTerrain(world,player);
  const autoRun=createAutoRun(world);
  const character = createSwordsman(world.spawn, world.canWalk, world.leavesFootprint, input,
    undefined, player, world.movementSpeedAt, autoRun, world.slideAlong, () => pvp.active(), () => pvp.arena());
  const {hero} = character;
  const idleTitle = () => world.zoneAt?.(hero.x, hero.y) ?? world.title;
  const effects = createSwordEffects(ctx, world, hero, reducedEffects);
  const renderOptions = {project:world.project,stepLift:world.stepLift};
  const pvp = createPvp({ctx, atlases, effects, hero, hud, renderOptions, canWalk:world.canWalk, canSee:world.fog?.isExplored,
    walkIntent:()=>character.walkIntent,trainingPosts:world.trainingPosts,canLockTraining:world.canLockTraining,
    wildCranes:world.wildCranes});
  const combat = createCombat(character, world, input, effects, hud, {
    idleTitle, canAct:()=>!pvp.knockedOut(), hitEnemy:pvp.hitPlayers, targetDirection:pvp.targetDirection,
    acquireBasicAttackTarget:pvp.acquireBasicAttackTarget,
    talismanLock:pvp.lockedTrainingTarget,
    flyingSwordTargets:pvp.flyingSwordTargets, flyingSwordLock:pvp.flyingSwordLock, announceFlyingSword:pvp.announceFlyingSword,
    announcePveCast:(...args)=>pvp.announcePveCast(...args),
    announceSwordLunge:pvp.announceSwordLunge, announceDash:pvp.announceDash, announceJump:pvp.announceJump,
    stepInOnStrike:()=>!pvp.serverMotion(), inSwordCastZone:pvp.inSwordCastZone,
    fluidSwordMovement:pvp.active,
    hasPvpOpponent:pvp.hasPvpOpponent,
    announceSwordDomain:pvp.announceSwordDomain, announceGuard:pvp.announceGuard, announceHeavenBlade:pvp.announceHeavenBlade,
    announceFoundation:pvp.announceFoundation,
    arenaCombat:pvp.arena, arenaNow:pvp.arenaNow,
    remoteGuards:() => pvp.remoteGuards(), remoteStunned:() => pvp.remoteStunned(),
    onlineHealth:pvp.online,
    announceMoonSword:pvp.announceMoonSword,
    announceHeavenSword:pvp.announceHeavenSword,
    announceDao:pvp.announceDao,daoActor:pvp.daoActor,
    announceSwordArt:pvp.announceSwordArt, swordArtVictim:pvp.swordArtVictim, swordArtAtlas:atlases.swordArtAtlas,
    swordImpactAtlas:atlases.swordImpactAtlas,
    daoAtlases:{pixel:atlases.khiPixel,khi:atlases.daoKhi,anh:atlases.daoAnh,cuong:atlases.daoCuong},
    beginRiftCharge:pvp.beginRiftCharge, cancelRiftCharge:pvp.cancelRiftCharge,
    announceGoldenWolf:pvp.announceGoldenWolf, goldenWolfArt:atlases.goldenWolfArt,
    goldenWolfSeal:atlases.goldenWolfSeal, goldenWolfImpact:atlases.goldenWolfImpact,
    announceGuardianSword:pvp.announceGuardianSword,
    guardianPlayerLocked:pvp.guardianPlayerLocked,
    meditateOnline:pvp.meditate
  });
  const renderer = pvp.attach(combat, createSwordsmanRenderer(ctx, atlases, hero, combat, effects, renderOptions));
  const greeter=entrancePerson(mapId,world,atlases.entrancePeople,reducedEffects);
  if (greeter) {
    const drawHero=renderer.drawHero;
    renderer.drawHero=(...args)=>{
      if (greeter.y<=hero.y) greeter.draw(ctx);
      drawHero(...args);
      if (greeter.y>hero.y) greeter.draw(ctx);
    };
  }
  const controls = createSwordControls(combat,hero,autoRun,pvp,input,hud);
  const draw = world.createRenderer(character, renderer, effects, manualZoom, pvp.lockedWildCrane);
  const activities = world.createActivities?.(character, hud, combat);

  let last, displayedZone;
  function advance(dt) {
    character.clearWalkIntent();
    if (pvp.knockedOut()) {
      controls.clearInputs();
      autoRun.cancel(hero);
      combat.resetJump();
      combat.advanceAmbient(dt);
      return;
    }
    controls.advanceCombat(dt);
    world.fog?.reveal(hero.x,hero.y,performance.now()<hero.lootLightUntil);
    activities?.update(dt);
  }

  let lastPaint, paintDelta = 0;
  function frame(now, resumed = false, minPaintMs = 0, skipPaint = false) {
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
    paintDelta += dt;
    if (skipPaint || (minPaintMs && !resumed && now-lastPaint < minPaintMs)) return false;
    draw(paintDelta, now / 1000);
    lastPaint = now;
    paintDelta = 0;
    return true;
  }

  function start() {
    lastPaint = undefined;
    paintDelta = 0;
    world.fog?.reveal(hero.x,hero.y,performance.now()<hero.lootLightUntil);
    displayedZone = idleTitle();
    hud.showStatus(displayedZone);
    combat.updateHUD();
    activities?.update(0);
    draw(0, 0);
  }

  function blur() {
    controls.clearInputs();
    character.stopSliding();
  }

  const cancelRun=()=>autoRun.cancel(hero);
  return {world, start, frame, advance, blur, cancelRun, advanceAmbient:combat.advanceAmbient,
    suspendForTower() {
      blur();
      combat.clearSpiritEffects();
      combat.resetSkillTimers();
      hero.ngCount=0;
      hero.ngBurst=hero.ngBurstId=hero.ngTimerSnapshot=undefined;
      hero.ngCooldownUntil=hero.ngEffectUntil=hero.ngQiAt=hero.ngQiTicks=undefined;
    },
    autoTarget:pvp.autoTarget, canAutoCombat:pvp.canAutoCombat, clearAutoTarget:pvp.unlockPlayer, lockedTargetId:pvp.lockedTargetId,
    meditationReady:combat.meditationReady,
    combatRecovery:combat.combatRecovery,
    castFoundationArt:skill=>!pvp.knockedOut() && combat.castFoundationArt(skill),
    toggleMeditation(){ cancelRun(); return combat.toggleMeditation(); },
    stopMeditation:combat.stopMeditation,
    setPracticePath(path) { controls.clearInputs(); hero.talismanStance=path==='talisman'; hero.bodyStance=path==='body'; },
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
    routeNearest:()=>autoRun.nearest,
    // Hidden tab: send the position after background movement without drawing a frame.
    network(now,dt){ pvp.update(now,dt); },
    // Hidden tab: report one step of the catch-up walk, so the server checks short straight steps.
    reportMovement(now){ pvp.publishMovement?.(now); },
    ...controls,
    target:() => pvp.cycleTarget(),
    // Điều khiển chuột: đổi điểm trên canvas ra toạ độ map, bấm vào người để khoá.
    pointAt:(px, py) => pvp.toWorld(px, py),
    pick:(x, y) => pvp.lockAt(x, y),
    pickTrainingTarget:pvp.lockTrainingAt,pickWildCrane:pvp.lockWildCraneAt,lockedWildCrane:pvp.lockedWildCrane,
    interact: activities?.interact,
    dispose(){ cancelRun(); combat.stopMeditation(); pvp.dispose(); world.dispose?.(); }};
}
