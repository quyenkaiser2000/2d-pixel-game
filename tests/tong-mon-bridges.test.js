import {arenaPlatformDepth,arenaStairs,braziers,courtAxis,gatePavilions,hitsArenaEdge,hitsPavilionBase,
  pavilionPlatform,ring,ritualBrazierBase,ritualBrazierSolidAt} from '../src/maps/tong-mon/plaza-layout.js';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createSwordsman} from '../src/characters/swordsman.js';
import {traceWalk} from '../src/engine/walk-collision.js';
import {bridgeOffset,slideAlongBridge} from '../src/maps/tong-mon/bridges.js';
import {ascentBlocks,ascentY,climb,overlapsAscent} from '../src/maps/tong-mon/ascent-layout.js';
import {islandPools,islandWaterAt,sealGate,sealSolidAt,sealTerraceStair,swordHallFootprintAt,swordPlaza,
  stairHalfWidthAt,swordPlazaSolidAt,swordStairFlights,swordStairLandings} from '../src/maps/tong-mon/island-layout.js';
import {herbBrook,herbBrookCrossing,valleySolidAt} from '../src/maps/tong-mon/valley-layout.js';
import {herbGardenBasins,herbGardenTiers} from '../src/maps/tong-mon/herb-garden-layout.js';
import {bridges,createLand,herbBedAt,herbBeds,herbGarden,herbs,sites,stairAt,stairs} from '../src/maps/tong-mon/layout.js';
import {createSectWalkability} from '../src/maps/tong-mon/map.js';
import {createSceneryCollision,gateFootings} from '../src/maps/tong-mon/scenery-collision.js';
import {createGateMotion,gateOpening} from '../src/maps/tong-mon/gate-doors.js';
import {moonBridgeLanding,moonGroves,moonSolidAt,moonStairs,moonTerrace,moonWalkableAt} from '../src/maps/tong-mon/moon-layout.js';

test('Every Tông Môn crossing connects both banks with a clear lane and grounded rails',()=>{
  const land=createLand();
  assert.equal(land.crossings.length,bridges.length);
  for(const bridge of land.crossings) {
    const {id,along,length,start,end,width,rails}=bridge;
    assert.ok(start>0 && end>start && end<length,id);
    for(const rail of rails) {
      assert.ok(rail.last>rail.first,id);
      for(const distance of [rail.first,rail.last]) {
        assert.ok(land.marginAt(...bridgeOffset(along(distance),rail.lateral))>=7,id);
      }
      const mid=along((rail.first+rail.last)/2);
      assert.equal(land.bridgeRailAt(...bridgeOffset(mid,rail.lateral))?.id,id);
    }
    if(bridge.moonBank) {
      const outline=moonBridgeLanding(bridge);
      for(const rail of rails) {
        const distance=bridge.moonBank==='end'?rail.last:rail.first;
        const [x,y]=bridgeOffset(along(distance),rail.lateral);
        const intersections=outline.filter(([ax,ay],i)=>{
          const [bx,by]=outline[(i+1)%outline.length];
          return (ay>y)!==(by>y) && x<ax+(bx-ax)*(y-ay)/(by-ay);
        });
        assert.equal(intersections.length%2,1,`${id} rail must meet the paved landing`);
      }
    }
    for(let distance=0;distance<=length;distance+=3) {
      const point=along(distance);
      assert.equal(land.bridgeAt(point.x,point.y)?.id,id);
      assert.equal(land.bridgeRailAt(point.x,point.y),undefined,id);
    }
    const mid=along((start+end)/2);
    const sides=[-1,1].map(side=>bridgeOffset(mid,side*(width/2+12)));
    assert.ok(sides.some(([x,y])=>land.marginAt(x,y)<5 && !land.bridgeAt(x,y)),id);
  }
});

test('Walking toward either bank follows the railing out of the bridge mouth',()=>{
  const land=createLand();
  const walk=(x,y)=>!land.bridgeRailAt(x,y) && (Boolean(land.bridgeAt(x,y)) || land.marginAt(x,y)>=5);
  const slide=(x,y,dx,dy)=>{
    const bridge=land.bridgeAt(x,y);
    if(bridge) return slideAlongBridge(bridge,x,y,dx,dy);
  };
  for(const {start,direction,bank} of [
    {start:[2244,942.5],direction:-1,bank:2220},
    {start:[2501,1178],direction:1,bank:2535}
  ]){
    assert.ok(walk(...start));
    const character=createSwordsman(start,walk,()=>false,{axes:()=>({x:direction,y:0})},
      undefined,undefined,undefined,undefined,slide);
    for(let i=0;i<60;i++){
      character.move(1/60);
      assert.ok(walk(character.hero.x,character.hero.y));
    }
    assert.ok((character.hero.x-bank)*direction>0);
  }
});

test('The Trấn Uyên bank apron has a clear lane between solid terminal posts',()=>{
  const land=createLand();
  const bridge=land.crossings.find(({id})=>id==='eastern');
  const [far,near]=bridge.rails;
  const walk=(x,y)=>!land.bridgeRailAt(x,y) && (Boolean(land.bridgeAt(x,y)) || land.marginAt(x,y)>=5);
  assert.ok(far.last>bridge.end);
  assert.equal(far.last,near.last);
  for(const {lateral,last} of bridge.rails) {
    assert.equal(land.bridgeRailAt(...bridgeOffset(bridge.along(last+2),lateral))?.id,bridge.id);
    assert.ok(walk(...bridgeOffset(bridge.along(last+9),lateral)));
  }
  for(const lateral of [-16,0,16]) {
    const from=bridgeOffset(bridge.along(bridge.end-29),lateral);
    const to=bridgeOffset(bridge.along(bridge.end+44),lateral);
    for(const [a,b] of [[from,to],[to,from]]) {
      const crossing=traceWalk(walk,...a,b[0]-a[0],b[1]-a[1],1);
      assert.equal(crossing.blocked,false,`landing lane at offset ${lateral}`);
    }
  }
});

test('Linh Dược rows and quest herbs leave the center aisle open',()=>{
  assert.equal(herbBeds.length,6);
  assert.equal(new Set(herbs.map(herb=>herb.id)).size,3);
  for(const herb of herbs) {
    const row=herbBeds.filter(bed=>bed.y===herb.y);
    assert.equal(row.length,2);
    assert.equal((row[0].x+row[1].x)/2,herbGarden.axis);
    assert.ok(row.every(bed=>herbBedAt(bed.x,bed.y,4)));
    assert.ok(!herbBedAt(herb.x,herb.y,4));
  }
  for(let y=herbGarden.y;y<=herbGarden.y+herbGarden.h;y+=1) {
    assert.ok(!herbBedAt(herbGarden.axis,y,20));
  }
});

test('The herb terraces block their stone faces and leave stairs open to each harvest',()=>{
  const canWalk=createSectWalkability(),{axis,y,h}=herbGarden;
  for(let py=y-12;py<=y+h+20;py++) {
    for(const x of [axis-17,axis,axis+17]) assert.ok(canWalk(x,py),`${x}, ${py}`);
  }
  for(const {x,y} of herbs) assert.ok(canWalk(x,y));
  for(const {front,depth,left,right,stair} of herbGardenTiers) {
    const y=front+depth/2;
    assert.equal(stairAt(axis,y),stair);
    for(const x of [left+31,right-31]) assert.equal(canWalk(x,y),false);
    for(const x of [left+8,right-8]) assert.ok(canWalk(x,y));
  }
  for(const {x,y} of herbGardenBasins) assert.equal(canWalk(x,y),false);
});

test('The Dược Cốc brook ends at the shore and opens only at its bridge',()=>{
  const pond=islandPools.find(({theme})=>theme==='herb');
  const [x,y]=herbBrook.at(-1);
  const radius=Math.hypot((x-pond.x)/pond.rx,(y-pond.y)/pond.ry);
  assert.ok(Math.abs(1-radius)<.05);
  const bridge=herbBrookCrossing;
  for(let px=bridge.x;px<=bridge.x+bridge.w;px+=2){
    assert.equal(valleySolidAt(px,bridge.y+bridge.h/2),false);
  }
  for(const [px,py] of herbBrook) {
    const underDeck=px>=bridge.x && px<=bridge.x+bridge.w && py>=bridge.y && py<=bridge.y+bridge.h;
    assert.equal(valleySolidAt(px,py),!underDeck,`Brook at ${px}, ${py}`);
  }
});

test('Gate columns block movement while the center of each passage remains clear',()=>{
  const gates=sites.filter(site=>site.type==='gate' || site.type==='seal');
  assert.equal(gates.length,3);
  const solid=createSceneryCollision(gates);
  const entrance=gates.find(site=>site.style==='small');
  const stair=stairs[0];
  for(const footing of gateFootings(entrance)) {
    assert.ok(Math.abs(footing.x-stair.x)-footing.rx>=stair.width/2);
  }
  for(const site of gates){
    for(const footing of gateFootings(site)) {
      assert.equal(solid(footing.x,footing.y),true,site.name);
      assert.equal(solid(footing.x,footing.y-footing.ry-2),false,site.name);
    }
    for(let y=site.y-26;y<=site.y+12;y++){
      for(const x of [site.x-18,site.x,site.x+18]) assert.equal(solid(x,y),false,site.name);
    }
  }
});

test('The great gate opens from either side without closing on the stair or blocking the bridge',()=>{
  const gate=sites.find(site=>site.type==='gate' && site.style==='great');
  const solid=createSceneryCollision([gate]);
  for(const dx of [-55,0,55]) {
    for(let dy=-100;dy<=10;dy++) {
      assert.equal(gateOpening(dx,dy),1);
      assert.equal(solid(gate.x+dx,gate.y+dy),false);
    }
    assert.equal(gateOpening(dx,70),0);
    assert.equal(gateOpening(dx,-160),0);
    assert.equal(gateOpening(dx,62),1);
  }
  for(const side of [-1,1]) {
    assert.equal(solid(gate.x+side*113,gate.y-14),false);
    for(const x of [158,201,281]) assert.equal(solid(gate.x+side*x,gate.y-14),true);
  }
  const {points:[[x,y]],width}=bridges.find(bridge=>bridge.id==='thong-thien');
  for(let py=y;py<=gate.y;py++) assert.equal(solid(x-width/2,py),false);
});

test('The great gate completes its travel even when the player stops at the trigger',()=>{
  for(const [start,enter,edge] of [[90,62,65],[-180,-152,-155]]) {
    const tick=createGateMotion();
    assert.equal(tick(0,start,.1),0);
    const opening=tick(0,enter,.1);
    assert.ok(opening>0 && opening<1);
    for(let i=0;i<20;i++) tick(0,enter,1/60);
    assert.equal(tick(0,edge,.016),1);
    const closing=tick(0,start,.2);
    assert.ok(closing>0 && closing<1);
    assert.equal(tick(0,start,.5),0);
    assert.equal(tick(0,0,.016),1);
    assert.equal(tick(0,start,.016,true),0);
    assert.equal(tick(0,enter,.016,true),1);
  }
});

test('The four ritual brazier bases block their footprint and leave the center aisle open',()=>{
  const {rx,ry}=ritualBrazierBase;
  assert.equal(braziers.length,4);
  for(const {x,y} of braziers) {
    assert.ok(ritualBrazierSolidAt(x+rx,y));
    assert.ok(ritualBrazierSolidAt(x,y+ry));
    assert.equal(ritualBrazierSolidAt(x+rx,y+ry),false);
    assert.equal(ritualBrazierSolidAt(x,y+ry+1),false);
  }
  for(const offset of [-55,0,55]) {
    assert.equal(traceWalk((x,y)=>!ritualBrazierSolidAt(x,y),courtAxis+offset,1100,0,-255).blocked,false);
  }
});

test('The Trấn Uyên stairs lead through the middle of the gate between solid footings',()=>{
  const {x,top,bottom,width}=sealTerraceStair;
  assert.ok(stairs.includes(sealTerraceStair));
  const footingAt=createSceneryCollision([sealGate]);
  const clear=(px,py)=>!sealSolidAt(px,py)&&!footingAt(px,py);
  for(const offset of [-22,0,22]) {
    assert.equal(traceWalk(clear,x+offset,bottom+8,0,sealGate.y-34-bottom-8).blocked,false);
  }
  assert.equal(clear(x-width/2-8,top+4),false);
  assert.equal(clear(x+width/2+8,top+4),false);
});

test('The Sơn Môn stair flights open into both switchback landings',()=>{
  const land=createLand();
  for(let i=1;i<climb.length;i++){
    const [ax,ay]=climb[i-1],[bx,by]=climb[i];
    const steps=Math.ceil(Math.hypot(bx-ax,by-ay)/2);
    for(let step=0;step<=steps;step++){
      const x=ax+(bx-ax)*step/steps,y=ay+(by-ay)*step/steps;
      assert.ok(land.marginAt(x,y)>=5,`unsupported ascent at ${x},${y}`);
      assert.ok(!ascentBlocks(x,y),`blocked ascent at ${x},${y}`);
    }
  }
  assert.ok(ascentBlocks(1700,ascentY(1660)));
  assert.ok(overlapsAscent(1503,ascentY(1605),1540,ascentY(1650)));
  assert.ok(!overlapsAscent(1405,ascentY(1605),1460,ascentY(1650)));
  assert.ok(!ascentBlocks(1700,ascentY(1942)));
});

test('Scenery collision is confined to tree roots and boulder bases',()=>{
  const solid=createSceneryCollision([
    {type:'tree',x:95,y:100,size:1.14},
    {type:'rock',x:195,y:200,size:1,w:46}
  ]);
  assert.equal(solid(95,100),true);
  assert.equal(solid(98,100),true);
  assert.equal(solid(95,75),false);
  assert.equal(solid(195,198),true);
  assert.equal(solid(182,198),true);
  assert.equal(solid(195,183),false);
});

test('A sacred tree blocks movement across its planted bed up to the stone rim',()=>{
  const solid=createSceneryCollision([
    {type:'tree',x:95,y:100,size:1,planter:{rx:61,ry:27,dy:-1}}
  ]);
  assert.equal(solid(34,99),true);
  assert.equal(solid(156,99),true);
  assert.equal(solid(95,126),true);
  assert.equal(solid(157,99),false);
  assert.equal(solid(95,127),false);
  assert.equal(solid(152,118),false);

  const walk=(x,y)=>!solid(x,y);
  const intoRim=traceWalk(walk,145,140,0,-85);
  assert.equal(intoRim.blocked,true);
  assert.ok(intoRim.y>112 && intoRim.y<118);
  assert.equal(traceWalk(walk,161,140,0,-85).blocked,false);
});

test('The Moon Terrace stops at its visible rim, with its stairway and bridge landings open',()=>{
  const {crossings}=createLand();
  const {x,y,ry}=moonTerrace;
  assert.equal(moonWalkableAt(x,y+ry-6,crossings),true);
  assert.equal(moonWalkableAt(x,y+ry+8,crossings),false);
  assert.equal(moonWalkableAt(1700,1050,crossings),undefined);
  for(const tree of moonGroves) assert.equal(moonWalkableAt(tree.x,tree.y,crossings),true);
  const [stairs]=moonStairs;
  for(let y=stairs.top;y<stairs.bottom;y++) assert.equal(moonSolidAt(stairs.x,y),false);
  assert.equal(moonSolidAt(stairs.x,stairs.top-2),true);
  for(const bridge of crossings.filter(bridge=>bridge.moonBank)){
    const {x,y}=bridge.along(bridge.moonBank==='end'?bridge.length:0);
    assert.equal(moonWalkableAt(x,y,crossings),true,bridge.id);
  }
});

test('The pavilion masonry blocks its platform without blocking the approach',()=>{
  for(const pavilion of gatePavilions) {
    const {x,y}=pavilion;
    assert.ok(pavilionPlatform(pavilion).every(([px,py])=>hitsPavilionBase(px,py)));
    assert.equal(hitsPavilionBase(x,y-20),true);
    assert.equal(hitsPavilionBase(x,y),false);
    assert.equal(hitsPavilionBase(x+59,y-24),false);
  }
});

test('The training arena stairs meet the floor without a collision seam',()=>{
  const {x,top,bottom,width}=arenaStairs;
  for(const offset of [0,-width/2+4,width/2-4]){
    for(let y=Math.min(top,ring.y+ring.ry-12);y<=bottom;y+=.25){
      assert.ok(!hitsArenaEdge(x+offset,y),`blocked at ${x+offset},${y}`);
    }
  }
  assert.ok(hitsArenaEdge(ring.x+96,ring.y+45));
  assert.ok(hitsArenaEdge(ring.x+60,ring.y+ring.ry+arenaPlatformDepth-5));
  assert.ok(!hitsArenaEdge(ring.x+60,ring.y+ring.ry+arenaPlatformDepth+3));
});

test('Vấn Kiếm Điện has a continuous climb, solid stair cheeks, and a closed doorway',()=>{
  const land=createLand();
  const [porch,,lower]=swordStairFlights;
  const {x}=swordPlaza;
  const canWalk=(px,py)=>land.marginAt(px,py)>=5 && !islandWaterAt(px,py,4) && !swordPlazaSolidAt(px,py);
  for(const dx of [-22,0,22]) {
    const y=lower.bottom+12;
    assert.equal(traceWalk(canWalk,x+dx,y,0,porch.top+1-y).blocked,false);
    assert.equal(canWalk(x+dx,porch.top-2),false);
  }
  for(const flight of swordStairFlights) {
    const y=(flight.top+flight.bottom)/2;
    assert.equal(stairAt(x,y),flight);
    for(const sign of [-1,1]) {
      const edge=stairHalfWidthAt(flight,y);
      assert.equal(canWalk(x+sign*(edge-3),y),true);
      assert.equal(canWalk(x+sign*(edge+4),y),false);
    }
  }
  for(const {top,bottom} of swordStairLandings) assert.equal(stairAt(x,(top+bottom)/2),undefined);
  const hall=swordHallFootprintAt(x), tower=swordHallFootprintAt(x+180);
  assert.ok(tower.front<hall.front);
  assert.ok(hall.front-hall.back>70);
  assert.equal(canWalk(x+174,tower.front-2),false);
  assert.equal(canWalk(x+174,tower.front+2),true);
  assert.equal(canWalk(x+155,swordPlaza.plinth.face+9),false);
});

test('Terrain worker samples stay aligned with the playable bank and bridge geometry',()=>{
  const main=createLand();
  const worker=createLand(structuredClone(main.raster));
  for(const bridge of main.crossings) {
    const copy=worker.crossings.find(item=>item.id===bridge.id);
    assert.equal(copy.start,bridge.start);
    assert.equal(copy.end,bridge.end);
    for(let i=0;i<=10;i++){
      const {x,y}=bridge.along(bridge.length*i/10);
      assert.equal(worker.marginAt(x,y),main.marginAt(x,y));
      assert.equal(worker.biomeAt(x,y),main.biomeAt(x,y));
    }
  }
});
