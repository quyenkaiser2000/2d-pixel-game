import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHunt} from '../scripts/regional-hunts.mjs';
import {createMap} from '../src/maps/snow-forest.js';
import {huntSpecies} from '../src/maps/regional-hunts.js';
import {phuAnhFrame} from '../src/npcs/phu-anh.js';

const ghost=huntSpecies.get('phu-anh');
const {canWalk}=createMap();

test('Phù Ảnh uses five lossless cells per direction and only a basic attack',()=>{
  const data=readFileSync(new URL('../assets/npcs/regional-hunts/phu-anh-8.webp',import.meta.url));
  assert.equal(data.toString('ascii',12,16),'VP8L');
  const dimensions=data.readUInt32LE(21);
  assert.equal(1+(dimensions&16383),224*5);
  assert.equal(1+((dimensions>>>14)&16383),224*8);
  assert.equal(ghost.attacks.length,1);
  assert.equal(ghost.attacks[0].basic,true);
});

for(const [row,[dx,dy]] of [[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1],[1,0],[1,1]].entries()){
  test('Bãi Phù Tàn: chase, windup and hit toward '+[dx,dy],()=>{
    // Use a second clearing for north and northwest to avoid trees.
    const index=row===3||row===4?1:0;
    const [x,y]=ghost.points[index];
    const distance=(row===4?90:102)/Math.hypot(dx,dy);
    const state={x:x+dx*distance,y:y+dy*distance};
    assert.ok(canWalk(state.x,state.y));
    const player={accountId:1,health:{hp:240,deadUntil:0},state,map:ghost.area};
    let hits=0;
    const mob=createHunt(ghost,{x,y},{index,slot:0},canWalk,()=>{},()=>++hits,()=>false,new Set(),()=>1);
    mob.tick([player],10000,.04);
    assert.equal(mob.snapshot(10000).phase,'idle');
    assert.ok(mob.hit(player,1,10000,{reflected:1}));
    const seen=new Set();
    for(let now=10040;now<12600;now+=40){
      mob.tick([player],now,.04);
      const hunt=mob.snapshot(now);
      const [facing,col]=phuAnhFrame(hunt,now,ghost.attacks[0],false);
      assert.equal(facing,row);
      if(hunt.phase==='chase') {
        assert.equal(phuAnhFrame(hunt,now,ghost.attacks[0],true)[1],0);
        seen.add(col);
      }
      if(hunt.phase==='windup') {
        assert.equal(hits,0);
        assert.equal(col,3);
      }
      if(col===4) assert.equal(hits,1);
      if(hunt.phase==='windup'||col===4)seen.add(col);
    }
    assert.equal(hits,1);
    assert.deepEqual(seen,new Set([0,1,2,3,4]));
  });
}
