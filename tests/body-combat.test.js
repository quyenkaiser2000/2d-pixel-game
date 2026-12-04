import test from 'node:test';
import assert from 'node:assert/strict';
import {bodyAim,bodyBook,createBodyCombat} from '../src/skills/body-combat.js';
const [combo,rush,guard,slam,flying,domain,ascent,form]=Array.from({length:8},(_,i)=>bodyBook.skillAt(i+1));
const field={mapWidth:400,mapHeight:400,canWalk:()=>true};

function practice(targets, world=field) {
  const hero={x:100,y:150,direction:1};
  const combat=createBodyCombat(hero,world,()=>targets);
  return {hero,combat};
}
function advance(combat, seconds) {
  for (let elapsed=0; elapsed<seconds; elapsed+=.025) combat.update(Math.min(.025,seconds-elapsed),true);
}

function completeCombo(combat) {
  for (let i=0;i<3;i++) assert.equal(combat.cast(combo),true);
  combat.update(1,true);
}

test('Phá Sơn Quyền accepts two buffered presses and only its final hit pushes',()=>{
  const hits=[];
  const {combat}=practice([{x:122,y:150,hit:(...hit)=>hits.push(hit)}]);
  for (const _ of [1,2,3]) assert.equal(combat.cast(combo),true);
  assert.equal(combat.cast(combo),false);
  advance(combat,1.1);
  assert.deepEqual(hits.map(([power])=>power),[.75,1,1.45]);
  assert.deepEqual(hits.map(h=>h[2]),[undefined,undefined,{push:12}]);
});

test('Tấn Bộ stops at the first target, respects a wall, and only stuns that target once',()=>{
  const hits=[];
  const world={...field,canWalk:x=>x<157};
  const {hero,combat}=practice([
    {x:154,y:150,hit:()=>hits.push('second')},
    {x:132,y:150,hit:(power,axis,control)=>hits.push(control)}
  ],world);
  assert.equal(bodyAim(rush,hero,{x:310,y:150},world).valid,true);
  assert.equal(combat.cast(rush,{x:310,y:150}),true);
  advance(combat,.85);
  assert.deepEqual(hits,[{stun:.4}]);
  assert.ok(hero.x<132);
  const empty=practice([],world);
  assert.equal(empty.combat.cast(rush,{x:310,y:150}),true);
  advance(empty.combat,.85);
  assert.ok(empty.hero.x<157);
  assert.ok(empty.hero.x>150);
});

test('Trấn Nhạc rejects blocked landings, and only a successful guard empowers one cast',()=>{
  const hits=[];
  const creatures=[
    {x:135,y:150,hit:(...hit)=>hits.push(hit)},
    {x:166,y:150,hit:(...hit)=>hits.push(hit)},
    {x:187,y:150,hit:()=>assert.fail('outside the circle')}
  ];
  const {hero,combat}=practice(creatures);
  const walled=practice([],{...field,canWalk:x=>x<125 || x>129});
  assert.equal(walled.combat.cast(slam,{x:140,y:150}),false);
  assert.equal(combat.cast(slam,{x:140,y:150}),true);
  advance(combat,.8);
  assert.deepEqual(hits.map(h=>h[2]),[undefined,undefined]);
  assert.equal(hero.x,140);
  assert.equal(combat.cast(guard),true);
  assert.equal(combat.guardDamage(20),7);
  assert.equal(combat.guardDamage(20),20);
  assert.equal(combat.empowered(),true);
  advance(combat,.5);
  assert.equal(combat.cast(slam,{x:140,y:150}),true);
  advance(combat,.8);
  assert.deepEqual(hits.slice(2).map(h=>h[2]),[{launch:.6},{push:10}]);
  assert.equal(combat.empowered(),false);
});

test('Phi Long Quyền can hit the same enemy once in each direction, including a hit at full outbound range',()=>{
  const hits=[];
  const {combat}=practice([
    {key:'both',x:126,y:154,hit:power=>hits.push(['both',power])},
    {key:'end',x:359,y:150,hit:power=>hits.push(['end',power])},
    {key:'distant',x:183,y:232,hit:()=>assert.fail('outside the flight path')}
  ]);
  assert.equal(combat.cast(flying),true);
  combat.update(2.4,true);
  assert.deepEqual(hits,[['both',1.85],['end',1.85],['both',1.35]]);
  assert.equal(combat.busy(),true);
  combat.update(.5,true);
  assert.equal(combat.busy(),false);
});

test('Bàn Long Vực applies control once to an enemy entering during its six-second lifetime',()=>{
  const hits=[];
  const enemy={key:'enemy',x:260,y:150,hit:(...args)=>hits.push(args)};
  const {hero,combat}=practice([enemy]);
  hero.direction=2;
  assert.equal(combat.cast(domain),true);
  combat.update(.35,true);
  assert.equal(combat.pose().column,11);
  assert.equal(combat.visual().fields.length,0);
  combat.update(.02,true);
  assert.equal(combat.pose().column,15);
  assert.equal(combat.visual().fields.length,1);
  hero.direction=-1;
  assert.equal(combat.visual().fields[0].direction,2);
  combat.update(1.63,true);
  assert.equal(hits.length,0);
  enemy.x=190;
  combat.update(1,true);
  assert.deepEqual(hits,[[0,{x:-1,y:0},{push:16,stun:1.5,slow:2}]]);
  assert.ok(combat.visual().hits.some(hit=>hit.kind==='field-stun'));
  combat.update(4,true);
  assert.equal(hits.length,1);
  assert.equal(combat.visual().fields.length,0);
});

test('Long Hóa accelerates seal gain and five Long Ấn widen and strengthen Thăng Long Giáng Thế',()=>{
  const hits=[];
  const ringEnemy={key:'edge',x:320,y:150,hit:(_power,_axis,control)=>hits.push(control)};
  const {combat}=practice([ringEnemy]);
  assert.equal(combat.cast(ascent,{x:245,y:150}),false);
  assert.equal(combat.cast(form),true);
  combat.update(.6,true);
  assert.equal(combat.guardDamage(100),78);
  completeCombo(combat);
  assert.equal(combat.seals(),2);
  completeCombo(combat);
  completeCombo(combat);
  assert.equal(combat.seals(),5);
  assert.equal(combat.cast(ascent,{x:245,y:150}),true);
  assert.equal(combat.seals(),0);
  combat.update(1,true);
  assert.equal(hits.length,0);
  combat.update(.6,true);
  assert.deepEqual(hits,[{launch:1}]);
  combat.update(9,true);
  assert.equal(combat.guardDamage(100),100);
});

test('Tấn Bộ Chấn Quyền can pierce a second target after earning three Long Ấn',()=>{
  const hits=[];
  const enemies=[145,175].map(x=>({key:`enemy:${x}`,x,y:150,hit:(_,__,control)=>hits.push([x,control])}));
  const {combat}=practice(enemies);
  for (let i=0;i<3;i++) completeCombo(combat);
  assert.equal(combat.seals(),3);
  assert.equal(combat.cast(rush,{x:225,y:150}),true);
  combat.update(1,true);
  assert.deepEqual(hits,[[145,{stun:.4}],[175,{stun:.4}]]);
  assert.equal(combat.seals(),4);
});
