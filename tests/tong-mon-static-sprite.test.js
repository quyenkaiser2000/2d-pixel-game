import assert from 'node:assert/strict';
import test from 'node:test';
import {drawStaticSprite} from '../src/maps/tong-mon/static-sprite.js';

test('Tông Môn reuses the raster only on the same pixel grid',t=>{
  const original=globalThis.document;
  t.after(()=>{
    if(original===undefined) delete globalThis.document;
    else globalThis.document=original;
  });
  const draws=[],source={width:600,height:300};
  const camera={a:2,b:0,c:0,d:2,e:-20,f:-40};
  const ctx={
    imageSmoothingEnabled:true,imageSmoothingQuality:'low',
    getTransform:()=>camera,save(){},restore(){},setTransform(){},
    drawImage(...args){draws.push(args);}
  };
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  function frame() {
    drawStaticSprite(ctx,source,12.25,23,200,100);
    return draws.at(-1);
  }
  assert.equal(frame()[0],source);
  const [copy,x,y]=frame();
  assert.notEqual(copy,source);
  camera.e+=7;
  assert.deepEqual(frame(),[copy,x+7,y]);
  camera.f+=.5;
  assert.equal(frame()[0],source);
  camera.f-=.5;
  ctx.imageSmoothingEnabled=false;
  assert.equal(frame()[0],source);
  ctx.imageSmoothingEnabled=true;
  camera.a=camera.d=1.5;
  assert.equal(frame()[0],source);
  assert.notEqual(frame()[0],copy);
});
