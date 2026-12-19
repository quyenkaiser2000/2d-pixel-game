import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {renderFlightBlade} from '../scripts/render-flight-blade.mjs';
import {drawWindSword,windSwordUrl,bladeWidth,bladeHeight,bladeDensity,flightViews} from '../src/effects/wind-sword.js';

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
  const ctx={
    save(){stack.push(angle);},restore(){angle=stack.pop();},
    scale(){},rotate(a){angle+=a;},fillRect(){},
    createLinearGradient(){return {addColorStop(){}};},
    drawImage(image,x,y,width,height){
      assert.equal(angle,0);
      assert.equal(this.imageSmoothingEnabled,false);
      assert.deepEqual([x,y,width,height],[0,flightViews.indexOf(direction)*h,w,h]);
      frames.add(y);
    }
  };
  let direction;
  for(direction of [1,2,3,4,-1,-2,-3,-4]) {
    for(const moving of [true,false]) drawWindSword(ctx,direction,0,2,moving);
  }
  assert.equal(stack.length,0);
  assert.equal(frames.size,8);
});
