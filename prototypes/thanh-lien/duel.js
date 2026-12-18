import {createMotion} from './motion.js';
import {createBrain,createMasterBrain} from './duel-ai.js';
import {resolveSpell} from './cultivator.js';
import {playCombatCue} from '../../src/effects/combat-sound.js';
import {dashLanding,comboKnockdownMs} from '../../src/net/pvp-rules.js';

const step=1/120;
const fighter=(hero,x,name)=>({
  hero:Object.assign(hero,{x,y:1312}),name,down:0,hurt:0,hits:0,misses:0,dodges:0,counters:0,
  riposteUntil:-1,hitX:0,hitY:0,spellHits:0,blocks:0
});

// Local sparring only. Neither fighter registers as a peer or changes the
// safe-map rules. Keep their footfalls on the paved area between the ponds.
export function createDuel(hero,canWalk,{auto=true,impact={force:0},skills=false,atlases}={}){
  const walk=(x,y)=>((x-1700)/191)**2+((y-1312)/126)**2<1&&canWalk(x,y);
  const player=fighter(hero,1610,'Thanh Liên'),npc=fighter({},1790,'Lam Phong');
  const pairs=[[player,npc],[npc,player]];
  const events=[];
  let time=0,remainder=0,over=false,finish=0;
  for(const [a,b] of pairs){
    a.motion=createMotion(a.hero,walk,impact,b,skills?{npc:a===npc,atlases}:undefined);
    a.brain=(skills?createMasterBrain:createBrain)(a===npc);
    a.motion.setMove(a===npc?-1:1,0);
    a.motion.setMove(0,0);
    a.motion.setTarget(b.hero.x,b.hero.y);
  }
  function event(a,type,amount=0,action){
    const e={time,type,who:a.name,amount,action};
    a.notice=e;
    events.push(e);
    if(skills){
      if(type==='block'||type==='resist')playCombatCue('sword-perfect');
      if(type==='dodge')playCombatCue('sword-dodge');
      if(type==='cast'){
        const cue={'sword-guard':'sword-guard','moon-sword':'sword-wave','sword-domain':'form-start',
          'heaven-sword':'ascend','heaven-blade':'rite-gather','flying-sword':'sword-perfect'}[action];
        if(cue)playCombatCue(cue);
      }
      if(action&&amount>0&&action!=='sword-lunge')playCombatCue(amount>=100?'sword-heavy':'sword-hit');
    }
  }
  function resolve(a,b){
    const t=a.motion.target;
    if(t.dodges>b.dodges){
      b.dodges++;
      b.riposteUntil=time+.92;
      event(b,'dodge');
    }else if(t.misses>a.misses)event(a,'miss');
    a.misses=t.misses;
    if(t.hits>a.hits){
      a.hits=t.hits;
      hurt(a,b,t.last,t,t.result==='Đánh ngã'?comboKnockdownMs/1000:0);
    }
    if(!skills)return;
    const {arts}=a.motion;
    for(const packet of arts.pending){
      if(!b.hero.hp)break;
      const outcome=resolveSpell(a,b,packet,time);
      if(outcome.blocked){
        if(outcome.broke){b.blocks++;event(b,'block',0,packet.action)}
        continue;
      }
      const dx=b.hero.x-a.hero.x,dy=b.hero.y-a.hero.y,r=Math.hypot(dx,dy)||1;
      a.spellHits++;
      hurt(a,b,outcome.amount,{hitX:dx/r,hitY:dy/r,heavy:outcome.amount>100},
        outcome.down,packet.action);
      if(outcome.evaded&&b.hero.hp){b.dodges++;event(b,'resist',0,packet.action)}
    }
    arts.pending.length=0;
  }
  function hurt(a,b,amount,t,down,action){
    const counter=time<=a.riposteUntil;
    if(counter){a.counters++;a.riposteUntil=-1}
    event(a,counter?'counter':action?'spell':'hit',amount,action);
    const hp=Math.max(0,b.hero.hp-amount);
    b.hurt=.16;b.hitX=t.hitX;b.hitY=t.hitY;
    const burst=action&&action===b.wound?.action&&time-b.wound.time<.14;
    b.wound={time,amount:amount+(burst?b.wound.amount:0),x:b.hero.x,y:b.hero.y,heavy:t.heavy,action};
    if(down||!hp){
      b.down=b.duration=down||comboKnockdownMs/1000;
      b.motion.knockdown(b.down);
      event(b,hp?'down':'ko');
    }
    b.hero.hp=hp;
  }
  function tick(){
    if(over){
      // Let the winner finish the pose, without evaluating any more hits.
      if(finish<.6){
        finish+=step;
        for(const [a] of pairs){
          if(a.hero.hp)a.motion.update(step);
          a.hurt=Math.max(0,a.hurt-step);
          a.down=Math.max(0,a.down-step);
        }
      }
      return;
    }
    time+=step;
    for(const [a,b] of pairs){
      a.hurt=Math.max(0,a.hurt-step);
      a.down=Math.max(0,a.down-step);
      if((a===npc||auto)&&(!auto||time>.45))a.brain(step,a,b,walk,time);
    }
    // Sample both positions before either controller resolves a swing.
    // Apply interrupts only after both have had their active frame.
    for(const [a,b] of pairs){
      const {state:s,target:t}=a.motion;
      t.x=b.hero.x;t.y=b.hero.y;
      a.dash=s.action==='dash'?{age:s.age,origin:s.dashFrom,landing:dashLanding(a.hero.x,a.hero.y,
        {x:s.dx,y:s.dy},s.age,walk)}:null;
    }
    for(const [a] of pairs){
      a.motion.update(step);
      const last=a.motion.arts?.last;
      if(last&&last!==a.cast){
        a.cast=last;
        event(a,'cast',0,last.action);
      }
    }
    for(const [a,b] of pairs)resolve(a,b);
    if(!hero.hp||!npc.hero.hp){
      over=true;
      for(const [a] of pairs){
        a.motion.clearInputs();
        a.motion.target.enabled=false;
        a.motion.arts?.clear();
      }
    }
  }
  return {player,npc,events,skills,get time(){return time},get over(){return over},get auto(){return auto},
    get finish(){return finish},
    takeControl(){if(auto&&!over){auto=false;player.motion.clearInputs()}},
    update(dt){
      if(!Number.isFinite(dt)||dt<=0)return;
      remainder+=dt;
      while(remainder+1e-10>=step){remainder-=step;tick()}
    }};
}
