import assert from 'node:assert/strict';
import test from 'node:test';
import {createPveMotion} from '../scripts/pve-motion.mjs';

const player=()=>({stats:{maxHp:100,maxQi:60,maxStamina:100},health:{deadUntil:0}});

test('Vị trí PvE chỉ tăng theo thời gian server, bỏ qua tọa độ và tự dừng khi mất lệnh',()=>{
  const motion=createPveMotion(player(),{origin:{x:40,y:100},canWalk:()=>true,now:0});
  motion.input({q:1,x:9999,y:9999,move:[1,0]},0);
  for (let i=2;i<30;i++) motion.input({q:i,move:[1,0]},0);
  motion.advance(100);
  assert.ok(Math.abs(motion.snapshot().x-53.65)<.001);
  assert.equal(motion.snapshot().y,100);
  motion.advance(500);
  const stopped=motion.snapshot().x;
  assert.ok(stopped>53.65 && stopped<=40+136.5*.24);
  motion.advance(1000);
  assert.equal(motion.snapshot().x,stopped);
});

test('Bước đi theo waypoint và lướt trên server dùng cùng va chạm',()=>{
  const motion=createPveMotion(player(),{origin:{x:40,y:100},canWalk:x=>x<90||x>98,now:0});
  assert.ok(motion.input({q:1,to:[58,100]},0));
  motion.advance(170);
  assert.equal(motion.snapshot().x,58);
  assert.ok(motion.action('dash',1,171));
  motion.advance(425);
  assert.ok(motion.snapshot().x<90);
  assert.ok(motion.snapshot().x>88);
  assert.equal(motion.action('dash',1,426),false);
});

test('Tốc độ Lộc trên bản đồ PvE do máy chủ mô phỏng chỉ tăng trong thời gian hiệu lực',()=>{
  const actor=player();
  actor.deer={tier:3,deployed:true};
  actor.deerEffect={boost:1.18,started:101,until:201};
  const motion=createPveMotion(actor,{origin:{x:40,y:100},canWalk:()=>true,now:0});
  let x=40;
  for (const [q,rate] of [[1,1],[2,1.18],[3,1]]) {
    motion.input({q,move:[1,0]},(q-1)*100);
    motion.advance(q*100);
    x+=13.65*rate;
    assert.ok(Math.abs(motion.snapshot().x-x)<.001);
  }
});

test('Hổ xuất chiến tăng tốc trên bản đồ PvE và hết hiệu lực ngay khi thu về',()=>{
  const actor=player();
  actor.tiger={tier:3,deployed:true};
  actor.tigerEffect={boost:1.25,started:0,until:2400};
  const motion=createPveMotion(actor,{origin:{x:40,y:100},canWalk:()=>true,now:0});
  motion.input({q:1,move:[1,0]},0);
  motion.advance(100);
  assert.ok(Math.abs(motion.snapshot().x-40-13.65*1.25)<.001);
  actor.tiger.deployed=false;
  motion.advance(200);
  assert.ok(Math.abs(motion.snapshot().x-40-13.65*2.25)<.001);
});
