import assert from 'node:assert/strict';
import {test} from 'node:test';
import {traceWalk} from '../src/engine/walk-collision.js';
import {bridgeOffset} from '../src/maps/tong-mon/bridges.js';
import {stairHalfWidthAt,swordExitStair,swordPlaza,swordPondAt,swordStairFlights} from '../src/maps/tong-mon/island-layout.js';
import {createLand,guides,stairAt,stairTreadAt,trainingLocations} from '../src/maps/tong-mon/layout.js';
import {createSectWalkability} from '../src/maps/tong-mon/map.js';
import {understory} from '../src/maps/tong-mon/forest-layout.js';
import {groveCover} from '../src/maps/tong-mon/grove-tree-art.js';
import {swordFixtures,swordGroveObstacles,swordStele} from '../src/maps/tong-mon/van-kiem-garden.js';

const land=createLand();
const canWalk=createSectWalkability(land);

test('Cliff pines fade along the leaning trunk and leave the open space below it clear',()=>{
  const pine={x:411,y:676,w:240,h:158,crownPads:[{x:-80,y:104,rx:24,ry:8}],
    trunk:[{x:0,y:0,r:9},{x:-36,y:53,r:5},{x:-60,y:86,r:3}]};
  assert.equal(groveCover(pine,{x:375,y:631}),1);
  assert.equal(groveCover(pine,{x:411,y:631}),0);
  assert.equal(groveCover(pine,{x:331,y:594}),1);
  assert.equal(groveCover(pine,{x:331,y:658}),0);
  assert.equal(groveCover(pine,{x:411,y:677}),0);
});

test('Generic shrubs no longer grow into the planted sword groves',()=>{
  const swordOnly={...land,marginAt:(x,y)=>land.biomeAt(x,y)===2?land.marginAt(x,y):-1};
  assert.deepEqual(understory(swordOnly,[]),[]);
});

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

test('Vấn Kiếm south steps widen towards the bridge and stop feet at both cheeks',()=>{
  const {x,top,bottom}=swordExitStair;
  let y=top;
  for(let row=0;row<5;row++) {
    const {end,nose}=stairTreadAt(swordExitStair,y);
    assert.ok(y<nose && nose<end);
    for(;y<end;y++) {
      const half=stairHalfWidthAt(swordExitStair,y);
      for(const s of [-1,1]) {
        const inside=x+s*(half-2);
        assert.equal(stairAt(inside,y),swordExitStair);
        assert.ok(canWalk(inside,y));
        assert.ok(!canWalk(x+s*(half+3),y));
      }
    }
  }
  assert.equal(y,bottom);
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

test('Vấn Kiếm keeps freestanding lamps outside the ring and both side gates',()=>{
  const {platform,openings:{south}}=swordPlaza;
  assert.equal(trainingLocations.length,3);
  assert.equal(swordFixtures.length,2);
  for(const {type,x,y,footprint:{rx,ry}} of swordFixtures) {
    assert.equal(type,'court-lamp');
    assert.ok(y-ry>platform.y+platform.h);
    assert.ok(x+rx<south.x || x-rx>south.x+south.w);
  }
});

test('Vấn Kiếm lamps, stele, rocks and trees have solid bases entirely on dry land',()=>{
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
