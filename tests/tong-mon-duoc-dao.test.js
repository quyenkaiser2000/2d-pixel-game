import assert from 'node:assert/strict';
import {test} from 'node:test';
import {traceWalk} from '../src/engine/walk-collision.js';
import {findWalkingRoute} from '../src/engine/walking-route.js';
import {sacredPlantings,sacredTreeSigns,understory} from '../src/maps/tong-mon/forest-layout.js';
import {bridgeOffset} from '../src/maps/tong-mon/bridges.js';
import {herbCulverts,herbGardenTiers,herbGardenWaterCovers} from '../src/maps/tong-mon/herb-garden-layout.js';
import {herbHallCheek,herbHallFlights} from '../src/maps/tong-mon/herb-hall-layout.js';
import {herbStepLayers,peakInlays} from '../src/maps/tong-mon/peak-inlays.js';
import {drawHerbValley} from '../src/maps/tong-mon/valley-art.js';
import {herbApproachRows} from '../src/maps/tong-mon/herb-paths.js';
import {herbCascades} from '../src/maps/tong-mon/herb-island-effects.js';
import {herbGroveObstacles} from '../src/maps/tong-mon/herb-island-groves.js';
import {groveCover,shedPetals} from '../src/maps/tong-mon/grove-tree-art.js';
import {herbPond,islandWaterAt} from '../src/maps/tong-mon/island-layout.js';
import {createLand,guides,herbGarden,herbs,mapHeight,mapWidth,peaks,roads,segments} from '../src/maps/tong-mon/layout.js';
import {createSectWalkability} from '../src/maps/tong-mon/map.js';

const land=createLand(),canWalk=createSectWalkability(land);
const world={mapWidth,mapHeight,canWalk};

test('Dược Đảo keeps each flight, its lamps and the foot shadow inside one cached stair layer',()=>{
  const valley=peakInlays.find(layer=>layer.paint===drawHerbValley);
  assert.ok(valley);
  const check=(stair,halfWidth,above,below)=>{
    const matches=herbStepLayers.filter(({bounds:{x,y,w,h}})=>
      x<=stair.x-halfWidth && x+w>=stair.x+halfWidth &&
      y<=stair.top-above && y+h>=stair.bottom+below);
    assert.equal(matches.length,1,`flight starting at y=${stair.top}`);
    assert.ok(peakInlays.indexOf(matches[0])>peakInlays.indexOf(valley));
    assert.ok(matches[0].scale>valley.scale);
  };
  const [upper,lower]=herbHallFlights;
  check(upper,upper.width/2+herbHallCheek,22,4);
  check(lower,(lower.width+herbHallCheek)/2+17,0,8);
  for(const {stair} of herbGardenTiers) check(stair,32+8,8,5);
});

test('Orchard foliage fades only behind the crown or trunk, and respects the particle setting',()=>{
  const plum=herbGroveObstacles.find(o=>o.kind==='medicinalPlum');
  const item={...plum,w:154,h:125,trunk:[{x:0,y:0,r:5},{x:0,y:54,r:3}],crownPads:[{x:-36,y:70,rx:21,ry:12}]};
  const cover=(dx,dy)=>groveCover(item,{x:item.x+dx,y:item.y+dy});
  assert.equal(cover(0,1),0);
  assert.equal(cover(0,-16),1);
  assert.equal(cover(-36,-51),1);
  assert.equal(cover(36,-51),0);
  assert.equal(cover(-36,-95),0);
  let drawn=0;
  const ctx={globalAlpha:.33,fillRect:()=>{drawn++;}};
  shedPetals(ctx,item,1,0);
  assert.equal(drawn,0);
  shedPetals(ctx,item,1,100);
  assert.ok(drawn>0);
  assert.equal(ctx.globalAlpha,.33);
});

test('Wild understory does not grow on top of planted orchard trees',()=>{
  const orchardOnly={...land,marginAt:(x,y)=>land.biomeAt(x,y)===3?land.marginAt(x,y):-1};
  assert.deepEqual(understory(orchardOnly,[]),[]);
});
const tree=sacredPlantings.find(o=>o.id==='van-diep');

test('The two paved approaches meet their actual decks and stay on the bank',()=>{
  const entries=roads.filter(road=>road.approach);
  assert.equal(entries.length,2);
  for(const road of entries) {
    const rows=herbApproachRows(land,road);
    const bridge=land.crossings.find(b=>b.id===road.approach);
    const start=bridge.entries[0]==='herb';
    const bank=bridge.along(start?bridge.start:bridge.end);
    for(const side of [-1,1]) {
      assert.deepEqual(rows[0](side),bridgeOffset(bank,(start?-1:1)*side*bridge.width/2));
      for(const row of rows.slice(1)) assert.ok(land.marginAt(...row(side))>0);
    }
    for(let i=1;i<rows.length;i++) {
      const [x,y]=rows[i-1](0),[u,v]=rows[i](0);
      assert.ok(!traceWalk(canWalk,x,y,u-x,v-y,1).blocked);
    }
  }
});

test('Both terrace paths cross the irrigation channels over four clear stone covers',()=>{
  assert.equal(herbCulverts.length,4);
  for(const cover of herbCulverts) {
    const {x,y,w,h}=cover;
    assert.ok(herbGardenWaterCovers.includes(cover));
    const outside=x<herbGarden.axis?496:922;
    for(const dy of [-5,0,5]) {
      const v=y+h/2+dy;
      assert.ok(canWalk(outside,v));
      assert.ok(!traceWalk(canWalk,outside,v,herbGarden.axis-outside,0,1).blocked);
      assert.ok(!traceWalk(canWalk,x+w,v,-w,0,1).blocked);
    }
  }
});

test('Both herb aisles connect the stairs to both outer paths in either direction',async()=>{
  const {axis,x,w}=herbGarden;
  for(const row of herbs.slice(1)) {
    for(let y=row.y-50;y<=row.y-34;y++) {
      assert.ok(!traceWalk(canWalk,x,y,w,0,1).blocked,`Closed aisle at ${y}`);
    }
    for(const side of [-1,1]) {
      const inside={x:axis+side*49,y:row.y-43};
      for(const outside of [{x:axis,y:row.y-30},{x:axis+side*(w/2-5),y:row.y-30}]) {
        for(const [a,b] of [[inside,outside],[outside,inside]]) {
          const route=await findWalkingRoute(world,a,b);
          assert.deepEqual(route?.at(-1),b);
        }
      }
    }
  }
});

test('Dược Đảo keeps both footpaths and both bridge approaches open across a full walking lane',()=>{
  for(const {points} of roads.filter(r=>r.surface==='herb')) {
    for(const {ax,ay,dx,dy,length} of segments(points)) {
      for(const offset of [-12,-6,0,6,12]) {
        const x=ax-dy*offset/length,y=ay+dx*offset/length;
        const hit=traceWalk(canWalk,x,y,dx,dy,1);
        assert.ok(canWalk(x,y) && !hit.blocked,`Blocked near ${hit.x}, ${hit.y}`);
      }
    }
  }
});

test('Auto-run reaches the herbalist and every harvest from either bridge',async()=>{
  const guide=guides.find(o=>o.id==='herbalist');
  for(const id of ['west-loop','southwest']) {
    const bridge=land.crossings.find(b=>b.id===id);
    const start=bridge.along(bridge.length/2);
    for(const {x,y} of [guide,...herbs]) {
      const route=await findWalkingRoute(world,start,{x,y});
      assert.deepEqual(route?.at(-1),{x,y},`${id} to ${x},${y}`);
    }
  }
});

test('Each spring spills over the actual southern cliff edge along its full width',()=>{
  const falls=herbCascades(land);
  assert.equal(falls.length,3);
  for(const {edge,mouth,width} of falls) {
    assert.equal(edge.length,width+1);
    for(const [i,[x,y]] of edge.entries()) {
      assert.ok(land.marginAt(x,y-1)>=-1e-6 && land.marginAt(x,y+1)<0);
      assert.ok(mouth[i][0]===x && mouth[i][1]>y);
    }
  }
});

test('Vạn Diệp stands on solid ground southeast of the central terraces, opposite the pond',()=>{
  const peak=peaks.find(o=>o.id==='linh-duoc');
  assert.ok(Math.abs(herbGarden.axis-peak.x)<10);
  assert.ok(herbPond.x+herbPond.rx<herbGarden.x);
  assert.ok(tree.x-tree.planter.rx>herbGarden.x+herbGarden.w && tree.y>herbGarden.y+herbGarden.h/2);
  const sign=sacredTreeSigns.find(o=>o.text===tree.name);
  assert.ok(canWalk(sign.x,sign.y));
  for(const object of [tree,...herbGroveObstacles]) {
    const {x,y}=object;
    const {rx,ry,dy=0}=object.planter??object.footprint;
    assert.ok(!canWalk(x,y+dy),`Missing collision at ${x}, ${y}`);
    for(let i=0;i<24;i++) {
      const u=x+rx*Math.cos(i*Math.PI/12),v=y+dy+ry*Math.sin(i*Math.PI/12);
      assert.ok(land.marginAt(u,v)>3 && !islandWaterAt(u,v,4),`Unsupported base at ${x}, ${y}`);
    }
  }
});
