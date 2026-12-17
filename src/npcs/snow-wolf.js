import {recordImpact} from '../effects/battle-readout.js';
import {kingArts,rotation,inKingArt} from './wolf-king.js';
import {freshWolf,pursuitPoint,wolfCue,wolfRanks} from './hunt-tactics.js';
import {wolfEncounterExtras,wolfFactor} from '../characters/loot-catalog.js';
import {clamp} from '../engine/pixels.js';
import {grantSpiritStones} from '../characters/currency.js';
import {directions, directionFromVector, directionReach} from '../characters/directions.js';
import {addCraftMaterials, rollEquipmentDrops} from '../characters/equipment-crafting.js';
import {enhancementMetalId, enhancementProtectionId, equipmentMaterialDrops, refinementMaterialId} from '../characters/equipment.js';
import {calculateHitDamage} from '../skills/combat-stats.js';
import {techniques} from '../skills/sword-combo.js';
import {swordDomainEffect} from '../skills/sword-domain.js';

const lockRange = 270;
const lockReleaseRange = 330;
const wolfBiteMultiplier = 1.05;
const wolfPounceMultiplier = 1.95;
const wolfMaterials = equipmentMaterialDrops['tuyet-lang'];
export const wolfSpiritStones = wolfEncounterExtras.stones;

export function createSnowWolf(world, hero, fight, combat, effects, hud, input, reducedEffects, rollLoot, {onDefeat, onHurt, onElementHit, onStrike, onGuard, onSword, onArea, onDodge, rank=0} = {}) {
  const {bridgeY,canWalk,riverX,riverHalfWidth}=world;
  const {scatterPowder}=effects;
  const {dash,dashGhosts,burst,absorbMonsterDamage,clearSpiritEffects,resetJump}=combat;
  const spiritRoots=()=>combat.activeSpiritRoots?.() ?? hero.player.spiritRoots;
  const {showStatus,showTarget}=hud;

  // Bản đồ thật cho Tuyết Lang canh Hồ đóng băng (world.wolfArena); thế giới giả trong test dùng bờ tây sông.
  const arena = world.wolfArena;
  const wolfHome = arena?.home ?? {x:128,y:bridgeY};
  const encounterStart = arena?.start ?? {x:riverX(bridgeY)-riverHalfWidth-12,y:bridgeY};
  let wolfStats=wolfRanks[rank];
  const wolfWindup = .64;
  const wolfLungeRange = 83;
  const wolfLungeSpeed = 335;
  const wolfRecovery = 1.22;
  const wolfHitRadius = 14;
  const wolfBiteWindup = .32;
  const wolfBiteReach = 39;
  const wolfBiteRecovery = .52;
  const wolfBrakeTime = .14;
  const wolfPatrol = arena?.patrol ?? [{x:150,y:298},{x:118,y:284}];

  const wolf = {x:wolfHome.x,y:wolfHome.y,...freshWolf(rank),state:'idle',age:0,target:null,
    dx:1,dy:0,facing:1,recoil:0,range:wolfLungeRange,traveled:0,struck:false,
    gait:0,moving:false,running:false,vx:0,vy:0,brakeX:0,brakeY:0,
    patrol:0,pressure:0,pounceCooldown:0,detourSide:1,
    evadeCooldown:0,evadeX:0,evadeY:0,defeatFrame:0};
  const encounter = {hurt:0,outcome:'',dodged:false,targeted:false,rareLoot:false,protectionLoot:false};
  let slow, stun=0, launch, specialDelay=1.3, turn=0;
  function onWolfBank(x,y) {
    return arena ? arena.contains(x,y) : x<riverX(y)-riverHalfWidth-2;
  }

  function wolfCanStand(x,y) {
    return onWolfBank(x,y) && canWalk(x,y);
  }

  function canTargetWolf(range) {
    return hero.hp>0 && wolf.hp>0
      && Math.hypot(wolf.x-hero.x,wolf.y-hero.y)<=range;
  }

  function targetDirection() {
    if (!encounter.targeted || !canTargetWolf(lockReleaseRange)) return 0;
    return directionFromVector(wolf.x-hero.x,wolf.y-hero.y);
  }

  function toggleTarget() {
    encounter.targeted=!encounter.targeted && canTargetWolf(lockRange);
    updateEncounterHUD();
  }

  function wolfInReach(technique,axis) {
    if (!wolf.hp || !onWolfBank(hero.x,hero.y)) return false;
    const dx=wolf.x-hero.x, dy=wolf.y-hero.y;
    const forward=dx*axis.x+dy*axis.y;
    const sideways=dx*axis.lx+dy*axis.ly;
    return forward>=-4 && forward<=technique.reach*directionReach(axis)
      && Math.abs(sideways)<=technique.lane+4;
  }

  function damageWolf(damage) {
    if (wolf.hp <= 0 || encounter.outcome) return;
    if (damage>0) {
      wolf.damage=Math.min(wolf.hp,damage);
      wolf.impact++;
      if (!onHurt) recordImpact(hero,performance.now(),wolf.damage,wolf.critical);
      if (wolfStats.guard && !wolf.broken && damage<wolf.hp) {
        wolf.poise=Math.max(0,wolf.poise-Math.min(damage,Math.ceil(wolfStats.guard/3)));
        if (!wolf.poise) {
          wolf.broken=2;
          wolf.moving=wolf.running=false;
          setWolfState('recover');
        }
      }
    }
    wolf.hp=Math.max(0,wolf.hp-damage);
    if (damage > 0) combat.markCombat?.(true);
    if (!wolf.hp) {
      wolf.target=null;
      wolf.defeatFrame=wolf.state==='lunge'?3:wolf.state==='windup'?2:wolf.moving?1:0;
      setWolfState('down');
      wolf.age=0;
      encounter.outcome='won';
      if (onDefeat) { onDefeat(); return; }
      const loot = rollEquipmentDrops('tuyet-lang', rollLoot);
      const factor=wolfFactor(rank);
      for (const id of Object.keys(loot)) loot[id]*=factor;
      addCraftMaterials(hero.player.equipment, loot);
      hero.player.cultivation.initiation.alchemy.materials.core+=factor*wolfEncounterExtras.core;
      hero.player.cultivation.initiation.alchemy.materials.frost+=factor*wolfEncounterExtras.frost;
      hero.player.cultivation.initiation.rootFragments+=factor*wolfEncounterExtras.fragments;
      grantSpiritStones(hero.player, factor*wolfSpiritStones);
      if (factor>1) hud.showStatus?.(wolfStats.name+' · Chiến lợi phẩm ×'+factor);
      encounter.rareLoot = Boolean(loot[refinementMaterialId]);
      encounter.protectionLoot = Boolean(loot[enhancementProtectionId]);
    }
  }

  function hitWolf(technique,axis,impact) {
    if (!wolfInReach(technique,axis)) return false;
    const result=impact?.(flyingSwordTarget());
    damageWolf(wolfDamage(result?.multiplier ?? technique.damageMultiplier,true,true,result?.critical));
    wolf.recoil=.19;
    scatterPowder(wolf.x,wolf.y,6,fight.direction,reducedEffects.matches?3:9,67);
    burst(wolf.x,wolf.y,15,fight.direction,reducedEffects.matches?5:16,false);
    return true;
  }

  function wolfDamage(multiplier, direct = false, opening = direct, critical = false) {
    if (!wolf.hp || encounter.outcome) return 0;
    const sword=onSword?.(wolf,multiplier,wolfStats);
    multiplier=sword?.multiplier ?? multiplier;
    critical ||= sword?.critical;
    wolf.critical=Boolean(critical || direct && (wolf.broken>0 || (wolf.state==='recover' && wolf.age<.6)));
    if (wolf.critical && !critical) multiplier*=1.5;
    const calculate=pierce=>calculateHitDamage(multiplier,hero.player.stats.attack,wolfStats.defense*(1-pierce),{
      attackerRoots:direct ? spiritRoots() : undefined, targetHp:wolf.hp, targetMaxHp:wolfStats.maxHp, direct, opening
    });
    const raw=onElementHit ? onElementHit(amount=>{wolf.critical=false; damageWolf(amount);},calculate) : calculate(0);
    return onStrike ? onStrike(wolf,raw,wolfStats) : raw;
  }

  // Ngự Kiếm Phi Hồng: sói là một mục tiêu cho phi kiếm, sát thương tính tại chỗ như các chiêu khác.
  function flyingSwordTarget() {
    if (wolf.hp<=0 || encounter.outcome) return;
    function strike(multiplier,direct,opening,critical) {
      damageWolf(wolfDamage(multiplier,direct,opening,critical));
      wolf.recoil=.19;
      burst(wolf.x,wolf.y,15,fight.direction,reducedEffects.matches?4:12,false);
    }
    return {key:'wolf', hp:wolf.hp,maxHp:wolfStats.maxHp, x:wolf.x, y:wolf.y-4, radius:16, hit:multiplier=>strike(multiplier,false),
      hitDirect:(multiplier,opening=true,critical=false)=>strike(multiplier,true,opening,critical)};
  }

  function talismanTarget() {
    const target = flyingSwordTarget();
    if (!target) return;
    return {...target, y:wolf.y, bind() {
      stun = Math.max(stun, 1);
      if (!slow || slow.multiplier >= .55) slow = {remaining:Math.max(slow?.remaining ?? 0, 2), multiplier:.55};
    }};
  }

  function bodyTarget() {
    const target=flyingSwordTarget();
    if (!target) return;
    function strike(multiplier,axis,control,direct=false,opening=true) {
      if (multiplier>0) {
        if (direct) target.hitDirect(multiplier,opening);
        else target.hit(multiplier);
      }
      if (!control || wolf.hp<=0) return;
      if (control.push) {
        moveWolf(axis.x*control.push,axis.y*control.push,0);
        stun=Math.max(stun,.12);
      }
      if (control.stun) stun=Math.max(stun,control.stun);
      if (control.slow) slow={remaining:Math.max(slow?.remaining ?? 0,control.slow),multiplier:Math.min(slow?.multiplier ?? 1,.55)};
      if (control.launch) {
        stun=Math.max(stun,control.launch);
        launch={time:control.launch,total:control.launch};
      }
    }
    return {...target,y:wolf.y,hit:strike,
      hitDirect:(multiplier,opening,axis,control)=>strike(multiplier,axis,control,true,opening)};
  }

  // Kiếm Vực: sói trong vùng bị chém, lần đầu choáng 3 giây rồi chậm.
  function domainTarget() {
    if (wolf.hp<=0 || encounter.outcome) return;
    function strike(multiplier,first,direct = false,opening = direct) {
      damageWolf(wolfDamage(multiplier,direct,opening));
      wolf.recoil=.12;
      if (first) stun=Math.max(stun,swordDomainEffect.stunSeconds);
      slow={remaining:Math.max(slow?.remaining ?? 0,(first?swordDomainEffect.stunSeconds:0)+swordDomainEffect.slowSeconds),
        multiplier:1-swordDomainEffect.slowFraction};
    }
    return {key:'wolf', x:wolf.x, y:wolf.y,
      hit(multiplier,first,pulse=true) { strike(multiplier,first,pulse && Boolean(first)); },
      hitDirect(multiplier,opening=true) { strike(multiplier,false,true,opening); }};
  }

  function moveWolf(dx,dy,dt) {
    const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/2.5));
    const stepX=dx/steps, stepY=dy/steps;
    const x=wolf.x, y=wolf.y;
    for (let i=0;i<steps;i++) {
      const nx=wolf.x+stepX, ny=wolf.y+stepY;
      if (wolfCanStand(nx,wolf.y)) wolf.x=nx;
      if (wolfCanStand(wolf.x,ny)) wolf.y=ny;
    }
    const moved=Math.hypot(wolf.x-x,wolf.y-y);
    if (dt>0) {
      wolf.vx=(wolf.x-x)/dt;
      wolf.vy=(wolf.y-y)/dt;
    }
    wolf.moving=moved>.01;
    wolf.gait+=moved;
    return moved;
  }

  function wolfPathClear(dx,dy,distance) {
    const steps=Math.ceil(distance/3);
    for (let i=1;i<=steps;i++) {
      const step=distance*i/steps;
      if (!wolfCanStand(wolf.x+dx*step,wolf.y+dy*step)) return false;
    }
    return true;
  }

  function steerWolf(dx,dy,step,dt,lookAhead) {
    if (wolfPathClear(dx,dy,lookAhead)) {
      moveWolf(dx*step,dy*step,dt);
      return;
    }
    // Try the last successful detour side first.
    for (const angle of [Math.PI/4,Math.PI/2,Math.PI*.70]) {
      const c=Math.cos(angle), s=Math.sin(angle);
      for (const side of [wolf.detourSide,-wolf.detourSide]) {
        const x=dx*c-dy*s*side, y=dy*c+dx*s*side;
        if (!wolfPathClear(x,y,lookAhead)) continue;
        wolf.detourSide=side;
        moveWolf(x*step,y*step,dt);
        return;
      }
    }
    moveWolf(dx*step,dy*step,dt);
  }

  function tryWolfEvade(distance) {
    if (wolf.evadeCooldown>0 || wolf.recoil>0 || wolf.state!=='chase' || distance>68 || fight.index<0) return false;
    const technique=techniques[fight.index];
    if (fight.age<technique.build || fight.age>=technique.strike) return false;
    const axis=directions[fight.direction];
    if (!wolfInReach(technique,axis)) return false;
    const side=Math.sign((wolf.x-hero.x)*axis.lx+(wolf.y-hero.y)*axis.ly) || wolf.detourSide;
    for (const sign of [side,-side]) {
      const dx=axis.lx*sign, dy=axis.ly*sign;
      if (!wolfPathClear(dx,dy,22)) continue;
      wolf.evadeX=dx;
      wolf.evadeY=dy;
      wolf.evadeCooldown=rank>=2 ? 1.05 : 1.65;
      setWolfState('evade');
      return true;
    }
    return false;
  }

  function faceWolf(dx,dy) {
    if (Math.abs(dx)>2) wolf.facing=Math.sign(dx);
    else if (Math.abs(dy)>2) wolf.facing=dy>0?1:-1;
  }

  function setWolfState(state) {
    if (wolf.state===state) return;
    if (state!=='lunge' && state!=='windup' && state!=='art') {
      wolf.art='';
      wolf.chain=0;
    }
    wolf.state=state;
    wolf.age=0;
  }

  function aimWolf(dx,dy,distance) {
    wolf.dx=distance>.01?dx/distance:wolf.facing;
    wolf.dy=distance>.01?dy/distance:0;
    faceWolf(dx,dy);
    wolf.moving=false;
    const braking=wolf.state==='chase';
    wolf.brakeX=braking?wolf.vx:0;
    wolf.brakeY=braking?wolf.vy:0;
    encounter.dodged=false;
  }

  function brakeWolf(dt) {
    const start=clamp((wolf.age-dt)/wolfBrakeTime,0,1);
    const end=clamp(wolf.age/wolfBrakeTime,0,1);
    if (end<=start || (!wolf.brakeX && !wolf.brakeY)) return;
    const drift=wolfBrakeTime*((1-start)**3-(1-end)**3)/3;
    moveWolf(wolf.brakeX*drift,wolf.brakeY*drift,dt);
    wolf.moving=false;
    if (wolf.state==='windup') wolf.range=wolfPounceRange();
  }

  function patrolWolf(dt,speedMultiplier) {
    const returning=Math.hypot(wolf.x-wolfHome.x,wolf.y-wolfHome.y)>45;
    const target=returning?wolfHome:wolfPatrol[wolf.patrol];
    const dx=target.x-wolf.x, dy=target.y-wolf.y, distance=Math.hypot(dx,dy);
    if (distance<2) {
      if (wolf.state!=='idle') setWolfState('idle');
      if (wolf.age>.65) wolf.patrol=1-wolf.patrol;
      return;
    }
    setWolfState('patrol');
    faceWolf(dx,dy);
    const start=clamp(wolf.age/.24,.32,1);
    const stop=clamp(distance/12,.32,1);
    const step=Math.min(distance,dt*27*Math.min(start,stop)*speedMultiplier);
    steerWolf(dx/distance,dy/distance,step,dt,Math.min(distance,15));
  }

  function wolfPounceRange() {
    for (let distance=2;distance<=wolfLungeRange;distance+=2) {
      if (!wolfCanStand(wolf.x+wolf.dx*distance,wolf.y+wolf.dy*distance)) return distance-2;
    }
    return wolfLungeRange;
  }

  function pointOnPounce(x,y,x0,y0,x1,y1) {
    const dx=x1-x0, dy=y1-y0;
    const length=dx*dx+dy*dy;
    const t=length?clamp(((x-x0)*dx+(y-y0)*dy)/length,0,1):0;
    return Math.hypot(x-x0-t*dx,y-y0-t*dy)<=wolfHitRadius;
  }

  function wolfHitsHero(damageMultiplier,wasDashing) {
    if (wasDashing || dash.active) {
      encounter.dodged=true;
      onDodge?.();
      return;
    }
    const damage=calculateHitDamage(damageMultiplier,wolfStats.attack,hero.player.stats.defense,{defenderRoots:spiritRoots()});
    const incoming=absorbMonsterDamage(damage,{attackerId:'wolf',reflect:damageWolf});
    const remaining=onGuard ? onGuard(incoming) : incoming;
    if (!remaining) {
      if (!onHurt) hero.combatTip={text:'Miễn nhiễm',at:performance.now()};
      return;
    }
    if (onHurt && !onHurt(remaining)) return;
    hero.hp=Math.max(0,hero.hp-remaining);
    combat.markCombat?.(true);
    encounter.hurt=.30;
    if (hero.hp || onHurt) return true;
    wolf.target=null;
    encounter.outcome='lost';
    fight.index=-1;
    fight.queued.length=0;
    dash.active=false;
    dash.attacks.length=0;
    dash.requested=0;
    resetJump();
    hero.stride=0;
    showStatus(world.snowLocation?.(hero.x,hero.y) ?? 'Rừng Tuyết');
  }

  function snapAtHero(wasDashing) {
    const target=wolf.target;
    if (!target) return;
    const dx=target.x-wolf.x, dy=target.y-wolf.y;
    const forward=dx*wolf.dx+dy*wolf.dy;
    const lateral=dx*wolf.dy-dy*wolf.dx;
    const distance=Math.hypot(dx,dy);
    if (onWolfBank(target.x,target.y) && forward>=0 && forward<=wolfBiteReach && Math.abs(lateral)<=16
        && wolfPathClear(dx/(distance || 1),dy/(distance || 1),distance)) {
      if (target.jumpHeight>=12) encounter.dodged=true;
      else wolfHitsHero(wolfBiteMultiplier,wasDashing);
    }
  }

  function updatePounce(dt,wasDashing,previousX,previousY) {
    const x=wolf.x, y=wolf.y;
    const step=Math.min(wolf.range-wolf.traveled,wolfLungeSpeed*dt);
    wolf.x+=wolf.dx*step;
    wolf.y+=wolf.dy*step;
    wolf.traveled+=step;
    // A moving point against the wolf's swept path, in the hero's frame.
    const target=wolf.target;
    if (target && !wolf.struck && pointOnPounce(0,0,x-previousX,y-previousY,wolf.x-target.x,wolf.y-target.y)) {
      wolf.struck=true;
      wolfHitsHero(wolfPounceMultiplier,wasDashing);
    }
    if (wolf.traveled>=wolf.range) {
      if (wolf.chain && wolf.chain<3 && wolf.target && onWolfBank(hero.x,hero.y) && hero.hp) {
        wolf.chain++;
        aimWolf(hero.x-wolf.x,hero.y-wolf.y,Math.hypot(hero.x-wolf.x,hero.y-wolf.y));
        wolf.range=wolfPounceRange();
        setWolfState('windup');
        return;
      }
      wolf.pounceCooldown=rank>=2 ? 1.9 : 3.3;
      scatterPowder(wolf.x,wolf.y,0,wolf.facing,reducedEffects.matches?3:10,40);
      setWolfState('recover');
    }
  }

  function updateWolf(dt,wasDashing,previousX,previousY) {
    wolf.age+=dt;
    wolf.recoil=Math.max(0,wolf.recoil-dt);
    encounter.hurt=Math.max(0,encounter.hurt-dt);
    wolf.pounceCooldown=Math.max(0,wolf.pounceCooldown-dt);
    wolf.evadeCooldown=Math.max(0,wolf.evadeCooldown-dt);
    if (encounter.outcome) return;
    if (wolf.broken>0) {
      wolf.broken=Math.max(0,wolf.broken-dt);
      if (!wolf.broken) {
        wolf.poise=wolfStats.guard;
        setWolfState('idle');
      }
    }
    if (launch) {
      launch.time=Math.max(0,launch.time-dt);
      wolf.bodyLift=Math.sin(launch.time/launch.total*Math.PI)*25;
      if (!launch.time) launch=undefined;
    }
    if (stun>0) {
      // Đang choáng: đứng im tại chỗ, đòn đang vồ dở bị ngắt.
      stun-=dt;
      wolf.moving=wolf.running=false;
      if (wolf.state==='windup' || wolf.state==='biteWindup' || wolf.state==='lunge' || wolf.state==='art' || wolf.state==='bite') setWolfState('idle');
      return;
    }
    if (wolf.broken) return;
    if (rank===3 && wolf.target && !wolf.art) specialDelay-=dt;
    const enraged=rank>=2 && wolf.hp<=wolfStats.maxHp/2;
    const speedMultiplier=(slow?.multiplier ?? 1)*(enraged?1.3:1);
    if (slow) {
      slow.remaining-=dt;
      if (slow.remaining<=0) slow=undefined;
    }
    const wasRunning=wolf.running;
    wolf.moving=false;
    wolf.running=false;
    if (wolf.state==='windup' || wolf.state==='biteWindup') brakeWolf(dt);
    if (wolf.state==='art') {
      const skill=kingArts[wolf.art];
      if (wolf.age<skill.windup) return;
      if (onArea) onArea(wolf,skill);
      else if (onWolfBank(hero.x,hero.y) && inKingArt(wolf,hero)) {
        if (wolfHitsHero(skill.power,wasDashing) && wolf.art==='roar') combat.applyStatus({stun:.65});
      }
      setWolfState('recover');
      return;
    }
    if (wolf.state==='biteWindup') {
      if (wolf.age>=wolfBiteWindup) {
        snapAtHero(wasDashing);
        setWolfState('bite');
      }
      return;
    }
    if (wolf.state==='bite' && wolf.age<wolfBiteRecovery) return;
    if (wolf.state==='windup') {
      if (wolf.age>=(wolf.chain?kingArts.triple.windup:wolfWindup)) {
        wolf.traveled=0;
        wolf.struck=false;
        encounter.dodged=false;
        setWolfState('lunge');
      }
      return;
    }
    if (wolf.state==='lunge') {
      updatePounce(dt,wasDashing,previousX,previousY);
      return;
    }
    if (wolf.state==='recover' && wolf.age<wolfRecovery) return;
    if (wolf.state==='evade' && wolf.age<.23) {
      moveWolf(wolf.evadeX*dt*91*speedMultiplier,wolf.evadeY*dt*91*speedMultiplier,dt);
      return;
    }

    const dx=hero.x-wolf.x, dy=hero.y-wolf.y;
    const distance=Math.hypot(dx,dy);
    wolf.target=onWolfBank(hero.x,hero.y) && distance<=168 ? hero : null;
    if (!wolf.target) {
      wolf.pressure=0;
      patrolWolf(dt,speedMultiplier);
      return;
    }
    faceWolf(dx,dy);
    if (rank===3 && specialDelay<=0 && distance<=110) {
      const art=rotation[turn%rotation.length];
      if (art!=='roar' || distance<=kingArts.roar.radius) {
        turn++;
        specialDelay=enraged ? .65 : 1.35;
        aimWolf(dx,dy,distance);
        wolf.art=art;
        if (art==='triple') {
          wolf.chain=1;
          wolf.range=wolfPounceRange();
          setWolfState('windup');
        } else setWolfState('art');
        return;
      }
    }
    if (tryWolfEvade(distance)) return;
    if (distance<=30) {
      aimWolf(dx,dy,distance);
      setWolfState('biteWindup');
      return;
    }
    if (distance>=36 && distance<=69 && wolf.pressure>=.22 && !wolf.pounceCooldown) {
      aimWolf(dx,dy,distance);
      wolf.range=wolfPounceRange();
      if (wolf.range+wolfHitRadius>=distance) {
        setWolfState('windup');
        return;
      }
    }
    setWolfState('chase');
    wolf.pressure+=dt;
    wolf.running=distance>(wasRunning?48:55);
    const speed=(61+46*clamp((distance-40)/25,0,1))*speedMultiplier;
    const aim=pursuitPoint(wolf,hero,rank,36,wolfCanStand);
    const angle=Math.atan2(aim.y-wolf.y,aim.x-wolf.x);
    steerWolf(Math.cos(angle),Math.sin(angle),dt*speed,dt,Math.min(distance,17));
  }

  function updateEncounterHUD() {
    if (encounter.targeted && !canTargetWolf(lockReleaseRange)) encounter.targeted=false;
    let message='Qua cầu phía tây để gặp Tuyết Lang';
    if (encounter.outcome==='won') {
      // Vật phẩm nhận được hiện ở góc dưới trái như khi phân rã trang bị; ở đây chỉ báo giờ Tuyết Lang quay lại.
      const wait = encounter.respawnAt === undefined ? undefined : Math.max(0,Math.ceil((encounter.respawnAt-performance.now())/1000));
      message = wait === undefined ? 'Đã hạ Tuyết Lang' : `Đã hạ Tuyết Lang · Xuất hiện lại sau ${wait} giây`;
    }
    else if (encounter.outcome==='lost') message='Bạn đã gục trước Tuyết Lang';
    else if (wolf.state==='biteWindup') message='Tuyết Lang sắp cắn · Lùi khỏi tầm cắn';
    else if (wolf.state==='bite') message=encounter.dodged?'Đã né cú cắn':'Tuyết Lang vừa cắn';
    else if (wolf.state==='windup') message='Tuyết Lang lấy đà · Shift để lướt né';
    else if (wolf.state==='lunge') message=encounter.dodged?'Đã né cú vồ':'Tuyết Lang đang vồ!';
    else if (wolf.state==='recover') message='Tuyết Lang hở thế · Chém ba lần để phản công';
    else if (wolf.state==='evade') message='Tuyết Lang lách sang bên';
    else if (wolf.state==='chase') message='Tuyết Lang đang áp sát';
    const visible=Boolean(wolf.rank && wolf.target && canTargetWolf(lockRange));
    const active=visible || encounter.targeted;
    showTarget({
      name:wolfRanks[wolf.rank].name, hp:wolf.hp, maxHp:wolfRanks[wolf.rank].maxHp, locked:encounter.targeted,
      rank:wolf.rank===3?'boss':'normal',visible,
      hunt:active ? {profile:wolfRanks[wolf.rank],cue:wolfCue(wolf,encounter.dodged),poise:wolf.hp?wolf.poise:0,variant:wolf.rank} : undefined,
      focusName:wolf.focus ?? wolf.target?.player.name,
      message:active && wolf.hp && hero.hp ? '' : message.replace('Tuyết Lang',wolfRanks[wolf.rank].name), canRetry:Boolean(encounter.outcome)
    });
  }

  function retry() {
    const {maxHp,maxQi,maxStamina}=hero.player.stats;
    Object.assign(hero,encounterStart,{
      direction:-1,stride:0,moved:0,hp:maxHp,qi:maxQi,stamina:maxStamina
    });
    if (encounter.outcome==='won') rank=(rank+1)%wolfRanks.length;
    wolfStats=wolfRanks[rank];
    Object.assign(wolf,wolfHome,{...freshWolf(rank),state:'idle',age:0,dx:1,dy:0,facing:1,target:null,
      recoil:0,range:wolfLungeRange,traveled:0,struck:false,
      gait:0,moving:false,running:false,vx:0,vy:0,brakeX:0,brakeY:0,
      patrol:0,pressure:0,pounceCooldown:0,detourSide:1,
      evadeCooldown:0,evadeX:0,evadeY:0,defeatFrame:0});
    Object.assign(encounter,{hurt:0,outcome:'',dodged:false,targeted:false,rareLoot:false,protectionLoot:false,respawnAt:undefined});
    specialDelay=1.3; turn=0;
    slow=launch=undefined; stun=0; wolf.bodyLift=0;
    resetJump();
    clearSpiritEffects();
    fight.index=-1; fight.age=0; fight.freeze=0; fight.direction=-1; fight.queued.length=0;
    dash.active=false; dash.cooldown=0; dash.requested=0; dash.resumeUntil=0; dash.attacks.length=0; dash.staminaDelay=0;
    combat.updateHUD();
    for (const ghost of dashGhosts) ghost.life=0;
    input.clear();
    showStatus(world.snowLocation?.(hero.x,hero.y) ?? 'Rừng Tuyết');
    updateEncounterHUD();
  }

  return {damageWolf,stun:seconds=>{ if (wolf.hp) stun=Math.max(stun,seconds); },wolfHome, wolf, encounter, flyingSwordTarget, domainTarget, talismanTarget, bodyTarget, get wolfMaxHealth(){return wolfRanks[wolf.rank].maxHp;}, wolfWindup, wolfHitRadius, wolfBiteWindup, wolfBiteReach, wolfBrakeTime, hitWolf, updateWolf, updateEncounterHUD, targetDirection, toggleTarget, retry,
    canTarget:()=>canTargetWolf(lockRange)};
}
