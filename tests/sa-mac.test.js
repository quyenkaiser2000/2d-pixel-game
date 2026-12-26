import assert from 'node:assert/strict';
import {test} from 'node:test';
import {canWalk,caveStairs,court,gate,mapHeight,mapWidth,markers,monument,northEdgeAt,northExtension,oasis,rippleOrigin,roads,rockArches,spawn,trainingSites} from '../src/maps/sa-mac/layout.js';
import {traceWalk} from '../src/engine/walk-collision.js';

test('The new mountains extend the established Xích Phong map northward',()=>{
  // Xích Phong's original playable area stays intact when other maps expand.
  assert.deepEqual([mapWidth,mapHeight-northExtension],[1650,1030]);
  assert.ok(northExtension>0);
  assert.ok(gate.y-gate.h>court.bottom+16);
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

test('The old gate blocks movement along the entire front edge of both masonry wings',()=>{
  const [left]=gate.project([0,1]);
  const [right]=gate.project([1,1]);
  for(let y=gate.y-5;y<=gate.y+4;y++) {
    for(let x=left;x<=right;x++) {
      assert.equal(canWalk(x,y),Math.abs(x-gate.x)<=43,`gate at ${x},${y}`);
    }
  }
  assert.ok(canWalk(gate.x-75,gate.y+6));
  assert.ok(canWalk(gate.x+75,gate.y+6));
});

test('Miệng động phủ dưới cát chặn chân nhưng chừa lối đi sát tường cổng và chỗ đứng phía nam',()=>{
  const {x,y}=caveStairs;
  assert.ok(!canWalk(x,y-40) && canWalk(x,y-40,true),'chỉ người bay mới qua được miệng động');
  for(const wing of [720,932]) assert.ok(traceWalk(canWalk,wing,1004,0,-60).y>=995,`cánh cổng ở ${wing}`);
  assert.ok(!traceWalk(canWalk,x-90,gate.y+9,180,0).blocked);
  assert.ok(!traceWalk(canWalk,x-90,y,150,0).blocked);
});

test('The north bank separates the open trail, the embankment and the water',()=>{
  for(let x=1180;x<=1340;x+=4) {
    const y=northExtension+405+(x-1180)*.1;
    assert.ok(canWalk(x,y-5) && canWalk(x,y+5),`north trail at ${x}`);
  }
  const [bankX,bankY]=oasis.project([.50,.29]);
  const [waterX,waterY]=oasis.project([.50,.62]);
  assert.ok(!canWalk(bankX,bankY));
  assert.equal(rippleOrigin(bankX,bankY),undefined);
  assert.deepEqual(rippleOrigin(waterX,waterY),[waterX,waterY]);
  for(const [x,y] of trainingSites) assert.ok(canWalk(x,y));
});

test('All four oasis shores have a dry approach and stop movement before the water',()=>{
  const crossings=[
    [[1029,557+northExtension],[.15,.66]],
    [[1303,430+northExtension],[.65,.50]],
    [[1450,574+northExtension],[.83,.71]],
    [[1240,675+northExtension],[.50,.90]]
  ];
  for(const [dry,water] of crossings) {
    assert.ok(canWalk(...dry),dry.join());
    assert.equal(rippleOrigin(...dry),undefined);
    const submerged=oasis.project(water);
    assert.ok(!canWalk(...submerged),submerged.join());
    assert.deepEqual(rippleOrigin(...submerged),submerged);
  }
});

test('The trail through the canyon and the oasis loop stay clear of rock bases',()=>{
  for(const road of roads) for(let i=1;i<road.length;i++){
    const [ax,ay]=road[i-1],[bx,by]=road[i];
    const steps=Math.ceil(Math.hypot(bx-ax,by-ay)/4);
    for(let n=0;n<=steps;n++) {
      const x=ax+(bx-ax)*n/steps,y=ay+(by-ay)*n/steps;
      assert.ok(canWalk(x,y),`blocked trail near ${Math.round(x)},${Math.round(y)}`);
    }
  }
});

test('The north range closes the entire boundary and the monument forecourt stays open',()=>{
  for(let x=0;x<mapWidth;x+=3) {
    assert.ok(northEdgeAt(x)>410);
    assert.ok(!canWalk(x,northEdgeAt(x)-1),`north wall at ${x}`);
  }
  assert.ok(!canWalk(monument.x,monument.y));
  for(let y=monument.y+1;y<gate.y;y++) assert.ok(canWalk(monument.x,y),`monument approach at ${y}`);
});
