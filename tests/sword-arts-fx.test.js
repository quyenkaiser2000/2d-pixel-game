import test from 'node:test';
import assert from 'node:assert/strict';
import {drawSwordArts} from '../src/effects/sword-arts-fx.js';
import {swordArts} from '../src/skills/sword-arts.js';

const original={}, pixel={};
function sample(action,age,layer,reduced=false,empowered=false) {
  const calls=[], stack=[];
  const ctx={
    globalAlpha:1, imageSmoothingEnabled:true,
    save(){ stack.push([this.globalAlpha,this.imageSmoothingEnabled]); },
    restore(){ [this.globalAlpha,this.imageSmoothingEnabled]=stack.pop(); },
    translate(x,y){ assert.ok(Number.isFinite(x) && Number.isFinite(y)); },
    rotate(angle){ assert.ok(Number.isFinite(angle)); },
    drawImage(atlas,u,v,w,h,x,y,dw,dh) {
      assert.equal(this.imageSmoothingEnabled,false);
      calls.push({atlas,u,v,w,h,dw,dh});
    }
  };
  const cast={action,age,origin:{x:1,y:2},x:42,y:56,markedTargets:[],empowered};
  drawSwordArts(ctx,undefined,layer,[cast],original,pixel,reduced);
  assert.equal(ctx.imageSmoothingEnabled,true);
  assert.equal(stack.length,0);
  return calls;
}

test('Hai chiêu phát đủ 16 khung nổ từ lúc trúng đòn, kể cả khi giảm hiệu ứng',()=>{
  for (const action of ['myriad-swords','star-vortex']) {
    const {impactAt,life}=swordArts[action].effect;
    for (const reduced of [false,true]) {
      const frames=new Set();
      for (let age=impactAt-1/60;age<life;age+=1/60) {
        const calls=sample(action,age,'front',reduced);
        assert.ok(calls.every(c=>c.atlas===pixel));
        const burst=calls.find(c=>c.w===224 && c.h===176);
        if(age<impactAt) assert.ok(!burst);
        if(!burst) continue;
        assert.deepEqual([burst.dw,burst.dh],[224,176]);
        frames.add(burst.v+','+burst.u);
      }
      assert.equal(frames.size,16);
      assert.deepEqual(sample(action,life,'front',reduced),[]);
    }
  }
});

test('Tinh Hà giữ viền báo tầm khi 24 khung xoáy thu vào tâm dưới chân mục tiêu',()=>{
  const {impactAt}=swordArts['star-vortex'].effect;
  const frames=new Set(),sizes=[];
  for(let i=36;i<impactAt*60;i++){
    const stamps=sample('star-vortex',i/60,'back');
    assert.ok(stamps.every(c=>c.atlas===pixel));
    const edge=stamps.find(c=>c.h===208);
    assert.deepEqual([edge.dw,edge.dh],[208,208]);
    const flow=stamps.find(c=>c.w===224 && c.v<1584);
    frames.add(flow.u+','+flow.v);
    sizes.push(flow.dw);
  }
  assert.equal(frames.size,24);
  assert.ok(sizes.at(-1)<sizes[0]*.25);
});

test('Nhất Kiếm Cách Thế vẫn dùng bộ sprite ban đầu',()=>{
  const hit=sample('rift-slash',swordArts['rift-slash'].effect.impactAt+.06,'front');
  assert.ok(hit.length && hit.every(c=>c.atlas===original));
});

test('Kiếm Ý thêm lớp riêng phía sau nhân vật, giữ nguyên báo tầm và giảm số hạt khi giảm hiệu ứng',()=>{
  for (const {action,effect} of Object.values(swordArts)) {
    for (const age of [effect.impactAt*.6,effect.impactAt+.08]) {
      let count;
      for (const reduced of [false,true]) {
        const plain=sample(action,age,'back',reduced);
        const powered=sample(action,age,'back',reduced,true);
        const extra=powered.length-plain.length;
        assert.ok(extra>0,action);
        if (reduced) assert.ok(extra<count,action);
        count=extra;
        assert.deepEqual(powered.filter(c=>c.h===208),plain.filter(c=>c.h===208));
        assert.deepEqual(sample(action,age,'front',reduced,true),sample(action,age,'front',reduced));
        assert.deepEqual(sample(action,effect.life,'back',reduced,true),[]);
      }
    }
  }
});
