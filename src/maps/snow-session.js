import {presence} from '../net/presence.js';
import { clamp, ellipse, polygon, renderScale } from '../engine/pixels.js';
import { directionFromVector, directionReach } from '../characters/directions.js';
import { createSwordsman } from '../characters/swordsman.js';
import { createSwordsmanRenderer } from '../characters/render-swordsman.js';
import { swordsmanScale } from '../characters/swordsman-poses.js';
import { createSnowAtlases } from '../characters/snow-atlases.js';
import { createSnowEffects } from '../effects/snow-effects.js';
import { createCombat } from '../skills/combat.js';
import { calculateCombatHit } from '../skills/combat-stats.js';
import { spiritSkillHits } from '../skills/spirit-root-combat.js';
import { createSnowCamps } from '../npcs/snow-camps.js';
import { createSnowWolf } from '../npcs/snow-wolf.js';
import { createMap } from './snow-forest.js';
import { createSnowRenderer } from './render-snow-forest.js';
import { createSnowStory } from './snow-story.js';
import { chapterOneView } from '../quests/chapter-one.js';
import { createAutoRun } from '../engine/walking-route.js';
import { createPvp } from '../net/pvp.js';
import { createSwordActionBuffer } from '../skills/sword-action-buffer.js';

export {createMap};

const campLockRange = 122;

export function createSession(ctx,atlases,input,hud,reducedEffects,player) {
  const renderPixel=value=>Math.round(value*renderScale)/renderScale;
  const world=createMap(ctx,item=>effects.plantBend(item));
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
    polygon(ctx,'#405c813d',[[-7,1],[5,3],[18,-1],[29,-9],[24,-12],[13,-8],[6,-3]]);
    ellipse(ctx,'#45586a65',0,1,9,3);
    ctx.restore();
  };
  // Người chơi khác cũng đứng trên tuyết (cùng độ cao mặt tuyết, cùng bóng).
  const pvp=createPvp({ctx,atlases,effects,hero,hud,renderOptions:{project,drawShadow},fadeLocal:false});
  const combat=createCombat(character,world,input,effects,hud,{
    canAct:()=>hero.hp>0 && !pvp.knockedOut(),
    targetDirection:()=>pvp.targetDirection() || enemy.targetDirection() ||
      (lockedCamp && directionFromVector(lockedCamp.x-hero.x,lockedCamp.y-hero.y)),
    hitEnemy:(technique,axis)=>{
      if (serverWolf) pvp.hitWolf(technique);
      const wolfHit=!serverWolf && enemy.hitWolf(technique,axis);
      const campHit=hitCampWithSword(technique,axis);
      return pvp.hitPlayers(technique,axis) || wolfHit || campHit;
    },
    announcePveCast:serverWolf ? (...args) => pvp.announcePveCast(...args) : undefined,
    talismanMonster:() => monsterTargets(serverWolf ? undefined : enemy.talismanTarget()),
    bodyMonster:() => monsterTargets(serverWolf ? undefined : enemy.bodyTarget()),
    talismanLock:() => enemy.encounter.targeted ? enemy.talismanTarget() : campTarget(lockedCamp),
    hitSpiritSkill:(attack,start,end)=>{
      const campHit=hitCampWithSpirit(attack,start,end);
      return (!serverWolf && enemy.hitSpiritSkill(attack,start,end)) || campHit;
    },
    flyingSwordTargets:()=>pvp.flyingSwordTargets().concat(monsterTargets(flyingWolf())),
    flyingSwordLock:()=>pvp.flyingSwordLock() ?? (enemy.encounter.targeted ? flyingWolf() : campTarget(lockedCamp)),
    announceFlyingSword:pvp.announceFlyingSword,
    announceSwordLunge:pvp.announceSwordLunge,
    announceDash:pvp.announceDash,
    fluidSwordMovement:pvp.lockingPlayer,
    hasPvpOpponent:pvp.hasPvpOpponent,
    domainTargets:()=>monsterTargets(serverWolf ? undefined : enemy.domainTarget()),
    announceSwordDomain:pvp.announceSwordDomain, announceGuard:pvp.announceGuard, announceHeavenBlade:pvp.announceHeavenBlade,
    remoteGuards:()=>pvp.remoteGuards(), remoteStunned:()=>pvp.remoteStunned(),
    spiritTarget:()=>enemy.encounter.targeted && enemy.wolf.hp>0 ? enemy.wolf : lockedCamp,
    healOnline:()=>pvp.online() ? pvp.spiritHeal() : undefined,
    announceMoonSword:pvp.announceMoonSword,
    announceHeavenSword:pvp.announceHeavenSword,
    announceGuardianSword:pvp.announceGuardianSword,
    guardianPlayerLocked:pvp.guardianPlayerLocked,
    meditateOnline:pvp.meditate,
    idleTitle:()=>world.snowLocation(hero.x,hero.y)
  });
  const {dash,fight}=combat;
  const swordActions = createSwordActionBuffer(combat, () => pvp.lockingPlayer() && !pvp.knockedOut());
  // Online thì gục là về Tông Môn, không có nút "thử lại" trận sói.
  // Đang khoá người chơi thì khung mục tiêu thuộc về người đó, sói không ghi đè.
  const wolfHud={...hud,showTarget:target=>pvp.lockingPlayer() || lockedCamp || defeatedByCamp ? undefined : hud.showTarget(target && pvp.online() && target.canRetry
    ? {...target,canRetry:false,message:hero.hp>0?target.message:'Bạn đã gục'} : target)};
  const enemy=createSnowWolf(world,hero,fight,combat,effects,wolfHud,input,reducedEffects);
  const story=createSnowStory(world,hero,hud,enemy.encounter,()=>hero.hp>0 && !pvp.knockedOut(),{serverWolf});
  world.chapterDestination=story.chapterDestination;
  world.chapterWorkProgress=story.chapterWorkProgress;
  const hasHunts=chapterOneView(player).active;
  const camps=createSnowCamps({canWalk:world.canWalk,chapterCamps:hasHunts ? world.chapterCamps : undefined},hero,{
    onDefeat:mob=>story.defeatCampCreature(mob.campId,mob.spawnId),
    damageHero:hitByCamp
  });
  const spiritCampPositions=new WeakMap();

  function damageCamp(mob,multiplier,defense=mob.defense,skill=true) {
    const damage=calculateCombatHit(multiplier,hero.player.stats,{defense},skill);
    if (!camps.hit(mob,damage)) return false;
    effects.burst(mob.x,mob.y,8,hero.direction,reducedEffects.matches?2:5,false);
    return true;
  }

  function campTarget(mob) {
    if (!camps.active(mob)) return;
    return {key:mob.id,x:mob.x,y:mob.y,radius:12,
      hit(multiplier,_axis,control) {
        damageCamp(mob,multiplier);
        if (control?.stun || control?.launch) camps.stagger(mob,Math.max(control.stun ?? 0,control.launch ?? 0));
      },
      bind:()=>camps.stagger(mob,1)
    };
  }

  function monsterTargets(wolf) {
    const targets=camps.mobs.filter(camps.active).map(campTarget);
    if (wolf) targets.push(wolf);
    return targets;
  }

  function hitCampWithSword(technique,axis) {
    let hit=false;
    for (const mob of camps.mobs) {
      if (!camps.active(mob)) continue;
      const dx=mob.x-hero.x, dy=mob.y-hero.y;
      const forward=dx*axis.x+dy*axis.y;
      const side=dx*axis.lx+dy*axis.ly;
      if (forward>=-4 && forward<=technique.reach*directionReach(axis) && Math.abs(side)<=technique.lane+4) {
        hit=damageCamp(mob,technique.damageMultiplier,mob.defense,false) || hit;
      }
    }
    return hit;
  }

  function hitCampWithSpirit(attack,start,end) {
    const previous=spiritCampPositions.get(attack) ?? new Map();
    spiritCampPositions.set(attack,previous);
    let hit=false;
    const {effect,axis}=attack;
    for (const mob of camps.mobs) {
      if (!camps.active(mob)) continue;
      const lastPosition=previous.get(mob.id) ?? mob;
      previous.set(mob.id,{x:mob.x,y:mob.y});
      if (!spiritSkillHits(attack,mob,lastPosition,start,end)) continue;
      if (!damageCamp(mob,effect.damageMultiplier,mob.defense*(1-(effect.defensePierce ?? 0)))) continue;
      combat.emitSpiritEffect({phase:'hit',type:effect.type,effect,x:mob.x,y:mob.y,target:mob,
        recoil:effect.type==='area' ? undefined : axis});
      hit=true;
    }
    return hit;
  }

  function hitByCamp(attack,mob) {
    if (hero.hp<=0 || pvp.knockedOut() || (dash.active && !dash.swordLunge) || hero.jumpHeight>7) return;
    const damage=calculateCombatHit(1,{attack},hero.player.stats);
    const remaining=Math.min(hero.hp,combat.absorbMonsterDamage(damage));
    if (!remaining) return;
    hero.hp-=remaining;
    combat.markCombat();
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
    if (pvp.lockingPlayer()) return;
    const mob=defeatedByCamp ?? lockedCamp;
    if (!mob) return enemy.updateEncounterHUD();
    const message=defeatedByCamp ? `Bạn đã gục trước ${mob.name}` : mob.state==='windup'
      ? 'Quái sắp đánh · Shift để lướt né' : '';
    hud.showTarget({name:mob.name,hp:mob.hp,maxHp:mob.maxHp,locked:mob===lockedCamp,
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
    renderPixel,project,story.markers,{...camps,locked:()=>lockedCamp});
  let last, displayedWolf;

  function advance(dt) {
    const wasDashing=dash.active && !dash.swordLunge, previousX=hero.x, previousY=hero.y;
    combat.update(dt);
    swordActions.flush();
    const hpBefore=hero.hp;
    if (serverWolf) {
      const remote = presence.wolf();
      if (remote) {
        const {outcome,hurt,dodged,tracking,receivedAt,respawnMs,...state} = remote;
        const blend = displayedWolf ? Math.min(1,dt*20) : 1;
        const x = enemy.wolf.x + (state.x-enemy.wolf.x)*blend;
        const y = enemy.wolf.y + (state.y-enemy.wolf.y)*blend;
        Object.assign(enemy.wolf,state,{x,y,target:tracking ? hero : null,
          age:state.age + Math.min(.1,(performance.now()-receivedAt)/1000)});
        displayedWolf = true;
        Object.assign(enemy.encounter,{outcome,hurt,dodged,respawnAt:respawnMs === undefined ? undefined : receivedAt + respawnMs});

      }
    } else enemy.updateWolf(dt,wasDashing,previousX,previousY);
    if (!serverWolf && hero.hp<hpBefore) {
      combat.markCombat();
      pvp.hurt(hero.hp<=0 ? 1e6 : hpBefore-hero.hp,'Tuyết Lang');
    }
    camps.update(dt);
    if(hero.hp<=0 && hero.destination) autoRun.cancel(hero);
    story.update(dt);
  }

  function frame(now,resumed=false) {
    const dt=resumed || last===undefined?0:clamp((now-last)/1000,0,.05);
    if (!resumed) combat.sampleRenderFrame(now-last);
    last=now;
    advance(dt);
    pvp.update(now,dt);
    updateTargetHud();
    combat.updateHUD();
    if (!hero.meditating && !dash.active && fight.index<0 && !combat.hasSpiritNotice() && !pvp.knockedOut() && hero.hp>0) updateLocation();
    renderer.drawScene(dt,now/1000);
  }

  function updateLocation() {
    hud.showStatus(world.snowLocation(hero.x,hero.y));
  }

  function start() {
    updateLocation();
    combat.updateHUD();
    updateTargetHud();
    story.update(0);
    renderer.drawScene(0,0);
  }

  function blur() {
    swordActions.clear();
    dash.requested=0;
    dash.attacks.length=0;
    character.stopSliding();
  }

  const cancelRun=()=>autoRun.cancel(hero);
  return {world,start,frame,advance,blur,cancelRun,advanceAmbient:combat.advanceAmbient,
    interact:story.interact, trackedChapterWork:story.trackedChapterWork,
    meditationReady:combat.meditationReady,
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
    dispose(){ cancelRun(); combat.stopMeditation(); pvp.dispose(); },
    goTo(x,y,options){ combat.stopMeditation(); return autoRun.goTo(hero,x,y,options); },
    restorePosition(x,y){
      if (!(x>=0 && y>=0 && x<world.mapWidth && y<world.mapHeight && world.canWalk(x,y))) return;
      combat.stopMeditation();
      combat.resetJump();
      Object.assign(hero,{x,y});
    },
    attack(){ cancelRun(); return combat.attack(); },
    castSpiritSkill(skill){
      if (!combat.castSpiritSkill(skill)) return false;
      cancelRun();
      return true;
    },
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
    castFlyingSword(){
      if (pvp.knockedOut() || !combat.castFlyingSword()) return false;
      cancelRun();
      return true;
    },
    swordActions,
    dash(){ swordActions.clear(); cancelRun(); combat.requestDash(); },
    jump(){ if (combat.requestJump()) cancelRun(); },
    pointAt:(px,py)=>pvp.toWorld(px,py),
    pick(x,y){
      if (pvp.lockAt(x,y)) {
        lockedCamp=undefined;
        if (enemy.encounter.targeted) enemy.toggleTarget();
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
      const westBank=hero.x<world.riverX(hero.y)-world.riverHalfWidth;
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
