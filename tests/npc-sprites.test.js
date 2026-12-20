import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {maps} from '../src/maps/index.js';
import {guides} from '../src/maps/tong-mon/layout.js';
import {villagers,landmarks} from '../src/maps/vong-trieu/layout.js';
import {arrivals,sectRoles,townRoles,entrancePerson} from '../src/npcs/people.js';
import {portraits} from '../src/ui/quest-dialogue.js';

function checkSheet(url,cols,rows) {
  const data=readFileSync(new URL(url));
  assert.equal(data.toString('ascii',12,16),'VP8L');
  const size=data.readUInt32LE(21);
  assert.equal((size&16383)+1,cols*256);
  assert.equal(((size>>>14)&16383)+1,rows*288);
}

test('each sect guide and town resident has a dedicated sprite',()=>{
  assert.deepEqual(guides.map(g=>g.id),sectRoles);
  const people=[...landmarks,...villagers].filter(item=>item.kind==='person');
  assert.deepEqual(people.map(p=>p.sprite),townRoles);
  assert.equal(new Set([...sectRoles,...townRoles]).size,16);
  checkSheet(maps.get('tong-mon').assets.sectGuides,4,2);
  checkSheet(maps.get('vong-trieu').assets.townPeople,4,2);
  const images=sectRoles.map(id=>readFileSync(new URL(portraits[id])).toString('base64'));
  assert.equal(new Set(images).size,8);
});

test('each arrival has one attendant off the spawn point',()=>{
  assert.ok(guides.some(g=>g.id==='escort'));
  assert.deepEqual(Object.keys(arrivals).sort(),[...maps.keys()].filter(id=>id!=='tong-mon').sort());
  assert.deepEqual([...new Set(Object.values(arrivals).map(r=>r.tile))].sort(),[0,1,2,3,4,5,6,7,8]);
  for(const id of Object.keys(arrivals)) {
    const url=maps.get(id).assets.entrancePeople;
    checkSheet(url,3,3);
    const {x,y}=entrancePerson(id,{spawn:[0,0]},url);
    assert.ok(Math.hypot(x,y)>40 && Math.hypot(x,y)<100);
  }
});
