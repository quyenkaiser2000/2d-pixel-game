import test from 'node:test';
import assert from 'node:assert/strict';
import {bodyAim,bodyBook,createBodyCombat} from '../src/skills/body-combat.js';
const [combo,rush,guard,slam]=[1,2,3,4].map(bodyBook.skillAt);
const field={mapWidth:400,mapHeight:400,canWalk:()=>true};

function practice(targets, world=field) {
  const hero={x:100,y:150,direction:1};
  const combat=createBodyCombat(hero,world,()=>targets);
  return {hero,combat};
}
function advance(combat, seconds) {
  for (let elapsed=0; elapsed<seconds; elapsed+=.025) combat.update(Math.min(.025,seconds-elapsed),true);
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
