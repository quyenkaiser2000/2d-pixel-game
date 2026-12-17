import assert from 'node:assert/strict';
import test from 'node:test';
import {createIceBoss} from '../scripts/pve-ice-boss.mjs';
import {createKunBoss} from '../scripts/pve-kun-boss.mjs';
import {createSharedWolf} from '../scripts/pve-wolf.mjs';
import {kunBoss} from '../src/maps/bac-minh/boss-rules.js';
import {iceBoss} from '../src/maps/dong-bang-mach/boss-rules.js';
import {inKingArt,lanes} from '../src/npcs/wolf-king.js';
import {createTowerBattle} from '../src/tower/enemies.js';
import {huntStats} from '../src/npcs/hunt-balance.js';
import {huntCamps} from '../src/maps/regional-hunts.js';
import {recordImpact} from '../src/effects/battle-readout.js';

function fighter(x,y,attack=15) {
  return {name:'An',state:{x,y},health:{hp:500,deadUntil:0},stats:{attack,defense:10,maxQi:60},
    stateAt:Date.now(),trail:[]};
}

for(const [rules,make] of [[iceBoss,createIceBoss],[kunBoss,createKunBoss]]) {
  test(rules.name+' ngắt chiêu chung, hồi thế sau 2 giây',()=>{
    const boss=make({onHitPlayer:()=>assert.fail('Đòn đã bị ngắt')});
    const a=fighter(rules.home.x-(rules===kunBoss?155:50),rules.home.y,rules.maxHp*.05);
    const b={...a,name:'Bình'};
    boss.tick(.05,1000,[a,b]);
    assert.equal(boss.snapshot(1000).phase,'windup');
    for(let i=0;i<6;i++) assert.ok(boss.hit(i%2?a:b,1,1100+i));
    const broken=boss.snapshot(1105);
    assert.equal(broken.phase,'broken');
    assert.equal(broken.poise,0);
    assert.equal(broken.attack,undefined);
    boss.hit(a,1,1250);
    assert.ok(broken.hp-boss.snapshot(1250).hp>(rules.maxHp-broken.hp)/6*1.4);
    boss.tick(.05,3104,[a,b]);
    assert.equal(boss.snapshot(3104).phase,'broken');
    boss.tick(.05,3105,[a,b]);
    assert.equal(boss.snapshot(3105).poise,broken.guard);
  });
}

test('Băng Nha và hai sói con dùng đúng đường cảnh báo',()=>{
  const wolf={art:'frost',x:0,y:0,dx:1,dy:0};
  assert.ok(inKingArt(wolf,{x:145,y:15}));
  assert.ok(!inKingArt(wolf,{x:145,y:16}));
  wolf.art='pack';
  assert.equal(lanes(wolf).length,2);
  for(const y of [-42,42]) assert.ok(inKingArt(wolf,{x:0,y}));
  assert.ok(!inKingArt(wolf,{x:0,y:0}));
});

test('Lang Vương gầm trúng hai người, người lướt né được và chuỗi vồ đủ ba nhịp',()=>{
  const stunned=new Set(),dodged=new Set();
  const wolf=createSharedWolf({onCombat(){},hurt:()=>true,defeated(){},
    roar:p=>stunned.add(p),dodge:p=>dodged.add(p)},()=>true);
  const a=fighter(855,172),b=fighter(856,173),c=fighter(857,174);
  const players=[a,b,c];
  const attack=wolf.forPlayer(a);
  let now=Date.now()+31000;
  for(let i=0;i<3;i++) {
    attack.target().hitDirect(1000);
    wolf.tick(players,.05,now);
  }
  const seen=new Set();
  for(let i=0;i<700;i++) {
    now+=50;
    c.stateAt=now;
    c.state.da=[1,0];
    wolf.tick(players,.05,now);
    const {art,chain}=wolf.snapshot(now);
    if (art) seen.add(art+chain);
    if (chain===3) break;
  }
  assert.deepEqual(stunned,new Set([a,b]));
  assert.ok(dodged.has(c));
  assert.deepEqual([...seen],['roar0','frost0','pack0','triple1','triple2','triple3']);
});

test('Tháp có thanh thế và hồi lại sau khi bị phá',()=>{
  const battle=createTowerBattle(1);
  const e=battle.enemies[0];
  for(let i=0;i<6;i++) battle.hit(e.id,e.maxHp*.04);
  assert.equal(e.poise,0);
  assert.equal(e.stun,2);
  for(let i=0;i<41;i++) battle.update(.05,{x:620,y:300,hp:100});
  assert.equal(e.poise,e.guard);
});

test('Biến dị theo vùng, không cộng dồn và không thay thế tinh anh',()=>{
  for(const species of [...huntCamps.values()].flat()) {
    const base=huntStats(species,0,0), next=huntStats(species,3,0);
    assert.equal(base.hp,species.hp);
    assert.equal(next.mutant,!species.elite);
    if (!species.elite) assert.ok(next.attack>base.attack && next.defense>base.defense && next.hp>base.hp);
    assert.deepEqual(huntStats(species,4,0),base);
  }
});

test('Chuỗi đòn chỉ tính sát thương có thật và hết sau 1,6 giây',()=>{
  const hero={};
  recordImpact(hero,0,3);
  recordImpact(hero,100,0);
  recordImpact(hero,200,10,true);
  assert.equal(hero.lastImpact.chain,2);
  recordImpact(hero,1800,4);
  assert.equal(hero.lastImpact.chain,1);
});
