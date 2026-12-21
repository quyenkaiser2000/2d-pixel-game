import test from 'node:test';
import assert from 'node:assert/strict';
import {createEnemy,movementRate,stepPack,strike,tickAfflictions} from '../src/maps/tran-uyen/tide.js';

function duel(kind){
  const m=createEnemy(kind,1,1,[0,0]),pack=[m],p={x:0,y:90,hp:3000};
  const damage=(a,n)=>a.hp-=n;
  let id=1;
  const step=dt=>stepPack(pack,dt,[p],damage,()=>++id,true);
  step(0);
  return {p,m,step,pack,damage};
}

test('Phệ Huyết heals from damage and leaves three cuts',()=>{
  const {p,m,step,damage}=duel('huyet-nga');
  strike(m,120);step(m.duration);
  assert.equal(m.hp,373);
  tickAfflictions(p,1.81,damage);
  assert.equal(p.hp,2860);assert.ok(!p.bleed);
});
test('Quỷ Hỏa expires after four ticks, independent of attacker count',()=>{
  const {p,m,step,pack}=duel('nhiep-hon');
  step(m.duration);assert.equal(movementRate(p),.55);
  strike(m,m.hp);pack.push(createEnemy('do-hon',2,1,[999,999]));
  step(2.41);
  assert.equal(p.hp,2763);assert.equal(movementRate(p),1);
});
test('Chấn Địa has a stun immunity window and does not stun the altar',()=>{
  const {p,m,step}=duel('thiet-giap');
  step(m.duration);assert.equal(movementRate(p),0);
  step(.66);assert.equal(movementRate(p),1);
  m.cooldown=0;step(0);step(m.duration);assert.ok(!p.stun);
  p.altar=true;p.ward=0;step(2);step(m.duration);assert.ok(!p.stun);
});
test('Hồi Phong Trảm can be dodged separately and interrupted',()=>{
  for(const action of ['stay','leave','kill']){
    const {p,m,step}=duel('do-hon');
    step(m.duration);step(.45);
    assert.ok(m.follow);assert.equal(m.zones[0].shape,'disk');
    if(action==='leave')p.y=300;
    if(action==='kill')strike(m,m.hp);
    step(.7);
    assert.equal(p.hp,action==='stay'?2436:2760);
    assert.equal(Boolean(p.bleed),action==='stay');
  }
});
test('Ma Quân summons once per phase, amplifies marked hits and releases minions on death',()=>{
  const {p,m,step,pack}=duel('ma-quan');
  step(m.duration);assert.equal(p.hp,2675);
  strike(m,5000);step(1.8);step(m.duration);
  assert.equal(p.hp,2187);assert.equal(pack.length,3);
  assert.ok(pack.slice(1).every(a=>a.kind==='huyet-nga'));
  step(1);step(m.duration);assert.equal(pack.length,3);
  strike(m,6000);step(1);step(m.duration);
  assert.equal(pack.length,5);assert.ok(p.burn);
  assert.ok(pack.slice(-2).every(a=>a.kind==='nhiep-hon'));
  strike(m,m.hp);step(.01);assert.ok(pack.every(a=>!a.hp));
});
