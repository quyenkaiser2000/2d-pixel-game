import assert from 'node:assert/strict';
import {test} from 'node:test';
import {courtGardenSolidAt} from '../src/maps/tong-mon/court-gardens.js';
import {sacredPlantings} from '../src/maps/tong-mon/forest-layout.js';
import {gardens} from '../src/maps/tong-mon/plaza-layout.js';

test('Silver tree planters stop feet on the rim but leave their cut corners clear',()=>{
  for(const {x,y,w,h} of gardens.slice(0,2)) {
    for(const side of [-1,1]) {
      const edge=x+w/2+side*w/2;
      assert.ok(courtGardenSolidAt(edge,y+h/2));
      assert.ok(!courtGardenSolidAt(edge+side,y+h/2));
      for(const v of [y,y+h]) {
        assert.ok(courtGardenSolidAt(x+w/2,v));
        assert.ok(!courtGardenSolidAt(edge,v));
      }
      assert.ok(courtGardenSolidAt(edge-side*10,y+8));
      assert.ok(!courtGardenSolidAt(edge-side*10,y+7));
    }
  }
});

test('Thanh Tâm stonework encloses the whole root seal and leaves the pond passage open',()=>{
  const {x,y,planter:{rx,ry,dy}}=sacredPlantings.find(tree=>tree.id==='thanh-tam');
  for(let i=0;i<64;i++) {
    const a=i*Math.PI/32;
    assert.ok(courtGardenSolidAt(x+rx*Math.cos(a),y+dy+ry*Math.sin(a)));
  }
  for(let py=917;py<=1069;py++) assert.ok(!courtGardenSolidAt(1437,py));
});
