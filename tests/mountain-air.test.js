import assert from 'node:assert/strict';
import test from 'node:test';
import {createCloudLight,makeCloudMask,sampleCloud,vaporNoise} from '../src/effects/cloud-light.js';

test('Cloud density interpolates across both texture edges, including negative camera coordinates',()=>{
  const mask=makeCloudMask(72183);
  const noise=vaporNoise(72183);
  for(const [u,v] of [[-.17,.99],[.41,-.132],[0,0],[.5,.5]]) {
    assert.ok(Math.abs(noise(u,v)-noise(u-2,v+3))<1e-10);
    assert.ok(Math.abs(sampleCloud(mask,u,v)-sampleCloud(mask,u+3,v-2))<1e-10);
    for(const [x,y] of [[u,0],[0,v]]) {
      assert.ok(Math.abs(sampleCloud(mask,x-1e-8,y-1e-8)-sampleCloud(mask,x+1e-8,y+1e-8))<.00001);
    }
  }
});

test('Shadows and direct light agree at the same world point while the camera moves',t=>{
  const original=globalThis.document;
  t.after(()=>{
    if(original===undefined) delete globalThis.document;
    else globalThis.document=original;
  });
  globalThis.document={createElement:()=>({
    getContext(){return {
      createImageData:(w,h)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)}),
      putImageData:tex=>{this.alpha={...tex,data:tex.data.filter((_,i)=>i%4===3)};}
    };}
  })};
  const noop=()=>{};
  const g={
    createPattern:image=>image.alpha,save:noop,restore:noop,fillRect:noop,
    translate(x,y){this.x=x;this.y=y;},scale(x,y){this.w=x*this.fillWidth;this.h=y*this.fillHeight;},
    fillWidth:192,fillHeight:100,
    light(x,y){return 1-this.globalAlpha*sampleCloud(this.fillStyle,(x-this.x)/this.w,(y-this.y)/this.h);}
  };
  for(const [seed,x,y] of [[88123,640,450],[72183,1700,1940]]) {
    const frame=createCloudLight(seed,0);
    const samples=[];
    for(let i=0;i<135;i++) {
      const sky=frame(i,false);
      const bounds={x:x-i,y:y-81,width:378,height:300};
      sky.drawGround(g,bounds);
      const ground=g.light(x,y);
      sky.drawCanopy(g,bounds);
      assert.ok(Math.abs(sky.sunlightAt(x,y)-ground*g.light(x,y))<.005);
      samples.push(sky.sunlightAt(x,y));
    }
    assert.ok(Math.max(...samples)-Math.min(...samples)>.18);
    assert.equal(frame(1,true).sunlightAt(x,y),frame(93,true).sunlightAt(x,y));
  }
});
