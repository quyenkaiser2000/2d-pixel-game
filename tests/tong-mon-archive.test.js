import assert from 'node:assert/strict';
import {test} from 'node:test';
import {findWalkingRoute} from '../src/engine/walking-route.js';
import {traceWalk} from '../src/engine/walk-collision.js';
import {bridgeOffset} from '../src/maps/tong-mon/bridges.js';
import {groveCover} from '../src/maps/tong-mon/grove-tree-art.js';
import {islandMarkers,islandWaterAt,libraryExit,libraryGardenSteps,libraryPondWaterline,libraryRails,libraryStairFlights,
  libraryPond,libraryPondLamps,onIslandCourt,onSwordBed,pointInOutline,slideAlongLibraryStair,stairHalfWidthAt} from '../src/maps/tong-mon/island-layout.js';
import {archiveCircuitSections,archiveBridgeSections} from '../src/maps/tong-mon/tang-van-trail.js';
import {createLand,guides,mapHeight,mapWidth,stairAt} from '../src/maps/tong-mon/layout.js';
import {createSectWalkability} from '../src/maps/tong-mon/map.js';
import {drawRangeSurface} from '../src/maps/tong-mon/range-art.js';
import {archiveGarden,archiveGroves,archiveStones} from '../src/maps/tong-mon/tang-van-groves.js';

const land=createLand(),walk=createSectWalkability(land);
const {x,y}=guides.find(npc=>npc.id==='librarian');
const librarian={x,y};

test('Bank lamps clear the coping and the paved paths are open in both directions',()=>{
  for(const [x,y] of libraryPondLamps) assert.ok(!pointInOutline(x,y,libraryPond.outline,21));
  const bridge=land.crossings.find(b=>b.id==='east-loop');
  for(const sections of [archiveCircuitSections(),archiveBridgeSections(bridge)]) {
    for(const offset of [-.6,0,.6]) for(let i=1;i<sections.length;i++) {
      const [x,y]=sections[i-1](offset),[u,v]=sections[i](offset);
      assert.ok(!traceWalk(walk,x,y,u-x,v-y,1).blocked,`forward from ${x},${y}`);
      assert.ok(!traceWalk(walk,u,v,x-u,y-v,1).blocked,`back from ${u},${v}`);
    }
  }
});

test('The librarian is reachable from both islands, both annexes and behind the hall',async()=>{
  const world={mapWidth,mapHeight,canWalk:walk};
  const entrances=[{x:3176,y:450},{x:3640,y:622},{x:3500,y:398},{x:3500,y:484},
    {x:3239,y:758},{x:libraryExit.x,y:libraryExit.bottom+20}];
  for(const id of ['moon-link','east-loop']) {
    const bridge=land.crossings.find(b=>b.id===id);
    for(const station of bridge.stations) {
      for(const offset of [-5,0,5]) assert.ok(walk(...bridgeOffset(station,offset)),id);
    }
    const [x,y]=bridge.points[bridge.entries[0]==='library'?1:0];
    entrances.push({x,y});
  }
  for(const point of entrances) {
    for(const [start,end] of [[point,librarian],[librarian,point]]) {
      const route=await findWalkingRoute(world,start,end);
      assert.deepEqual(route?.at(-1),end);
    }
  }
});

test('The stair treads and both landings are open between solid stone cheeks and railings',()=>{
  for(const flight of [...libraryStairFlights,libraryExit,libraryGardenSteps]) {
    for(let y=flight.top;y<flight.bottom;y++) {
      const half=stairHalfWidthAt(flight,y);
      assert.equal(stairAt(flight.x,y),flight);
      for(const side of [-1,1]) {
        assert.ok(walk(flight.x+side*(half-4),y));
        assert.ok(!walk(flight.x+side*(half+3),y));
      }
    }
  }
  for(const [from,to] of [[libraryStairFlights[0].top,y],[libraryExit.top-10,libraryExit.bottom+24]]) {
    const axis=from===libraryStairFlights[0].top?libraryStairFlights[0].x:libraryExit.x;
    for(let v=from;v<=to;v++) assert.ok(walk(axis,v));
  }
  for(const rail of libraryRails) for(let i=1;i<rail.length;i++) {
    const [x,y]=rail[i-1],[u,v]=rail[i];
    for(let j=0;j<=10;j++) assert.ok(!walk(x+(u-x)*j/10,y+(v-y)*j/10));
  }
});

test('Holding uphill follows both tapering stair edges without crossing a cheek or speeding up',()=>{
  const [upper,lower]=libraryStairFlights;
  for(const flight of [lower,libraryGardenSteps,libraryExit]) for(const side of [-1,1]) {
    for(const speed of [.75,2,4.5]) {
      let y=flight.bottom,x=flight.x+side*(flight.width/2-.3);
      const top=flight===lower?upper.top:flight.top;
      assert.ok(walk(x,y));
      assert.equal(slideAlongLibraryStair(x+side*10,y,0,-speed),undefined);
      while(y-top>=speed) {
        const step=walk(x,y-speed)?[x,y-speed]:slideAlongLibraryStair(x,y,0,-speed);
        assert.ok(step,`stuck at ${x},${y}`);
        const dx=step[0]-x,dy=step[1]-y;
        assert.ok(dy<0 && Math.hypot(dx,dy)<=speed+1e-6);
        assert.ok(!traceWalk(walk,x,y,dx,dy,1).blocked);
        [x,y]=step;
      }
    }
  }
});

test('No walkable pocket is isolated between the ink pond, lamps, galleries and parapets',()=>{
  // Check pixel-size openings too. Auto-run alone samples a coarser grid.
  const left=2995,top=395,w=733,h=420,open=new Uint8Array(w*h);
  for(let row=0;row<h;row++) for(let col=0;col<w;col++) open[row*w+col]=walk(left+col,top+row);
  const queue=[(y-top)*w+x-left];
  open[queue[0]]=0;
  function visit(i) {
    if(!open[i]) return;
    open[i]=0;
    queue.push(i);
  }
  for(let j=0;j<queue.length;j++) {
    const i=queue[j];
    visit(i-w);visit(i+w);
    if(i%w>0) visit(i-1);
    if(i%w<w-1) visit(i+1);
  }
  const i=open.indexOf(1);
  assert.equal(i,-1,`isolated at ${left+i%w},${top+Math.floor(i/w)}`);
  for(const [x,y] of libraryPondWaterline) assert.ok(!walk(x,y));
  for(const {theme,x,y} of islandMarkers) {
    if(theme==='library') assert.ok(!walk(x,y) && !islandWaterAt(x,y));
  }
});

test('Archive roots stay on solid turf and the cached foliage yields to the hero',t=>{
  const original=globalThis.document;
  t.after(()=>{
    if(original===undefined) delete globalThis.document;
    else globalThis.document=original;
  });
  const brush={setTransform(){},beginPath(){},lineTo(){},closePath(){},fill(){},ellipse(){},fillRect(){}};
  globalThis.document={createElement:()=>({getContext:()=>brush})};
  const trees=archiveGarden(),again=archiveGarden();
  for(const {x,y,footprint:{rx,ry}} of archiveStones) {
    assert.ok(!walk(x,y) && !land.onRoad(x,y,rx) && !islandWaterAt(x,y,ry));
  }
  assert.equal(trees.length,archiveGroves.length);
  for(const [index,tree] of trees.entries()) {
    const {x,y,w,h,anchor,footprint:{rx,ry}}=tree;
    assert.equal(tree.image,again[index].image);
    assert.ok(!walk(x,y),`walkable trunk at ${x},${y}`);
    for(let j=0;j<16;j++) {
      const a=j*Math.PI/8,u=x+rx*Math.cos(a),v=y+ry*Math.sin(a);
      assert.ok(land.marginAt(u,v)>5 && !land.nearBridge(u,v) && !land.onRoad(u,v,2));
      assert.ok(!onIslandCourt(u,v) && !onSwordBed(u,v) && !islandWaterAt(u,v,2));
    }
    assert.equal(groveCover(tree,{x,y:y+1}),0);
    assert.equal(groveCover(tree,{x,y:y-3}),1);
    for(const pad of tree.crownPads) {
      assert.ok(Math.abs(pad.x)+pad.rx<w/2 && pad.y+pad.ry<h-anchor);
      assert.ok(groveCover(tree,{x:x+pad.x,y:y-pad.y+6})>.9);
    }
  }
});

test('Tàng Vân slate, hanging flowers and ground render continuously across terrain tile boundaries',()=>{
  function render(left,top,w,h) {
    const data=new Uint8ClampedArray(w*h*4);
    drawRangeSurface({createImageData:()=>({data}),putImageData(){}},land,left,top,w,h);
    return data;
  }
  const full=render(3008,704,128,128);
  for(const dx of [0,64]) for(const dy of [0,64]) {
    const part=render(3008+dx,704+dy,64,64);
    for(let row=0;row<64;row++) {
      const start=4*((row+dy)*128+dx);
      assert.deepEqual(full.subarray(start,start+256),part.subarray(row*256,(row+1)*256));
    }
  }
});
