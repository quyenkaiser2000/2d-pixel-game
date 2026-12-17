import assert from 'node:assert/strict';
import test from 'node:test';
import {createMap} from '../src/maps/snow-forest.js';
import {mapWidth,mapHeight} from '../src/maps/lien-vu/layout.js';
import {hotSpring,snowPass,frozenCrossings,createSnowTrails} from '../src/maps/snow-expansion.js';
import {snowClearings,snowElite} from '../src/maps/snow-camp-layout.js';
import {mapMarkers} from '../src/maps/minimap-markers.js';
import {findWalkingRoute} from '../src/engine/walking-route.js';
import {huntCamps,huntLeash} from '../src/maps/regional-hunts.js';

const map=createMap();
const start={x:map.spawn[0],y:map.spawn[1]};

test('Snow hunting pins identify each separate pack and the lake wolf',()=>{
  const markers=mapMarkers('rung-tuyet',map);
  const pins=markers.filter(p=>p.kind==='hunt' || p.kind==='elite');
  assert.equal(pins.length,11);
  const packs=huntCamps.get('rung-tuyet');
  for(const site of snowClearings) {
    const pin=pins.find(p=>p.siteName===site.name);
    assert.equal(pin.name,packs.find(c=>c.id===site.id).name);
    assert.equal(pin.kind,site===snowElite?'elite':'hunt');
    assert.deepEqual(pin.target,{x:site.x,y:site.y});
    assert.equal(map.snowLocation(site.x,site.y),site.name);
  }
  assert.deepEqual(pins.find(p=>p.name==='Tuyết Lang').target,map.wolfArena.home);
  const solo=mapMarkers('rung-tuyet',{...map,snowHunts:{regular:true,elite:false}});
  assert.equal(solo.filter(p=>p.kind==='hunt').length,9);
  assert.deepEqual(solo.filter(p=>p.kind==='elite').map(p=>p.name),['Tuyết Lang']);
});

test('Roaming packs leave the patrol stops, training yard and through trails outside aggro range',()=>{
  const trail=createSnowTrails(map.riverX);
  const stops=[map.spawn,[293,292],[177,304],[702,189],[1207,374],[1171,388],[504,228],
    ...map.trainingPosts.map(p=>[p.x,p.y])];
  for(const camp of huntCamps.get('rung-tuyet')) {
    const radius=camp.elite?huntLeash:Math.max(85,...camp.attacks.map(a=>a.reach+10));
    for(const [x,y] of camp.points) {
      for(const [a,b] of stops) assert.ok(Math.hypot(a-x,b-y)>radius+15,camp.name);
      // Probe the boundary of the aggro circle, allowing for the road width.
      for(let i=0;i<96;i++) {
        const t=i*Math.PI/48;
        assert.ok(trail(x+radius*Math.cos(t),y+radius*Math.sin(t))>17,camp.name);
      }
    }
  }
});

test('Rừng Tuyết covers the Liên Vụ Đàm area and keeps the chapter routes open',async()=>{
  assert.deepEqual([map.mapWidth,map.mapHeight],[mapWidth,mapHeight]);
  const chapter=[[293,292],[177,304],[1207,374],[702,189],[446,348],[543,319],[1171,388],[1114,161],[1135,165]];
  for(const [x,y] of chapter) {
    assert.ok(map.canWalk(x,y),[x,y].join());
    assert.ok(await findWalkingRoute(map,start,{x,y}));
  }
  for(const mob of huntCamps.get('rung-tuyet')) {
    for(const [x,y] of mob.points) assert.ok(map.canWalk(x,y),mob.name);
  }
});

test('Every snow map pin has a reachable approach including the pass and hot spring',async()=>{
  const pins=mapMarkers('rung-tuyet',map);
  for(const place of [snowPass,hotSpring]) assert.ok(pins.some(p=>p.name===place.name));
  for(const {name,target} of pins) {
    assert.ok(target && map.canWalk(target.x,target.y),name);
    const path=await findWalkingRoute(map,start,target);
    assert.ok(path && !path.nearest,name);
  }
});

test('Fords, pass supports and spring have consistent ground contact',()=>{
  for(const y of [map.bridgeY,...frozenCrossings]) {
    for(let x=-47;x<=47;x++) assert.ok(map.canWalk(map.riverX(y)+x,y),[x,y].join());
  }
  assert.ok(!map.canWalk(map.riverX(450),450));
  assert.ok(!map.canWalk(hotSpring.x,hotSpring.y));
  assert.ok(map.canWalk(hotSpring.x,hotSpring.y,true));
  assert.ok(!map.leavesFootprint(hotSpring.x,hotSpring.y));
  for(const side of [-1,1]) assert.ok(!map.canWalk(snowPass.x+side*58,snowPass.y));
  for(let y=860;y<=1050;y++) assert.ok(map.canWalk(snowPass.x,y));
});
