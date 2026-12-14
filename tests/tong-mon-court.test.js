import assert from 'node:assert/strict';
import {test} from 'node:test';
import {findWalkingRoute} from '../src/engine/walking-route.js';
import {retreatEntrance} from '../src/maps/cultivation-retreat.js';
import {createLand,guides,mapHeight,mapWidth,stairPitch,stairTreadAt,spiritStone} from '../src/maps/tong-mon/layout.js';
import {createSectWalkability} from '../src/maps/tong-mon/map.js';
import {arenaTargets,citadelCourtLanterns,courtAxis,courtLamps,courtBanners,courtSigns,courtStairs,
  inRitualWater,pondRimWidth,ring,ritualPondOutline,ritualPonds} from '../src/maps/tong-mon/plaza-layout.js';

const land=createLand(),canWalk=createSectWalkability(land);
const world={mapWidth,mapHeight,canWalk};

test('The full gate-to-hall approach is clear, including both flanks of the ritual stone',()=>{
  for(const offset of [-32,0,32]) {
    for(let y=434;y<=1357;y++) assert.ok(canWalk(courtAxis+offset,y),`offset ${offset} at ${y}`);
  }
  for(const stair of courtStairs) {
    const {x,top,bottom}=stair,pitch=stairPitch(stair);
    for(let y=top;y<bottom;y++) {
      assert.ok(canWalk(x,y),`stair at ${x},${y}`);
      for(const sub of [0,.5,.999]) {
        const step=stairTreadAt(stair,y+sub);
        assert.ok(step.top<=y+sub && step.end>y+sub);
        const row=Math.round((step.top-top)/pitch);
        assert.equal(step.top,top+Math.round(row*pitch));
        assert.equal(step.end,top+Math.round((row+1)*pitch));
        assert.ok(step.top<step.nose && step.nose<step.end);
      }
    }
  }
});

test('Parapets meet the terrace corners without sealing the bridge mouths',()=>{
  for(const x of [1172,1186,1197,2201,2211,2227]) {
    assert.equal(canWalk(x,803),false);
    assert.equal(canWalk(x,1128),false);
  }
  for(const [x,y] of [[1175,913],[2226,963],[2197,594],[1300,1260],[2102,1163],[2070,1310]]) {
    assert.ok(canWalk(x,y),`crossing at ${x},${y}`);
  }
});

test('Court fixtures have real bases, with space to walk past them',()=>{
  for(const {x,y} of [...courtLamps,...courtBanners,...courtSigns,...citadelCourtLanterns,
    ...arenaTargets.map(([x,y])=>({x,y}))]) {
    assert.equal(canWalk(x,y),false,`footing at ${x},${y}`);
    assert.ok(canWalk(x,y+9) || canWalk(x,y-9),`approach at ${x},${y}`);
  }
  for(const pond of ritualPonds) {
    for(const [x,y] of ritualPondOutline(pond,pondRimWidth+.1)) assert.ok(inRitualWater(x,y));
    for(const [x,y] of ritualPondOutline(pond,pondRimWidth-.1)) assert.ok(!inRitualWater(x,y));
  }
});

test('Auto-run reaches all six central bridge mouths, both guides, the arena, the stone and Linh Trì',async()=>{
  const mouths=land.crossings.flatMap(({id,points})=>[points[0],points.at(-1)]
    .filter(([x,y])=>x>=1170 && x<=2230 && y<=1357).map(([x,y])=>({id,x,y})));
  assert.equal(mouths.length,6);
  const start={x:courtAxis,y:1230};
  for(const {id,x,y} of [...mouths,ring,spiritStone,retreatEntrance,
    ...guides.filter(guide=>['elder','instructor'].includes(guide.id))]) {
    const route=await findWalkingRoute(world,start,{x,y});
    assert.deepEqual(route?.at(-1),{x,y},id??'arena');
  }
});
