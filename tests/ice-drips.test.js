import assert from 'node:assert/strict';
import test from 'node:test';
import {graphics} from '../src/engine/graphics.js';
import {createGroves} from '../src/maps/dong-bang-mach/groves.js';
import {eaves} from '../src/maps/dong-bang-mach/halls-temple.js';
import {createCaveDrips,impactAge,dropHeight} from '../src/maps/dong-bang-mach/lake-drips.js';
import {createFireflies} from '../src/maps/dong-bang-mach/cave-fireflies.js';
import {bankField,canWalk,gardenStreamAt,isBossRoom,mineRail,projectY,temple} from '../src/maps/dong-bang-mach/layout.js';

const groves=createGroves();
const {pools,hangers}=createCaveDrips(groves,eaves);

test('Vũng nước có nền đỡ, tránh đường ray, lòng suối và mặt băng giao chiến',()=>{
  const stages=new Set();
  for(const {x,y,py,rim,stage,mirror} of pools){
    stages.add(stage);
    assert.ok(canWalk(x,y));
    assert.ok(Math.abs(projectY(x,y)-py)<.005);
    if(mirror)assert.ok(mirror.py<py);
    for(const [u,v] of rim){
      assert.ok(bankField(x+u,y+v)>10);
      assert.ok(!isBossRoom(x+u,y+v)&&!gardenStreamAt(x+u,y+v));
      assert.ok(!mineRail.some(([a,b])=>Math.abs(a-x-u)<38&&Math.abs(b-y-v)<29));
    }
  }
  assert.equal(stages.size,7);
  assert.ok(pools.some(p=>p.mirror));
});

test('Chân nhũ trùng mép đá hoặc mái cổng, đầu nhũ thẳng đứng trên điểm nước chạm',()=>{
  const attached=pools.filter(p=>p.source);
  assert.equal(attached.length,hangers.length);
  assert.equal(hangers.filter(h=>h.y===temple.y).length,2);
  assert.ok(attached.length>eaves.length);
  for(const [i,p] of attached.entries()){
    const {x,y}=hangers[i],ledge=p.source;
    const lip=y===temple.y?eaves.find(e=>e.dx===ledge.dx):groves.find(o=>o.x===x&&o.y===y)?.ledge;
    assert.ok(lip);
    assert.ok(Math.abs(x+lip.dx-p.x)<.001);
    assert.ok(Math.abs(projectY(x,y)+lip.dy+lip.length+p.height-p.py)<.001);
  }
});

test('Giọt rơi nhanh dần và gợn bắt đầu đúng khung hình tiếp nước qua cả hai nhịp',()=>{
  for(const p of pools){
    const {height,flight,interval,pause,phase}=p;
    assert.equal(dropHeight(p,-flight),height);
    assert.ok(Math.abs(dropHeight(p,-flight*.5)-.75*height)<.001);
    assert.equal(dropHeight(p,0),0);
    for(const delay of [0,interval,interval+pause]){
      const t=interval+pause-phase+delay;
      for(const dt of [-flight,-.016,.016,.9])assert.ok(Math.abs(impactAge(p,t+dt)-dt)<.001);
    }
  }
});

test('Đom đóm và giọt nước tôn trọng giới hạn camera, giảm chuyển động và mức hạt bằng 0',()=>{
  const draw=createFireflies(pools);
  const env={bounds:{left:-2000,right:-1000,top:-2000,bottom:-1000},time:3,hero:temple};
  const drips=createCaveDrips(groves,eaves);
  const unused={};
  drips.ground(unused,env);
  draw(unused,env);
  env.bounds={left:1900,right:3300,top:8600,bottom:9600};
  draw(unused,{...env,reduced:true});
  const count=graphics.particles;
  try{
    graphics.particles=0;
    draw(unused,env);
  }finally{
    graphics.particles=count;
  }
});
