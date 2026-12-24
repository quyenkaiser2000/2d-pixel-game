import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {bossPoses,bossFallMs} from '../src/maps/boss-poses.js';
import {huntSpecies} from '../src/maps/regional-hunts.js';
import {createTrialRoom} from '../scripts/trial-room.mjs';
import {trials,trialSpawns} from '../src/maps/trials.js';

for (const [area,poses] of Object.entries(bossPoses)) test(area+' · mỗi chiêu có dáng, ra đòn đúng lúc gây sát thương',()=>{
  const {attacks}=huntSpecies.get(area==='sa-mac'?'hau-tho-thach-quan':area+'-boss-0');
  for (const name of poses.names) assert.ok(existsSync(new URL(`../assets/maps/${name}.webp`,import.meta.url)),name);
  for (const [index,skill] of attacks.entries()) {
    const at=(phase,duration,age)=>poses.at({hp:1,phase,attack:{index,duration,remaining:duration-age}},skill,0,0,false);
    const seen=[0,.4,.8,.99].map(t=>at('windup',skill.windup,skill.windup*t)[1]);
    assert.deepEqual(seen,[...seen].sort((a,b)=>a-b),skill.name);
    assert.equal(at('recovery',skill.recovery,0)[1],skill.leap ? 4 : 3,skill.name);
    for (let age=0;age<skill.recovery;age+=40) {
      const [name,column]=at('recovery',skill.recovery,age);
      assert.ok(poses.names.includes(name) && column>=0 && column<6);
    }
  }
  assert.equal(poses.at({hp:1,phase:'chase'},undefined,0,0,false)[0].endsWith('-di'),true);
  assert.deepEqual(poses.at({hp:0,downAge:900},undefined,0,0,false)[1],5);
});

test('Boss vừa gục còn được gửi một lúc để vẽ cảnh ngã, rồi biến mất',()=>{
  for (const plan of trials) {
    const room=createTrialRoom(plan,{mode:0,preview:true,expiresAt:9e9},1,()=>true,()=>1,()=>{}), slot=trialSpawns(plan).at(-1);
    const [boss]=room.nearby(slot);
    assert.ok(boss.hit({accountId:1,health:{},state:{x:slot.x,y:slot.y+60},stats:{attack:1,defense:1}},1,1000,{reflected:1e7}));
    const [down]=room.snapshot(1500).mobs;
    assert.equal(down.hp,0);
    assert.equal(down.downAge,500);
    assert.deepEqual([...room.nearby(slot)],[]);
    assert.equal(room.snapshot(1000+bossFallMs).mobs.length,0);
  }
});
