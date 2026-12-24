import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import WebSocket from 'ws';
import {attachPresence} from '../scripts/presence.mjs';
import {createPresenceTimeline} from '../src/net/presence-timeline.js';
import {createRemoteRenderer,presence} from '../src/net/presence.js';
import {createPvp} from '../src/net/pvp.js';
import {createSwordAim} from '../src/skills/sword-aim.js';
import {swordVisuals,costumeSwordVisuals} from '../src/characters/sword-visuals.js';
import {bindSwordAim} from '../src/ui/sword-aim-input.js';

// Người chạy đều 136 đơn vị/giây; máy chủ phát mỗi 66 ms mẫu mới nhất, đường truyền chập chờn.
function watchRunner({stamped, sendEvery}) {
  let seed=7;
  const random=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const speed=.136, sent=[];
  let last=-Infinity, arrival=0;
  for (let t=0;t<20000;t+=1000/60) if (t-last>=sendEvery) {
    last=t;
    arrival=Math.max(arrival,t+40+random()*35);
    sent.push({t,x:speed*t,arrival});
  }
  const frames=[];
  let index=-1;
  arrival=0;
  for (let t=23;t<20000;t+=66+random()*1.5) {
    while (index+1<sent.length && sent[index+1].arrival<=t) index++;
    if (index<0) continue;
    arrival=Math.max(arrival,t+40+random()*35);
    frames.push({at:t,x:sent[index].x,arrival,lag:stamped?t-sent[index].t-40:undefined});
  }
  const timeline=createPresenceTimeline();
  let next=0, before, uneven=0, count=0;
  for (let t=500;t<19000;t+=1000/144) {
    while (next<frames.length && frames[next].arrival<=t) {
      const {x,at,arrival,lag}=frames[next++];
      timeline.push({x,y:0,f:0},at,arrival,lag);
    }
    if (!next) continue;
    const {x}=timeline.sample(t);
    if (t>3000) {
      const step=(x-before)/(speed*1000/144);
      count++;
      if (step<.35 || step>1.65) uneven++;
      assert.ok(step>-1e-6,'không tua ngược');
    }
    before=x;
  }
  return uneven/count;
}

test('Đối thủ chạy đều hiện mượt hơn hẳn khi vị trí mang giờ thật của mẫu',()=>{
  const old=watchRunner({stamped:false,sendEvery:66}), smooth=watchRunner({stamped:true,sendEvery:33});
  assert.ok(old>.12,`cách cũ ${old}`);
  assert.ok(smooth<.06,`cách mới ${smooth}`);
});

test('Tư thế mới vẫn tới khi người chơi đứng yên một chỗ và tuổi động tác không bị cộng thêm độ trễ mẫu',()=>{
  const timeline=createPresenceTimeline();
  timeline.push({x:10,y:0,f:[0,1,.1]},1000,1000,40);
  timeline.push({x:10,y:0,f:0,sn:1},1066,1066,106);
  assert.equal(timeline.sample(1400).state.sn,1);
  const swing=createPresenceTimeline();
  swing.push({x:0,y:0,f:[0,1,.10]},1000,1000,40);
  swing.push({x:9,y:0,f:[0,1,.166]},1066,1066,40);
  const ages=[1085,1090,1100,1120,1140].map(now=>{ const {state,age}=swing.sample(now); return state.f[2]+age; });
  for (let i=1;i<ages.length;i++) assert.ok(ages[i]>=ages[i-1]);
});

test('Máy chủ kèm tuổi mẫu vị trí, bỏ qua giờ sai và không đổi vị trí theo giờ người gửi',async t=>{
  const server=createServer(), service=attachPresence(server,async()=>undefined);
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const open=()=>new Promise(resolve=>{
    const ws=new WebSocket(`ws://127.0.0.1:${server.address().port}/ws`), seen=[];
    ws.on('message',data=>{ const m=JSON.parse(data); if (m.t==='w' && m.p.length) seen.push(m.p[0]); });
    ws.on('open',()=>resolve({ws,seen,send:data=>ws.send(JSON.stringify(data))}));
  });
  const [runner,watcher]=[await open(),await open()];
  t.after(()=>{ runner.ws.close();watcher.ws.close();service.close();server.close(); });
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  watcher.send({t:'s',m:'sa-mac',x:300,y:300,d:1});
  for (let i=0;i<8;i++) { runner.send({t:'s',m:'sa-mac',x:500+i*4,y:500,d:1,ts:5000+i*33}); await wait(33); }
  await wait(150);
  const moving=watcher.seen.filter(p=>p.lg!==undefined);
  assert.ok(moving.length>2);
  assert.ok(moving.every(p=>Number.isInteger(p.lg) && p.lg>=0));
  assert.equal(watcher.seen.at(-1).x,528);
  runner.send({t:'s',m:'sa-mac',x:532,y:500,d:1,ts:'x'});
  await wait(150);
  assert.equal(watcher.seen.at(-1).x,532);
  assert.equal(watcher.seen.at(-1).lg,undefined);
});

test('Khóa người giữ tới 600, chờ 3 giây khi họ ra xa hoặc mất mẫu, bỏ ngay khi họ gục',t=>{
  const hero={x:0,y:0,hp:100,stride:0,player:{equipment:{equipped:{}}}};
  const me={h:100,mh:100,ko:0};
  const remotes=new Map();
  let foe={x:100,y:0,ko:0};
  t.mock.method(presence,'map',()=>'sa-mac');
  t.mock.method(presence,'me',()=>me);
  t.mock.method(presence,'remotes',()=>remotes);
  t.mock.method(presence,'publish',()=>{});
  t.mock.method(presence,'reconcileArena',()=>{});
  t.mock.method(presence,'sendGuardianSword',()=>{});
  const put=()=>remotes.set('foe',{state:{id:'foe',n:'Đối thủ',h:80,mh:100,d:1,st:0,...foe},shown:{x:foe.x,y:foe.y},
    timeline:{sample:()=>({state:{id:'foe',n:'Đối thủ',h:80,mh:100,d:1,st:0,...foe},x:foe.x,y:foe.y,age:0})}});
  const atlases=Object.fromEntries(Object.keys({...swordVisuals,...costumeSwordVisuals}).map(id=>[id,{dataset:{}}]));
  const pvp=createPvp({hero,ctx:{},atlases,effects:{reducedEffects:{matches:true}},hud:{showTarget(){},showStatus(){}}});
  t.after(()=>pvp.dispose());
  pvp.attach({dash:{},fight:{index:-1},dashDuration:.2,dismount(){}},{});
  let now=1000;
  const step=(ms=16)=>{ now+=ms; pvp.update(now,ms/1000); };
  put(); step();
  pvp.cycleTarget();
  assert.equal(pvp.lockedTargetId(),'foe');
  foe={x:560,y:0,ko:0}; put(); step(5000);
  assert.equal(pvp.lockedTargetId(),'foe','còn trong 600');
  foe={x:700,y:0,ko:0}; put(); step(); step(2500);
  assert.equal(pvp.lockedTargetId(),'foe','đang chờ họ quay lại');
  foe={x:300,y:0,ko:0}; put(); step(); 
  remotes.delete('foe'); step(); step(2500);
  assert.equal(pvp.lockedTargetId(),'foe','mạng rớt một nhịp');
  put(); step(); assert.equal(pvp.lockedTargetId(),'foe');
  foe={x:900,y:0,ko:0}; put(); step(); step(3100);
  assert.equal(pvp.lockedTargetId(),null,'quá 3 giây');
  foe={x:100,y:0,ko:0}; put(); step(); pvp.cycleTarget();
  foe={x:100,y:0,ko:1}; put(); step();
  assert.equal(pvp.lockedTargetId(),null,'đối thủ gục');
});

// Bàn phím và chuột giả cho nút ngắm.
function aimHarness(t,foe) {
  const listeners={};
  const element=()=>({hidden:true,dataset:{},style:{setProperty(){}},classList:{toggle(){}},setAttribute(){},removeAttribute(){},
    toggleAttribute(){},replaceChildren(){},addEventListener(){},querySelector:()=>element(),textContent:''});
  const saved={document:globalThis.document,window:globalThis.window};
  globalThis.document={querySelector:element,createElement:element,elementFromPoint(){}};
  globalThis.window={addEventListener:(type,fn)=>(listeners[type]??=[]).push(fn)};
  t.after(()=>Object.assign(globalThis,saved));
  t.mock.timers.enable({apis:['setTimeout']});
  const hero={x:500,y:500}, world={canWalk:()=>true,mapWidth:2000,mapHeight:2000};
  const target=()=>foe && {key:'p:foe',x:foe.x,y:foe.y,radius:12};
  const aim=createSwordAim(hero,world,()=>foe?[target()]:[],target,()=>({x:1,y:0}));
  const casts=[], notices=[];
  let mouse={x:500,y:620};
  const session={...aim,world,pointAt:(x,y)=>({x,y}),setSkillAim(){},cancelRiftCharge(){},beginRiftCharge:()=>true};
  const control=bindSwordAim({view:element(),hint:element(),canvasPixels(){},mousePixels:()=>mouse,allowed:()=>true,cooling:()=>false,
    renderHotbar(){},cast:(state,a)=>{ casts.push(a); return true; },outOfReach:skill=>notices.push(skill.name)});
  const fire=(type,event)=>{ for (const fn of listeners[type]??[]) fn(event); };
  return {casts,notices,control,
    press(action,holdMs) {
      control.start({session,hero,slot:2,skill:{action,name:action}},{code:'Digit2'});
      t.mock.timers.tick(holdMs);
    },
    release:()=>fire('keyup',{code:'Digit2'}),
    point(x,y){ mouse={x,y}; fire('pointermove',{pointerType:'mouse',clientX:x,clientY:y}); }};
}

test('Đang khóa người: giữ phím lâu chiêu vẫn bay vào họ, rê chuột rõ ràng mới ngắm tay',t=>{
  const h=aimHarness(t,{x:600,y:500});
  h.point(500,620);
  h.press('star-vortex',600); h.release();
  assert.equal(h.casts.at(-1).target.key,'p:foe');
  h.press('heaven-blade',600); h.release();
  assert.ok(h.casts.at(-1).axis.x>.99,'chém về phía đối thủ, không theo chuột');
  h.press('star-vortex',600); h.point(505,626); h.release();
  assert.equal(h.casts.at(-1).target.key,'p:foe','chuột rung nhẹ');
  h.press('star-vortex',600); h.point(420,560); h.release();
  assert.deepEqual(h.casts.at(-1).center,{x:420,y:560});
});

test('Mục tiêu đang khóa ở ngoài tầm: báo rõ, không tung chiêu và không bật chọn điểm',t=>{
  const h=aimHarness(t,{x:900,y:500});
  h.press('star-vortex',50); h.release();
  h.press('star-vortex',600); h.release();
  assert.deepEqual(h.casts,[]);
  assert.deepEqual(h.notices,['star-vortex','star-vortex']);
  assert.equal(h.control.skill,undefined);
});

test('Không khóa ai thì ngắm tay như cũ',t=>{
  const h=aimHarness(t);
  h.press('star-vortex',200); h.release();
  assert.deepEqual(h.casts.at(-1).center,{x:500,y:620});
});

test('Người khác đứng yên thì không khuỵu gối, nhảy xong mới có nhịp đáp đất',t=>{
  const images=Object.fromEntries(Object.keys({...swordVisuals,...costumeSwordVisuals}).map(id=>[id,{dataset:{}}]));
  const renderer=createRemoteRenderer({},images,{reducedEffects:{matches:true}},.225);
  const state={x:10,y:15,d:2};
  let age=0;
  presence.remotes().set('dung-yen',{state,timeline:{sample:()=>({x:10,y:15,age,state})},shown:{x:10,y:15}});
  t.after(()=>presence.remotes().delete('dung-yen'));
  const landing=(late,jl)=>{ age=late; state.jl=jl; renderer.update(.016,1); return renderer.actor('dung-yen').jumpLanding; };
  // Máy xem vẽ trễ hơn lúc máy chủ phát gói nên tuổi động tác có thể âm.
  for (const late of [-.2,-.06,-.01,0,.05]) assert.equal(landing(late,undefined),0,String(late));
  assert.equal(landing(-.05,.1),.1);
  assert.ok(Math.abs(landing(.04,.1)-.06)<1e-9);
  assert.equal(landing(.2,.1),0);
});
