import assert from 'node:assert/strict';
import test from 'node:test';
import {drawStaticSprite,smallSprite} from '../src/maps/tong-mon/static-sprite.js';

test('Shared garden art survives a changing camera scale without repainting',t=>{
  const original=globalThis.document;
  t.after(()=>{
    if(original===undefined) delete globalThis.document;
    else globalThis.document=original;
  });
  let paints=0;
  const calls=[];
  globalThis.document={createElement:()=>({getContext:()=>({setTransform(){}})})};
  const sprite=smallSprite(32,35,2,()=>paints++);
  const ctx={imageSmoothingEnabled:false,drawImage(...args){calls.push(args);}};
  for(const scale of [2.3,2.42,2.6,3]) {
    ctx.getTransform=()=>({a:scale,d:scale});
    sprite(ctx,679,1550);
    sprite(ctx,713,1642);
  }
  assert.equal(paints,1);
  assert.equal(calls.length,8);
  assert.ok(calls.every(call=>call[0]===calls[0][0]));
  assert.deepEqual(calls[0].slice(1),[663,1515,32,37]);
  assert.deepEqual(calls[1].slice(1),[697,1607,32,37]);
  assert.equal(ctx.imageSmoothingEnabled,false);
});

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
