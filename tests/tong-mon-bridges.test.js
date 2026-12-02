import assert from 'node:assert/strict';
import {test} from 'node:test';
import {bridgeOffset} from '../src/maps/tong-mon/bridges.js';
import {bridges,createLand} from '../src/maps/tong-mon/layout.js';

test('Every Tông Môn crossing connects both banks with a clear lane and grounded rails',()=>{
  const land=createLand();
  assert.equal(land.crossings.length,bridges.length);
  for(const bridge of land.crossings) {
    const {id,along,length,start,end,width,rails}=bridge;
    assert.ok(start>0 && end>start && end<length,id);
    for(const rail of rails) {
      assert.ok(rail.last>rail.first,id);
      for(const distance of [rail.first,rail.last]) {
        assert.ok(land.marginAt(...bridgeOffset(along(distance),rail.lateral))>=7,id);
      }
      const mid=along((rail.first+rail.last)/2);
      assert.equal(land.bridgeRailAt(...bridgeOffset(mid,rail.lateral))?.id,id);
    }
    for(let distance=0;distance<=length;distance+=3) {
      const point=along(distance);
      assert.equal(land.bridgeAt(point.x,point.y)?.id,id);
      assert.equal(land.bridgeRailAt(point.x,point.y),undefined,id);
    }
    const mid=along((start+end)/2);
    const sides=[-1,1].map(side=>bridgeOffset(mid,side*(width/2+12)));
    assert.ok(sides.some(([x,y])=>land.marginAt(x,y)<5 && !land.bridgeAt(x,y)),id);
  }
});
