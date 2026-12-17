import assert from 'node:assert/strict';
import test from 'node:test';
import {createSharedWolf,snowCanWalk} from '../scripts/pve-wolf.mjs';
import {restorePlayer} from '../src/characters/player-save.js';
import {directionFromVector} from '../src/characters/directions.js';
import {techniques} from '../src/skills/sword-combo.js';

// Reproducible solo benchmark, not a prediction of the human win rate.
// One Kim root, basic gear, no potions, dodges, companions or special skills.
function duel(level,rank) {
  const {player}=restorePlayer({
    equipment:{inventory:['hoang-ha-weapon','hoang-ha-armor'],
      equipped:{weapon:'hoang-ha-weapon',armor:'hoang-ha-armor'}},
    tier:'luyen-khi-'+level,spiritRoots:{awakened:true,rootIds:['kim']},
    cultivation:{initiation:{learned:true,element:'kim'}}
  });
  let clock=Date.now(), stunnedUntil=0;
  const hero={name:'Test',state:{x:855,y:172},stats:player.stats,
    health:{hp:player.stats.maxHp},spiritRoots:player.spiritRoots,trail:[]};
  const boss=createSharedWolf({
    hurt(p,damage){p.health.hp=Math.max(0,p.health.hp-damage);return true;},
    roar(){stunnedUntil=clock+650;},onCombat(){},defeated(){}
  },()=>true);
  hero.wolfBattle=boss.forPlayer(hero);
  // Skip earlier encounters before starting the timed duel.
  for(let i=0;i<rank;i++) {
    hero.wolfBattle.target().hitDirect(500);
    clock+=32000;
    boss.tick([hero],.01,clock);
  }
  assert.equal(boss.snapshot(clock).rank,rank);
  let hits=0,step=0,next=150;
  for(let time=0;time<60000;time+=20) {
    const wolf=boss.snapshot(clock);
    if (!wolf.hp || !hero.health.hp) return {time,hits,hp:hero.health.hp,wolfHp:wolf.hp};
    clock+=20;
    const state=hero.state,dx=wolf.x-state.x,dy=wolf.y-state.y,d=Math.hypot(dx,dy);
    state.d=directionFromVector(dx,dy)||1;
    hero.stateAt=clock;
    if (d>46 && clock>=stunnedUntil) {
      const x=state.x+1.6*dx/d,y=state.y+1.6*dy/d;
      if(snowCanWalk(x,y)) Object.assign(state,{x,y});
    }
    if(time>=next && clock>=stunnedUntil && d<80) {
      state.f=[step,state.d,techniques[step].strike];
      if(hero.wolfBattle.strike(step,clock)) hits++;
      next=time+[300,360,600][step];
      step=(step+1)%3;
    } else delete state.f;
    boss.tick([hero],.02,clock);
  }
  assert.fail('Trận đấu quá 60 giây');
}

test('Kiếm và giáp nhập môn đủ săn sói thường. Lang Vương phân hóa LK3 và LK4',t=>{
  for (const level of [1,2,3,4,5,7,9]) {
    const fights=[0,1,2,3].map(rank=>duel(level,rank));
    t.diagnostic('LK'+level+' '+JSON.stringify(fights));
    assert.equal(fights[0].wolfHp,0);
    assert.equal(fights[3].wolfHp===0,level>=4);
  }
});
