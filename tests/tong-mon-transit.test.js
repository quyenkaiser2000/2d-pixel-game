import assert from 'node:assert/strict';
import {test} from 'node:test';
import {ascentLamps,entranceCourt,entranceSteps,sideEntryY} from '../src/maps/tong-mon/ascent-layout.js';
import {guides,sites,spawn,stairPitch} from '../src/maps/tong-mon/layout.js';
import {createSectWalkability} from '../src/maps/tong-mon/map.js';
import {createTransitArray} from '../src/maps/tong-mon/transit-array.js';

test('Sơn Môn keeps the guide, steps and lamp sockets outside the transport circle',()=>{
  const [x,y]=spawn;
  const transit=createTransitArray();
  const gate=sites.find(item=>item.type==='gate' && item.style==='small');
  assert.ok(gate.y<transit.air.y && transit.air.y<y);
  assert.ok(transit.start({x,y},'in'));
  assert.ok(transit.start({x:x+24,y:y+14},'out'));
  assert.equal(transit.start(guides.find(npc=>npc.id==='escort'),'out'),false);
  assert.equal(transit.start({x,y:entranceSteps.top},'out'),false);
  for(const [x,y] of ascentLamps) assert.equal(transit.start({x,y},'out'),false);
});

test('Sơn Môn has three usable approaches, with solid lamps and an open southern road',()=>{
  const walk=createSectWalkability();
  const [cx,cy]=spawn;
  assert.equal((entranceSteps.bottom-entranceSteps.top)/stairPitch(entranceSteps),3);
  for(const [x,y] of ascentLamps) assert.equal(walk(x,y),false);
  for(const offset of [-6,0,6]) {
    for(let x=entranceCourt.x-20;x<=entranceCourt.x+entranceCourt.w+20;x+=2) {
      assert.ok(walk(x,sideEntryY+offset),String(x));
    }
    for(let y=sideEntryY;y<=cy+205;y+=2) assert.ok(walk(cx+offset,y),String(y));
  }
});
