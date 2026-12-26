import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHunt} from '../scripts/regional-hunts.mjs';
import {canWalk} from '../src/maps/lien-vu/layout.js';
import {huntSpecies} from '../src/maps/regional-hunts.js';
import {caterpillarFrame} from '../src/npcs/thanh-dang.js';

const bug=huntSpecies.get('thanh-dang-trung');

test('Thanh Đằng Trùng có 5 góc gốc, mỗi góc 4 khung lossless',()=>{
  const data=readFileSync(new URL('../assets/npcs/regional-hunts/thanh-dang-8.webp',import.meta.url));
  assert.equal(data.toString('ascii',12,16),'VP8L');
  const dims=data.readUInt32LE(21);
  assert.equal(1+(dims&16383),192*4);
  assert.equal(1+((dims>>>14)&16383),192*5);
  assert.equal(bug.attacks.length,1);
  assert.equal(bug.attacks[0].basic,true);
  assert.equal(bug.attacks[0].reach,46);
});

for(const [i,name] of ['xuống','xuống trái','trái','lên trái','lên','lên phải','phải','xuống phải'].entries()){
  test('Liên Vụ Đàm – bò và húc '+name,()=>{
    const angle=Math.PI/2+i*Math.PI/4;
    const index=i===6?1:0; // Lối phía đông ở điểm đầu có vật cản.
    const [x,y]=bug.points[index];
    const state={x:x+87*Math.cos(angle),y:y+87*Math.sin(angle)};
    assert.ok(canWalk(state.x,state.y));
    const player={accountId:1,health:{hp:240,deadUntil:0},state,map:bug.area};
    let hits=0;
    const mob=createHunt(bug,{x,y},{index,slot:0},canWalk,()=>{},()=>++hits,()=>false,new Set(),()=>1);
    const seen=new Set();
    for(let now=10000;now<12200;now+=40){
      mob.tick([player],now,.04);
      const hunt=mob.snapshot(now);
      const {row,col,flip}=caterpillarFrame(hunt,now,bug.attacks[0],false);
      assert.equal(row,Math.min(i,8-i));
      assert.equal(flip,i>0 && i<4);
      if(hunt.phase==='windup') {
        assert.equal(hits,0);
        const gap=Math.hypot(hunt.x-state.x,hunt.y-state.y);
        assert.ok(gap>36 && gap<=39);
        assert.equal(col,2);
      }
      if(col===3) assert.equal(hits,1);
      if(hunt.phase==='chase'||col===3)seen.add(col);
      if(hits===1 && col!==3) break; // Kết thúc sau cú húc đầu tiên, trước lần lấy đà tiếp theo.
    }
    assert.equal(hits,1);
    assert.deepEqual(seen,new Set([0,1,2,3]));
  });
}
