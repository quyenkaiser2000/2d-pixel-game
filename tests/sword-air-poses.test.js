import test from 'node:test';
import assert from 'node:assert/strict';
import {directions} from '../src/characters/directions.js';
import {drawSwordAirPose} from '../src/characters/sword-air-poses.js';

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} ≠ ${b}`);

// Record each draw in the fighter's local space, including the boot pivot.
function sample(action,t,axis,tip) {
  let point=(x,y)=>[x,y];
  const passes=[], stack=[];
  const ctx={
    imageSmoothingEnabled:true,
    save(){stack.push([point,this.imageSmoothingEnabled]);},
    restore(){[point,this.imageSmoothingEnabled]=stack.pop();},
    beginPath(){},rect(){},clip(){},
    translate(x,y){this.transform(1,0,0,1,x,y);},
    transform(a,b,c,d,e,f) {
      const project=point;
      point=(x,y)=>project(a*x+c*y+e,b*x+d*y+f);
    }
  };
  const socket=drawSwordAirPose(ctx,action,t,axis,()=>{
    assert.equal(ctx.imageSmoothingEnabled,false);
    passes.push(point);
  },tip);
  assert.equal(stack.length,0);
  assert.equal(ctx.imageSmoothingEnabled,true);
  return {body:passes[0],feet:passes[1],socket};
}

test('Tư thế bật nhảy, lướt và Phá Phong liền mạch khi đổi pha ở tám hướng',()=>{
  for (const axis of Object.values(directions)) {
    for (const [first,next] of [['jump','land'],['dash','recover'],['load','lunge'],['lunge','recover']]) {
      for (const point of [[0,0],[0,-36],[20,-18]]) {
        assert.deepEqual(sample(first,1,axis).body(...point),sample(next,0,axis).body(...point));
      }
    }
    for (const action of ['land','recover']) {
      const {body}=sample(action,1,axis);
      assert.deepEqual(body(0,0),[0,0]);
      assert.deepEqual(body(3,-36),[3,-36]);
    }
  }
});

test('Khi nhảy, gót chân thu về sau rồi vươn ra đón đất, khớp gối không tách rời',()=>{
  for (const axis of Object.values(directions)) {
    for (const phase of [.23,.48,.8]) {
      const {body,feet}=sample('jump',phase,axis);
      const [x,y]=feet(0,0);
      assert.ok(y<0);
      if (axis.x) assert.ok((phase<.5 ? -1 : 1)*axis.x*x>0);
      for (const side of [-7,7]) {
        const knee=body(side,-8);
        const shin=feet(side,-8);
        near(knee[0],shin[0]);
        near(knee[1],shin[1]);
      }
    }
  }
});

test('Phá Phong giữ vệt kiếm tại mũi kiếm cả lúc ngắm lệch góc sprite',()=>{
  for (const axis of [...Object.values(directions),{x:-.6,y:.8}]) {
    for (const action of ['load','lunge']) {
      const tip=action==='load' ? [-16,-10] : [29,-24];
      for (let i=0;i<=20;i++) {
        const {socket,body}=sample(action,i/20,axis,tip);
        const [x,y]=body(...tip);
        near(socket[0],x);
        near(socket[1],y);
      }
    }
  }
});

test('Động tác hạ trọng tâm và phanh lướt giữ chân đúng mặt đất, không ảnh hưởng vị trí',()=>{
  for (const axis of Object.values(directions)) {
    for (const action of ['dash','load','lunge','land','recover']) {
      for (const t of [0,.3,.5,.75,1]) {
        const {body}=sample(action,t,axis);
        const [x,y]=body(0,0);
        near(x,0);
        if (action==='dash' || action==='lunge') assert.ok(y<=0 && y>=-1.3);
        else near(y,0);
      }
    }
  }
});
