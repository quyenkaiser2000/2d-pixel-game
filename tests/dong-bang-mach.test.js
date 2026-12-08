import assert from 'node:assert/strict';
import test from 'node:test';
import {findWalkingRoute} from '../src/engine/walking-route.js';
import {maps} from '../src/maps/index.js';
import {safeMaps} from '../src/net/pvp-rules.js';
import {createExploration} from '../src/maps/dong-bang-mach/fog.js';
import {canWalk, floorAt, gardenBridges, iceVeinMapId, mapWidth, mapHeight, obstacles, pillars, rooms, spawn} from '../src/maps/dong-bang-mach/layout.js';

test('Cửa Động nối Hồ Lõi qua mỗi nhánh, còn vực giữa ngã rẽ và Bãi Nghỉ chặn đường thẳng',async()=>{
  assert.equal(maps.get(iceVeinMapId)?.name,'Động Băng Mạch');
  assert.ok(safeMaps.has(iceVeinMapId));
  const [x,y]=spawn;
  const start={x,y};
  const lake={x:rooms.lake.x,y:rooms.lake.y};
  for(const [branch,withinBranch] of [
    ['garden',x=>x<1050],
    ['mine',x=>x>630]
  ]) {
    const world={mapWidth,mapHeight,canWalk:(x,y)=>withinBranch(x) && canWalk(x,y)};
    const route=await findWalkingRoute(world,start,lake);
    assert.ok(route?.some(p=>Math.abs(p.x-rooms[branch].x)<135),`Đi được qua nhánh ${branch}`);
    assert.deepEqual(route.at(-1),lake);
  }
  const middle={mapWidth,mapHeight,canWalk:(x,y)=>Math.abs(x-840)<140 && canWalk(x,y)};
  assert.equal(await findWalkingRoute(middle,start,lake),null);
  assert.ok(await findWalkingRoute({mapWidth,mapHeight,canWalk},lake,rooms.vault));
});

test('Bốn trụ chặn tại chân đế và còn khoảng đi vòng',()=>{
  assert.equal(pillars.length,4);
  for(const {x,y} of pillars) {
    assert.equal(canWalk(x,y),false);
    assert.equal(canWalk(x-40,y),true);
    assert.equal(canWalk(x+40,y),true);
    assert.equal(canWalk(x,y+26),true);
  }
});

test('Chân đá, tinh thể và cảnh trí đều nằm trên nền hang',()=>{
  for(const {x,y,rx,ry,sprite} of obstacles) {
    assert.ok(floorAt(x,y),`${sprite} · ${x},${y}`);
    for(let index=0;index<12;index++) {
      const angle=index*Math.PI/6;
      assert.ok(floorAt(x+rx*Math.cos(angle),y+ry*Math.sin(angle)),`${sprite} · ${x},${y}`);
    }
    assert.equal(canWalk(x,y),false);
  }
});

test('Hai cầu đá nối hai bờ còn nước giữa cầu vẫn chặn nhân vật',()=>{
  for (const {x,y,w} of gardenBridges) {
    for (let dx=-w/2; dx<=w/2; dx+=2) assert.ok(canWalk(x+dx,y),`Mặt cầu · ${x+dx},${y}`);
  }
  assert.equal(canWalk(238,778),false);
});

test('Sương mở quanh người chơi, dừng ở bờ vực và giữ vùng đã khám phá',()=>{
  const exploration=createExploration(x=>x<448 || x>472);
  exploration.reveal(416,408);
  assert.ok(exploration.isExplored(380,406));
  assert.equal(exploration.isExplored(488,408),false);
  assert.equal(exploration.isExplored(307,201),false);
  const firstRevision=exploration.revision;
  exploration.reveal(416,408);
  assert.equal(exploration.revision,firstRevision);
  exploration.reveal(513,410);
  assert.ok(exploration.isExplored(488,408));
  assert.ok(exploration.isExplored(380,406));
  assert.ok(exploration.revision>firstRevision);
});
