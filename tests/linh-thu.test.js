import test from 'node:test';
import assert from 'node:assert/strict';
import {pveSwordOffense,swordOffense} from '../scripts/sword-dao.mjs';
import {createPetBattle,petAttackRate} from '../src/characters/pet-battle.js';
import {restoreSpirit,petStats} from '../src/characters/linh-thu.js';
import {restorePlayer,snapshotPlayer} from '../src/characters/player-save.js';
import {mountStableSlots} from '../src/characters/mount-stable.js';

function fixture(kind){
  const animal={id:'cat',level:20,tier:5,deployed:true,attributes:{},spirit:restoreSpirit({})};
  const player={accountId:123,[kind]:animal,stats:{maxHp:1000},state:{x:2,y:0},health:{hp:410}};
  const battle=createPetBattle();
  return {battle,animal,player};
}
test('Linh thú · cả bốn loài chỉ hỗ trợ, kể cả bản lưu cũ đặt chế độ chủ động',()=>{
  for(const kind of ['tiger','deer','kun','crane']){
    const {animal,player}=fixture(kind);
    animal.spirit=restoreSpirit({spirit:{mode:1,boss:true}});
    const fail=()=>assert.fail('Không được tìm địch hay tự đánh');
    const battle=createPetBattle({targets:fail,pvpTargets:fail,combat:fail});
    for(const now of [1000,3000,5000,7000,19000,21000]){
      if(now===3000) player.health.lastPvpAt=now;
      player.health.lastCombatAt=now;
      battle.tick(player,now);
      for(const event of battle.view(player,now).events??[]){
        assert.ok(event.i>=0);
        assert.equal(event.damage,undefined);
        assert.deepEqual([event.x,event.y],[player.state.x,player.state.y]);
      }
    }
  }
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
  const {battle,player}=fixture('kun');
  battle.tick(player,1000);
  assert.equal(battle.absorb(player,100,1100),100);
  player.health.meditator={};player.health.lastCombatAt=5000;
  battle.tick(player,5000);assert.equal(battle.view(player,5000).fx,undefined);
});

test('Linh thú · Hổ Thế chỉ tăng sát thương đòn của chủ trong 4 giây, thu về mất hiệu lực',()=>{
  const {battle,animal,player}=fixture('tiger');
  player.health.hp=1000;
  battle.tick(player,1000);
  assert.equal(petAttackRate(player,1000),1);
  player.health.lastCombatAt=2000;
  battle.tick(player,2000);
  assert.equal(petAttackRate(player,2000),1.1);
  player.elementCast={now:2500};
  assert.equal(pveSwordOffense(player,{},2).multiplier,2.2);
  assert.equal(swordOffense(player,null,{},2,2500).multiplier,2.2);
  player.state.st=1;
  battle.tick(player,2500);
  assert.equal(battle.speed(player,2500),1.15);
  assert.equal(petAttackRate(player,6000),1);
  battle.tick(player,6100);
  assert.equal(petAttackRate(player,6100),1);
  player.health.lastCombatAt=9100;
  battle.tick(player,9100);
  animal.deployed=false;
  assert.equal(petAttackRate(player,9200),1);
  player.tiger={...animal,id:'replacement',deployed:true};
  battle.tick(player,9300);
  assert.equal(petAttackRate(player,9300),1);
});

test('Linh thú · hồi máu, khiên và giảm sát thương kích hoạt theo điều kiện riêng',()=>{
  const {battle,player,animal}=fixture('kun');
  player.health.lastCombatAt=1000;
  battle.tick(player,1000);
  const events=battle.view(player,1000).events;
  assert.deepEqual(events.map(e=>e.i),[0,1,2]);
  assert.ok(events[0].shield>0);
  assert.equal(events[1].heal,player.health.hp-410);
  assert.ok(battle.absorb(player,300,1050)>events[0].shield+60);
  animal.spirit.off=7;
  player.health.hp=100;
  player.health.lastCombatAt=30000;
  battle.tick(player,30000);
  assert.equal(player.health.hp,100);
  assert.equal(battle.view(player,30000).events,undefined);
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

test('Linh thú · không lặp chữ khi nhận lại cùng gói, tách các hiệu ứng hỗ trợ',async()=>{
  const {updatePetReadout}=await import('../src/effects/pet-readout.js');
  const actor={},event={at:12500,id:1,x:10,y:12,i:0,shield:40};
  updatePetReadout(actor,[event],1);
  updatePetReadout(actor,[event,{...event,id:2,i:1,heal:12}],1.1);
  assert.deepEqual(actor.labels.map(x=>x.lane),[0,1]);
  updatePetReadout(actor,undefined,2.2);
  assert.equal(actor.labels.length,0);
});
