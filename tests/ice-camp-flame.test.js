import assert from 'node:assert/strict';
import test from 'node:test';
import {graphics} from '../src/engine/graphics.js';
import {campHeat} from '../src/maps/dong-bang-mach/camp-flame.js';

test('Ánh bếp dao động liên tục và đứng yên khi giảm chuyển động',()=>{
  const values=Array.from({length:1500},(_,i)=>campHeat(i/60,false));
  assert.ok(Math.min(...values)>.84&&Math.max(...values)<1.13);
  assert.ok(Math.max(...values)-Math.min(...values)>.12);
  for(let i=1;i<values.length;i++){
    assert.ok(Math.abs(values[i]-values[i-1])<.055);
    assert.equal(campHeat(i/60,true),1);
  }
});

test('Hai lớp lửa bám hai hàng củi, không lệ thuộc FPS và giữ độ mờ của nhân vật',async t=>{
  // Isolate the two lazy canvas caches from the other rendering tests.
  const {drawCampFlame}=await import('../src/maps/dong-bang-mach/camp-flame.js?test');
  const old=globalThis.document,prefs={...graphics};
  t.after(()=>{
    Object.assign(graphics,prefs);
    if(old)globalThis.document=old;else delete globalThis.document;
  });
  let allocated=0;
  globalThis.document={createElement(){
    allocated++;
    const img={getContext:()=>({
      createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
      putImageData({data}){img.data=data;}
    })};
    return img;
  }};
  Object.assign(graphics,{light:false,mist:false,particles:0});
  let frame;
  const g={globalAlpha:.28,save(){},restore(){},drawImage({data,width},x,y){
    assert.equal(this.globalAlpha,.28);
    const first=data.findIndex(v=>v>0),last=data.findLastIndex(v=>v>0);
    assert.ok(first>0);
    frame={top:y+Math.floor(first/(4*width)),base:y+Math.floor(last/(4*width)),data:data.slice()};
  }};
  function sample(time,front,reduced=false){
    drawCampFlame(g,{time,reduced},front);
    return frame;
  }
  for(const front of [false,true]){
    const start=sample(.35,front);
    assert.ok(front?start.base>0&&start.base<=4:start.base<0&&start.base>=-7);
    assert.ok(front?start.top>-45&&start.top<-14:start.top>-96&&start.top<-44);
    assert.notDeepEqual(sample(1.25,front).data,start.data);
    assert.deepEqual(sample(.35,front).data,start.data);
    assert.deepEqual(sample(4,front,true).data,sample(71,front,true).data);
  }
  assert.equal(allocated,2);
});
