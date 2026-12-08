import assert from 'node:assert/strict';
import test from 'node:test';
import {createIceBoss} from '../scripts/pve-ice-boss.mjs';
import {iceBoss} from '../src/maps/dong-bang-mach/boss-rules.js';
import {directions} from '../src/characters/directions.js';
import {techniques} from '../src/skills/sword-combo.js';

const fighter=(x,y,attack=64)=>({
  name:'Thanh Vân',state:{x,y},health:{hp:300,deadUntil:0},stats:{attack,defense:20}
});

test('Boss báo hướng lao trước, đòn chỉ trúng một lần và có thể né khỏi dải tấn công',()=>{
  const hit=[];
  const boss=createIceBoss({onHitPlayer:(player,damage,now,kind)=>hit.push({player,damage,now,kind})});
  const {x,y}=iceBoss.home;
  const front=fighter(x-250,y), escape=fighter(x-262,y+10);
  boss.tick(.066,1000,[front,escape]);
  assert.equal(boss.snapshot(1000).phase,'windup');
  assert.equal(boss.snapshot(1000).attack.kind,'charge');
  assert.equal(boss.snapshot(1000).attack.dx,-1);
  escape.state.y+=211;
  for(let now=1066;now<4400;now+=66) boss.tick(.066,now,[front,escape]);
  assert.equal(hit.length,1);
  assert.equal(hit[0].player,front);
  assert.equal(hit[0].kind,'charge');
  assert.ok(hit[0].damage>0 && hit[0].now>=2000);
});

test('Boss gục và hồi sinh theo giờ server, đòn quay lưng hoặc ngoài tầm không trúng',()=>{
  const boss=createIceBoss({onHitPlayer:()=>{}});
  const {x,y}=iceBoss.home;
  const hero=fighter(x-106,y,100_000);
  assert.equal(boss.melee(hero,hero.state,directions[-1],techniques[0],1000),false);
  assert.equal(boss.melee(hero,{x:x-380,y},directions[1],techniques[0],1200),false);
  assert.equal(boss.melee(hero,hero.state,directions[1],techniques[0],1500),true);
  assert.equal(boss.snapshot(1500).phase,'defeated');
  assert.equal(boss.target(),undefined);
  boss.tick(.066,46_499,[]);
  assert.equal(boss.snapshot(46_499).hp,0);
  boss.tick(.066,46_500,[]);
  assert.equal(boss.snapshot(46_500).hp,iceBoss.maxHp);
  assert.equal(boss.snapshot(46_500).phase,'idle');
});

test('Boss giữ tên và hướng nhắm từ lúc báo vồ đến hết đòn',()=>{
  const verdicts=[];
  const boss=createIceBoss({onHitPlayer:()=> 'hit',onResult:(target,result)=>verdicts.push({target,...result})});
  const {x,y}=iceBoss.home;
  const original=fighter(x-110,y);
  original.name='Người đầu';
  const other=fighter(x+35,y);
  other.name='Người đến sau';
  boss.tick(.066,1000,[original]);
  assert.equal(boss.snapshot(1000).attack.kind,'swipe');
  assert.equal(boss.snapshot(1000).target,original.name);
  boss.tick(.066,1240,[original,other]);
  assert.equal(boss.snapshot(1240).target,original.name);
  assert.equal(boss.snapshot(1240).attack.dx,-1);
  boss.tick(.066,1650,[original,other]);
  assert.deepEqual(verdicts.map(({target,result})=>[target.name,result]),[
    [original.name,'hit'],[other.name,'dodge']
  ]);
});

test('Vùng đánh của Hồ Lõi gấp ba theo tầm vồ và hai kích thước đường lao',()=>{
  assert.equal(iceBoss.swipe.range,146*3);
  assert.equal(iceBoss.charge.range,310*3);
  assert.equal(iceBoss.charge.halfWidth,55*3);
});
