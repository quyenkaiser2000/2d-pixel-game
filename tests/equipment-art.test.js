import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {equipmentItems} from '../src/characters/equipment.js';
import {swordVisuals, costumeSwordVisuals, createHeldSwordArt} from '../src/characters/sword-visuals.js';
import {createWalkArt} from '../src/characters/swordsman-walk-art.js';
import {createDashArt} from '../src/characters/swordsman-dash-art.js';
import {createEquippedSwordAura} from '../src/effects/equipped-sword-aura.js';

test('Each set and slot has its own sprite and each sword has an atlas profile', () => {
  const designs=new Map();
  for(const {visualId,setId,slot} of equipmentItems) {
    const key=setId+'/'+slot;
    if(designs.has(key)) assert.equal(designs.get(key),visualId);
    designs.set(key,visualId);
    if(slot==='weapon') assert.ok(Object.hasOwn(swordVisuals,visualId),key);
  }
  const art=new Set();
  for(const visual of designs.values()) {
    const icon=readFileSync(new URL(`../assets/ui/equipment/${visual}.png`,import.meta.url));
    assert.equal(icon.readUInt32BE(16),64,visual);
    assert.equal(icon.readUInt32BE(20),64,visual);
    art.add(icon.toString('base64'));
  }
  assert.equal(art.size,designs.size);
});

test('Changing quality keeps the grip fixed and light attached in eight directions', () => {
  const atlas=Object.fromEntries(Object.keys({...swordVisuals,...costumeSwordVisuals}).map(key=>[key,{dataset:{}}]));
  const calls=[];
  const ctx={getTransform:()=>({a:2,b:0,c:0,d:2,e:0,f:0}),setTransform(){},save(){},restore(){},rotate(){},scale(){},translate(x,y){calls.push([x,y]);},drawImage(){}};
  let grade;
  const blade=createHeldSwordArt(atlas,()=>grade);
  let length;
  const aura=(weapon,x,y,tx,ty)=>{
    assert.deepEqual([x,y],calls.pop());
    assert.ok(Math.abs(length-Math.hypot(tx-x,ty-y))<1e-6,weapon);
  };
  const sheet={naturalWidth:288};
  const walk=createWalkArt(ctx,sheet,blade,aura);
  const dash=createDashArt(ctx,sheet,blade,aura);
  for(const weapon of Object.keys(swordVisuals)) {
    let last=0;
    for(grade of ['ha','trung','thuong','cuc']){
      length=blade(ctx,0,0,1,0,weapon);
      calls.pop();
      assert.ok(length>last && length<=24);
      last=length;
      for(const d of [1,2,3,4,-1,-2,-3,-4]) {
        walk(d,0,weapon,0);
        walk(d,12,weapon,0);
        dash.dash(d,.5,weapon,0);
      }
      assert.equal(calls.length,0);
    }
  }
});

test('Reduced motion freezes equipped sword light for all sets and qualities', () => {
  function paint(id,grade,time) {
    const calls=[];
    const ctx=new Proxy({globalAlpha:1},{get(target,key){
      return target[key]??((...args)=>calls.push([key,...args]));
    }});
    createEquippedSwordAura(ctx)(id,1,2,17,19,time,true,grade);
    return calls;
  }
  for(const id of Object.keys(swordVisuals)) {
    for(const grade of ['ha','trung','thuong','cuc']) {
      const still=paint(id,grade,0);
      assert.ok(still.length>0);
      assert.deepEqual(still,paint(id,grade,4.2));
    }
  }
});
