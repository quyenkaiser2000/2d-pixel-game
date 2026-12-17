import test from 'node:test';
import assert from 'node:assert/strict';
import {createSharedWolf} from '../scripts/pve-wolf.mjs';
import {pursuitPoint,wolfRanks,wolfCue} from '../src/npcs/hunt-tactics.js';

test('Bầy chia hai cánh, áp thẳng khi đủ gần hoặc bị chặn',()=>{
  const mob={x:0,y:0}, target={x:70,y:0};
  const point=(slot,reach=22,walk=true)=>pursuitPoint(mob,target,slot,reach,()=>walk);
  assert.equal(point(0),target);
  assert.equal(point(1).y,-point(2).y);
  assert.ok(point(1).y>0);
  assert.equal(point(1,67),target);
  assert.equal(point(1,22,false),target);
});

test('Tuyết Lang chung đổi hạng sau khi phát thưởng, phá thế ngắt đòn và hồi sau 2 giây',()=>{
  let ready=false, wins=0;
  const wolf=createSharedWolf({hurt(){},onCombat(){},defeated(){wins++;}},()=>ready);
  const player={name:'An',state:{x:855,y:172},stats:{attack:18,defense:5,maxQi:20},health:{hp:250},trail:[]};
  const battle=wolf.forPlayer(player);
  const snapshot=()=>wolf.snapshot(Date.now());
  function kill() {
    const old=battle.target();
    old.hitDirect(100);
    assert.equal(snapshot().hp,0);
    wolf.tick([player],.01,Date.now()+31000);
    if (!ready) {
      assert.equal(snapshot().hp,0);
      ready=true;
      wolf.tick([player],.01,Date.now()+32000);
    }
    old.hitDirect(100);
    assert.equal(snapshot().hp,wolfRanks[snapshot().rank].maxHp);
  }
  kill();
  assert.equal(snapshot().rank,1);
  assert.equal(snapshot().focus,'An');
  for(let i=0;i<3;i++) battle.target().hitDirect(1);
  assert.equal(snapshot().poise,0);
  assert.equal(snapshot().broken,2);
  assert.equal(wolfCue(snapshot())[0],'break');
  const base=snapshot().damage;
  battle.target().hitDirect(1);
  assert.ok(snapshot().critical && snapshot().damage>base);
  battle.target().hit(.1);
  assert.equal(snapshot().critical,false);
  for(let i=0;i<41;i++) wolf.tick([player],.05,Date.now());
  assert.equal(snapshot().broken,0);
  assert.equal(snapshot().poise,wolfRanks[1].guard);
  for(const rank of [2,3,0]) {
    kill();
    assert.equal(snapshot().rank,rank);
  }
  assert.equal(wins,4);
});

test('Sói thường có cửa sổ bạo kích sau cú vồ, hết 0,6 giây trở về sát thương gốc',async()=>{
  const {createSnowWolf}=await import('../src/npcs/snow-wolf.js');
  const hero={hp:100,x:100,y:292,player:{stats:{attack:20,maxHp:100}}};
  const noop=()=>{};
  const enemy=createSnowWolf({bridgeY:292,riverX:()=>240,riverHalfWidth:30,canWalk:()=>true},
    hero,{queued:[]},{burst:noop,dash:{attacks:[]},resetJump:noop,clearSpiritEffects:noop,updateHUD:noop,dashGhosts:[]},
    {},{showStatus:noop,showTarget:noop},{clear:noop},{matches:true},undefined,{onDefeat:noop});
  const {wolf}=enemy;
  const target=enemy.flyingSwordTarget();
  wolf.state='recover';
  target.hitDirect(1);
  const critical=wolf.damage;
  enemy.updateWolf(.61,false,100,292);
  target.hitDirect(1);
  assert.ok(critical>wolf.damage);
  assert.equal(wolf.critical,false);
  target.hitDirect(100);
  enemy.retry();
  assert.equal(wolf.rank,1);
  assert.equal(wolf.hp,wolfRanks[1].maxHp);
  enemy.encounter.outcome='lost';
  enemy.retry();
  assert.equal(wolf.rank,1);
  assert.equal(wolf.impact,0);
});
