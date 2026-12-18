import {createCombat} from '../../src/skills/combat.js';
import {createSwordActionBuffer} from '../../src/skills/sword-action-buffer.js';
import {createSkillCasting} from '../../src/skills/skill-casting.js';
import {phaPhongKiemSkill,phaPhongKiemEffect,swordLungeHits} from '../../src/skills/pha-phong-kiem.js';
import {traceWalk} from '../../src/engine/walk-collision.js';
import {dashAttackWindow} from '../../src/skills/sword-motion.js';
import {createPlayer,startingTier} from '../../src/characters/player.js';
import {directions,directionFromVector} from '../../src/characters/directions.js';
import {techniques} from './character.js';
import {heading} from './locomotion.js';
import {advanceStride,runSpeed} from './stride.js';
import {createPracticeTarget} from './practice.js';
import {master,createArts} from './cultivator.js';

const brace=[.052,.038,.092];
const events=techniques.map((t,i)=>[brace[i],t.cue,t.strike,t.release,t.chain,t.end]);
const response=.032;
const noop=()=>{};

// Let the game's combat controller own the swing clock, queued aim, mobility,
// automatic step, resource recovery, dash and lunge. Only the movement adapter
// and the sampled animation below are specific to Thanh Liên.
export function createMotion(hero,canWalk=()=>true,impact={force:0},opponent,loadout){
  const spawn={x:hero.x,y:hero.y},state={id:0};
  const axes={x:0,y:0},input={axes:()=>axes};
  const post=createPracticeTarget(hero,canWalk,opponent),{target}=post;
  let combat,buffer,casting,now,held,vx,vy,arts;
  const world={canWalk,leavesFootprint:()=>false,trainingPosts:[],title:'Tông Môn'};
  const effects={impact,reducedEffects:{matches:false},update:noop,beginSwordWind:noop,burst:noop,scatterPowder:noop};

  function stopSliding(){vx=vy=0}
  function move(dt,rate=1,preserveFacing=false){
    rate*=hero.speedScale??1;
    const tx=axes.x*runSpeed.x*rate,ty=axes.y*runSpeed.y*rate;
    if(vx*tx+vy*ty<0)stopSliding();
    const blend=1-Math.exp(-dt/response);
    const dx=(tx-vx)*blend,dy=(ty-vy)*blend;
    const mx=tx*dt-dx*response,my=ty*dt-dy*response;
    const x=hero.x,y=hero.y,n=Math.ceil(Math.hypot(mx,my));
    vx+=dx;vy+=dy;
    for(let i=0;i<n;i++){
      const nx=hero.x+mx/n,ny=hero.y+my/n;
      if(canWalk(nx,ny)){hero.x=nx;hero.y=ny}
      else if(mx&&canWalk(nx,hero.y)){hero.x=nx;vy=0}
      else if(my&&canWalk(hero.x,ny)){hero.y=ny;vx=0}
      else {stopSliding();break}
    }
    if(!axes.x&&!axes.y&&Math.hypot(vx,vy)<3)stopSliding();
    const travel=Math.hypot(hero.x-x,hero.y-y);
    hero.stride=travel?hero.stride+travel:0;
    if(travel)hero.moveDirection=directionFromVector(hero.x-x,hero.y-y);
    if(!preserveFacing)hero.direction=directionFromVector(axes.x,axes.y)||hero.direction;
  }

  function reset(){
    const player=loadout?master(loadout.npc):createPlayer(startingTier);
    Object.assign(hero,spawn,{player,direction:1,stride:0,moveDirection:0,airDashing:false,
      hp:player.stats.maxHp,qi:player.stats.maxQi,stamina:player.stats.maxStamina,stunned:false,speedScale:1});
    Object.assign(state,{id:state.id+1,action:'idle',previous:null,index:-1,age:0,progress:0,
      duration:0,phase:.175,heading:0,facing:1,dx:1,dy:0,pace:0,speed:0,braking:false,
      runDir:null,support:null,fromRun:false,continued:false,technique:null,freeze:0,
      connected:false,queued:null,buffer:0,plant:null,brace:null,skillCooldown:0,dashCooldown:0});
    now=axes.x=axes.y=0;held=false;stopSliding();
    let home=80;
    while(home>0&&!canWalk(hero.x+home,hero.y))home-=4;
    post.reset(hero.x+home,hero.y);
    target.enabled=home>=20;
    arts=loadout&&createArts(hero,opponent,target,()=>now,loadout.atlases);
    combat=createCombat({hero,move,stopSliding,cancelRun:noop},world,input,effects,{showStatus:noop},{
      clock:()=>now,
      fluidSwordMovement:()=>!!opponent,
      // An unaimed command can track the single sparring partner. Explicit
      // steering and dashes retain their original eight-way direction.
      targetDirection:()=>opponent&&target.enabled&&!axes.x&&!axes.y
        ?directionFromVector(opponent.hero.x-hero.x,opponent.hero.y-hero.y):0,
      flyingSwordLock:direction=>opponent&&target.enabled&&!direction
        ?{key:'p:duel',x:opponent.hero.x,y:opponent.hero.y}:undefined,
      hitEnemy(tech,axis){
        // Preserve the actual footfall on the tile, even on a whiff.
        state.plant={x:hero.x,y:hero.y,contact:{x:target.x-6*axis.x-hero.x,y:target.y-hero.y}};
        return post.strike(tech,axis);
      },
      // A post stays outside soft targeting. K uses the game's swept line test.
      flyingSwordTargets:()=>target.enabled&&!opponent?[{key:'post:0',x:target.x,y:target.y,
        hitDirect:multiplier=>post.lunge(combat.dash.swordAim,multiplier)}]:[],
      ...arts?.options
    });
    casting=createSkillCasting(()=>now);
    arts?.bind(combat,casting);
    buffer=createSwordActionBuffer(combat,()=>hero.hp>0&&!hero.stunned,()=>now*1000);
  }

  function face(direction){
    const axis=directions[direction];
    state.dx=axis.x;state.dy=axis.y;
    state.heading=heading(axis.x,axis.y);
    if(axis.x)state.facing=Math.sign(axis.x);
  }
  function setMove(x,y){
    const length=Math.hypot(x,y);
    if(!Number.isFinite(length)||length<.01){axes.x=axes.y=0;return}
    axes.x=x/Math.max(1,length);axes.y=y/Math.max(1,length);
    if(!state.duration){
      hero.direction=directionFromVector(x,y);
      face(hero.direction);
    }
  }
  function sample(dt=0){
    const {fight,dash}=combat,tech=techniques[fight.index];
    const moving=state.speed>1&&(!state.braking||!['dash','skill'].includes(state.action));
    const action=tech?'attack':dash.active?(dash.swordLunge?'skill':'dash'):moving?'run':'idle';
    if(action!==state.action||fight.index!==state.index){
      const previous=state.action;
      if(previous==='attack')state.lastStrike=state.index;
      const continued=action==='run'&&previous==='attack'&&state.runDir!=null;
      const fromRun=previous==='run'&&action==='attack';
      Object.assign(state,{id:state.id+1,previous,action,index:fight.index,
        age:0,fromRun,continued,connected:false,plant:null,brace:null});
      if(action==='dash')state.dashFrom={x:hero.x,y:hero.y};
      if(action==='idle'||dash.active){
        state.support=state.runDir=null;
        state.pace=hero.stride=0;
      }
      if(action==='run'&&!continued)state.phase=.175;
    }else state.age+=dt;
    state.technique=tech??null;
    state.gesture=arts&&!tech&&!dash.active?combat.spiritCasterPose():undefined;
    state.duration=tech?.end??(dash.active?dash.duration:0);
    if(tech)state.age=fight.age;
    if(dash.active)state.age=dash.age;
    state.progress=state.duration?state.age/state.duration:0;
    state.freeze=tech?fight.freeze:0;
    state.buffer=fight.queued.length;
    state.queued=dash.requested?'dash':fight.queued.length||dash.attacks.length?'attack':
      buffer.action==='sword-lunge'?'skill':buffer.action?'attack':null;
    state.skillCooldown=casting.remaining(hero.player,phaPhongKiemSkill.id);
    state.dashCooldown=dash.cooldown;
    face(tech?fight.direction:dash.active?dash.direction:state.gesture?.direction??hero.direction);
  }
  function trigger(action){
    let accepted=false;
    if(action==='attack'){
      accepted=combat.attack();
      if(!accepted)return queue('basic-attack',combat.attack);
    }else if(action==='dash')accepted=combat.requestDash();
    else if(action==='skill'){
      const cast=()=>arts?arts.cast('sword-lunge'):casting.castSkill(hero,phaPhongKiemSkill,()=>combat.castSwordLunge());
      accepted=cast();
      if(!accepted)return queue('sword-lunge',cast,state.skillCooldown);
    }else if(arts)accepted=arts.cast(action);
    if(accepted)buffer.clear();
    sample();
    return accepted;
  }
  function queue(key,perform,delay){
    const accepted=buffer.queue(key,perform,delay);
    sample();
    return accepted;
  }
  function clearInputs(){
    held=false;axes.x=axes.y=0;
    buffer.clear();combat.clearQueuedInputs();
  }
  function knockdown(duration){
    clearInputs();
    combat.applyKnockdown(duration);
    state.speed=0;
    sample();
  }
  function step(dt){
    const {x,y}=hero,{hits}=target;
    const lunge=opponent&&target.enabled&&combat.dash.active&&combat.dash.swordLunge&&!state.connected&&combat.dash.swordAim;
    now+=dt;
    effects.reducedEffects.matches=!!state.reducedEffects;
    post.tick(dt);
    combat.update(dt);
    if(lunge&&swordLungeHits({x,y},hero,lunge,target,3)&&
        !traceWalk(canWalk,x,y,target.x-x,target.y-y,1).blocked){
      if(arts){
        arts.lunge(lunge,phaPhongKiemEffect.damageMultiplier);
        state.connected=true;
      }else post.lunge(lunge,phaPhongKiemEffect.damageMultiplier);
    }
    buffer.flush();
    const mx=hero.x-x,my=hero.y-y;
    state.speed=Math.hypot(mx,my)/dt;
    state.braking=!axes.x&&!axes.y;
    sample(dt);
    if(target.hits!==hits)state.connected=true;
    if(state.action==='attack'||state.action==='run'){
      if(state.speed>1){
        const dir=heading(mx/runSpeed.x,my/runSpeed.y,state.runDir??state.heading);
        advanceStride(state,mx,my,dt,dir);
      }else{
        state.pace=0;
        state.support=state.runDir=null;
      }
    }
    if(state.technique){
      if(!state.brace&&state.age>=brace[state.index])state.brace={x:hero.x,y:hero.y};
      for(const support of [state.brace,state.plant]){
        if(!support)continue;
        support.dx=hero.x-support.x;
        support.dy=hero.y-support.y;
      }
    }
    if(held&&state.technique&&state.index<2&&!state.queued&&state.age>=state.technique.strike)
      trigger('attack');
  }
  function update(dt){
    if(!Number.isFinite(dt))return state;
    // Land exactly on controller boundaries even when display frames are long.
    while(dt>1e-9){
      let slice=Math.min(dt,1/120);
      const {fight,dash}=combat;
      const next=fight.index>=0?events[fight.index].find(t=>t>fight.age):
        dash.active?(dash.attacks.length&&!dash.swordLunge&&dash.age<dashAttackWindow?dashAttackWindow:dash.duration):null;
      if(next!=null)slice=Math.min(slice,next-(dash.active?dash.age:fight.age));
      step(slice);
      dt-=slice;
    }
    return state;
  }
  reset();
  return {update,setMove,trigger,state,target,reset,clearInputs,knockdown,setTarget:post.relocate,get arts(){return arts},
    holdAttack(value){held=!!value}};
}
