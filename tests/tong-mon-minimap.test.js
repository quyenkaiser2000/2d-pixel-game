import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sectMarkers} from '../src/maps/tong-mon/minimap.js';
import {createLand,guides,mapWidth,mapHeight,sites} from '../src/maps/tong-mon/layout.js';
import {createSectWalkability} from '../src/maps/tong-mon/map.js';

test('Tông Môn shows every guide and named site at its actual coordinates',()=>{
  const canWalk=createSectWalkability(createLand(),()=>false);
  for(const item of [...guides,...sites.filter(site=>site.name)]) {
    const pin=sectMarkers.find(p=>p.name===item.name);
    assert.ok(pin,item.name);
    assert.equal(pin.kind,guides.includes(item)?'npc':'site');
    assert.deepEqual([pin.x,pin.y],[item.x,item.y]);
  }
  for(const pin of sectMarkers) {
    assert.ok(pin.x>=0 && pin.x<mapWidth && pin.y>=0 && pin.y<mapHeight,pin.name);
    assert.ok(canWalk(pin.x,pin.y),pin.name);
  }
});
