import assert from 'node:assert/strict';
import test from 'node:test';
import {graphics} from '../src/engine/graphics.js';
import {projectY} from '../src/maps/dong-bang-mach/layout.js';
import {createBreathPuffs} from '../src/maps/dong-bang-mach/cold-breath.js';

function sequence(fields={},hz=60){
  const hero={x:1470,y:8435,direction:1,hp:100,...fields};
  const update=createBreathPuffs();
  let frame=0;
  const tick=options=>update({hero,time:frame++/hz,dt:1/hz,...options});
  tick();
  function advance(n){
    let puffs;
    for(let j=0;j<n;j++)puffs=tick();
    return puffs;
  }
  return {hero,tick,advance};
}

test('Hơi lạnh xuất phát đúng hướng, cao độ chân và độ nâng của nhân vật',()=>{
  for(const direction of [-1,1]){
    const {hero,advance}=sequence({direction,jumpHeight:34});
    assert.equal(advance(18).length,0);
    const [first]=advance(14);
    assert.ok((first.ox-hero.x)*direction>0&&(first.x-first.ox)*direction>0);
    assert.ok(Math.abs(first.oy-projectY(hero.x,hero.y)+34+38)<.1);
  }
});

test('Luồng hơi đã thở ra lưu trong thế giới và tan khi đổi vị trí tức thời',()=>{
  const {hero,advance,tick}=sequence();
  const [first]=advance(35);
  const {ox,oy,x}=first;
  hero.direction=-1;hero.x-=8;hero.jumpHeight=7;
  tick();
  assert.deepEqual([first.ox,first.oy],[ox,oy]);
  assert.ok(Math.abs(first.x-x)<2);
  hero.y-=500;
  assert.equal(tick().length,0);
});

test('Nhịp thở ổn định ở hai tốc độ vẽ, mau hơn khi vận động và có nghỉ giữa nhịp',()=>{
  const slow=sequence({},20).advance(16),fast=sequence({},60).advance(48);
  assert.equal(slow.length,fast.length);
  assert.ok(slow.length>0);
  slow.forEach((p,i)=>assert.ok(Math.hypot(p.x-fast[i].x,p.y-fast[i].y)<.1));
  const idle=sequence(),moving=sequence({stride:12});
  assert.equal(idle.advance(162).length,0);
  assert.ok(moving.advance(162).length>0);
});

test('Ẩn hơi thở khi nhân vật gục, giảm chuyển động, tắt sương hoặc hạt',()=>{
  const {hero,tick,advance}=sequence();
  const {particles,mist}=graphics;
  try{
    assert.ok(advance(32).length);
    assert.equal(tick({reduced:true}).length,0);
    graphics.particles=0;
    assert.equal(advance(40).length,0);
    graphics.particles=100;graphics.mist=false;
    assert.equal(advance(40).length,0);
    graphics.mist=true;hero.ko=true;
    assert.equal(advance(40).length,0);
    hero.ko=false;
    assert.ok(advance(40).length);
  }finally{
    Object.assign(graphics,{particles,mist});
  }
});
