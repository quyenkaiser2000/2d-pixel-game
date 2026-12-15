import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createPlayer} from '../src/characters/player.js';
import {traceWalk} from '../src/engine/walk-collision.js';
import {createJourney,getJourneyState} from '../src/maps/tong-mon/activities.js';
import {createLand,stairAt,zoneAt} from '../src/maps/tong-mon/layout.js';
import {createSectWalkability} from '../src/maps/tong-mon/map.js';
import {sectMarkers} from '../src/maps/tong-mon/minimap.js';
import {courtCrossings,lowerCourt} from '../src/maps/tong-mon/plaza-layout.js';
import {towerKeeper,towerHall,towerLamps,towerRidge,towerStatues,towerSiteAt,towerStair,towerWalls} from '../src/tower/site.js';
import {towerGroveObstacles} from '../src/tower/groves.js';

test('Cầu Thanh Mộc has a walkable route to the keeper, stairs and three podiums',()=>{
  const land=createLand(),canWalk=createSectWalkability(land);
  const bridge=land.crossings.find(item=>item.id==='thong-thien');
  const {x,y}=towerKeeper;
  assert.deepEqual(bridge.points[0],courtCrossings.tower);
  assert.ok(towerRidge.y-towerRidge.ry>lowerCourt.y+lowerCourt.h);
  assert.ok(bridge.end-bridge.start>bridge.width);
  const landingX=bridge.stations.at(-1).x;
  const path=[...bridge.stations,{x:landingX,y},towerKeeper];
  for(let i=1;i<path.length;i++) {
    const a=path[i-1],b=path[i];
    assert.equal(traceWalk(canWalk,a.x,a.y,b.x-a.x,b.y-a.y).blocked,false);
  }
  assert.equal(zoneAt(x,y),towerHall.name);
  const pin=sectMarkers.find(item=>item.name===towerHall.name);
  assert.equal(zoneAt(pin.target.x,pin.target.y),towerHall.name);
  assert.ok(canWalk(pin.target.x,pin.target.y));
  assert.equal(stairAt(x,y-46),towerStair);
  assert.equal(traceWalk(canWalk,x,y,0,towerHall.y+2-y).blocked,false);
  assert.equal(canWalk(x,towerHall.y),false);
  for(const statue of towerStatues) {
    assert.equal(traceWalk(canWalk,x,y,statue.x-x,statue.y-19-y).blocked,false);
    assert.equal(canWalk(statue.x,statue.y),false);
    assert.equal(canWalk(statue.x,statue.y+18),true);
    assert.equal(towerSiteAt(statue.x+31,statue.y+14),statue);
  }
});

test('The tower court has solid parapets and rooted gardens with two open side landings',()=>{
  const canWalk=createSectWalkability();
  for(const line of towerWalls) for(let i=1;i<line.length;i++) {
    const [x,y]=line[i-1],[bx,by]=line[i];
    for(let k=0;k<=10;k++) assert.equal(canWalk(x+(bx-x)*k/10,y+(by-y)*k/10),false);
  }
  for(const {x,y} of [...towerLamps,...towerGroveObstacles]) assert.equal(canWalk(x,y),false);
  const left=towerWalls[0][0][0]-22,right=towerWalls[1].at(-1)[0]+14;
  for(const dy of [-10,-4,2]) assert.equal(traceWalk(canWalk,left,towerKeeper.y+dy,right-left,0).blocked,false);
  for(const side of [-1,1]) {
    const x=towerHall.x+side*92;
    assert.equal(canWalk(x,towerHall.y-18),false);
    assert.equal(canWalk(x,towerHall.y-10),true);
    for(const y of [towerStair.top+9,towerStair.bottom-16,towerStair.bottom-1]) {
      assert.equal(canWalk(towerHall.x+side*23,y),true);
      assert.equal(canWalk(towerHall.x+side*34,y),false);
    }
  }
});

test('Clicking and nearby interaction distinguish keeper from individual podiums',()=>{
  const hero={player:createPlayer()};
  const hud=Object.fromEntries(['journeyZone','journeyObjective','journeySpeech','interactButton',
    'interactLabel'].map(key=>[key,{}]));
  let selected;
  hud.onTower=item=>{selected=item;};
  const journey=createJourney(getJourneyState(hero.player),hero,hud,[],[]);
  for(const item of [towerKeeper,...towerStatues]) {
    Object.assign(hero,{x:item.x,y:item.y-16});
    journey.update(0);
    journey.interact();
    assert.equal(selected,item);
    assert.equal(towerSiteAt(hero.x,hero.y),item);
    assert.equal(hud.interactLabel.textContent,item.label);
  }
});
