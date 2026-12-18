import {directions,directionFromVector,directionReach} from '../../src/characters/directions.js';
import {dashLanding,inStrikeArea,pvpMeleeContactRadius} from '../../src/net/pvp-rules.js';
import {dashStaminaCost} from '../../src/skills/combat-stats.js';
import {dashAttackWindow} from '../../src/skills/sword-motion.js';
import {techniques,swordRestartDelays} from '../../src/skills/sword-combo.js';
import {depth} from './stride.js';
import {heavenBladeTiming} from '../../src/skills/heaven-blade.js';
import {swordDomainTiming} from '../../src/skills/sword-domain.js';
import {flyingSwordTiming} from '../../src/skills/flying-sword.js';
import {getHeavenSwordProfile} from '../../src/skills/heaven-sword.js';
import {swordArts} from '../../src/skills/sword-arts.js';

const axes=Object.values(directions);
const clamp=(n,low,high)=>Math.min(high,Math.max(low,n));
const centreDistance=p=>Math.hypot(p.x-1700,(p.y-1312)/depth);
const threatens=(from,axis,tech,p)=>inStrikeArea(from,axis,tech,p.x,p.y,pvpMeleeContactRadius);

// Compare legal dash endpoints, not the current overlap of two sprites.
// Prefer a flanking step with room to riposte over a long retreat.
function escape(self,foe,axis,tech,canWalk,side){
  let best,score=Infinity;
  for(const move of axes){
    const p=dashLanding(self.x,self.y,move,0,canWalk);
    if(p.blocked||threatens(foe,axis,tech,p))continue;
    const gap=Math.hypot(p.x-foe.x,p.y-foe.y);
    if(gap<48)continue;
    const flank=(axis.x*move.y-axis.y*move.x)*side;
    const cost=Math.abs(gap-68)+centreDistance(p)*.18-flank*13;
    if(cost<score){score=cost;best=move}
  }
  return best;
}

// Both sparring partners can only issue the same commands as the player.
// Decisions read visible movement, sword windups and their own resources.
export function createBrain(isNpc){
  let clock=0,openAt=0,evadeAt=isNpc?0:1.18,side=isNpc?-1:1;
  let prior=-1,started=0,withdrawUntil=0,replied=-1;
  return (dt,self,foe,canWalk)=>{
    clock+=dt;
    const {hero,motion:m}=self,s=m.state,other=foe.hero,f=foe.motion.state;
    if(self.down>0||hero.hp<=0||other.hp<=0){
      m.setMove(0,0);
      return;
    }
    const dx=other.x-hero.x,dy=other.y-hero.y;
    const distance=Math.hypot(dx,dy)||1,ux=dx/distance,uy=dy/distance;
    const axis=directions[directionFromVector(dx,dy)]??directions[isNpc?-1:1];
    const gap=distance/directionReach(axis);
    const attack=()=>{
      m.setMove(axis.x,axis.y);
      return m.trigger('attack');
    };
    function steer(forward,across){
      const x=ux*forward-uy*across,y=(uy*forward+ux*across)/depth;
      if(canWalk(hero.x+9*x,hero.y+9*y*depth))m.setMove(x,y);
      else m.setMove(1700-hero.x,(1312-hero.y)/depth);
    }
    if(s.action==='dash'){
      // Let the incoming cut pass before turning the dash into an attack.
      if(s.age>=dashAttackWindow+.04&&!s.queued&&gap<98&&foe.down<=0)attack();
      return;
    }
    if(s.technique){
      if(s.id!==prior){
        prior=s.id;
        if(s.index===0)started=clock-s.age;
        openAt=started+swordRestartDelays[s.index];
        if(s.index===2){
          side=-side;
          withdrawUntil=started+(isNpc?1.75:1.46);
        }
      }
      // Steer independently of the active blade. Re-aim a follow-up close
      // to the chain point, aborting a missed cut to regain distance.
      if(s.index<2&&s.connected&&!s.queued&&foe.down<=0&&gap<105&&
         s.age>=s.technique.chain-.055)attack();
      const leaving=s.index===2&&s.age>=s.technique.release;
      steer(leaving?-.25:clamp((gap-72)/32,-.9,1),side*(leaving?.85:.1));
      return;
    }
    const incoming=f.technique;
    if(incoming&&f.id!==replied&&clock>=evadeAt&&s.dashCooldown<=0&&hero.stamina>=dashStaminaCost){
      const blade=directions[directionFromVector(f.dx,f.dy)];
      if(f.age>=incoming.build+.034&&f.age<incoming.strike&&threatens(other,blade,incoming,hero)){
        const move=escape(hero,other,blade,incoming,canWalk,side);
        if(move){
          m.setMove(move.x,move.y);
          if(m.trigger('dash')){
            replied=f.id;
            evadeAt=clock+(isNpc?2.65:3.75);
            withdrawUntil=0;
            side=-side;
            return;
          }
        }
      }
    }
    if(foe.down>0||clock<withdrawUntil){
      steer(clamp((gap-87)/37,-.72,.4),side*.82);
      return;
    }
    if(incoming&&(f.age<incoming.strike||f.connected)){
      // Give ground under pressure. A whiff, unlike a continuing successful
      // combo, opens up an immediate opportunity to attack.
      steer(clamp((gap-76)/36,-.65,.25),side*.18);
      return;
    }
    const opening=clock>=openAt&&f.action!=='dash';
    if(opening&&gap<(isNpc?76:90)&&threatens(hero,axis,techniques[0],other)){
      if(attack())return;
    }
    steer(clamp((gap-67)/28,-.86,1),side*(gap<98?.49:.13));
  };
}

// The masters share the swordsman's controls. Read the other caster's
// visible telegraph and choose a response using available stamina and qi.
export function createMasterBrain(isNpc){
  const melee=createBrain(isNpc);
  const arsenal=isNpc
    ?['heaven-sword','moon-sword','heaven-blade','flying-sword','sword-domain','skill']
    :['flying-sword','heaven-blade','sword-domain','myriad-swords','moon-sword','skill'];
  const slash='sword-lunge';
  const ranges={'myriad-swords':180,'sword-domain':145,'heaven-blade':167,
    'flying-sword':146,'heaven-sword':158,'moon-sword':90,skill:132};
  let next=isNpc?2.65:.47,index=0,responded,side=isNpc?-1:1;
  return (dt,self,foe,canWalk,time)=>{
    const {hero:h,motion:m}=self,{state:s,arts}=m;
    const dx=foe.hero.x-h.x,dy=foe.hero.y-h.y,gap=Math.hypot(dx,dy)||1;
    function circle(){
      const x=-dy/gap*side,y=dx/gap*side;
      if(!canWalk(h.x+18*x,h.y+18*y))side=-side;
      m.setMove(-dy/gap*side,dx/gap*side);
    }
    if(self.down>0||h.stunned){m.setMove(0,0);return}
    const enemy=foe.motion.arts.attack;
    const free=!s.gesture&&!s.technique&&!['dash','skill'].includes(s.action);
    if(enemy&&enemy!==responded){
      const {action,at}=enemy,age=time-at;
      const fear=action==='flying-sword'||action==='myriad-swords';
      if(fear&&age>.28&&age<1.48&&arts.ready('sword-guard')){
        // Brace in place when a shield is available. The caster can still
        // be cut in melee during the formation, even with a shield raised.
        m.setMove(0,0);
        if(age>(action==='myriad-swords'?.88:.65)&&m.trigger('sword-guard'))responded=enemy;
        return;
      }
      const impact=({'heaven-blade':heavenBladeTiming.strike,'heaven-sword':getHeavenSwordProfile().impactAt,
        'sword-domain':swordDomainTiming.firstPulse,'myriad-swords':swordArts['myriad-swords'].effect.impactAt,
        'flying-sword':flyingSwordTiming.explosion})[action];
      const warning=action==='sword-domain'?.13:.21;
      if(free&&impact&&age>impact-warning&&age<impact-.06&&s.dashCooldown<=0&&h.stamina>=dashStaminaCost){
        if(action==='heaven-blade'||action==='sword-domain')circle();
        else m.setMove(h.x-enemy.tx||side,h.y-enemy.ty);
        if(m.trigger('dash')){responded=enemy;side=-side;return}
      }
      if(free&&fear&&age>.28&&age<impact){
        if(action==='myriad-swords')m.setMove(h.x-enemy.tx||side,h.y-enemy.ty);
        else circle();
        return;
      }
    }
    if(s.gesture&&s.gesture.action!=='sword-guard'){m.setMove(0,0);return}
    if(free&&time>=next&&foe.down<=0&&s.queued==null){
      for(let i=0;i<arsenal.length;i++){
        const choice=(index+i)%arsenal.length,action=arsenal[choice];
        if(enemy?.action===action&&time-enemy.at<(action==='sword-domain'?4.6:2.25))continue;
        if(gap>ranges[action]||!arts.ready(action==='skill'?slash:action))continue;
        if(action==='skill'&&gap<46)continue;
        m.setMove(dx,dy);m.setMove(0,0);
        if(!m.trigger(action))break;
        index=(choice+1)%arsenal.length;
        next=time+(action==='myriad-swords'?4.7:action==='skill'?2:isNpc?3.46:3.78);
        return;
      }
    }
    melee(dt,self,foe,canWalk);
  };
}
