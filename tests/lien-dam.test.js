import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHunt} from '../scripts/regional-hunts.mjs';
import {canWalk,waterAt} from '../src/maps/lien-vu/layout.js';
import {huntSpecies} from '../src/maps/regional-hunts.js';
import {fishFrame} from '../src/npcs/lien-dam.js';

const elite=huntSpecies.get('lien-dam-yeu-ngu');
const [x,y]=elite.points[0];

test('Liên Đàm Yêu Ngư có 5 góc gốc, mỗi góc 4 khung lossless',()=>{
  const data=readFileSync(new URL('../assets/npcs/regional-hunts/lien-dam-8.webp',import.meta.url));
  assert.equal(data.toString('ascii',12,16),'VP8L');
  const dims=data.readUInt32LE(21);
  assert.equal(1+(dims&16383),192*4);
  assert.equal(1+((dims>>>14)&16383),192*5);
  assert.equal(elite.attacks.length,1);
  assert.equal(elite.attacks[0].basic,true);
  assert.equal(elite.attacks[0].reach,80);
});

for(const [i,name] of ['xuống','xuống trái','trái','lên trái','lên','lên phải','phải','xuống phải'].entries()){
  test('Liên Vụ Đàm – bơi và lao cắn '+name,()=>{
    const angle=Math.PI/2+i*Math.PI/4;
    const state={x:x+145*Math.cos(angle),y:y+145*Math.sin(angle)};
    assert.ok(canWalk(state.x,state.y));
    const player={accountId:1,health:{hp:240,deadUntil:0},state,map:elite.area};
    let hits=0;
    const mob=createHunt(elite,{x,y},{index:0,slot:0},canWalk,()=>{},()=>++hits,()=>false,new Set(),()=>1);
    const seen=new Set();
    for(let now=10000;now<12200;now+=40){
      mob.tick([player],now,.04);
      const hunt=mob.snapshot(now);
      assert.ok(waterAt(hunt.x,hunt.y));
      const {row,col,flip,offset}=fishFrame(hunt,now,elite.attacks[0],false);
      assert.equal(row,Math.min(i,8-i));
      assert.equal(flip,i>0 && i<4);
      if(hunt.phase==='windup') {
        assert.equal(hits,0);
        const gap=Math.hypot(hunt.x-state.x,hunt.y-state.y);
        assert.ok(gap>70 && gap<=73);
        if(hunt.attack.remaining>=160) assert.ok(offset<=0);
        if(hunt.attack.remaining<=40) assert.ok(offset>0);
      }
      if(col===3) { assert.equal(hits,1); assert.ok(offset>0); }
      if(hunt.phase==='chase'||col===3)seen.add(col);
      if(hits===1 && col!==3) break; // Kết thúc sau cú cắn đầu tiên, trước lần lấy đà tiếp theo.
    }
    assert.equal(hits,1);
    assert.deepEqual(seen,new Set([0,1,2,3]));
  });
}
