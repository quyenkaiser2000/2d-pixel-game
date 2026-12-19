import test from 'node:test';
import assert from 'node:assert/strict';
import {drawLotusFlight,drawLotusFront,lotusStyles} from '../src/effects/lotus-flight.js';

test('Phi Đài giữ chỗ ngồi cố định, ảnh đài dưới quay cùng trận pháp ở cả năm tầng',t=>{
  globalThis.document={createElement:()=>({getContext:()=>({fillRect(){}})})};
  globalThis.Image=class {naturalWidth=160;};
  t.after(()=>{delete globalThis.document;delete globalThis.Image;});
  function layers(time,level,direction) {
    const draws=[],stack=[];
    let angle=0;
    const ctx={
      save(){stack.push(angle);},restore(){angle=stack.pop();},
      beginPath(){},moveTo(){},lineTo(){},closePath(){},clip(){this.clipped=true;},
      translate(){},scale(){},rotate(a){angle+=a;},globalAlpha:1,fillRect(){},
      drawImage(...args){draws.push({angle,args});}
    };
    drawLotusFlight(ctx,direction,time,level,true);
    assert.equal(ctx.imageSmoothingEnabled,false);
    const seat=draws.at(-1);
    drawLotusFront(ctx,level);
    assert.equal(ctx.clipped,true);
    assert.deepEqual(draws.pop(),seat);
    assert.equal(stack.length,0);
    return {ring:draws[0].args[0],base:draws.at(-2),seat:draws.at(-1)};
  }
  assert.equal(lotusStyles.length,5);
  for(let level=1;level<=5;level++) {
    const first=layers(0,level,2);
    assert.match(first.base.args[0].src,/lotus-base\.png$/);
    assert.match(first.seat.args[0].src,/lotus-flight\.png\?v=2$/);
    assert.equal(first.seat.angle,0);
    assert.deepEqual(first.seat.args.slice(3,5),[240,92]);
    assert.equal(first.seat.args[7],96);
    const rings=new Set();
    for(let i=0;i<384;i++) {
      const {ring,base,seat}=layers(i/12,level,-3);
      rings.add(ring);
      assert.deepEqual(seat,first.seat);
      assert.equal(seat.args[2],(level-1)*92);
      assert.equal(base.args[2],(level-1)*160);
      assert.equal(base.angle,i*2*Math.PI/384);
      if(i%48===0) assert.equal(ring,first.ring);
    }
    assert.equal(rings.size,48);
    assert.equal(layers(32,level,1).base.angle,0);
  }
});
