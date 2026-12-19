import test from 'node:test';
import assert from 'node:assert/strict';
import {createPetBattle} from '../src/characters/pet-battle.js';
import {restoreSpirit,petStats} from '../src/characters/linh-thu.js';
import {restorePlayer,snapshotPlayer} from '../src/characters/player-save.js';
import {mountStableSlots} from '../src/characters/mount-stable.js';

function fixture(kind){
  const animal={id:'cat',level:20,tier:5,deployed:true,attributes:{},spirit:restoreSpirit({})};
  const player={accountId:123,[kind]:animal,stats:{maxHp:1000},state:{x:2,y:0},health:{hp:410}};
  const hits=[];
  const battle=createPetBattle({targets:()=>['mob','boss'].map((key,i)=>({x:5+i,y:0,boss:!!i,key,hit:n=>hits.push([key,n])})),
    combat:()=>{},allies:()=>[],cleanse:()=>{}});
  return {battle,animal,player,hits};
}
test('Linh thú · hộ chủ, bị động, ưu tiên boss và hồi chiêu khi đổi thú',()=>{
  const {battle,animal,player,hits}=fixture('tiger');
  battle.tick(player,1000);assert.equal(hits.length,0);
  animal.spirit.mode=1;
  battle.tick(player,2000);assert.equal(hits[0][0],'boss');
  assert.equal(battle.view(player,2000).fx.i,0);
  player.tiger={...animal,id:'second'};
  battle.tick(player,4000);assert.equal(battle.view(player,4000).fx.i,1);
  animal.spirit.mode=2;
  battle.tick(player,6000);assert.equal(hits.length,2);
  animal.spirit.mode=0;player.petEnemy='mob';player.health.lastCombatAt=7000;
  battle.tick(player,8000);assert.equal(battle.view(player,8000).fx.x,5);
});
test('Linh thú · mất máu, thu hồi, nối lại, dùng đan và chờ 60 giây',()=>{
  const {battle,animal,player}=fixture('deer');
  battle.tick(player,1000);assert.ok(player.health.hp>410);
  battle.absorb(player,8000,2000);
  animal.deployed=false;assert.equal(battle.view(player,2500),undefined);
  const reconnected={...player,deer:structuredClone({...animal,deployed:true})};
  assert.equal(battle.view(reconnected,3000).wait,59);
  reconnected.deer.spirit.medicine++;
  assert.ok(battle.view(reconnected,4000).hp>0);
  battle.absorb(reconnected,8000,5000);
  assert.equal(battle.view(reconnected,64000).hp,0);
  assert.equal(battle.view(reconnected,65000).hp,petStats(animal,'deer').hp);
});
test('Linh thú · chuyển Côn cũ chỉ một lần, không chiếm bốn ô thuần hóa',()=>{
  const {player}=restorePlayer({tier:'truc-co-1',journeys:{kun:{legacy:true,slots:[]}}});
  assert.equal(mountStableSlots(player)[4].tier,5);
  assert.deepEqual(mountStableSlots(restorePlayer(snapshotPlayer(player)).player),mountStableSlots(player));
  const legacy=restoreSpirit({gear:{vu:2,yen:3},gearOn:['vu']});
  assert.deepEqual(legacy.gear.map(g=>[g.rank,g.on]),[[3,false],[2,true],[0,false],[0,false]]);
});
test('Linh thú · Hạc tăng tốc, Côn tạo khiên, không tấn công lúc thiền',()=>{
  const crane=fixture('crane');
  crane.player.state.st=1;
  crane.battle.tick(crane.player,1000);
  assert.equal(crane.battle.speed(crane.player,2000),1.15);
  const {battle,player,hits}=fixture('kun');
  battle.tick(player,1000);
  assert.equal(battle.absorb(player,100,1100),100);
  player.health.meditator={};player.kun.spirit.mode=1;
  battle.tick(player,5000);assert.equal(hits.length,0);
});
