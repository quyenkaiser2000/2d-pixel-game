import assert from 'node:assert/strict';
import test from 'node:test';
import {canWalk,courts,encounters,landscape} from '../src/maps/thien-loi/layout.js';
import {courtLift,plinth,project,run} from '../src/maps/thien-loi/elevation.js';
import {east,halls,hallActive,strikeAge,west} from '../src/maps/thien-loi/hall-circuit.js';

test('Thiên Lôi · đúng điện tắt khi hạ sứ, cả hai điện tắt khi mở phong ấn',()=>{
  const state=room=>halls.map(h=>hallActive(h,room));
  const survivor=h=>({counts:[0,0,1],dots:[[4200,880,3],[h.x,1544,2]]});
  assert.deepEqual(state({}),[true,true]);
  assert.deepEqual(state(survivor(west)),[true,false]);
  assert.deepEqual(state(survivor(east)),[false,true]);
  assert.deepEqual(state({counts:[0,0,2]}),[false,false]);
  assert.deepEqual(state({open:true}),[false,false]);
});

test('Thiên Lôi · mũi thu sét, chân công trình và vùng đấu chung mặt phẳng',()=>{
  const {props}=landscape();
  for(const hall of halls){
    const {x,y,base,rise,period,phase}=hall;
    const anchor=props.find(p=>p.x===x&&p.y===base);
    assert.ok(anchor);
    assert.equal(canWalk(x,base),false);
    const boss=encounters().find(u=>u.x===x&&u.rank==='mini');
    assert.ok(boss&&canWalk(x,boss.y));
    assert.equal(project(x,base,rise)[1]+rise+(boss.y-base),project(x,boss.y)[1]);
    assert.ok(strikeAge(hall,period-phase-.01)>period-.02);
    assert.ok(Math.abs(strikeAge(hall,period-phase+.01)-.01)<1e-6);
  }
});

test('Thiên Lôi · thảm ba bậc bám tim đường lát đá từ chân thềm lên sân',()=>{
  for(const {x,y,entry,skew} of halls){
    const [,,,h]=courts.find(([u,v])=>u===x&&v===y);
    const road=landscape().bridges.find(b=>[0,b.length].some(d=>{
      const p=b.along(d),toward=b.along(d?d-24:24);
      return p.x===x&&p.y===y&&toward.y>p.y&&Math.abs(toward.x-p.x)<Math.abs(toward.y-p.y)*1.2;
    }));
    assert.ok(road);
    for(let i=0;i<=run;i+=3){
      const u=x+entry+i*skew,v=y+h+i;
      assert.ok(canWalk(u,v));
      assert.ok(Math.abs(courtLift(u,v)-plinth*(1-i/run))<.001);
      // Distance to the actual curve, independent of tile snapping.
      const near=road.along(0).x===x&&road.along(0).y===y;
      let gap=Infinity;
      for(let d=0;d<=480;d++){
        const p=road.along(near?d:road.length-d);
        gap=Math.min(gap,Math.hypot(u-p.x,v-p.y));
      }
      assert.ok(gap<2,'lệch '+gap+' tại '+x+','+v);
    }
  }
});
