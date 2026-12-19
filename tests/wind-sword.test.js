import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {renderFlightBlade} from '../scripts/render-flight-blade.mjs';
import {drawWindSword,windStyles,windSwordUrl,bladeWidth,bladeHeight,bladeDensity,flightViews,sealWidth,sealHeight,sealFrames,sealColumns} from '../src/effects/wind-sword.js';

test('Flight atlas matches the projected design for all eight views',()=>{
  assert.deepEqual(readFileSync(new URL(windSwordUrl)),renderFlightBlade());
});

test('The blade stays axis-aligned even when the particle trail rotates',t=>{
  const w=bladeWidth*bladeDensity,h=bladeHeight*bladeDensity;
  assert.equal(windStyles.length,5);
  const old=globalThis.Image;
  globalThis.Image=class {naturalWidth=w*windStyles.length;};
  t.after(()=>{if(old) globalThis.Image=old; else delete globalThis.Image;});
  let angle=0,level;
  const stack=[],frames=new Set();
  const draws=[];
  const ctx={globalAlpha:1,
    save(){stack.push(angle);},restore(){angle=stack.pop();},
    scale(){},rotate(a){angle+=a;},fillRect(){},
    createLinearGradient(){return {addColorStop(){}};},
    drawImage(image,x,y,width,height){
      assert.equal(angle,0);
      assert.equal(this.imageSmoothingEnabled,false);
      draws.push([x,y,width,height]);
      if(y>=h*flightViews.length) return;
      assert.deepEqual([x,y,width,height],[(level-1)*w,flightViews.indexOf(direction)*h,w,h]);
      frames.add([x,y].join());
    }
  };
  let direction;
  for(level=1;level<=windStyles.length;level++) {
    for(direction of flightViews) {
      for(const moving of [true,false]) drawWindSword(ctx,direction,0,level,moving);
    }
    direction=1;
    const column=(level-1)*w;
    for(let i=0;i<=sealFrames;i++) {
      draws.length=0;
      drawWindSword(ctx,direction,i/12,level,false);
      const f=i%sealFrames, sw=sealWidth*bladeDensity, sh=sealHeight*bladeDensity;
      assert.deepEqual(draws,[
        [column+(f%sealColumns)*sw,h*8+Math.floor(f/sealColumns)*sh,sw,sh],
        [column,0,w,h]
      ]);
    }
  }
  assert.equal(stack.length,0);
  assert.equal(frames.size,40);
});
