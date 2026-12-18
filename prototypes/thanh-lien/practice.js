import {inStrikeArea,pvpMeleeContactRadius,comboKnockdownMs} from '../../src/net/pvp-rules.js';
import {traceWalk} from '../../src/engine/walk-collision.js';
import {strikeTrainingTarget,tickTrainingTargets} from '../../src/npcs/training-target.js';
import {calculateHitDamage} from '../../src/skills/combat-stats.js';
import {startingTier} from '../../src/characters/player.js';
import {techniques,dummy} from './character.js';

// The same contact checks serve both the post and a local opponent.
export function createPracticeTarget(hero,canWalk,opponent){
  const target={pvp:true};
  let now,previous;
  const labels=[target];
  function reset(x,y){
    now=0;
    previous=null;
    Object.assign(target,{x,y,enabled:true,hits:0,hurt:0,heavy:false,damage:0,
      down:0,downs:0,last:0,result:'',hitCount:0,recoil:0,damageLabels:[],impacts:[],
      dodges:0,misses:0,live:!!opponent});
  }
  function tick(dt){
    now+=dt;
    target.hurt=Math.max(0,target.hurt-dt);
    target.down=Math.max(0,target.down-dt);
    tickTrainingTargets(labels,dt);
  }
  function record(axis,index,multiplier){
    const amount=calculateHitDamage(multiplier,hero.player.stats.attack,
      opponent?.hero.player.stats.defense??(target.pvp?startingTier.stats.defense:0),
      {direct:true,attackerRoots:hero.player.spiritRoots,defenderRoots:opponent?.hero.player.spiritRoots,
        targetHp:opponent?.hero.hp,targetMaxHp:opponent?.hero.player.stats.maxHp});
    const chained=target.pvp&&index>0&&previous?.index===index-1&&now-previous.time<=.750;
    previous=index===0||chained?{index,time:now}:null;
    const down=chained&&index===techniques.length-1;
    if(down){
      target.down=comboKnockdownMs/1000;
      target.downs++;
    }
    target.hits++;
    target.damage+=amount;
    Object.assign(target,{hitX:axis.x,hitY:axis.y,index,heavy:index===2||index===-1,
      hurt:dummy.wobble,last:amount,result:down?'Đánh ngã':'Trúng'});
    strikeTrainingTarget(target,axis,index,{amount});
    return true;
  }
  function strike(tech,axis){
    // A dash escapes only if its projected landing clears the attack.
    const dash=opponent?.dash;
    const point=dash?.landing??target;
    const inside=p=>inStrikeArea(hero,axis,tech,p.x,p.y,target.pvp?pvpMeleeContactRadius:0);
    const inRange=inside(point);
    if(!target.enabled||!inRange||
       traceWalk(canWalk,hero.x,hero.y,point.x-hero.x,point.y-hero.y,1).blocked){
      previous=null;
      const dodged=dash&&!inRange&&inside(dash.origin);
      if(dodged)target.dodges++;
      target.misses++;
      target.result=dodged?'Né':'Hụt';
      target.last=0;
      return false;
    }
    return record(axis,tech.spriteRow,tech.damageMultiplier);
  }
  function relocate(x,y){
    if(!Number.isFinite(x)||!Number.isFinite(y)||!canWalk(x,y))return false;
    previous=null;
    Object.assign(target,{x,y,hurt:0,down:0,enabled:true,damageLabels:[],impacts:[],result:'',last:0});
    return true;
  }
  return {target,reset,tick,strike,relocate,lunge:(axis,multiplier)=>record(axis,-1,multiplier)};
}
