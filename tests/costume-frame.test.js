import test from 'node:test';
import assert from 'node:assert/strict';
import {createHeroineArt} from '../src/characters/heroine-art.js';
import {drawCostumeFrame} from '../src/characters/costume-frame.js';

function context(a, b=0) {
  return {
    getTransform:()=>({a,b,c:0,d:Math.abs(a),e:1023.8,f:490.98}),
    setTransform(...args){ this.transform=args; },
    drawImage(...args){ this.draw=args; }
  };
}

test('Trúc Ảnh uses a shared reduced frame and a stable foot anchor at +25%',t=>{
  let reads=0;
  const buffer={
    drawImage(){},
    getImageData(x,y,w,h){reads++;return {data:new Uint8ClampedArray(w*h*4)};},
    putImageData(){}
  };
  globalThis.document={createElement:()=>({getContext:()=>buffer})};
  t.after(()=>{delete globalThis.document;});
  const sheet={};
  const draw=(a,sx=0)=>{
    const ctx=context(a);
    drawCostumeFrame(ctx,sheet,sx,0,144,168,-22.56,-46.06,45.12,52.64);
    return ctx;
  };
  const first=draw(2.455);
  assert.deepEqual(first.transform,[1,0,0,1,969,378]);
  assert.equal(first.draw[0].height,129);
  assert.equal(first.imageSmoothingEnabled,false);
  assert.equal(draw(2.455).draw[0],first.draw[0]);
  assert.equal(reads,1);
  assert.notEqual(draw(2.455,144).draw[0],first.draw[0]);
  assert.notEqual(draw(2.2).draw[0],first.draw[0]);
});

test('Mirrored attacks retain direction and enlarged pixel art bypasses resampling',()=>{
  const ctx=context(-4), sheet={};
  drawCostumeFrame(ctx,sheet,216,0,216,192,-36,-52,72,64);
  assert.deepEqual(ctx.transform,[-1,0,0,1,1168,283]);
  assert.deepEqual(ctx.draw,[sheet,216,0,216,192,0,0,288,256]);
  const tilted=context(2,.2);
  drawCostumeFrame(tilted,sheet,216,0,216,192,-36,-52,72,64);
  assert.equal(tilted.transform,undefined);
  assert.deepEqual(tilted.draw,[sheet,216,0,216,192,-36,-52,72,64]);
});

test('Lam Phong uses the 288px front idle without shifting the feet or changing walk frames',()=>{
  const ctx={...context(6),save(){},restore(){}};
  const azureMotion={naturalWidth:2304,naturalHeight:1344};
  const azureIdle={naturalWidth:288,naturalHeight:336};
  const art=createHeroineArt(ctx,{azureMotion,azureIdle},{appearance:'male',skin:'lam-phong'});
  art.drawWalkingHero(2,0);
  assert.deepEqual(ctx.draw,[azureIdle,0,0,288,336,0,0,288,336]);
  const anchor=ctx.transform;
  art.drawWalkingHero(2,7);
  assert.deepEqual(ctx.transform,anchor);
  assert.equal(ctx.draw[0],azureMotion);
  art.drawWalkingHero(3,0);
  assert.equal(ctx.draw[0],azureMotion);
});

test('Trúc Ảnh uses the new sword and idle anchors only while facing forward at rest',()=>{
  const ctx={...context(7),save(){},restore(){}};
  const heroineBamboo={naturalWidth:2304,naturalHeight:1344};
  const heroineBambooIdle={naturalWidth:288,naturalHeight:336};
  const player={appearance:'female',skin:'truc-anh'};
  let blade;
  const art=createHeroineArt(ctx,{heroineBamboo,heroineBambooIdle},player,
    (_,x,y,tx,ty)=>{blade=[x,y,tx,ty];});
  art.drawWalkingHero(2,0,'sword',1);
  assert.deepEqual(ctx.draw.slice(0,5),[heroineBambooIdle,0,0,288,336]);
  assert.deepEqual(blade,[-17,-29,-33,-8].map(v=>v*.47));
  const anchor=ctx.transform;
  art.drawWalkingHero(2,7,'sword',1);
  assert.deepEqual(ctx.transform,anchor);
  assert.equal(ctx.draw[0],heroineBamboo);
  assert.deepEqual(blade,[-16,-30,-33,-10].map(v=>v*.47));
  art.drawWalkingHero(-3,0);
  assert.equal(ctx.draw[0],heroineBamboo);
});
