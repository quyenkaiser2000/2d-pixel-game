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

test('Linh thú · Hổ Vồ, Liệt Trảo và ba nhịp chảy máu giữ nguyên hệ số khi PvP',t=>{
  t.mock.method(Math,'random',()=>.9);
  function duel(pvp){
    const {player,animal}=fixture('tiger');
    const strikes=[];
    const targets=()=>[{key:'enemy',x:60,y:0,hit:(n,info)=>{strikes.push([info.skill,n]);return n;}}];
    const battle=createPetBattle({targets:pvp?()=>assert.fail('Không đánh lẫn quái'):targets,pvpTargets:targets,combat(){}});
    animal.spirit.mode=1;
    if(pvp)player.health.lastPvpAt=1000;
    for(const at of [1000,2600,3600,4200,4600,5600]) battle.tick(player,at);
    return strikes;
  }
  const n=petStats(fixture('tiger').animal,'tiger').attack;
  const actual=duel(true);
  assert.deepEqual(actual,duel(false));
  assert.deepEqual(actual.map(([,amount])=>amount),[1.8,1.2,.4,.4*1.15,.4*1.15,1.15].map(m=>Math.round(n*m)));
  assert.deepEqual(actual.map(([name])=>name),['Hổ Vồ','Liệt Trảo',...Array(3).fill('Liệt Trảo · Chảy máu'),'Đánh thường']);
});

test('Linh thú · PvP tuân thủ Bị động, phạm vi 180 và hiển thị sát thương thực sau khiên',()=>{
  const {player,animal}=fixture('kun');
  const enemy={key:'p',x:200,y:0,hit:()=>7};
  const battle=createPetBattle({pvpTargets:()=>[enemy],combat(){}});
  player.health.lastPvpAt=1000;
  player.health.hp=900;
  battle.tick(player,1000);
  assert.equal(battle.view(player,1000).fx,undefined);
  animal.spirit.mode=2;
  enemy.x=50;
  battle.tick(player,1500);
  assert.equal(battle.view(player,1500).fx,undefined);
  animal.spirit.mode=0;
  battle.tick(player,2000);
  const {events}=battle.view(player,2000);
  assert.equal(events[0].i,1);
  assert.equal(events[0].damage,7);
  assert.equal(battle.view(player,2700).events,undefined);
});

test('Linh thú · chỉ tính con xuất chiến kể cả khi xem con khác cùng loài',async()=>{
  const {totalCombatPower}=await import('../src/characters/character-power.js');
  const {craneProfile}=await import('../src/characters/crane.js');
  const {publicProfile}=await import('../scripts/accounts.mjs');
  const birds=[{id:'21bc30de-48d4-414c-99e2-100000000003',trait:1,tier:1,xp:0},
    {id:'21bc30de-48d4-414c-99e2-100000000004',trait:1,tier:4,xp:2000}];
  const {player}=restorePlayer({tier:'truc-co-1',journeys:{hac:{slots:birds,activeId:birds[1].id}}});
  const [first,second]=player.journeys.hac.slots;
  const base=totalCombatPower(player);
  const power=a=>petStats(craneProfile(player,a),'crane').power;
  assert.ok(power(first)<power(second));
  first.deployed=true;
  assert.equal(totalCombatPower(player),base+power(first));
  assert.equal(publicProfile(snapshotPlayer(player)).power,base+power(first));
  first.deployed=false;
  second.deployed=true;
  assert.equal(totalCombatPower(player),base+power(second));
});

test('Linh thú · không lặp chữ khi nhận lại cùng gói, tách các đòn cùng mục tiêu',async()=>{
  const {updatePetReadout}=await import('../src/effects/pet-readout.js');
  const actor={},event={at:12500,id:1,x:10,y:12,i:0,damage:40};
  updatePetReadout(actor,[event],1);
  updatePetReadout(actor,[event,{...event,id:2,i:-2,damage:12}],1.1);
  assert.deepEqual(actor.labels.map(x=>x.lane),[0,1]);
  updatePetReadout(actor,undefined,2.2);
  assert.equal(actor.labels.length,0);
});
