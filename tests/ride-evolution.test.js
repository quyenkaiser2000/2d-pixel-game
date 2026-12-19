import test from 'node:test';
import assert from 'node:assert/strict';
import {rideMotion,rideStyle,bodyFrame} from '../src/characters/ride-evolution.js';
import {drawTiger} from '../src/characters/tiger-art.js';
import {drawCrane} from '../src/characters/crane-flight-art.js';
import {drawDeer} from '../src/characters/deer-art.js';
import {createKunMotion} from '../src/characters/kun-motion.js';
import {createConMotion} from '../src/characters/con-pair-motion.js';
import {craneMounts,tigerMounts,deerMounts,craneAtlasNames,tigerAtlasNames,deerAtlasNames} from '../src/characters/mounts.js';

function context(log) {
  return new Proxy({globalAlpha:1,getTransform:()=>({a:1,b:0,c:0,d:1,e:0,f:0})},{
    get(target,key) {
      if (key in target) return target[key];
      return (...args)=>{
        for(const x of args) if(typeof x==='number') assert.ok(Number.isFinite(x),key);
        log.push([key,...args]);
      };
    }
  });
}
test('Tám nhánh có đường chuyển động riêng và giữ yên khi giảm hiệu ứng',()=>{
  for(const direction of [1,-1,2,-2,3,-3,4,-4]) {
    const signatures=new Set();
    for(const kind of ['deer','tiger','crane','kun']) for(const ridePath of [1,2]) {
      const hero={direction,ridePath,stride:1};
      const sample=(time,reduced)=>{
        const log=[];
        rideMotion(context(log),hero,kind,time,reduced,-46,time);
        return JSON.stringify(log);
      };
      assert.equal(sample(.3,true),sample(.9,true));
      assert.notEqual(sample(.3,false),sample(.9,false));
      signatures.add(sample(.3,false));
    }
    assert.equal(signatures.size,8);
  }
});
test('Hổ, Hạc và Lộc có chu kỳ khung riêng cho bậc IV và V',()=>{
  for(const [draw,mounts,names] of [[drawTiger,tigerMounts,tigerAtlasNames],[drawCrane,craneMounts,craneAtlasNames],[drawDeer,deerMounts,deerAtlasNames]]) {
    for (const rank of [3,4]) {
      const sample=ridePath=>{
        const hero={mounted:mounts[rank].id,ridePath,stride:1,direction:1};
        const art={moonDeer:{},[names[rank]]:{},[names[1]]:{}};
        const log=[],ctx=context(log),frames=[];
        for(let i=0;i<40;i++){
          log.length=0;
          draw(ctx,art,hero,i/25,false,false);
          frames.push(log.find(e=>e[0]==='drawImage').slice(2,6));
        }
        return frames;
      };
      assert.notDeepEqual(sample(1),sample(2));
    }
  }
});
test('Côn IV và V bơi theo nhịp nhánh; thú chưa phân nhánh giữ nguyên ảnh',()=>{
  const sample=ridePath=>{
    const young=createKunMotion(),adult=createConMotion();
    const hero={ridePath,stride:1,direction:3};
    return Array.from({length:30},(_,i)=>[young(hero,3,i/30,false).index,adult(i/30,true,false,ridePath===1?1.2:.82)]);
  };
  for(const i of [0,1]) assert.notDeepEqual(sample(1).map(row=>row[i]),sample(2).map(row=>row[i]));
  const log=[],frame=[{},1,2,3,4,5,6,7,8];
  bodyFrame(context(log),rideStyle('kun',0),...frame);
  assert.deepEqual(log,[['drawImage',...frame]]);
});
