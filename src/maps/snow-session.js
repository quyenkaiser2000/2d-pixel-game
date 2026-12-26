import {playerTerrain} from '../engine/flight-terrain.js';
import {recordImpact} from '../effects/battle-readout.js';
import {localArtifactCombat} from '../skills/local-artifact.js';
import {chooseAutoTarget} from '../engine/auto-combat.js';
import {presence} from '../net/presence.js';
import { clamp, ellipse, polygon, renderScale } from '../engine/pixels.js';
import { directionFromVector, directionReach } from '../characters/directions.js';
import { createSwordsman } from '../characters/swordsman.js';
import { createSwordsmanRenderer } from '../characters/render-swordsman.js';
import { swordsmanScale } from '../characters/swordsman-poses.js';
import { createSnowAtlases } from '../characters/snow-atlases.js';
import { createSnowEffects } from '../effects/snow-effects.js';
import {recoilActor,showDodge,swordFighter,swordKick} from '../effects/sword-response.js';
import { createCombat } from '../skills/combat.js';
import { calculateHitDamage } from '../skills/combat-stats.js';
import { createSnowCamps } from '../npcs/snow-camps.js';
import { createSnowWolf } from '../npcs/snow-wolf.js';
import { createMap } from './snow-forest.js';
import { createSnowRenderer } from './render-snow-forest.js';
import { createSnowStory } from './snow-story.js';
import { chapterOneView } from '../quests/chapter-one.js';
import { createAutoRun } from '../engine/walking-route.js';
import { createPvp } from '../net/pvp.js';
import { createSwordControls } from '../skills/sword-action-buffer.js';

export {createMap};

const campLockRange = 122;

export function createSession(ctx,atlases,input,hud,reducedEffects,player,manualZoom) {
  const renderPixel=value=>Math.round(value*renderScale)/renderScale;
  const terrain=createMap(ctx,item=>effects.plantBend(item));
  // Drawing the whole forest for the minimap takes seconds: use the stored picture.
  if(atlases.snowOverview) terrain.createOverview=()=>atlases.snowOverview;
  const world=playerTerrain(terrain,player);
  const autoRun=createAutoRun(world);
  const character=createSwordsman(world.spawn,world.canWalk,world.leavesFootprint,input,world.onIce,player,
    world.movementSpeedAt,autoRun);
  const {hero}=character;
  const serverWolf = presence.hasPlaySession();
  const effects=createSnowEffects(ctx,world,hero,reducedEffects);
  let lockedCamp, defeatedByCamp;
  const project=(x,y,z=0,groundX=x,groundY=y)=>[
    renderPixel(x),renderPixel(y-world.surfaceHeightAt(groundX,groundY)-z)
  ];
  const sprites={...createSnowAtlases(ctx,atlases),campAtlases:atlases};
  const drawShadow=()=>{
    ctx.save();
    ctx.scale(swordsmanScale,swordsmanScale);
    polygon(ctx,'#405c813d',[[-7,1],[5,-2],[17,1],[26,8],[23,11],[12,8],[6,3]]);
    ellipse(ctx,'#45586a65',0,1,9,3);
    ctx.restore();
  };
  // Người chơi khác cũng đứng trên tuyết (cùng độ cao mặt tuyết, cùng bóng).
  const pvp=createPvp({ctx,atlases,effects,hero,hud,renderOptions:{project,drawShadow},fadeLocal:false,
    canWalk:world.canWalk,trainingPosts:world.trainingPosts});
  const combat=createCombat(character,world,input,effects,hud,{
    canAct:()=>hero.hp>0 && !pvp.knockedOut(),
    targetDirection:()=>pvp.targetDirection() || enemy.targetDirection() ||
      (lockedCamp && directionFromVector(lockedCamp.x-hero.x,lockedCamp.y-hero.y)),
    hitEnemy:(technique,axis,huntOnly,impact)=>{
      if (serverWolf) pvp.hitWolf(technique);
      const wolfHit=!serverWolf && enemy.hitWolf(technique,axis,impact);
      const hits=hitCampWithSword(technique,axis,impact);
      if (wolfHit) hits.push('wolf');
      return pvp.hitPlayers(technique,axis,huntOnly) || hits;
    },
    announcePveCast:serverWolf ? (...args) => pvp.announcePveCast(...args) : undefined,
    talismanMonster:() => monsterTargets(serverWolf ? undefined : enemy.talismanTarget()),
    bodyMonster:() => monsterTargets(serverWolf ? undefined : enemy.bodyTarget()),
    talismanLock:() => pvp.lockedTrainingTarget() ?? (enemy.encounter.targeted ? enemy.talismanTarget() : campTarget(lockedCamp)),
    flyingSwordTargets:(origin,includePlayers)=>pvp.flyingSwordTargets(origin,includePlayers).concat(monsterTargets(flyingWolf())),
    flyingSwordLock:direction=>pvp.flyingSwordLock(direction) ?? (enemy.encounter.targeted ? flyingWolf() : campTarget(lockedCamp)),
    announceFlyingSword:pvp.announceFlyingSword,
    announceSwordLunge:pvp.announceSwordLunge,
    announceDash:pvp.announceDash,
    fluidSwordMovement:pvp.lockingPlayer, pvpActive:pvp.active,
    hasPvpOpponent:pvp.hasPvpOpponent,
    domainTargets:()=>monsterTargets(serverWolf ? undefined : enemy.domainTarget(), domainCampTarget),
    announceSwordDomain:pvp.announceSwordDomain, announceGuard:pvp.announceGuard, announceHeavenBlade:pvp.announceHeavenBlade,
    remoteGuards:()=>pvp.remoteGuards(), remoteStunned:()=>pvp.remoteStunned(),
    onlineHealth:pvp.online,
    announceMoonSword:pvp.announceMoonSword,
    announceHeavenSword:pvp.announceHeavenSword,
    announceDao:pvp.announceDao,daoActor:pvp.daoActor,
    announceSwordArt:pvp.announceSwordArt, swordArtVictim:pvp.swordArtVictim, swordArtAtlas:atlases.swordArtAtlas,
    swordImpactAtlas:atlases.swordImpactAtlas,
    daoAtlases:{pixel:atlases.khiPixel,khi:atlases.daoKhi,anh:atlases.daoAnh,cuong:atlases.daoCuong},
    beginRiftCharge:pvp.beginRiftCharge, cancelRiftCharge:pvp.cancelRiftCharge,
    announceSwordSweep:pvp.announceSwordSweep,
    announceGuardianSword:pvp.announceGuardianSword,
    guardianPlayerLocked:pvp.guardianPlayerLocked,
    meditateOnline:pvp.meditate,
    idleTitle:()=>world.snowLocation(hero.x,hero.y)
  });
  const {dash,fight}=combat;
  const controls = createSwordControls(combat,hero,autoRun,pvp,input,hud);
  // Online thì gục là về Tông Môn, không có nút "thử lại" trận sói.
  // Đang khoá người chơi thì khung mục tiêu thuộc về người đó, sói không ghi đè.
  const wolfHud={...hud,showTarget:target=>pvp.lockingPlayer() || pvp.lockedTrainingTarget() || lockedCamp || defeatedByCamp ? undefined : hud.showTarget(target && pvp.online() && target.canRetry
    ? {...target,canRetry:false,message:hero.hp>0?target.message:'Bạn đã gục'} : target)};
  const localArtifact=serverWolf ? undefined : localArtifactCombat(hero,pvp.showArtifact);
  const enemy=createSnowWolf(terrain,hero,fight,combat,effects,wolfHud,input,reducedEffects,undefined,localArtifact);
  const story=createSnowStory(world,hero,hud,enemy.encounter,()=>hero.hp>0 && !pvp.knockedOut(),{serverWolf});
  world.chapterDestination=story.chapterDestination;
  world.chapterWorkProgress=story.chapterWorkProgress;
  const hasHunts=chapterOneView(player).active;
  world.snowHunts={regular:serverWolf || hasHunts,elite:serverWolf};
  const camps=createSnowCamps({canWalk:terrain.canWalk,chapterCamps:hasHunts && !serverWolf ? world.chapterCamps : undefined},hero,{
    onDefeat:mob=>story.defeatCampCreature(mob.campId,mob.spawnId),
    damageHero:hitByCamp
  });
  const offHuntDefeat=presence.onHuntDefeat(({t,kind,key})=>{ if (t==='hunt-defeat') story.defeatCampCreature(kind,key.split(':').at(-1)); });
  function damageCamp(mob,multiplier,direct=false,opening=direct) {
    const damage=calculateHitDamage(multiplier,hero.player.stats.attack,mob.defense,{
      attackerRoots:direct ? combat.activeSpiritRoots() : undefined,
      targetHp:mob.hp,targetMaxHp:mob.maxHp,direct,opening
    });
    const dealt=localArtifact ? localArtifact.onStrike(mob,damage,mob) : damage;
    const before=mob.hp;
    if (!camps.hit(mob,dealt)) return false;
    recordImpact(hero,performance.now(),before-mob.hp);
    combat.markCombat(true);
    const direction=swordFighter(hero) && directionFromVector(mob.x-hero.x,mob.y-hero.y);
    effects.burst(mob.x,mob.y,8,direction || hero.direction,reducedEffects.matches?2:5,false);
    return true;
  }

  function clearAutoTarget() {
    lockedCamp=undefined;
    enemy.encounter.targeted=false;
    pvp.unlockPlayer();
  }

  function autoTarget(preferred,excluded,policy) {
    const candidates=camps.mobs.filter(mob=>camps.active(mob) && (policy || Math.hypot(mob.x-hero.x,mob.y-hero.y)<=campLockRange+48));
    const {wolf}=enemy;
    if (enemy.canTarget() && (!serverWolf || displayedWolf)) {
      candidates.push({...wolf,id:'wolf',radius:enemy.wolfHitRadius});
    }
    const target=chooseAutoTarget(hero,candidates.concat(pvp.autoCandidates(policy)),preferred,excluded,policy);
    if (!target) return;
    if (target.playerTarget || target.huntTarget) {
      lockedCamp=undefined;
      enemy.encounter.targeted=false;
      pvp.lockAutoTarget(target);
    } else {
      if (pvp.lockingPlayer() || pvp.lockedTrainingTarget()) pvp.unlockPlayer();
      lockedCamp=target.id==='wolf'?undefined:target;
      enemy.encounter.targeted=target.id==='wolf';
    }
    return target;
  }

  function campTarget(mob) {
    if (!camps.active(mob)) return;
    function hit(multiplier,control,direct=false,opening=direct) {
      const landed=damageCamp(mob,multiplier,direct,opening);
      if (control?.stun || control?.launch) camps.stagger(mob,Math.max(control.stun ?? 0,control.launch ?? 0));
      return landed;
    }
    return {key:mob.id,x:mob.x,y:mob.y,direction:mob.faceX,radius:12,hp:mob.hp,maxHp:mob.maxHp,
      pull:point=>camps.pull(mob,point),
      hit:(multiplier,_axis,control)=>hit(multiplier,control),
      hitDirect:(multiplier,opening,_axis,control)=>hit(multiplier,control,true,opening),
      bind:()=>camps.stagger(mob,1)
    };
  }

  function domainCampTarget(mob) {
    const target=campTarget(mob);
    return {...target,hit:(multiplier,first,pulse=true)=>damageCamp(mob,multiplier,pulse && Boolean(first))};
  }

  function flyingWolf() {
    const target=enemy.flyingSwordTarget();
    if (!serverWolf || !target) return target;
    return {...target,serverOwned:true,hitDirect:undefined,hit(_multiplier,explosion,blade,cast,point) {
      if (!cast?.serverId) return;
      if (explosion) presence.sendFlyingSwordBlast(cast.serverId,point,'wolf');
      else presence.sendFlyingSwordHit(cast.serverId,blade.index,'wolf');
    }};
  }

  function monsterTargets(wolf, makeCampTarget = campTarget) {
    const targets=camps.mobs.filter(camps.active).map(makeCampTarget);
    if (wolf) targets.push(wolf);
    return targets;
  }

  function hitCampWithSword(technique,axis,impact) {
    const hits=[];
    for (const mob of camps.mobs) {
      if (!camps.active(mob)) continue;
      const dx=mob.x-hero.x, dy=mob.y-hero.y;
      const forward=dx*axis.x+dy*axis.y;
      const side=dx*axis.lx+dy*axis.ly;
      if (forward>=-4 && forward<=technique.reach*directionReach(axis) && Math.abs(side)<=technique.lane+4) {
        if (damageCamp(mob,impact(mob).multiplier,true)) hits.push(mob.id);
      }
    }
    return hits;
  }

  function hitByCamp(attack,mob) {
    if (hero.hp<=0 || pvp.knockedOut()) return;
    if (dash.active && !dash.swordLunge) {
      showDodge(hero,dash,effects,performance.now(),true);
      return;
    }
    if (hero.jumpHeight>7) return;
    const damage=calculateHitDamage(1,attack,hero.player.stats.defense,{defenderRoots:combat.activeSpiritRoots()});
    const raw=combat.absorbMonsterDamage(damage,{attackerId:mob.id,reflect:amount=>camps.hit(mob,amount)});
    const remaining=Math.min(hero.hp,localArtifact ? localArtifact.onGuard(raw) : raw);
    if (!remaining) {
      hero.combatTip={text:'Miễn nhiễm',at:performance.now()};
      return;
    }
    hero.hp-=remaining;
    combat.markCombat(true);
    const direction=recoilActor(hero,mob,performance.now());
    if (direction) swordKick(effects,'hurt',direction);
    pvp.hurt(remaining,mob.name);
    if (hero.hp>0) return;
    defeatedByCamp=mob;
    fight.index=-1;
    fight.queued.length=0;
    blur();
    combat.resetJump();
    combat.clearSpiritEffects();
  }

  function updateTargetHud() {
    if (lockedCamp && (!camps.active(lockedCamp) || Math.hypot(lockedCamp.x-hero.x,lockedCamp.y-hero.y)>campLockRange+48)) {
      lockedCamp=undefined;
    }
    if (pvp.lockingPlayer() || pvp.lockedTrainingTarget()) return;
    const mob=defeatedByCamp ?? lockedCamp;
    if (!mob) return enemy.updateEncounterHUD();
    const message=defeatedByCamp ? `Bạn đã gục trước ${mob.name}` : '';
    const hunt=mob.state==='windup' ? {variant:'camp',profile:{label:'Né',color:'#ffda99'},
      cue:['danger','Quái sắp đánh',mob.age/mob.windup]} : undefined;
    hud.showTarget({hunt,name:mob.name,hp:mob.hp,maxHp:mob.maxHp,locked:mob===lockedCamp,
      focusName:hero.hp>0 && ['chase','windup','strike'].includes(mob.state) ? hero.player.name : '',
      message,canRetry:Boolean(defeatedByCamp) && !pvp.online()});
  }

  const swordsman=pvp.attach(combat,createSwordsmanRenderer(ctx,atlases,hero,combat,effects,{
    project,
    drawShadow,
    drawSpirit:false,
    opacity:()=>{
      if (hero.hp<=0 || pvp.knockedOut()) return .52;
      return enemy.encounter.hurt>.20 && !reducedEffects.matches ? .72 : 1;
    }
  }));
  const renderer=createSnowRenderer(ctx,world,character,combat,effects,enemy,swordsman,sprites,reducedEffects,
    renderPixel,project,story.markers,{...camps,locked:()=>lockedCamp},manualZoom);
  let last, displayedWolf;

  function advance(dt) {
    const wasDashing=dash.active && !dash.swordLunge, previousX=hero.x, previousY=hero.y;
    controls.advanceCombat(dt);
    const hpBefore=hero.hp, dodged=enemy.encounter.dodged;
    if (serverWolf) {
      const remote = presence.wolf();
      if (remote) {
        const {outcome,hurt,dodged,tracking,receivedAt,respawnMs,...state} = remote;
        const blend = displayedWolf ? Math.min(1,dt*20) : 1;
        const x = enemy.wolf.x + (state.x-enemy.wolf.x)*blend;
        const y = enemy.wolf.y + (state.y-enemy.wolf.y)*blend;
        Object.assign(enemy.wolf,state,{x,y,focus:state.focus,target:tracking ? hero : null,
          age:state.age + Math.min(.1,(performance.now()-receivedAt)/1000)});
        enemy.encounter.remote=true;
        displayedWolf = true;
        Object.assign(enemy.encounter,{outcome,hurt,dodged,respawnAt:respawnMs === undefined ? undefined : receivedAt + respawnMs});

      }
    } else enemy.updateWolf(dt,wasDashing,previousX,previousY);
    if (!serverWolf && !dodged && enemy.encounter.dodged && (wasDashing || dash.active) &&
        !dash.swordLunge && !(enemy.wolf.state==='bite' && hero.jumpHeight>=12)) {
      showDodge(hero,dash,effects,performance.now(),true);
    }
    if (!serverWolf && hero.hp<hpBefore) {
      const direction=recoilActor(hero,enemy.wolf,performance.now());
      if (direction) swordKick(effects,'hurt',direction);
      pvp.hurt(hero.hp<=0 ? 1e6 : hpBefore-hero.hp,'Tuyết Lang');
    }
    camps.update(dt);
    if(hero.hp<=0 && hero.destination) autoRun.cancel(hero);
    story.update(dt);
  }

  let paintDelta=0;
  function frame(now,resumed=false,minPaintMs=0,skipPaint=false) {
    const dt=resumed || last===undefined?0:clamp((now-last)/1000,0,.05);
    if (!resumed) combat.sampleRenderFrame(now-last);
    last=now;
    advance(dt);
    pvp.update(now,dt);
    localArtifact?.update(now);
    updateTargetHud();
    combat.updateHUD();
    if (!hero.meditating && !dash.active && fight.index<0 && !combat.hasSpiritNotice() && !pvp.knockedOut() && hero.hp>0) updateLocation();
    paintDelta+=dt;
    if(skipPaint) return false;
    renderer.drawScene(paintDelta,now/1000);
    paintDelta=0;
  }

  // Chỉ báo khi sang khu khác, để dòng trạng thái đang hiện không bị tên khu ghi đè.
  let displayedZone;
  function updateLocation() {
    const zone=world.snowLocation(hero.x,hero.y);
    if(zone===displayedZone) return;
    displayedZone=zone;
    (hud.showZone ?? hud.showStatus)(zone);
  }

  function start() {
    displayedZone=undefined;
    updateLocation();
    combat.updateHUD();
    updateTargetHud();
    story.update(0);
    renderer.drawScene(0,0);
  }

  function blur() {
    controls.clearInputs();
    character.stopSliding();
  }

  const cancelRun=()=>autoRun.cancel(hero);

  function clearSnowTarget() {
    lockedCamp=undefined;
    if (enemy.encounter.targeted) enemy.toggleTarget();
  }

  return {world,start,frame,advance,blur,cancelRun,advanceAmbient:combat.advanceAmbient,
    suspendForTower() {
      blur();
      clearSnowTarget();
      combat.clearSpiritEffects();
      combat.resetSkillTimers();
      hero.ngCount=0;
      hero.ngBurst=hero.ngBurstId=hero.ngTimerSnapshot=undefined;
      hero.ngCooldownUntil=hero.ngEffectUntil=hero.ngQiAt=hero.ngQiTicks=undefined;
    },
    castArtifact:localArtifact ? ()=>localArtifact.activate() : undefined,
    autoTarget, clearAutoTarget, canAutoCombat:()=>true,
    lockedTargetId:()=>enemy.encounter.targeted?'wolf':lockedCamp?.id??pvp.lockedTargetId(),
    interact:story.interact, trackedChapterWork:story.trackedChapterWork,
    meditationReady:combat.meditationReady,
    combatRecovery:combat.combatRecovery,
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
    dispose(){ offHuntDefeat(); cancelRun(); combat.stopMeditation(); pvp.dispose(); },
    goTo(x,y,options){ combat.stopMeditation(); return autoRun.goTo(hero,x,y,options); },
    routeNearest:()=>autoRun.nearest,
    // Hidden tab: send the position after background movement without drawing a frame.
    network(now,dt){ pvp.update(now,dt); },
    restorePosition(x,y){
      if (!(x>=0 && y>=0 && x<world.mapWidth && y<world.mapHeight && world.canWalk(x,y))) return;
      combat.stopMeditation();
      combat.resetJump();
      Object.assign(hero,{x,y});
    },
    ...controls,
    pointAt:(px,py)=>pvp.toWorld(px,py),
    pickTrainingTarget(x,y,beforeLock) {
      if (!pvp.lockTrainingAt(x,y,beforeLock)) return false;
      clearSnowTarget();
      return true;
    },
    pick(x,y){
      if (pvp.lockAt(x,y)) {
        clearSnowTarget();
        return true;
      }
      const {wolf}=enemy;
      if (wolf.hp>0 && Math.hypot(wolf.x-x,wolf.y-12-y)<34 && enemy.canTarget()) {
        lockedCamp=undefined;
        pvp.unlockPlayer();
        if (!enemy.encounter.targeted) enemy.toggleTarget();
        if (enemy.encounter.targeted) hud.onTrainingAction?.('lesson-target');
        return true;
      }
      const mob=camps.closest(x,y+6,16);
      if (mob && hero.hp>0 && Math.hypot(mob.x-hero.x,mob.y-hero.y)<=campLockRange) {
        if (enemy.encounter.targeted) enemy.toggleTarget();
        pvp.unlockPlayer();
        lockedCamp=mob;
        updateTargetHud();
        return true;
      }
      return false;
    },
    target(){
      const westBank=hero.x<world.riverX(hero.y)-world.bankWidth(hero.y);
      const mob=hero.hp>0 && !(westBank && enemy.canTarget()) ? camps.closest(hero.x,hero.y,campLockRange) : undefined;
      pvp.cycleTarget({
        available:()=>Boolean(mob) || enemy.canTarget(),
        locked:()=>Boolean(lockedCamp) || enemy.encounter.targeted,
        lock(on){
          lockedCamp=on ? mob : undefined;
          if (Boolean(on && !mob)!==enemy.encounter.targeted) enemy.toggleTarget();
        }
      });
      updateTargetHud();
      if (enemy.encounter.targeted || lockedCamp) hud.onTrainingAction?.('lesson-target');
    },
    retry(){
      if (pvp.online() && hero.hp<=0) return false;
      cancelRun();
      if (!defeatedByCamp) return enemy.retry();
      const {maxHp,maxQi,maxStamina}=hero.player.stats;
      const [x,y]=world.spawn;
      Object.assign(hero,{x,y,hp:maxHp,qi:maxQi,stamina:maxStamina,stride:0});
      lockedCamp=defeatedByCamp=undefined;
      updateTargetHud();
      return true;
    }};
}
