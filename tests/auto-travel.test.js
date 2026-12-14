import assert from 'node:assert/strict';
import test from 'node:test';
import {createAutoRun, findWalkingRoute} from '../src/engine/walking-route.js';
import {createBackgroundClock} from '../src/engine/background-clock.js';
import {traceWalk} from '../src/engine/walk-collision.js';

// Two rooms joined by a doorway, a large rock, and a pond walled off from both.
const mapWidth=800, mapHeight=400;
const wall=(x,y)=>x>=390 && x<=410 && !(y>=180 && y<=220);
const rock=(x,y)=>x>=180 && x<=320 && y>=240 && y<=390;
const pond=(x,y)=>Math.hypot(x-650,y-80)<40;
const moat=(x,y)=>!pond(x,y) && Math.hypot(x-650,y-80)<70;
const canWalk=(x,y)=>x>=10 && y>=10 && x<=790 && y<=390 && !wall(x,y) && !rock(x,y) && !moat(x,y);
const world={mapWidth,mapHeight,canWalk};

function assertWalkable(route,start) {
  let from=start;
  for (const to of route) {
    assert.equal(traceWalk(canWalk,from.x,from.y,to.x-from.x,to.y-from.y,1).blocked,false);
    from=to;
  }
}

test('Tìm đường qua cửa giữa hai phòng, mỗi đoạn đều đi thẳng được',async()=>{
  // The straight line runs into the rock and the wall: the route has to climb to the doorway.
  const start={x:100,y:340}, goal={x:700,y:340};
  const route=await findWalkingRoute(world,start,goal);
  assert.deepEqual(route.at(-1),goal);
  assert.equal(route.nearest,undefined);
  assert.ok(route.length>1,'Phải đi vòng qua cửa');
  assertWalkable(route,start);
});

test('Điểm bị chặn hoặc không nối tới: mặc định không có đường, nearest đi tới chỗ gần nhất',async()=>{
  const start={x:100,y:60};
  // Deep inside the rock (far from any ground), and inside the walled-off pond.
  for (const blocked of [{x:250,y:330},{x:650,y:80}]) {
    assert.equal(await findWalkingRoute(world,start,blocked),null);
    const route=await findWalkingRoute(world,start,blocked,undefined,{nearest:true});
    assert.ok(route?.nearest,`Có đường tới chỗ gần ${blocked.x},${blocked.y}`);
    const end=route.at(-1);
    assert.ok(canWalk(end.x,end.y));
    assert.ok(Math.hypot(end.x-blocked.x,end.y-blocked.y)<Math.hypot(start.x-blocked.x,start.y-blocked.y));
    assertWalkable(route,start);
  }
  // The pond is walkable but walled off: stop on the shore outside the moat.
  const shore=(await findWalkingRoute(world,start,{x:650,y:80},undefined,{nearest:true})).at(-1);
  assert.ok(Math.hypot(shore.x-650,shore.y-80)>=70);
});

test('Tự chạy ghi nhận đường tới điểm gần nhất và vẫn từ chối khi cần tới tận nơi',async()=>{
  const run=createAutoRun(world), hero={x:100,y:60,hp:10};
  assert.equal(await run.goTo(hero,400,60,{nearest:true}),true);
  assert.equal(run.nearest,true);
  assert.ok(hero.destination);
  assert.equal(await run.goTo(hero,700,340,{nearest:true}),true);
  assert.equal(run.nearest,false);
  // Arrival-based guidance keeps failing when the closest place is not close enough.
  assert.equal(await run.goTo(hero,650,80,{nearest:true,arrivalRadius:20}),false);
});

test('Đồng hồ nền gọi đều khi chạy và dừng khi tắt',async()=>{
  let beats=0;
  const clock=createBackgroundClock(()=>beats++,10);
  clock.start();
  await new Promise(resolve=>setTimeout(resolve,80));
  clock.stop();
  const stopped=beats;
  assert.ok(stopped>=3,`Có ${stopped} nhịp`);
  await new Promise(resolve=>setTimeout(resolve,50));
  assert.equal(beats,stopped);
});
