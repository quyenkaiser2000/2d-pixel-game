import test from 'node:test';
import assert from 'node:assert/strict';
import {footProfile,footSurface} from '../src/maps/snow-cliff-foot.js';
import {valleyLayout} from '../src/maps/snow-valley.js';
import {createMap} from '../src/maps/snow-forest.js';
import {hotSpring} from '../src/maps/snow-expansion.js';

test('Each snow cliff meets its physical footprint and tapers to the two ends',()=>{
  const ranges=valleyLayout().objects.filter(o=>o.type==='crag');
  assert.equal(ranges.length,22);
  for(const cliff of ranges) {
    const {rx,ry}=cliff;
    const profile=footProfile(cliff);
    for(let x=-rx;x<=rx;x++) {
      const depth=profile(x);
      assert.ok(depth>=0 && depth+23<cliff.cullBelow);
      const expected=ry*Math.sqrt(1-(x/rx)**2);
      assert.ok(Math.abs(depth-expected)<3.3);
    }
    assert.equal(profile(-rx),0);
    assert.equal(profile(rx),0);
  }
});

test('Warm spring, paving, gravel, ice and powder have different cliff contact treatments',()=>{
  assert.equal(footSurface(hotSpring.x,hotSpring.y),'water');
  assert.equal(footSurface(1570,1001),'stone');
  assert.equal(footSurface(895,170),'ice');
  assert.equal(footSurface(1270,666),'gravel');
  assert.equal(footSurface(722,730),'snow');
});

test('Overlapping rocks keep both colliders and only show the larger stone',()=>{
  const map=createMap();
  const stones=map.objects.filter(o=>o.type==='rock');
  const buried=stones.filter(o=>o.buried);
  assert.ok(buried.length);
  for(const o of buried) {
    assert.ok(stones.some(p=>!p.buried && p.size>=o.size &&
      Math.abs(p.x-o.x)<4 && Math.abs(p.y-o.y)<2));
    assert.equal(map.canWalk(o.x,o.y),false);
  }
});
