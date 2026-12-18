import assert from 'node:assert/strict';
import test from 'node:test';
import {createAutoRun} from '../src/engine/walking-route.js';
import {createSwordsman} from '../src/characters/swordsman.js';
import {traceWalk} from '../src/engine/walk-collision.js';
import {catchUpHiddenWalk, hiddenCatchUpLimitMs} from '../src/engine/hidden-catch-up.js';

// Two rooms joined by a doorway and a rock in the way: the route turns several corners.
const wall=(x,y)=>x>=390 && x<=410 && !(y>=180 && y<=220);
const rock=(x,y)=>x>=180 && x<=320 && y>=240 && y<=390;
const canWalk=(x,y)=>x>=10 && y>=10 && x<=790 && y<=390 && !wall(x,y) && !rock(x,y);
const world={mapWidth:800,mapHeight:400,canWalk};
// scripts/presence.mjs: the most one packet may move after a pause.
const moveBurst=260;

async function walker() {
  const run=createAutoRun(world);
  const {hero,move}=createSwordsman([100,340],canWalk,()=>false,{axes:()=>({x:0,y:0})},undefined,undefined,undefined,run);
  assert.equal(await run.goTo(hero,700,340),true);
  // Same sub-steps as the combat update in a frame.
  const advance=dt=>{
    const steps=Math.max(1,Math.ceil(dt/.017));
    for (let i=0;i<steps;i++) move(dt/steps);
  };
  return {hero,advance};
}

test('Tab nền bị gọi trễ vài giây: báo một vị trí ở cuối thì đường thẳng cắt qua vách',async()=>{
  const {hero,advance}=await walker();
  let previous={x:hero.x,y:hero.y}, crossed=false;
  // The old catch-up: walk the whole late gap, then send one packet.
  while (hero.destination) {
    for (let t=0;t<3000 && hero.destination;t+=50) advance(.05);
    crossed||=traceWalk(canWalk,previous.x,previous.y,hero.x-previous.x,hero.y-previous.y,1).blocked;
    previous={x:hero.x,y:hero.y};
  }
  assert.ok(crossed,'Máy chủ kiểm tra đường thẳng giữa hai gói và chặn nhân vật ở vách');
});

test('Tab nền bị gọi trễ: mỗi lượt chỉ đi trong giới hạn máy chủ, gói nào cũng đi thẳng được, vẫn tới nơi',async()=>{
  const {hero,advance}=await walker();
  let previous={x:hero.x,y:hero.y}, now=0, ticks=0;
  while (hero.destination && ticks<200) {
    const from=now;
    now+=3000;
    ticks++;
    const start={x:hero.x,y:hero.y};
    const reports=[];
    const walked=catchUpHiddenWalk({from,to:now,walking:()=>Boolean(hero.destination),advance,
      report:at=>reports.push({at,x:hero.x,y:hero.y})});
    assert.ok(walked<=hiddenCatchUpLimitMs);
    assert.ok(Math.hypot(hero.x-start.x,hero.y-start.y)<moveBurst,'Không vượt quãng máy chủ cho đi một lần');
    assert.ok(reports.length,'Có báo vị trí');
    assert.deepEqual(reports.at(-1),{at:reports.at(-1).at,x:hero.x,y:hero.y},'Gói cuối là chỗ đang đứng');
    for (const report of reports) {
      assert.equal(traceWalk(canWalk,previous.x,previous.y,report.x-previous.x,report.y-previous.y,1).blocked,false);
      previous=report;
    }
  }
  assert.equal(hero.destination,undefined);
  assert.deepEqual({x:hero.x,y:hero.y},{x:700,y:340});
});

test('Tab nền gọi đều 100 ms: đi đủ thời gian, không bỏ bước',()=>{
  let walked=0;
  const reports=[];
  const result=catchUpHiddenWalk({from:1000,to:1100,walking:()=>true,advance:dt=>{walked+=dt;},report:at=>reports.push(at)});
  assert.equal(result,100);
  assert.ok(Math.abs(walked-.1)<1e-9);
  assert.deepEqual(reports,[1100]);
});
