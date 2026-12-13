import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mapMarkers} from '../src/maps/minimap-markers.js';
import {arrivals,entrancePerson} from '../src/npcs/people.js';
import {mapLandings} from '../src/maps/travel.js';
import {villagers,landmarks,bell,walkable} from '../src/maps/vong-trieu/layout.js';

test('each regional guide uses the same position as its sprite',()=>{
  for(const id of Object.keys(arrivals)) {
    const world={spawn:mapLandings.get(id),canWalk:()=>true,wolfArena:{home:{x:885,y:172}}};
    const sprite=entrancePerson(id,world,{});
    const guide=mapMarkers(id,world).find(pin=>pin.kind==='npc');
    assert.deepEqual(guide.target,{x:sprite.x,y:sprite.y},id);
  }
});

test('town residents and drained river destination follow the dam state',()=>{
  let open=false;
  const world={spawn:mapLandings.get('vong-trieu'),objects:[...villagers,...landmarks,bell],
    overviewRevision:()=>open,canWalk:(x,y)=>walkable(x,y,open)};
  const pins=()=>mapMarkers('vong-trieu',world);
  assert.equal(pins().filter(pin=>pin.kind==='npc').length,9);
  assert.ok(!pins().some(pin=>pin.name===bell.name));
  open=true;
  const {target}=pins().find(pin=>pin.name===bell.name);
  assert.ok(world.canWalk(target.x,target.y));
});
