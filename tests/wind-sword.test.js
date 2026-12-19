import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {renderFlightBlade} from '../scripts/render-flight-blade.mjs';
import {drawWindSword,windSwordUrl,bladeWidth,bladeHeight,bladeDensity,flightViews,sealWidth,sealHeight,sealFrames,sealColumns} from '../src/effects/wind-sword.js';

test('Flight atlas matches the projected design for all eight views',()=>{
  assert.deepEqual(readFileSync(new URL(windSwordUrl)),renderFlightBlade());
});

test('The blade stays axis-aligned even when the particle trail rotates',t=>{
  const w=bladeWidth*bladeDensity,h=bladeHeight*bladeDensity;
  const old=globalThis.Image;
  globalThis.Image=class {naturalWidth=w;};
  t.after(()=>{if(old) globalThis.Image=old; else delete globalThis.Image;});
  let angle=0;
  const stack=[],frames=new Set();
  const draws=[];
  const ctx={
    save(){stack.push(angle);},restore(){angle=stack.pop();},
    scale(){},rotate(a){angle+=a;},fillRect(){},
    createLinearGradient(){return {addColorStop(){}};},
    drawImage(image,x,y,width,height){
      assert.equal(angle,0);
      assert.equal(this.imageSmoothingEnabled,false);
      draws.push([x,y,width,height]);
      if(y>=h*flightViews.length) return;
      assert.deepEqual([x,y,width,height],[0,flightViews.indexOf(direction)*h,w,h]);
      frames.add(y);
    }
  };
  let direction;
  for(direction of [1,2,3,4,-1,-2,-3,-4]) {
    for(const moving of [true,false]) drawWindSword(ctx,direction,0,2,moving);
  }
  direction=1;
  for(let i=0;i<=sealFrames;i++) {
    draws.length=0;
    drawWindSword(ctx,direction,i/12,2,false);
    const f=i%sealFrames, sw=sealWidth*bladeDensity, sh=sealHeight*bladeDensity;
    assert.deepEqual(draws,[
      [(f%sealColumns)*sw,h*8+Math.floor(f/sealColumns)*sh,sw,sh],
      [0,0,w,h]
    ]);
  }
  assert.equal(stack.length,0);
  assert.equal(frames.size,8);
});
