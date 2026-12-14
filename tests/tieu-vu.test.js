import assert from 'node:assert/strict';
import test from 'node:test';
import {cultivationTiers, mortalTier} from '../src/characters/cultivation-tiers.js';
import {findWalkingRoute} from '../src/engine/walking-route.js';
import {traceWalk} from '../src/engine/walk-collision.js';
import {maps} from '../src/maps/index.js';
import {canWalk, center, mapHeight, mapWidth, paving, pool, retreatScenery, spawn, waterAt} from '../src/maps/tieu-vu/layout.js';
import {safeMaps} from '../src/net/pvp-rules.js';

test('Linh Trì is registered as a peaceful map', () => {
  assert.equal(maps.get('tieu-vu')?.name, 'Linh Trì');
  assert.ok(safeMaps.has('tieu-vu'));
});

test('Linh Trì and Tông Môn no longer download the old brazier animation', () => {
  for(const id of ['tieu-vu','tong-mon']) {
    const assets=Object.values(maps.get(id).assets);
    assert.ok(!assets.some(url=>url.includes('tran-uyen-brazier.png')));
  }
});

test('Phàm Nhân mở Linh Trì sau khi hoàn tất bài luyện Nhập Môn Đan', () => {
  const {canEnter} = maps.get('tieu-vu');
  const cultivation = {initiation:{learned:true}};
  assert.equal(canEnter({tier:mortalTier}), false);
  assert.equal(canEnter({tier:mortalTier, cultivation}), false);
  const journeys={'chuong-1':{flags:['lesson-channel-root','lesson-map-yard','lesson-wear-forged','lesson-armor-defense']}};
  const trained={initiation:{learned:true,alchemy:{lastHarvest:60_001,introBrewed:true}}};
  assert.equal(canEnter({tier:mortalTier, cultivation:trained, journeys}), true);
  assert.equal(canEnter({tier:cultivationTiers[0]}), false);
  assert.equal(canEnter({tier:cultivationTiers.at(-1), cultivation}), true);
});

test('Walkable water is surrounded by continuous dry pavement', () => {
  for (let i = 0; i < 16; i++) {
    const angle = i * Math.PI / 8;
    const sample = (rx, ry) => [center.x + rx * Math.cos(angle), center.y + ry * Math.sin(angle)];
    const water = sample(pool.rx * .94, pool.ry * .94);
    const stone = sample((pool.rx + paving.rx) / 2, (pool.ry + paving.ry) / 2);
    const beyond = sample(paving.rx * 1.06, paving.ry * 1.06);
    assert.ok(waterAt(...water) && canWalk(...water));
    assert.ok(!waterAt(...stone) && canWalk(...stone));
    assert.ok(!waterAt(...beyond) && canWalk(...beyond));
  }
  for (const [x, y] of [[24,24], [24,mapHeight-24], [mapWidth-24,24], [mapWidth-24,mapHeight-24]]) {
    assert.ok(!waterAt(x, y) && canWalk(x, y));
  }
});

test('The southern dry spawn connects directly to the inner pool in any direction', async () => {
  const world = {mapWidth, mapHeight, canWalk};
  const [x, y] = spawn;
  const origin = {x, y};
  assert.ok(y > center.y);
  assert.ok(canWalk(x, y));
  assert.equal(waterAt(x, y), false);
  for (const [dx, dy] of [[-.5,-.5], [-.5,.5], [.5,-.5], [.5,.5]]) {
    const destination = {x:center.x + pool.rx * dx, y:center.y + pool.ry * dy};
    assert.ok(waterAt(destination.x, destination.y));
    const route = await findWalkingRoute(world, origin, destination);
    assert.deepEqual(route, [destination]);
  }
});

test('Solid scenery blocks the ground at its base, leaving room under branches and around the lamp', () => {
  for (const [x,y] of retreatScenery) assert.equal(canWalk(x,y),false,`scenery base at ${x},${y}`);
  assert.ok(canWalk(390,259));
  assert.ok(canWalk(427,663));
  assert.ok(canWalk(459,682));
});

test('A dash stops at a lamp and click-to-move finds a route around it', async () => {
  const from={x:853,y:721}, to={x:853,y:641};
  const dash=traceWalk(canWalk,from.x,from.y,0,to.y-from.y);
  assert.equal(dash.blocked,true);
  assert.ok(dash.y>681 && canWalk(dash.x,dash.y));

  const route=await findWalkingRoute({mapWidth,mapHeight,canWalk},from,to);
  assert.ok(route.length>1);
  assert.deepEqual(route.at(-1),to);
  let position=from;
  for (const waypoint of route) {
    assert.equal(traceWalk(canWalk,position.x,position.y,waypoint.x-position.x,waypoint.y-position.y).blocked,false);
    position=waypoint;
  }
});
