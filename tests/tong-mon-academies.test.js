import assert from 'node:assert/strict';
import {test} from 'node:test';
import {
  islandCompoundSolidAt,islandCompounds,islandMarkers,islandStructures,islandWaterAt,libraryPond,
  libraryHallFootprintAt,libraryStairFlights,libraryStairLandings,onSwordBed,pointInOutline,stairHalfWidthAt
} from '../src/maps/tong-mon/island-layout.js';
import {createLand,guides,herbBedAt,roads,segments,stairAt,trainingLocations} from '../src/maps/tong-mon/layout.js';
import {herbAttic,herbBanners,herbDoorDepth,herbGallery,herbHall,herbHallCheek,herbHallCourt,
  herbHallFlights,herbHallFootprintAt,herbHallHeight,herbHallPlan,herbHallSolidAt,
  herbHallView,herbLanterns,herbProjection,herbRidgeY,herbSideRoofs} from '../src/maps/tong-mon/herb-hall-layout.js';
import {herbCrownHeight} from '../src/maps/tong-mon/herb-crown.js';
import {lanternSwing} from '../src/maps/tong-mon/herb-lanterns.js';
import {silkSurface} from '../src/maps/tong-mon/herb-banners.js';
import {citadelFlights,citadelLandings,citadelWallFootY,skywalk} from '../src/maps/tong-mon/plaza-layout.js';
import {createSectWalkability} from '../src/maps/tong-mon/map.js';
import {canGrowWildPlant} from '../src/maps/tong-mon/planting-layout.js';
import {valleySolidAt} from '../src/maps/tong-mon/valley-layout.js';
import {traceWalk} from '../src/engine/walk-collision.js';

test('Tông Môn academies have continuous approaches at both bridge entrances',()=>{
  const land=createLand();
  const routes=roads.filter(road=>road.surface==='library'||road.points[0][0]===1012);
  assert.ok(routes.length>=5);
  for(const road of routes) for(const section of segments(road.points)) {
    const {ax,ay,dx,dy,length}=section;
    for(let dist=0;dist<=length;dist+=2) {
      const x=ax+dx*dist/length,y=ay+dy*dist/length;
      const label=`Approach must be clear at ${x.toFixed(1)}, ${y.toFixed(1)}`;
      assert.ok(land.bridgeAt(x,y)||land.marginAt(x,y)>=5,label);
      assert.ok(!land.bridgeRailAt(x,y),label);
      assert.ok(!islandCompoundSolidAt(x,y) && !islandWaterAt(x,y,4) && !onSwordBed(x,y,2),label);
      assert.ok(islandMarkers.every(marker=>Math.abs(x-marker.x)>=9 || Math.abs(y-marker.y)>=5),label);
    }
  }
  const {outline}=islandCompounds.sword;
  for(const [x,y] of trainingLocations) {
    assert.ok(pointInOutline(x,y+30,outline));
    assert.ok(!islandCompoundSolidAt(x,y+30));
  }
  const librarian=guides.find(guide=>guide.id==='librarian');
  assert.ok(pointInOutline(librarian.x,librarian.y,islandCompounds.library.outline));
  assert.ok(!islandCompoundSolidAt(librarian.x,librarian.y));
});

test('Wild plants stay off stone terraces, bridge landings and road shoulders',()=>{
  const land=createLand();
  for(const [x,y] of [[1770,553],[1700,546],[1620,1950],[2354,769],[2301,600],
    [3160,651],[700,920],[610,1512],[380,1654],[2898,1560]]) {
    assert.ok(land.marginAt(x,y)>8);
    assert.equal(canGrowWildPlant(land,x,y),false,`Unexpected planting on the paved surface at ${x}, ${y}`);
  }
  // The walkway clearance applies beyond the end of the center line as well as its sides.
  assert.equal(land.onRoad(785,1188,7),false);
  assert.equal(land.onRoad(785,1188,13),true);
  for(const [x,y] of [[450,740],[462,1680],[2676,1180]]) assert.ok(canGrowWildPlant(land,x,y,8));
});

test('Pond outline and roof footing block only their visible footprints',()=>{
  const {x,y,outline}=libraryPond;
  assert.ok(islandWaterAt(x,y));
  assert.ok(outline.every(([px,py])=>islandWaterAt(px,py,4)));
  assert.ok(!islandWaterAt(x,y+100,4));
  for(const [px,py] of [[3394,614],[3438,646],[3533,614],[3578,646]]) {
    assert.ok(!islandCompoundSolidAt(px,py));
  }
  for(const structure of islandStructures) {
    if(structure.wall) {
      assert.ok(islandCompoundSolidAt(structure.x,structure.y-7));
      assert.ok(!islandCompoundSolidAt(structure.x,structure.y+7));
    } else {
      assert.ok(structure.posts.every(post=>islandCompoundSolidAt(post.x,post.y)));
      assert.ok(!islandCompoundSolidAt(structure.x,structure.y-8));
    }
  }
});

test('Tàng Vân Các connects both flights to the door and blocks the tapered stone cheeks',()=>{
  const {marginAt}=createLand();
  const [porch,lower]=libraryStairFlights;
  const {x}=porch;
  const clear=(px,py)=>marginAt(px,py)>=5 && !islandCompoundSolidAt(px,py) && !islandWaterAt(px,py,4);
  for(const dx of [-21,0,21]) {
    const enter=lower.bottom+15;
    const climb=traceWalk(clear,x+dx,enter,0,porch.top+1-enter);
    assert.equal(climb.blocked,false);
    assert.equal(traceWalk(clear,climb.x,climb.y,0,enter-climb.y).blocked,false);
    assert.equal(clear(x+dx,porch.top-2),false);
  }
  for(const flight of libraryStairFlights) {
    const y=(flight.top+flight.bottom)/2, half=stairHalfWidthAt(flight,y);
    assert.equal(stairAt(x,y),flight);
    for(const side of [-1,1]) {
      assert.equal(clear(x+side*(half-2),y),true);
      assert.equal(clear(x+side*(half+4),y),false);
    }
  }
  assert.equal(stairAt(x,libraryStairLandings[0].top+5),undefined);
  const wing=libraryHallFootprintAt(x+141);
  assert.ok(wing.front<libraryHallFootprintAt(x).front);
  assert.equal(clear(x+141,wing.front-2),false);
  assert.equal(clear(x+141,wing.front+2),true);
});

test('Linh Dược Các projects the recessed door, balconies and lit eaves inside the hall sprite',()=>{
  const [porch]=herbHallFlights;
  const {main,wings,towers}=herbHallPlan;
  assert.deepEqual(herbProjection(0,main.front,0),[0,porch.top]);
  const levels=[herbRidgeY,...[herbAttic,herbGallery].map(p=>herbProjection(0,p.front,p.z)[1]),
    herbProjection(0,herbDoorDepth,0)[1],porch.top];
  for(let i=1;i<levels.length;i++) assert.ok(levels[i]>levels[i-1]);
  assert.ok(herbRidgeY-herbCrownHeight>=herbHall.y-herbHallHeight);
  for(const part of [main,...wings,...towers]) {
    const x=herbHall.x+(part.left+part.right)/2;
    const base=herbHallFootprintAt(x);
    assert.equal(herbProjection(0,part.front,herbHallView.groundHeight)[1],base.front);
    assert.ok(base.front<herbHall.y);
  }
  for(const {at:[x,y]} of herbLanterns) {
    assert.ok(Math.abs(x)>porch.width/2+herbHallCheek && Math.abs(x)<herbHall.width/2);
    assert.ok(y>herbRidgeY && y<porch.top);
    assert.ok(herbLanterns.some(l=>l.at[0]===-x && l.at[1]===y));
  }
});

test('Linh Dược Các gourd lanterns swing smoothly out of phase and rest with reduced motion',()=>{
  assert.equal(herbLanterns.length,4);
  const dt=1/60,phases=[];
  for(const {at:[dx,y],size} of herbLanterns) {
    const x=herbHall.x+dx;
    const crossings=[];
    let previous,tasselMoved=false;
    for(let frame=0;frame<=30/dt;frame++) {
      const time=frame*dt;
      assert.deepEqual(lanternSwing(x,y,size,time,true),{angle:0,tassel:0});
      const swing=lanternSwing(x,y,size,time,false);
      assert.ok(Math.abs(swing.angle)<.15 && Math.abs(swing.tassel)<.25);
      if(previous) {
        assert.ok(Math.abs(swing.angle-previous.angle)<dt);
        assert.ok(Math.abs(swing.tassel-previous.tassel)<2*dt);
        if(swing.tassel!==previous.tassel) tasselMoved=true;
        if(previous.angle<=0 && swing.angle>0) crossings.push(frame);
      }
      previous=swing;
    }
    assert.ok(tasselMoved && crossings.length>0);
    for(const other of phases) assert.notDeepEqual(crossings,other);
    phases.push(crossings);
  }
});

test('Linh Dược Các banners stay pinned and ripple independently, clear of the swinging gourds',()=>{
  assert.equal(herbBanners.length,2);
  const motion=herbBanners.map(anchor=>{
    const side=Math.sign(anchor.x-herbHall.x);
    const lamp=herbLanterns.find(({size,at})=>size===1 && Math.sign(at[0])===side);
    const [dx,y]=lamp.at;
    const offsets=[];
    for(let frame=0;frame<900;frame++) {
      const t=frame/60;
      const {point}=silkSurface(anchor,t,false);
      const {angle}=lanternSwing(herbHall.x+dx,y,lamp.size,t,false);
      const lampX=herbHall.x+dx-21*Math.sin(angle);
      for(const u of [-9,0,9]) assert.deepEqual(point(u,0),[u,0]);
      assert.ok(Math.abs(anchor.x+point(side*10,16)[0]-lampX)>8);
      const [x,h]=point(0,48);
      assert.ok(h>46 && h<49 && Math.abs(x)<6);
      if(frame) assert.ok(Math.abs(x-offsets.at(-1))<.15);
      offsets.push(x);
    }
    assert.ok(Math.max(...offsets)-Math.min(...offsets)>2);
    const rest=silkSurface(anchor,0,true);
    assert.deepEqual(rest.point(0,48),silkSurface(anchor,9,true).point(0,48));
    assert.equal(rest.angle,0);
    return offsets;
  });
  assert.notDeepEqual(...motion);
});

test('Linh Dược Các centers a lotus bud on each mirrored tower ridge inside the hall sprite',()=>{
  assert.equal(herbSideRoofs.length,2);
  for(const {left,right,front,back,eave,rise,at} of herbSideRoofs) {
    assert.deepEqual(at,herbProjection((left+right)/2,(front+back)/2,eave+rise));
    const [dx,y]=at;
    assert.ok(Math.abs(dx)>0 && Math.abs(dx)<herbHall.width/2);
    assert.ok(y>herbHall.y-herbHallHeight && y<herbHall.y);
  }
  const [dx,y]=herbSideRoofs[0].at;
  assert.deepEqual(herbSideRoofs[1].at,[-dx,y]);
});

test('Linh Dược Các leaves the Dược Cốc bridge exit and garden approaches clear',()=>{
  const land=createLand();
  const clear=(x,y)=>(Boolean(land.bridgeAt(x,y)) || land.marginAt(x,y)>=5) && !land.bridgeRailAt(x,y) &&
    !herbHallSolidAt(x,y) && !valleySolidAt(x,y) && !islandWaterAt(x,y,4) &&
    !herbBedAt(x,y,4) && !onSwordBed(x,y,2) &&
    islandMarkers.every(marker=>Math.abs(x-marker.x)>=9 || Math.abs(y-marker.y)>=5);
  assert.ok(herbHallCourt.every(([x,y])=>land.marginAt(x,y)>=5));
  for(const {points} of roads.filter(road=>road.surface==='herb')) {
    for(const {ax,ay,dx,dy} of segments(points)) {
      assert.equal(traceWalk(clear,ax,ay,dx,dy,2).blocked,false,`Approach blocked beyond ${ax}, ${ay}`);
    }
  }
  const [upper,lower]=herbHallFlights;
  assert.equal(traceWalk(clear,herbHall.x,lower.bottom+8,0,upper.top+1-lower.bottom-8).blocked,false);
  assert.equal(clear(herbHall.x,upper.top-2),false);
  for(const flight of herbHallFlights) {
    const y=(flight.top+flight.bottom)/2,half=stairHalfWidthAt(flight,y);
    assert.equal(stairAt(herbHall.x,y),flight);
    assert.equal(clear(herbHall.x+half+herbHallCheek/2,y),false);
  }
  const guide=guides.find(item=>item.id==='herbalist');
  assert.ok(clear(guide.x,guide.y));
});

test('Thiên Môn Điện has a continuous climb to the door and a clear east passage',()=>{
  const clear=createSectWalkability();
  const {x,top}=citadelFlights[0],courtY=citadelFlights.at(-1).bottom+28;
  for(const offset of [-32,0,32]) {
    const climb=traceWalk(clear,x+offset,courtY,0,top+1-courtY,2);
    assert.equal(climb.blocked,false);
    assert.equal(clear(x+offset,top-2),false);
    assert.equal(traceWalk(clear,climb.x,climb.y,0,courtY-climb.y,2).blocked,false);
  }
  for(const section of [...citadelFlights,...citadelLandings]) {
    const y=(section.top+section.bottom)/2, half=stairHalfWidthAt(section,y);
    assert.equal(stairAt(x,y),section.run?section:undefined);
    for(const side of [-1,1]) {
      assert.equal(clear(x+side*(half-2),y),true);
      assert.equal(clear(x+side*(half+4),y),false);
    }
  }
  for(const side of [-1,1]) {
    assert.equal(clear(x+side*315,citadelWallFootY-1),false);
    assert.equal(clear(x+side*315,citadelWallFootY+1),true);
  }
  assert.equal(traceWalk(clear,x-410,citadelWallFootY+8,820,0,2).blocked,true);
  assert.equal(traceWalk(clear,x-410,citadelFlights.at(-1).bottom+4,820,0,2).blocked,false);
  assert.equal(traceWalk(clear,skywalk.west.x,skywalk.y,94,0,2).blocked,false);
  const elder=guides.find(guide=>guide.id==='elder');
  assert.ok(clear(elder.x,elder.y));
});
