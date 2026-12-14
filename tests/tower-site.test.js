import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createPlayer} from '../src/characters/player.js';
import {traceWalk} from '../src/engine/walk-collision.js';
import {createJourney,getJourneyState} from '../src/maps/tong-mon/activities.js';
import {createLand,stairAt,zoneAt} from '../src/maps/tong-mon/layout.js';
import {createSectWalkability} from '../src/maps/tong-mon/map.js';
import {sectMarkers} from '../src/maps/tong-mon/minimap.js';
import {towerKeeper,towerHall,towerStatues,towerSiteAt,towerStair} from '../src/tower/site.js';

test('Cầu Thanh Mộc has a walkable route to the keeper, stairs and three podiums',()=>{
  const land=createLand(),canWalk=createSectWalkability(land);
  const bridge=land.crossings.find(item=>item.id==='thong-thien');
  const {x,y}=towerKeeper;
  const path=[...bridge.stations,{x:2070,y},towerKeeper];
  for(let i=1;i<path.length;i++) {
    const a=path[i-1],b=path[i];
    assert.equal(traceWalk(canWalk,a.x,a.y,b.x-a.x,b.y-a.y).blocked,false);
  }
  assert.equal(zoneAt(x,y),towerHall.name);
  const pin=sectMarkers.find(item=>item.name===towerHall.name);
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
