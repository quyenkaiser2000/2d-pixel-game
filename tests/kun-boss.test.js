import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createKunBoss} from '../scripts/pve-kun-boss.mjs';
import {kunAttackContains,kunBoss} from '../src/maps/bac-minh/boss-rules.js';
import {directions} from '../src/characters/directions.js';
import {techniques} from '../src/skills/sword-combo.js';

const {x,y}=kunBoss.home;
const hero=(name,x,y,attack=120)=>({name,state:{x,y},health:{deadUntil:0},
  stats:{attack,defense:40}});

test('Côn shares a single HP pool and can strike different accounts once per cast',()=>{
  const reports=[];
  const boss=createKunBoss({onHitPlayer:player=>player.name==='Tank'?'block':'hit',
    onResult:(player,result)=>reports.push([player.name,result.attackId,result.result])});
  const tank=hero('Tank',x-310,y);
  const ally=hero('Ally',x-332,y+35);
  const out=hero('Away',x+360,y);
  const duplicate={...ally};
  const players=[tank,ally,duplicate,out];
  boss.tick(.066,1000,players);
  const opening=boss.snapshot(1000);
  assert.equal(opening.attack.kind,'tail');
  assert.equal(opening.direction,-1);
  assert.equal(boss.melee(tank,tank.state,directions[1],techniques[0],1040),true);
  assert.ok(boss.snapshot(1040).hp<opening.hp);
  for (let now=1066;now<3000;now+=66) boss.tick(.066,now,players);
  assert.deepEqual(reports,[['Tank',opening.attack.id,'block'],['Ally',opening.attack.id,'hit']]);
});

test('Côn only takes server-checked hits in the arena and respawns on the server clock',()=>{
  const boss=createKunBoss({onHitPlayer:()=> 'hit'});
  const coast=hero('Coast',530,1110,10_000_000);
  const fighter=hero('Fighter',x-155,y,10_000_000);
  assert.equal(boss.hit(coast,1,900),false);
  assert.equal(boss.melee(fighter,fighter.state,directions[-1],techniques[0],950),false);
  assert.equal(boss.hit(fighter,1,1000),true);
  assert.equal(boss.snapshot(1000).phase,'defeated');
  assert.equal(boss.target(),undefined);
  boss.tick(.066,180999,[]);
  assert.equal(boss.snapshot(180999).hp,0);
  boss.tick(.066,181000,[]);
  assert.equal(boss.snapshot(181000).hp,kunBoss.maxHp);
});

test('The advancing current hits only where its visible front has arrived',()=>{
  const surge={x,y,dx:-1,dy:0,kind:'surge',length:1000};
  assert.ok(kunAttackContains(surge,{x:x-315,y:y+40},.36,.30));
  assert.ok(!kunAttackContains(surge,{x:x-315,y:y+150},.36,.30));
  assert.ok(!kunAttackContains(surge,{x:x-365,y},.36,.30));
  assert.ok(!kunAttackContains(surge,{x:x-40,y},.36,.30));
  const breach={x,y,kind:'breach'};
  assert.ok(!kunAttackContains(breach,{x,y},.41,.39));
  assert.ok(kunAttackContains(breach,{x,y},.45,.41));
  assert.ok(!kunAttackContains(breach,{x,y},.6,.5));
  const tide={x,y,kind:'tide'};
  assert.ok(kunAttackContains(tide,{x:x-728,y},.58,.45));
  assert.ok(!kunAttackContains(tide,{x:x-380,y},.58,.45));
});

test('Côn keeps its anchor through all four attacks',()=>{
  const boss=createKunBoss({onHitPlayer:()=> 'hit'});
  const player=hero('Raider',x-400,y+70);
  const attacks=new Set();
  for (let now=0;now<23_000;now+=66) {
    boss.tick(.066,now,[player]);
    const state=boss.snapshot(now);
    assert.deepEqual([state.x,state.y,state.direction],[x,y,-1]);
    if (state.phase==='attack') attacks.add(state.attack.kind);
  }
  assert.deepEqual([...attacks],['tail','surge','breach','tide']);
});
