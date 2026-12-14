import assert from 'node:assert/strict';
import test from 'node:test';
import {flameFrame} from '../src/effects/lotus-fire.js';

test('Lotus fire has a seamless four-second clock independent of the render frame rate',()=>{
  for(const phase of [0,19,42,66]) {
    const indices=new Set();
    for(let i=0;i<120;i++) {
      const current=flameFrame(i/30,phase);
      indices.add(current.index);
      assert.deepEqual(flameFrame((i+120)/30,phase),current);
      assert.deepEqual(flameFrame((2*i+1)/60,phase),current);
      assert.ok(current.pulse>0 && current.pulse<=1);
      assert.ok(Math.abs(current.pulse-flameFrame((i+1)/30,phase).pulse)<.06);
    }
    assert.equal(indices.size,120);
  }
});

test('Phased braziers hold still with reduced effects',()=>{
  assert.notEqual(flameFrame(0,19).index,flameFrame(0,0).index);
  assert.deepEqual(flameFrame(.24,19,true),flameFrame(43,19,true));
});
