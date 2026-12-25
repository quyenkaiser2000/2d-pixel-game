import {createPetBattle,petAttackRate} from '../characters/pet-battle.js';
import {activeArtifact,canUseArtifact} from '../characters/artifact-catalog.js';
import {artifactActivate,artifactGuard,artifactHit,artifactStatus} from '../skills/artifact-combat.js';
import {createSwordsman} from '../characters/swordsman.js';
import {directionFromVector,directionReach} from '../characters/directions.js';
import {craneProfile} from '../characters/crane.js';
import {groundBranches,otherCompanion} from '../characters/mount-stable.js';
import {companion,createMountCombat,kunHit,absorbCraneShield,mountBoost,pruneEffects,tickKunRecovery} from '../characters/mount-combat.js';
import {createCombat} from '../skills/combat.js';
import {createSwordControls} from '../skills/sword-action-buffer.js';
import {calculateHitDamage} from '../skills/combat-stats.js';
import {absorbElementShield,duringElementCast,elementHit,elementSnapshot,tickElements} from '../skills/element-cycle.js';
import {convergence} from '../skills/five-elements.js';
import {elementBurstContains} from '../skills/sword-domain.js';
import {nearestInArea} from '../net/pvp-rules.js';
import {syncPlayerElements} from '../effects/five-elements-fx.js';
import {createSkillCasting} from '../skills/skill-casting.js';
import {swordGuardEffect} from '../skills/sword-guard.js';
import {castWithSwordIntent,swordIntent,syncSwordIntent} from '../skills/sword-intent.js';
import {isDaoSkill} from '../skills/dao-combat.js';
import {swordAimProfile} from '../skills/sword-aim.js';
import {createSwordEffects} from '../effects/sword-environment.js';
import {createTowerBattle,isSerpent,kingIntroSeconds,towerStart} from './enemies.js';
import {weeklyChallenge,towerTimeLimit} from './progress.js';

const noop=()=>{};
const silent={update:noop,burst:noop,beginSwordWind:noop,scatterPowder:noop,impact:{},reducedEffects:{matches:true}};
const zero={x:0,y:0};
const actions={
  'basic-attack':'attack','sword-guard':'castSwordGuard','guardian-sword':'castGuardianSword',
  'sword-domain':'castSwordDomain','heaven-blade':'castHeavenBlade','sword-sweep':'castSwordSweep',
  'heaven-sword':'castHeavenSword','moon-sword':'castMoonSword','sword-lunge':'castSwordLunge',
  'flying-sword':'castFlyingSword',dash:'dash',jump:'jump',charge:'beginRiftCharge',cancel:'cancelRiftCharge'
};
const arts=['rift-slash','star-vortex','myriad-swords'];

// The raised hood, neck and wider coils share a single target. Leave the
// combat radius alone so clicking the silhouette doesn't extend melee reach.
function pickCobra(x,y) {
  return (x/47)**2+((y+69)/29)**2<=1 ||
    (x/22)**2+((y+38)/21)**2<=1 ||
    (x/56)**2+((y+15)/21)**2<=1;
}

// The browser predicts movement and sword animations. In a network room only the
// server advances the monsters, checks the equipped skills and awards a clear.
// stage: cảnh truyện riêng, thay sân đấu, đối thủ, thời hạn và cách chọn mục tiêu bằng của cảnh đó.
export function createTowerDuel(player,{floor,weekly=false,now=Date.now(),accountId='guest',
  input,send,ctx,atlases={},hud={showStatus:noop},reducedEffects,mirror,stage}={}) {
  const challenge=weekly && weeklyChallenge(now);
  const modifier=challenge?.modifier;
  const guardian=challenge?challenge.order[floor-1]:floor;
  // Keep the opening clear of the HUD, with the twins on opposite sides of the player.
  const world={mapWidth:960,mapHeight:640,title:'Thanh Mộc Cảnh',spawn:mirror?.spawn??towerStart(guardian),
    canWalk:(x,y)=>x>=110 && x<=850 && y>=88 && y<=552,
    movementSpeedAt:()=>1,leavesFootprint:()=>false,objects:[],trainingPosts:[],
    environment:{palette:{cloudLight:['#ceeace','#dbebbd'],cloudShadow:'#31565c',cloudMid:'#77a59a',dustLight:'#bfd68b',dustShadow:'#49716d'},groundTraceOpacity:0,showsGroundTrace:()=>false,showsWindTrace:()=>false,emitsWindDust:()=>false},
    ...stage?.world};
  const seconds=stage?.seconds??towerTimeLimit/1000;
  let remote,move=zero,destination,lock,guardUntil=0,chargeAt,lastPacket=-1,clock=0;
  const blocked=new WeakSet();
  const battle=mirror?.battle??stage?.battle({onDamage})??createTowerBattle(guardian,{level:floor,modifier,onDamage});
  const state=()=>remote??battle;
  // The authoritative clock also drives the cinematic. Do not tick combat,
  // auto, elemental effects or the leaderboard timer until the reveal ends.
  let intro=mirror?.intro??stage?.intro??(guardian===10?kingIntroSeconds:0);
  const introLeft=()=>intro;
  const elapsed=()=>state().elapsed;
  const status=()=>state().status;
  const mobile=()=>!status().root && !status().stun;
  const over=()=>introLeft()>0 || state().won || state().lost || !hero.hp || elapsed()>=seconds;
  function cancelRun(){destination=undefined;hero.destination=undefined;}
  function axes(){
    if (over() || !mobile()) return zero;
    const v=input?.axes()??move;
    if (v.x || v.y) cancelRun();
    if (!destination) return v;
    const x=destination.x-hero.x,y=destination.y-hero.y;
    if (Math.hypot(x,y)<3) {cancelRun();return zero;}
    const length=Math.hypot(x,y*1.3);
    return {x:x/length,y:y*1.3/length};
  }
  const controlsInput={axes,isBlocked:()=>over() || (input?.isBlocked?.()??false)};
  const character=createSwordsman(world.spawn,world.canWalk,world.leavesFootprint,controlsInput,undefined,player,world.movementSpeedAt);
  const {hero}=character;
  hero.direction=mirror?.direction??-1;
  const effects=ctx?createSwordEffects(ctx,world,hero,reducedEffects):silent;
  // Every attempt gets a new actor, skill book and combat clock. Even the
  // lotus cooldown is local to this floor, including retries and weekly runs.
  const elementTime=()=>elapsed()*1000;
  const treasure=activeArtifact(player.equipment);
  const artifact=treasure && canUseArtifact(player.tier,treasure) ? [treasure.id,treasure.level] : undefined;
  const artifactState={};
  const elements=()=>elementSnapshot(actor,elementTime(),{self:true});
  const actor={stats:player.stats,health:hero,state:hero,crane:craneProfile(player),otherCompanion:player.journeys && otherCompanion(player),
    accountId,spiritRoots:player.spiritRoots,
    restoreElementQi(amount){hero.qi=Math.min(player.stats.maxQi,hero.qi+amount);}};
  for(const branch of groundBranches) actor[branch.kind]=branch.profile(player);
  const pet=companion(actor),mount=createMountCombat();
  if (pet) hero[pet.kind+'Companion']=pet.animal.tier;
  const casting=createSkillCasting(elapsed);
  const available=()=>introLeft()>0?[]:state().enemies.filter(e=>e.hp>0 && !e.hidden && !e.shield && !e.changing);
  const distance=e=>Math.hypot(e.x-hero.x,e.y-hero.y);
  const pets=createPetBattle({cleanse(){status().root=0;}});
  actor.petQi={qi:()=>hero.qi,restoreQi:actor.restoreElementQi};
  function updatePet(view){
    if(!pet)return;
    hero.spiritPet=view;
    hero[pet.kind+'Companion']=view?.wait?undefined:pet.animal.tier;
  }
  function focus(){
    const enemies=available();
    const e=enemies.find(e=>e.id===lock)??enemies.sort((a,b)=>distance(a)-distance(b))[0];
    lock=e?.id;
    return e;
  }
  function onDamage(raw,attack){
    if (parry(attack)) return 0;
    const defense=player.stats.defense*(status().armorBreak?.5:1);
    return wound(calculateHitDamage(1,raw,defense,{defenderRoots:player.spiritRoots}),attack);
  }
  // Hộ thể đỡ trọn một lần ra chiêu rồi vỡ.
  function parry(attack){
    if (blocked.has(attack)) return true;
    if (elapsed()>=guardUntil) return false;
    guardUntil=0;
    blocked.add(attack);
    combat.guardBroken(hero,attack);
    return true;
  }
  /* Trúng đòn của một người chơi khác trong trận truyền thừa. amount đã trừ phòng ngự.
     Theo luật PK: lướt chỉ là di chuyển nhanh, còn trong vùng thì vẫn trúng. Chém thường không làm vỡ hộ thể. */
  function struck(amount,attack){
    if (!(hero.hp>0)) return 0;
    if (attack.cast && !attack.basic && parry(attack.cast)) return 0;
    return wound(amount,attack);
  }
  function wound(hit,attack){
    const remaining=absorbElementShield(actor,hit,elementTime());
    hero.lastCombatAt=elementTime();
    const covered=pets.absorb(actor,remaining,elementTime());
    const unguarded=combat.absorbMonsterDamage(remaining-covered-absorbCraneShield(actor,remaining,elementTime()),{
      attackerId:attack.owner,projectile:Boolean(attack.travel),reflect:amount=>battle.hit(attack.owner,amount)
    });
    const damage=artifactGuard(artifactState,artifact,elementTime(),hero,player.stats,unguarded);
    hero.hp=Math.max(0,hero.hp-damage);
    combat.markCombat(true);
    return damage;
  }
  function explodeElements(center) {
    for(const e of available()) {
      if(!elementBurstContains(center,nearestInArea(center,e,e.radius))) continue;
      const damage=calculateHitDamage(convergence.damage,player.stats.attack,e.defense);
      if(battle.hit(e.id,damage,false,center) && !e.boss) battle.stun(e.id,convergence.stunMs/1000);
    }
  }
  function damage(e,multiplier,direct=false,opening=direct,daoCrit=false,cast){
    if (send) return true;
    if(!e.hp || e.hidden || e.shield || e.changing) return false;
    const critical=!daoCrit && Math.random()<(modifier==='crit'?.35:.15);
    const bonus=modifier==='sword'?1.15:modifier==='mount' && pet?1.2:1;
    // HP in the tower is integral. Carry fractional burn ticks forward so a
    // small opening hit still deals its full rounded burn over five seconds.
    let remainder=0;
    const raw=elementHit(actor,amount=>{
      remainder+=amount;
      const tick=Math.round(remainder);
      remainder-=tick;
      if(tick>0) battle.hit(e.id,tick);
    },pierce=>calculateHitDamage(multiplier*petAttackRate(actor,elementTime())*bonus*(critical?1.5:1),player.stats.attack,e.defense*(1-pierce),
      {direct,opening,attackerRoots:player.spiritRoots,defenderRoots:e.spiritRoots,targetHp:e.hp,targetMaxHp:e.maxHp}));
    // Resolve once per confirmed strike, never on delayed elemental burn ticks.
    const strike=artifactHit(artifactState,artifact,elementTime(),hero,player.stats,e,raw);
    const dealt=battle.hit(e.id,strike.damage,critical,cast);
    if(strike.heal>0) battle.artifactHeal(hero,strike.heal);
    if(dealt) hero.lastCombatAt=elementTime();
    if(dealt && strike.cast) hero.artifactCast={...strike.cast,at:elapsed(),tx:e.x,ty:e.y-e.lift};
    if(dealt) kunHit(actor,dealt,elapsed()*1000);
    return dealt>0;
  }
  function target(e){
    if(!e) return;
    return {...e,key:e.id,
      hitSkill:(cast,multi,direct,opening,crit)=>duringElementCast(actor,cast,elementTime(),()=>damage(e,multi,direct,opening,crit,cast)),
      stun:seconds=>{ if(!send && !e.boss) battle.stun(e.id,seconds); },
      slow:(seconds,fraction)=>{ if(!send && !e.boss) battle.slow(e.id,seconds,fraction); },
      dodgesDomain:()=>battle.dodgesDomain?.()===true,
      bind:duration=>!send && battle.bind(e.id,duration)};
  }
  const targets=()=>available().map(target);
  const combat=createCombat(character,world,controlsInput,effects,hud,{
    daoAtlases:{pixel:atlases.khiPixel,khi:atlases.daoKhi,anh:atlases.daoAnh,cuong:atlases.daoCuong},
    daoNow:elementTime,reduceSwordDash:ms=>{
      casting.reduce(player,'tang-phong-bo',ms/1000);
      hud.reduceSwordDash?.(player,ms);
    },
    ...(mirror && !send && {clock:elapsed}),
    ...atlases,canAct:()=>!introLeft() && !status().stun && hero.hp>0,
    targetDirection(){const e=focus();return e?directionFromVector(e.x-hero.x,e.y-hero.y):0;},
    domainTargets:targets,flyingSwordTargets:targets,flyingSwordLock:()=>target(focus()),
    announceGuard(){guardUntil=elapsed()+swordGuardEffect.duration;},
    hitEnemy(technique,axis,_hunt,impact){
      return duringElementCast(actor,technique,elementTime(),()=>available().filter(e=>{
        const dx=e.x-hero.x,dy=e.y-hero.y,along=dx*axis.x+dy*axis.y;
        if(along < -e.radius || along>technique.reach*directionReach(axis)+e.radius ||
            Math.abs(dx*axis.lx+dy*axis.ly)>technique.lane+e.radius) return false;
        const hit=impact(e);
        return damage(e,hit.multiplier,true,true,hit.critical,{basic:true});
      }).map(e=>e.id),{accumulates:false});
    }
  });
  const controls=createSwordControls(combat,hero,{cancel:cancelRun},{active:()=>false,knockedOut:()=>!hero.hp},controlsInput,hud);
  function packet(act,aim,empowered){
    if (!send) return;
    lastPacket=clock;
    const {x,y}=axes();
    send({x,y,lock,act,center:aim?.center,charge:aim?.charge,empowered});
  }
  function perform(act,aim,empowered){
    if (over() || status().stun || (!mobile() &&
        ['dash','sword-lunge','rift-slash','phong-loi-bo-kiem','kinh-hong-nhat-thuan'].includes(act))) return false;
    const accepted=act==='dao-release' ? controls.releaseDao()
      : isDaoSkill(act) ? controls.castDao(act,aim)
      : arts.includes(act)?controls.castSwordArt(act,aim,empowered):controls[actions[act]](aim);
    if (accepted!==false) packet(act,aim,empowered);
    return accepted;
  }
  // Slot 9. The authority resolves the treasure; a remote client only asks.
  function castArtifact(){
    if (over() || !artifact || !(hero.hp>0) || introLeft()>0 || status().stun) return false;
    if (send) {
      packet('artifact');
      return true;
    }
    const result=artifactActivate(artifactState,artifact,elementTime(),hero,player.stats);
    if (result.cast?.heal>0) battle.artifactHeal(hero,result.cast.heal);
    if (result.cast) hero.artifactCast={...result.cast,at:elapsed(),tx:hero.x,ty:hero.y};
    return result.status==='cast' || result.status==='armed';
  }
  // Việc riêng của cảnh truyện, như rút then cửa lạch. Máy chủ quyết định có làm được không.
  function interact(){
    if (over() || !stage || status().stun || !send && !battle.interact) return false;
    if (send) {
      packet('interact');
      return true;
    }
    return battle.interact(hero);
  }
  const buttons={...controls,castSwordArt:perform,castDao:perform,releaseDao:()=>perform('dao-release'),castArtifact,interact};
  for (const [act,key] of Object.entries(actions)) buttons[key]=aim=>perform(act,aim);
  function receive({x,y,lock:id,act,center,charge,empowered}){
    if (over()) return false;
    if (![x,y].every(n=>Number.isFinite(n) && Math.abs(n)<=1)) return false;
    move={x,y};
    if(available().some(e=>e.id===id)) lock=id;
    if(!act) return true;
    if(act==='artifact') return castArtifact();
    if(act==='interact') return interact();
    if(act==='dao-release') return perform(act);
    if(!Object.hasOwn(actions,act) && !arts.includes(act) && !isDaoSkill(act)) return false;
    if (act==='dash'||act==='jump'||act==='cancel') {
      if (act==='cancel') chargeAt=undefined;
      return perform(act);
    }
    const skill=Array.from({length:8},(_,i)=>player.skillBook.skillAt(i+1))
      .concat(mirror?.bonus??[]).find(s=>s?.action===(act==='charge'?'rift-slash':act));
    if(!skill) return false;
    if (act==='charge') {
      if(!perform(act)) return false;
      chargeAt=elapsed();
      return true;
    }
    let aim;
    if (center && swordAimProfile(act)) {
      if (!Number.isFinite(center.x)||!Number.isFinite(center.y)) return false;
      const limit=chargeAt===undefined?0:(elapsed()-chargeAt)/swordAimProfile('rift-slash').chargeTime;
      aim=combat.previewSwordAim(act,{x:center.x,y:center.y},Number.isFinite(charge)?Math.min(limit,charge):0);
      if(!aim?.valid && act!=='flying-sword') return false;
      if(!aim?.valid) aim=undefined;
    }
    if(act==='rift-slash') chargeAt=undefined;
    // Trình duyệt chỉ diễn lại chiêu của bóng, máy chủ đã trừ chân khí và hồi chiêu.
    if (mirror?.replay) return perform(act,aim);
    const done=casting.castSkill(hero,skill,()=>arts.includes(act)
      ?castWithSwordIntent(player,skill,empowered===true,powered=>perform(act,aim,powered)):perform(act,aim));
    if (done) mirror?.onCast?.(act,aim);
    return done;
  }
  function advance(dt){
    if(!send && intro>0) {
      const spent=Math.min(dt,intro);
      intro-=spent;
      dt-=spent;
    }
    if(over() || dt<=0) return;
    clock+=dt;
    if(send){
      trail.push({at:clock,x:hero.x,y:hero.y});
      while(trail.length>1 && clock-trail[0].at>1.1) trail.shift();
    }
    if(send) settle(dt);
    if(send && clock-lastPacket>=.055) packet();
    const steps=Math.ceil(dt*60);
    for(let i=0;i<steps && hero.hp>0 && !state().won && !state().lost && elapsed()<seconds;i++){
      const step=Math.min(dt/steps,seconds-elapsed());
      const {x,y}=hero;
      if(pet){
        const ms=elapsed()*1000;
        if(!send){
          pets.tick(actor,ms);
          updatePet(pets.view(actor,ms));
        }
        tickKunRecovery(actor,ms);
        pruneEffects(actor,ms);
        if(mount.cast(actor,ms) && !send) status().root=0;
        for(const kind of ['crane','deer','tiger']) hero[kind==='crane'?'craneRate':kind+'Boost']=mountBoost(actor,kind,ms);
        hero.craneRate*=send?(remote?.hero?.petSpeed??1):pets.speed(actor,ms);
      }
      controls.advanceCombat(step);
      if(!mobile()) Object.assign(hero,{x,y});
      if(!send){
        const stunned=status().stun;
        battle.update(step,{...hero,dashing:combat.dash.active});
        if(hero.hp>0 && !battle.won) tickElements(actor,elementTime(),explodeElements);
        if(status().stun>stunned) combat.applyStatus({stun:status().stun});
      }
    }
    if(!send) {
      hero.artifactStatus=artifactStatus(artifactState,elementTime());
      if(hero.artifactCast && elapsed()-hero.artifactCast.at>=1.6) hero.artifactCast=undefined;
      if(ctx) syncPlayerElements(hero,elements(),performance.now());
    }
  }
  // Play out the local attack without advancing the battle, mounts, inputs
  // or resources. In a won duel the combat system has no remaining targets.
  function advanceVictory(dt){
    if(!state().won) return;
    const steps=Math.ceil(dt*60);
    for(let i=0;i<steps;i++) combat.update(dt/steps,true);
  }
  function snapshot(){
    const {hp,qi,stamina,x,y,direction,artifactCast,artifactStatus}=hero;
    const status=combat.daoStatus();
    const dao=status.dao || status.defense || status.shield
      ? {...status,at:performance.now()} : undefined;
    return {...battle.snapshot(),...(intro>0 && {intro}),
      hero:{hp,qi,stamina,x,y,direction,spiritPet:hero.spiritPet,petSpeed:pets.speed(actor,elementTime()),artifactCast,artifactStatus,intent:swordIntent(player),...elements(),...(dao && {dao})}};
  }
  /* Vị trí trong gói tin là vị trí cũ, trễ đúng bằng đường truyền. Nếu nó nằm trên quãng vừa đi qua thì hai bên
     vẫn khớp, không được kéo nhân vật lùi lại. Chỉ sửa phần lệch thật, và chia đều ra từng khung hình cho êm. */
  const trail=[];
  let owed={x:0,y:0};
  // Trả dần phần còn lệch.
  function settle(dt){
    if(!owed.x && !owed.y) return;
    const left=Math.hypot(owed.x,owed.y), k=left<.3 ? 1 : 1-Math.exp(-dt*14);
    const dx=owed.x*k,dy=owed.y*k;
    owed={x:owed.x-dx,y:owed.y-dy};
    if(!world.canWalk(hero.x+dx,hero.y+dy)) {owed={x:0,y:0};return;}
    for(const p of trail){p.x+=dx;p.y+=dy;}
    hero.x+=dx;hero.y+=dy;
  }
  function reconcile(x,y){
    // Đang choáng hay trói thì đứng yên hẳn, không kéo. Quãng chạy lố vì đường truyền được bù dần lúc đi tiếp.
    if(!mobile() && Math.hypot(x-hero.x,y-hero.y)<=70) {owed={x:0,y:0};return;}
    let gap=Infinity,dx=0,dy=0;
    for(let i=0;i<trail.length;i++){
      const a=trail[i],b=trail[i+1]??hero;
      const u=b.x-a.x,v=b.y-a.y,l=u*u+v*v;
      const t=l?Math.max(0,Math.min(1,((x-a.x)*u+(y-a.y)*v)/l)):0;
      const ex=x-a.x-u*t,ey=y-a.y-v*t,d=Math.hypot(ex,ey);
      if(d<gap){gap=d;dx=ex;dy=ey;}
    }
    if(!trail.length || gap>130) {trail.length=0;owed={x:0,y:0};Object.assign(hero,{x,y});return;}
    // Phần đang trả dở đã tính rồi, không cộng thêm lần nữa.
    if(gap<4) {owed={x:0,y:0};return;}
    // Mỗi gói tin sửa tối đa 7 px, để mắt không thấy bị kéo.
    const pull=Math.min(gap>45?.35:.16,7/gap);
    owed={x:dx*pull,y:dy*pull};
  }
  function accept(data){
    if(data.hero.hp<hero.hp) combat.markCombat(true);
    if(data.status.stun>status().stun) combat.applyStatus({stun:data.status.stun});
    remote=data;
    updatePet(data.hero.spiritPet);
    if (data.hero.dao) combat.syncDao({...data.hero.dao,t:'dao-status',tower:true});
    intro=data.intro??0;
    const {hp,qi,stamina,x,y,intent,artifactCast,artifactStatus}=data.hero;
    Object.assign(hero,{hp,qi,stamina,artifactCast,artifactStatus});
    syncPlayerElements(hero,data.hero,performance.now());
    syncSwordIntent(player,intent);
    reconcile(x,y);
  }
  // Chiêu đang có trong bộ, để bộ não của bóng chọn.
  const arsenal=()=>Array.from({length:8},(_,i)=>player.skillBook.skillAt(i+1)).concat(mirror?.bonus??[])
    .filter((skill,i,all)=>skill && all.indexOf(skill)===i);
  return {hero,world,combat,effects,arsenal,struck,canCast:skill=>casting.canCast(hero,skill),chargeAge:()=>chargeAt===undefined?0:elapsed()-chargeAt,
    limit:seconds,guarding:()=>elapsed()<guardUntil,artifactReady:()=>Boolean(artifact) && !artifactStatus(artifactState,elementTime()),advance,advanceVictory,snapshot,receive,accept,state,focus,elapsed,introLeft,buttons,cancelRun,
    pick(x,y){
      const hit=available().sort((a,b)=>b.y-a.y).find(e=>{
        if(stage?.pick) return stage.pick(e,x,y);
        if(e.kind==='alpha' || e.kind==='rhino' || e.kind==='panther') return ((e.x-x)/57)**2+((e.y-43-y)/57)**2<=1;
        if(e.kind==='king') return ((e.x-x)/(e.phase>=3?83:54))**2+((e.y-68-y)/78)**2<=1;
        if(e.kind==='sapling') return ((e.x-x)/35)**2+((e.y-27-y)/36)**2<=1;
        if(e.kind==='cub') return ((e.x-x)/33)**2+((e.y-23-y)/33)**2<=1;
        if(e.kind==='wolf') return ((e.x-x)/56)**2+((e.y-47-y)/62)**2<=1;
        if(isSerpent(e.kind)) return pickCobra((x-e.x)*.9,(y-e.y)*.88);
        if(e.kind==='cobra') return pickCobra(x-e.x,y-e.y);
        if(e.kind==='bear') return ((e.x-x)/50)**2+((e.y-48-y)/61)**2<=1;
        if(e.kind==='ape') return ((e.x-x)/53)**2+((e.y-e.lift-49-y)/60)**2<=1;
        if(e.kind==='treant') return ((e.x-x)/60)**2+((e.y-56-y)/68)**2<=1;
        return Math.hypot(e.x-x,e.y-18-y)<=e.radius+18;
      });
      if(hit) lock=hit.id;
      return !!hit;
    },
    target(){const all=available();lock=all[(all.findIndex(e=>e.id===lock)+1)%all.length]?.id;},
    autoTarget:focus,goTo(x,y){
      if(over() || !world.canWalk(x,y)) return Promise.resolve(false);
      hero.destination=destination={x,y};
      return Promise.resolve(true);
    }
  };
}
