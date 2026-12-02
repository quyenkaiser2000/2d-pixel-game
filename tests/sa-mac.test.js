import assert from 'node:assert/strict';
import {test} from 'node:test';
import {snowHeight,snowWidth} from '../src/maps/snow-expansion.js';
import {canWalk,gate,mapHeight,mapWidth,markers,oasis,rockArches,spawn} from '../src/maps/sa-mac/layout.js';

test('Xích Phong is slightly larger than Rừng Tuyết',()=>{
  const areaRatio=mapWidth*mapHeight/(snowWidth*snowHeight);
  assert.ok(areaRatio>1 && areaRatio<1.25);
});

test('Every discovery site is reachable from the canyon entrance',()=>{
  const step=6,seen=new Set([spawn.join()]),queue=[spawn];
  for(let i=0;i<queue.length;i++) {
    const [x,y]=queue[i];
    for(const point of [[x+step,y],[x-step,y],[x,y+step],[x,y-step]]) {
      const key=point.join();
      if(seen.has(key) || !canWalk(...point)) continue;
      seen.add(key);
      queue.push(point);
    }
  }
  for(const marker of markers) {
    assert.ok(canWalk(marker.x,marker.y),marker.id);
    assert.ok(queue.some(([x,y])=>Math.hypot(x-marker.x,y-marker.y)<step),marker.id);
  }
});

test('The gates have clear openings and the oasis blocks entry into the water',()=>{
  assert.ok(canWalk(gate.x,gate.y-8));
  assert.ok(!canWalk(gate.x+gate.w*.28,gate.y-8));
  const arch=rockArches[1];
  assert.ok(canWalk(arch.x,arch.y-13));
  assert.ok(!canWalk(arch.x+arch.w*.30,arch.y-13));
  assert.ok(!canWalk(oasis.x,oasis.y-oasis.h*.30));
  assert.ok(canWalk(oasis.x,oasis.y+22));
});
