import test from 'node:test';
import assert from 'node:assert/strict';
import {raster} from '../src/characters/beast-frames.js';
import {directions} from '../src/characters/directions.js';

test('Tám nhánh có dáng riêng, đủ hướng và chuyển động ở cả hai bậc',()=>{
 for(const tier of [4,5]) for(const direction of Object.keys(directions)){
  const shapes=new Set();
  for(const kind of ['deer','crane','kun','tiger']) for(const path of [1,2]){
   const mask=(step,run)=>{
    const {seat,back,front}=raster(kind,path,direction,step,run,tier);
    assert.ok(seat>0);
    const bits=Buffer.alloc(back.length/4);
    for(let i=0;i<bits.length;i++) bits[i]=back[4*i+3]||front[4*i+3];
    assert.ok(bits.includes(255));
    return bits.toString('base64');
   };
   const idle=mask(0,0);
   shapes.add(idle);
   assert.ok(mask(2,1)!==idle);
   assert.ok(mask(6,1)!==mask(2,1));
  }
  assert.equal(shapes.size,8);
 }
});
