import assert from 'node:assert/strict';
import test from 'node:test';
import {pruneEffects} from '../scripts/mount-combat.mjs';
import {createPveMotion} from '../scripts/pve-motion.mjs';
import {techniques} from '../src/skills/sword-combo.js';
import {castLockDuration,castMoveRate,dashAttackWindow,meleeMoveRate} from '../src/skills/sword-motion.js';
import {dashProgress,dashDistance} from '../src/net/pvp-rules.js';

const player=()=>({stats:{maxHp:100,maxQi:60,maxStamina:100},health:{deadUntil:0}});

test('Vị trí PvE chỉ tăng theo thời gian server, bỏ qua tọa độ và tự dừng khi mất lệnh',()=>{
  const motion=createPveMotion(player(),{origin:{x:40,y:100},canWalk:()=>true,now:0});
  motion.input({q:1,x:9999,y:9999,move:[1,0]},0);
  for (let i=2;i<30;i++) motion.input({q:i,move:[1,0]},0);
  motion.advance(100);
  assert.ok(Math.abs(motion.snapshot().x-49.828)<.001);
  assert.equal(motion.snapshot().y,100);
  motion.advance(500);
  const stopped=motion.snapshot().x;
  assert.ok(stopped>49.828 && stopped<=40+98.28*.24);
  motion.advance(1000);
  assert.equal(motion.snapshot().x,stopped);
});

test('Bước đi theo waypoint và lướt trên server dùng cùng va chạm',()=>{
  const motion=createPveMotion(player(),{origin:{x:40,y:100},canWalk:x=>x<90||x>98,now:0});
  assert.ok(motion.input({q:1,to:[58,100]},0));
  motion.advance(190);
  assert.equal(motion.snapshot().x,58);
  assert.ok(motion.action('dash',1,191));
  motion.advance(425);
  assert.ok(motion.snapshot().x<90);
  assert.ok(motion.snapshot().x>88);
  assert.equal(motion.action('dash',1,426),false);
});

test('Tốc độ Lộc trên bản đồ PvE do máy chủ mô phỏng chỉ tăng trong thời gian hiệu lực',()=>{
  const actor=player();
  actor.deer={tier:3,deployed:true};
  actor.mountEffects={companion:{kind:'deer',boost:1.18,started:101,until:201}};
  const motion=createPveMotion(actor,{origin:{x:40,y:100},canWalk:()=>true,now:0});
  let x=40;
  for (const [q,rate] of [[1,1],[2,1.18],[3,1]]) {
    motion.input({q,move:[1,0]},(q-1)*100);
    motion.advance(q*100);
    x+=9.828*rate;
    assert.ok(Math.abs(motion.snapshot().x-x)<.001);
  }
});

test('Hổ xuất chiến tăng tốc trên bản đồ PvE và hết hiệu lực ngay khi thu về',()=>{
  const actor=player();
  actor.tiger={tier:3,deployed:true};
  actor.mountEffects={companion:{kind:'tiger',boost:1.25,started:0,until:2400}};
  const motion=createPveMotion(actor,{origin:{x:40,y:100},canWalk:()=>true,now:0});
  motion.input({q:1,move:[1,0]},0);
  motion.advance(100);
  assert.ok(Math.abs(motion.snapshot().x-40-9.828*1.25)<.001);
  actor.tiger.deployed=false;
  pruneEffects(actor,100);
  motion.advance(200);
  assert.ok(Math.abs(motion.snapshot().x-40-9.828*2.25)<.001);
});

test('Bước chém PvE nhận đúng tăng tốc từ Hổ hoặc Lộc và trả về tốc độ từng thức khi hết hiệu lực',()=>{
  for (const [kind,boost] of [['tiger',1.25],['deer',1.18]]) {
    for (const [index,technique] of techniques.entries()) {
      const owner=player();
      owner[kind]={tier:3,deployed:true};
      owner.mountEffects={companion:{kind,boost,started:0,until:101}};
      const motion=createPveMotion(owner,{origin:{x:40,y:100},canWalk:()=>true,now:0});
      motion.input({q:1,move:[1,0],f:[index,-2,0]},0);
      motion.beginMelee(index,0,0);
      motion.advance(100);
      const baseStep=9.828*technique.mobility;
      assert.ok(Math.abs(motion.snapshot().x-40-baseStep*boost)<.001,kind);
      motion.advance(200);
      assert.ok(Math.abs(motion.snapshot().x-40-baseStep*(boost+1))<.001,kind);
    }
  }
});

test('Kiếm Khí PvE cho đi ngang theo từng thức, gửi lại tư thế không làm hết khóa sớm',()=>{
  for (const [index,technique] of techniques.entries()) {
    const motion=createPveMotion(player(),{origin:{x:40,y:100},canWalk:()=>true,now:0});
    motion.input({q:1,move:[1,0],f:[index,-2,0]},0);
    motion.beginMelee(index,0,0);
    motion.input({q:2,move:[1,0],f:0},50);
    motion.advance(100);
    assert.ok(Math.abs(motion.snapshot().x-40-9.828*meleeMoveRate(index,.1))<.001);
    assert.equal(motion.snapshot().y,100);
    assert.equal(motion.action('dash',1,100),false);
    assert.equal(motion.action('dash',1,technique.release*1000),true);
  }
});

test('PvE dùng vận tốc của từng chiêu trên đồng hồ server, mở lướt khi hết vận chiêu',()=>{
  for (const [action,duration] of Object.entries(castLockDuration)) {
    const owner=player();
    const motion=createPveMotion(owner,{origin:{x:0,y:0},canWalk:()=>true,now:0});
    owner.swordPose={action,at:0};
    let x=0;
    for (let step=0;step<duration*60;step++) {
      const now=step*1000/60;
      if (step%5===0) motion.input({q:step+1,move:[1,0],sc:['sword-guard',2,1]},now);
      motion.advance((step+1)*1000/60);
      x+=98.28/60*castMoveRate(action,(step+1)/60);
      assert.ok(Math.abs(motion.snapshot().x-x)<.001,action);
      if (step===4) assert.equal(motion.action('dash',1,(step+1)*1000/60),false);
    }
    assert.ok(motion.action('dash',1,Math.ceil(duration*60)*1000/60),action);
  }
});

test('Lướt nối Kiếm Khí dừng tại cửa nối đòn kể cả khi hai gói tin đến cùng lúc',()=>{
  const window=dashAttackWindow*1000;
  for (const at of [0,window,window+15]) {
    const motion=createPveMotion(player(),{origin:{x:0,y:0},canWalk:()=>true,now:0});
    assert.ok(motion.action('dash',1,0));
    motion.input({q:1,f:[0,1,0]},at);
    motion.beginMelee(0,0,at);
    motion.advance(270);
    const expected=dashDistance({y:0})*dashProgress(Math.max(window,at)/1000);
    assert.ok(Math.abs(motion.snapshot().x-expected)<.001);
    assert.equal(motion.snapshot().da,0);
    assert.equal(motion.action('dash',1,300),false);
  }
});

for (const [appearance,skin] of [
  ['male','default'], ['male','lam-phong'], ['female','default'],
  ['female','truc-anh'], ['female','nguyet-hoa'], ['female','thanh-lien']
]) test(`${appearance} ${skin} uses the same ground speed with keys and waypoints`,()=>{
  const [horizontal,vertical]=skin==='thanh-lien' ? [13.65,10.2] : [9.828,7.344];
  for (const [move,to,expected] of [
    [[1,0],[140,100],[40+horizontal,100]],
    [[0,1],[40,200],[40,100+vertical]]
  ]) {
    for (const input of [{move},{to}]) {
      const motion=createPveMotion({...player(),appearance,skin},
        {origin:{x:40,y:100},canWalk:()=>true,now:0});
      motion.input({q:1,...input},0);
      motion.advance(100);
      const {x,y}=motion.snapshot();
      assert.ok(Math.hypot(x-expected[0],y-expected[1])<1e-6);
    }
  }
});

test('Tự chạy qua góc giữa hai gói tin vẫn dùng đúng thời gian và va chạm máy chủ',()=>{
  const motion=createPveMotion(player(),{origin:{x:40,y:100},canWalk:(x,y)=>y<105||y>108,now:0});
  motion.input({q:1,to:[42,100],ahead:[[42,102],[42,112],[80,112]]},0);
  motion.advance(40);
  assert.equal(motion.snapshot().x,42);
  assert.ok(Math.abs(motion.snapshot().y-(100+(.04-2/98.28)*73.44))<1e-6);
  motion.advance(200);
  assert.equal(motion.snapshot().x,42);
  assert.ok(motion.snapshot().y>=104 && motion.snapshot().y<105);
});

test('Đổi sang điều khiển tay hủy cả đoạn đường dự kiến trên máy chủ',()=>{
  const motion=createPveMotion(player(),{origin:{x:40,y:100},canWalk:()=>true,now:0});
  motion.input({q:1,to:[42,100],ahead:[[42,130]]},0);
  motion.input({q:2,move:[-1,0]},10);
  motion.advance(100);
  assert.ok(motion.snapshot().x<40);
  assert.equal(motion.snapshot().y,100);
});
