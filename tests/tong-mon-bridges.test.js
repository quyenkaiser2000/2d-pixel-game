import assert from 'node:assert/strict';
import {test} from 'node:test';
import {bridgeOffset} from '../src/maps/tong-mon/bridges.js';
import {bridges,createLand,herbBedAt,herbBeds,herbGarden,herbs} from '../src/maps/tong-mon/layout.js';
import {moonBridgeLanding} from '../src/maps/tong-mon/moon-layout.js';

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
    if(bridge.moonBank) {
      const outline=moonBridgeLanding(bridge);
      for(const rail of rails) {
        const distance=bridge.moonBank==='end'?rail.last:rail.first;
        const [x,y]=bridgeOffset(along(distance),rail.lateral);
        const intersections=outline.filter(([ax,ay],i)=>{
          const [bx,by]=outline[(i+1)%outline.length];
          return (ay>y)!==(by>y) && x<ax+(bx-ax)*(y-ay)/(by-ay);
        });
        assert.equal(intersections.length%2,1,`${id} rail must meet the paved landing`);
      }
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

test('Linh Dược rows and quest herbs leave the center aisle open',()=>{
  assert.equal(herbBeds.length,6);
  assert.equal(new Set(herbs.map(herb=>herb.id)).size,3);
  for(const herb of herbs) {
    const row=herbBeds.filter(bed=>bed.y===herb.y);
    assert.equal(row.length,2);
    assert.equal((row[0].x+row[1].x)/2,herbGarden.axis);
    assert.ok(row.every(bed=>herbBedAt(bed.x,bed.y,4)));
    assert.ok(!herbBedAt(herb.x,herb.y,4));
  }
  for(let y=herbGarden.y;y<=herbGarden.y+herbGarden.h;y+=1) {
    assert.ok(!herbBedAt(herbGarden.axis,y,20));
  }
});
