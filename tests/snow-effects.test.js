import test from 'node:test';
import assert from 'node:assert/strict';
import {createSnowEffects} from '../src/effects/snow-effects.js';
import {techniques} from '../src/skills/sword-combo.js';
import {createSnowBridge} from '../src/maps/snow-bridge.js';

// The fake canvas deliberately has no getImageData: opening the map or
// clearing snow on a sword swing should never read back the whole terrain.
function canvasFixture(t) {
  const original=globalThis.document;
  t.after(()=>{
    if(original===undefined) delete globalThis.document;
    else globalThis.document=original;
  });
  const created=[],drawn=[];
  const noop=()=>{};
  const ctx={
    setTransform:noop,scale:noop,translate:noop,beginPath:noop,closePath:noop,ellipse:noop,
    lineTo:noop,fill:noop,stroke:noop,fillRect:noop,save:noop,restore:noop,
    createRadialGradient:()=>({addColorStop:noop}),
    createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:noop,
    drawImage(image,...args){drawn.push({image,args});}
  };
  globalThis.document={createElement(){
    const image={getContext:()=>({...ctx})};
    created.push(image);
    return image;
  }};
  return {created,drawn,ctx};
}

test('Snow clears only in visible cells, reuses soil patches at a fractional scale, then fills back in',t=>{
  const {created,drawn,ctx}=canvasFixture(t);
  const ground={width:3900,height:2910};
  const world={mapWidth:2600,mapHeight:1940,sceneryScale:1.5,ground,
    objects:[],terrainNoise:()=>0,surfaceHeightAt:()=>0,atOpenRiver:()=>false,leavesFootprint:()=>true};
  const fx=createSnowEffects(ctx,world,{x:2420,y:1900},{matches:false});
  fx.beginSwordWind(techniques[2],1,2);
  for(let i=0;i<20;i++) fx.update(1/60);
  fx.drawExposedGround(0,0,640,360);
  assert.equal(drawn.length,0);
  fx.drawExposedGround(1960,1580,640,360);
  const patches=drawn.filter(({image})=>image===ground);
  assert.ok(patches.length>1);
  for(const {args:[x,y,w,h]} of patches) {
    assert.ok(x>=(2420-64)*1.5 && y>=1800*1.5 && w<=96 && h<=96);
    assert.ok(x+w<=ground.width && y+h<=ground.height);
  }
  for(const {image,args} of drawn) if(image!==ground) {
    const [sx,sy,w,h,x,y]=args;
    assert.ok(sx+w<=image.width && sy+h<=image.height);
    assert.ok(x+w<=2600 && y+h<=1940);
  }
  assert.ok(created.every(image=>image.width<=100 && image.height<=100));
  drawn.length=0;
  fx.drawExposedGround(1960,1580,640,360);
  assert.ok(drawn.length>0 && drawn.every(({image})=>image!==ground));
  fx.update(7);
  drawn.length=0;
  fx.drawExposedGround(1960,1580,640,360);
  assert.equal(drawn.length,0);
});

test('Patrol bridge deck and both rails use the same foot heights and retain their cached art',t=>{
  const {created,ctx}=canvasFixture(t);
  const samples=new Set();
  const bridge=createSnowBridge(42,9,x=>{
    assert.ok(x>=-42 && x<=42);
    samples.add(x);
    return Math.min(7,(42-Math.abs(x))*7/12);
  });
  function frame(time) {
    bridge.deck(ctx,230,292);
    bridge.drawRail(ctx,230,283,true,time);
    bridge.drawRail(ctx,230,301,false,time);
  }
  frame(0);
  for(const x of [-42,-38,-30,0,30,38,42]) assert.ok(samples.has(x));
  const count=created.length;
  samples.clear();
  frame(1.25);
  assert.equal(samples.size,0);
  assert.equal(created.length,count);
});
