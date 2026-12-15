import assert from 'node:assert/strict';
import {test} from 'node:test';
import {traceWalk} from '../src/engine/walk-collision.js';
import {bridgeOffset} from '../src/maps/tong-mon/bridges.js';
import {swordPlaza,swordPondAt,swordStairFlights} from '../src/maps/tong-mon/island-layout.js';
import {createLand,guides,trainingLocations} from '../src/maps/tong-mon/layout.js';
import {createSectWalkability} from '../src/maps/tong-mon/map.js';
import {swordFixtures,swordGroveObstacles,swordStele} from '../src/maps/tong-mon/van-kiem-garden.js';

const land=createLand();
const canWalk=createSectWalkability(land);

function checkLane(x,y,endX,endY) {
  const hit=traceWalk(canWalk,x,y,endX-x,endY-y,1);
  assert.equal(hit.blocked,false,`Vấn Kiếm lane blocked at ${hit.x}, ${hit.y}`);
}

test('Vấn Kiếm connects the two bridges, hall steps and western terrace through the practice court',()=>{
  const {x,openings}=swordPlaza;
  const y=openings.west.y+openings.west.h/2;
  const east=land.crossings.find(b=>b.id==='west');
  const south=land.crossings.find(b=>b.id==='west-loop');
  for(const bridge of [east,south]) {
    for(const side of [-8,0,8]) for(const station of bridge.stations) {
      const p=bridgeOffset(station,side);
      assert.ok(canWalk(...p),`${bridge.id} blocked at ${p}`);
    }
  }
  for(const side of [-16,0,16]) checkLane(x+side,swordStairFlights[0].top,x+side,south.along(0).y);
  for(const side of [-12,0,12]) checkLane(swordStele.x,y+side,east.along(0).x,y+side);
});

test('The trainer, smith and all three dummies have open approaches from the floor seal',()=>{
  const {x,y}=swordPlaza;
  for(const id of ['smith','trainer']) {
    const npc=guides.find(guide=>guide.id===id);
    checkLane(x,y,npc.x,npc.y);
  }
  for(const [u,v] of trainingLocations) {
    checkLane(x,y,u,v+24);
    checkLane(u-15,v+24,u+15,v+24);
  }
});

test('Vấn Kiếm lamps, banners, stele, rocks and trees have solid bases entirely on dry land',()=>{
  for(const object of [...swordFixtures,swordStele,...swordGroveObstacles]) {
    const {x,y,type,footprint:{rx,ry}}=object;
    const label=`${type} at ${x}, ${y}`;
    assert.equal(canWalk(x,y),false,label);
    for(let i=0;i<16;i++) {
      const u=x+Math.cos(i*Math.PI/8)*rx,v=y+Math.sin(i*Math.PI/8)*ry;
      assert.ok(land.marginAt(u,v)>=3 && !swordPondAt(u,v),label);
    }
  }
});
