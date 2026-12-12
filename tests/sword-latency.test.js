import assert from 'node:assert/strict';
import test from 'node:test';
import {once} from 'node:events';
import {createServer} from 'node:http';
import WebSocket from 'ws';
import {attachPresence} from '../scripts/presence.mjs';
import {createPresenceTimeline} from '../src/net/presence-timeline.js';
import {createRemoteRenderer,presence} from '../src/net/presence.js';
import {swordVisuals,costumeSwordVisuals} from '../src/characters/sword-visuals.js';
import {techniques} from '../src/skills/sword-combo.js';
import {phaPhongKiemEffect} from '../src/skills/pha-phong-kiem.js';
import {kunMountIds} from '../src/characters/kun.js';

// Replay at 60 Hz. Keep WebSocket delivery ordered. Missing snapshots model
// skipped publications and the stalls model bursts after transport retries.
function jitteredStream(rtt) {
  const stream=[];
  let seed=42;
  for (let i=0;i<200;i++) {
    if (i%13===9 || (i>6 && (i%37===5 || i%37===6))) continue;
    const random=((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
    const jitter=(random-.5)*rtt*.45+(i%27===17 ? 80 : 0);
    const time=66*i;
    const at=Math.max(stream.at(-1)?.at ?? 0,time+rtt*.5+jitter);
    stream.push({at,time,state:{x:time*.1,y:0,sc:['flying-sword',-1,(time%1560)/1000]}});
  }
  return stream;
}

test('Kiếm Tu từ xa không giật tới hoặc tua ngược khi trễ 50–300 ms, mất mẫu và tin đến dồn',t=>{
  for (const rtt of [50,100,200,300]) {
    const timeline=createPresenceTimeline(),stream=jitteredStream(rtt);
    let latest=0, position=0, pose=0, stalls=0, worst=0, totalDelay=0, count=0;
    for (let i=0;i<770;i++) {
      const now=i*1000/60;
      while (stream[0]?.at<=now) {
        const {state,time,at}=stream.shift();
        timeline.push(state,time,at);
        latest=state.x;
      }
      if (!latest) continue;
      const {state,x,age}=timeline.sample(now);
      assert.ok(x<=latest && x>=position);
      const poseTime=state.x*10+age*1000;
      assert.ok(poseTime>=pose-1e-6);
      if (now>500) {
        if (x-position<.1) stalls++;
        worst=Math.max(worst,x-position);
        totalDelay+=now-x*10;
        count++;
      }
      pose=poseTime;
      position=x;
    }
    const delay=Math.round(totalDelay/count);
    t.diagnostic(`${rtt} ms RTT, bước lớn nhất ${worst.toFixed(2)}, ${stalls}/${count} khung đứng, độ trễ hiển thị TB ${delay} ms`);
    assert.ok(worst<2.2); // 100 world units/s with at most 30% catch-up.
    assert.ok(stalls<count*.12);
    assert.ok(delay<rtt*.5+135);
    assert.equal(timeline.sample(20000).x,latest);
  }
});

test('Kết thúc bù trễ cho kiếm khi cưỡi Côn, bay Hạc, thiền hoặc mất khả năng chiến đấu',()=>{
  for (const transition of [{mt:kunMountIds[0]},{cf:0},{ko:1},{sn:1},{meditating:true}]) {
    const timeline=createPresenceTimeline();
    timeline.push({x:0,y:0,f:[1,1,.05]},0,0);
    timeline.push({x:20,y:0,f:[1,1,.11]},60,60);
    timeline.sample(120);
    timeline.sample(161);
    timeline.push({x:40,y:0,...transition},120,175);
    timeline.push({x:60,y:0,...transition},180,180);
    // After a transition, use the standard 116 ms interpolation delay.
    assert.equal(timeline.sample(206).x,30);
    assert.equal(timeline.sample(296).x,60);
  }
});

test('Tàn ảnh Phá Phong từ xa dùng đúng nhịp động tác dù vận tốc lao giảm dần',t=>{
  const timeline=createPresenceTimeline();
  const {windup,duration}=phaPhongKiemEffect;
  const state={x:100,y:50,d:1,sl:[1,windup+(duration-windup)*.5,1,0]};
  timeline.push(state,100,100);
  presence.remotes().set('lunge',{timeline,state,shown:{x:80,y:50}});
  t.after(()=>presence.remotes().delete('lunge'));
  const images=Object.fromEntries(Object.keys({...swordVisuals,...costumeSwordVisuals}).map(id=>[id,{dataset:{}}]));
  const renderer=createRemoteRenderer({},images,{reducedEffects:{matches:false}},.225);
  renderer.update(.016,190);
  const [actor]=renderer.actors();
  const [ghost]=actor.combat.dashGhosts;
  assert.ok(Math.abs(ghost.poseTime-.5)<1e-8);
  assert.ok(Math.abs(ghost.progress-.75)<1e-8);
});

test('Kiếm Tu giữ chân trụ qua một nhịp thiếu mẫu, đứng hẳn khi mất mạng và bỏ tàn ảnh khi dịch chuyển',t=>{
  const timeline=createPresenceTimeline();
  const state={x:10,y:0,d:-1,st:10,f:[2,-1,.05]};
  timeline.push({...state,x:0},0,0);
  timeline.push(state,66,66);
  const remote={timeline,state,shown:{x:0,y:0}};
  presence.remotes().set('sword',remote);
  t.after(()=>presence.remotes().delete('sword'));
  const images=Object.fromEntries(Object.keys({...swordVisuals,...costumeSwordVisuals}).map(id=>[id,{dataset:{}}]));
  const renderer=createRemoteRenderer({},images,{reducedEffects:{matches:false}},.225);
  renderer.update(.016,156);
  const [actor]=renderer.actors();
  assert.equal(actor.hero.stride,10);
  renderer.update(.066,222);
  assert.equal(actor.hero.stride,10);
  assert.equal(actor.hero.x,10);
  renderer.update(.12,342);
  assert.equal(actor.hero.stride,0);
  renderer.update(.4,742);
  assert.equal(actor.combat.fight.index,-1);
  actor.combat.dashGhosts.push({age:0,life:.2});
  timeline.push({x:400,y:20,d:1},800,800);
  renderer.update(.016,800);
  assert.equal(actor.hero.x,400);
  assert.equal(actor.combat.dashGhosts.length,0);
});

test('WebSocket không phát lại một nhát Xuyên Tuyết khi máy chủ nhận tư thế cũ nhiều lần',{timeout:5000},async t=>{
  const server=createServer();
  const service=attachPresence(server,async()=>null);
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const url=`ws://127.0.0.1:${server.address().port}/ws`;
  const actor=new WebSocket(url), watcher=new WebSocket(url);
  t.after(async()=>{
    actor.terminate();
    watcher.terminate();
    await service.close();
    server.close();
  });
  await Promise.all([once(actor,'open'),once(watcher,'open')]);
  const move={t:'s',m:'sa-mac',x:500,y:500,d:1};
  watcher.send(JSON.stringify({...move,x:600}));
  const repeat=()=>actor.send(JSON.stringify({...move,f:[2,1,.04]}));
  repeat();
  let first, observed=0;
  for (;;) {
    const [packet]=await once(watcher,'message',{signal:t.signal});
    const frame=JSON.parse(packet);
    if (frame.t!=='w' || !frame.p[0]) continue;
    const pose=frame.p[0].f;
    if (!pose) break;
    const start=frame.at-pose[2]*1000;
    first??=start;
    assert.ok(Math.abs(start-first)<1);
    observed++;
    repeat();
  }
  assert.ok(observed>1);
  actor.send(JSON.stringify({...move,f:0}));
  repeat();
  for (;;) {
    const [packet]=await once(watcher,'message',{signal:t.signal});
    const frame=JSON.parse(packet);
    if (!frame.p?.[0]?.f) continue;
    const [index,direction,age]=frame.p[0].f;
    assert.equal(index,2);
    assert.equal(direction,1);
    assert.ok(age<techniques[2].end);
    break;
  }
});
