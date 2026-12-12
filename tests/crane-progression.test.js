import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createServer} from 'node:http';
import {setTimeout as wait} from 'node:timers/promises';
import WebSocket from 'ws';
import {attachPresence} from '../scripts/presence.mjs';
import {readQuests,questRows} from '../scripts/account-store.mjs';
import {applyCraneAction} from '../scripts/crane-progress.mjs';
import {createCraneCapture} from '../scripts/crane-capture.mjs';
import {guardProgress} from '../scripts/progress-guard.mjs';
import {craneCaptureMs,craneFlockBounds,craneJourney,craneRespawnMs,craneRoutes,craneProfile,craneProgress,craneXpThresholds,wildCraneSite,wildCraneSites} from '../src/characters/crane.js';
import {restorePlayer,snapshotPlayer} from '../src/characters/player-save.js';
import {kheTrucCanWalk} from '../src/maps/khe-truc-layout.js';

test('Đàn Dã Hạc đi trong bãi và trạng thái công khai chỉ chứa vị trí, hướng và chuyển động',t=>{
  let now=100_000,seed=718;
  t.mock.method(Date,'now',()=>now);
  const random=(min,max)=>min+((seed=(Math.imul(seed,1664525)+1013904223)>>>0)%(max-min));
  const captures=createCraneCapture({random});
  const first=captures.snapshot();
  assert.equal(first.birds.length,wildCraneSites.length);
  const {left,right,top,bottom}=craneFlockBounds;
  let moved=false;
  for (let i=0;i<100;i++) {
    now+=100;
    captures.tick(now);
    const {birds}=captures.snapshot();
    assert.equal(birds.length,first.birds.length);
    for (const [index,bird] of birds.entries()) {
      assert.deepEqual(Object.keys(bird),['id','x','y','d','moving']);
      assert.ok(bird.x>=left && bird.x<=right && bird.y>=top && bird.y<=bottom);
      assert.ok(kheTrucCanWalk(bird.x,bird.y));
      assert.ok(birds.slice(index+1).every(other=>Math.hypot(other.x-bird.x,other.y-bird.y)>=34.8));
      if (bird.x!==first.birds[index].x || bird.y!==first.birds[index].y) moved=true;
    }
  }
  assert.ok(moved);
});

test('Thuần Hạc giữ chỗ, dùng đúng tư chất của lần sinh ra và hồi sinh với tư chất mới',async t=>{
  let now=100_000,seed=472;
  const random=(min,max)=>min+((seed=(Math.imul(seed,1664525)+1013904223)>>>0)%(max-min));
  t.mock.method(Date,'now',()=>now);
  const captures=createCraneCapture({random});
  const site=wildCraneSite('hac-hoang-1');
  const neighbor=wildCraneSite('hac-hoang-2');
  const locate=descriptor=>captures.snapshot().birds.find(bird=>bird.id===descriptor.id);
  const waitingPlayer=(descriptor=site)=>({map:descriptor.map,state:locate(descriptor),ws:{readyState:1,OPEN:1},
    health:{hurtAt:0,deadUntil:0},stunUntil:0,craneCaptureReady:true});
  const first=waitingPlayer(),second=waitingPlayer();
  const cancelled=captures.begin(first,site,now);
  assert.deepEqual(captures.snapshot().busy,[site.id]);
  assert.equal(locate(site).moving,false);
  assert.ok(captures.begin(second,site,now).error);
  assert.equal(cancelled.validate(),false);
  first.state.x+=16;
  now+=800;
  captures.tick(now);
  assert.equal(await cancelled.ready,false);
  cancelled.release();

  const completed=captures.begin(second,site,now);
  assert.deepEqual(completed.profile,cancelled.profile);
  const frozen=locate(site);
  now+=craneCaptureMs;
  captures.tick(now);
  assert.equal(await completed.ready,true);
  assert.equal(completed.validate(),true);
  assert.deepEqual(locate(site),frozen);
  assert.ok(captures.begin(waitingPlayer(),site,now).error);
  completed.commit();
  completed.release();
  assert.deepEqual(captures.snapshot().gone,[site.id]);
  assert.equal(locate(site),undefined);
  const other=captures.begin(waitingPlayer(neighbor),neighbor,now);
  assert.ok(other.ready);
  other.release();

  now+=craneRespawnMs;
  captures.tick(now);
  assert.deepEqual(captures.snapshot().gone,[]);
  const respawned=captures.begin(waitingPlayer(),site,now);
  assert.notDeepEqual(respawned.profile,completed.profile);
  respawned.release();
});

test('Hạc giữ tên và tiến độ qua năm bậc; mỗi chứng nhận dùng đúng một lần',()=>{
  const book={name:'Hạc Ngân Vũ',attributes:{guard:3},selected:'hac'};
  const save={tier:'truc-co-1',journeys:{[craneJourney]:book},equipment:{materials:{
    [craneProgress.trait]:3,[craneProgress.tier]:2,[craneProgress.xp]:craneXpThresholds[34],
    'long-hac-rung':96,'hac-van-thach':8,'hac-bi-kip-vu-ho':1
  }}};
  const {player}=restorePlayer(save);
  const action=(id,data)=>applyCraneAction(player,{id,live:data,proof:data});
  const mark=id=>action('land-'+id,{craneLandings:[id]});
  assert.ok(action('hac-bai-dap').error);
  assert.ok(action('land-hac-luong-gio',{craneLandings:[]}).error);
  assert.deepEqual(mark(craneRoutes[0].id).gifts,[]);
  assert.ok(mark(craneRoutes[0].id).error);
  assert.deepEqual(mark(craneRoutes[1].id).gifts,[]);
  const [feather]=mark(craneRoutes[2].id).gifts;
  assert.equal(feather.id,'hac-vuot-gio');
  player.equipment.materials[feather.id]=1;
  assert.ok(action('hac-bai-dap').message);
  assert.equal(craneProfile(player).tier,3);
  assert.equal(craneProfile(player).support,'thanh-phong');
  assert.ok(action('hac-bai-dap').error);
  assert.ok(action('deploy',{mounted:true}).error);
  assert.ok(action('deploy',{}).message);
  assert.ok(action('study:vu-ho').message);
  assert.ok(action('learn:dan-phong').error);
  assert.ok(action('train',{craneTraining:3}).message);
  assert.ok(action('learn:vu-ho').message);
  assert.ok(action('equip-skill:vu-ho').message);
  assert.ok(action('hac-tran-gio',{craneElite:true}).message);
  assert.ok(action('hac-bai-dap').message);
  assert.equal(craneProfile(player).tier,4);
  assert.ok(action('forge:yen').message);
  assert.ok(action('forge:yen').error);
  assert.ok(action('refine:yen').message);
  assert.ok(action('equip-gear:yen').message);
  assert.ok(action('hac-ho-tong').message);
  const escort=craneRoutes.filter(route=>route.escort);
  assert.ok(mark(escort[1].id).error);
  assert.ok(mark(escort[0].id).message);
  assert.ok(mark(escort[1].id).message);
  assert.ok(action('hac-bao-ve-bai-dap',{}).error);
  const [crest]=action('hac-bao-ve-bai-dap',{craneEscort:true}).gifts;
  player.equipment.materials[crest.id]=1;
  assert.ok(action('hac-bai-dap').message);
  assert.equal(craneProfile(player).tier,5);
  assert.ok(mark('hac-gio-tien').message);
  assert.ok(craneProfile(player).ribbon);
  const saved=snapshotPlayer(player);
  const journeys=readQuests(questRows(saved.journeys).map(([map,objective])=>({map,objective})));
  const reloaded=restorePlayer({...saved,journeys}).player;
  assert.deepEqual(craneProfile(reloaded),craneProfile(player));
  const edited=structuredClone(saved);
  const editedBird=edited.journeys.hac.slots[0];
  editedBird.name='Sửa ngoài';
  editedBird.gear.vu=4;
  editedBird.attributes.agility=49;
  editedBird.potential.fill(544);
  edited.journeys.hac.slots[1]={...editedBird,id:'e9e137b6-3a5e-44bf-91cd-a01172d28220'};
  const result=restorePlayer(guardProgress(saved,edited).progress).player;
  assert.deepEqual(craneProfile(result),craneProfile(player));
  assert.equal(result.journeys.hac.slots[1],null);
});

test('Đạp Gió dùng vị trí máy chủ, người thứ hai thấy chuyến bay và chủ Hạc có thể nối lại',async t=>{
  let offset=0;
  const clock=Date.now.bind(Date);
  t.mock.method(Date,'now',()=>clock()+offset);
  const route=craneRoutes[0];
  const server=createServer();
  const location={map:'khe-truc',x:route.x,y:route.y};
  const pending=new Map();
  const presence=attachPresence(server,request=>{
    const id=Number(new URL(request.url,'http://test').searchParams.get('actor'));
    return {accountId:id, play:{hash:'hac'+id,tab:String(id).repeat(36)}, location,
      crane:{tier:2,talent:1,trait:1}};
  },{
    play:async()=>({status:200}),
    recordCraneLanding:async(id,route)=>pending.set(id,[route]),
    readCranePending:async id=>({craneLandings:pending.get(id)??[]})
  },{strictTravel:true});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const clients=[];
  t.after(async()=>{
    for (const {socket} of clients) socket.terminate();
    await presence.close();
    await new Promise(resolve=>server.close(resolve));
  });
  async function connect(id) {
    const socket=new WebSocket('ws://127.0.0.1:'+server.address().port+'/ws?actor='+id);
    const messages=[];
    const send=input=>socket.send(JSON.stringify(input));
    clients.push({socket,messages});
    socket.on('message',raw=>messages.push(JSON.parse(raw)));
    await new Promise(resolve=>socket.once('open',resolve));
    const find=async predicate=>{
      for (let i=0;i<100;i++) {
        const match=messages.find(predicate);
        if (match) return match;
        await wait(10);
      }
      assert.fail('Chưa thấy sự kiện cho kết nối '+id);
    };
    send({t:'map',m:location.map,request:1});
    await find(message=>message.t==='travel-result');
    return {send,find,socket};
  }
  const owner=await connect(1), viewer=await connect(2);
  const publicFlock=await viewer.find(m=>m.me?.wildCranes);
  const ownerFlock=await owner.find(m=>m.at===publicFlock.at && m.me?.wildCranes);
  assert.deepEqual(ownerFlock.me.wildCranes,publicFlock.me.wildCranes);
  assert.ok(publicFlock.me.wildCranes.birds.every(bird=>!Object.hasOwn(bird,'profile') && !Object.hasOwn(bird,'trait')));
  owner.send({t:'crane-flight',route:route.id});
  assert.match((await owner.find(m=>m.t==='crane-flight'&&m.message)).message,/Cưỡi Hạc/);
  offset=300;
  owner.send({t:'s',m:location.map,x:route.x,y:route.y,d:1,mt:'linh-hac'});
  await viewer.find(m=>m.p?.some(p=>p.mt==='linh-hac'));
  owner.send({t:'crane-flight',route:route.id,x:9999,y:9999});
  const flight=await owner.find(m=>m.t==='crane-flight'&&m.to);
  assert.deepEqual(flight.to,route.long);
  assert.equal(presence.lootContext('hac1'),undefined);
  offset=850;
  await viewer.find(m=>m.p?.some(p=>p.cf>0 && p.cf<1));
  owner.socket.terminate();
  await wait(80);
  offset=1900;
  for (let i=0;i<100 && !pending.has(1);i++) await wait(10);
  assert.deepEqual(pending.get(1),[route.id]);
  const reconnected=await connect(1);
  await reconnected.find(m=>m.me?.craneLandings?.includes(route.id));
  const live=presence.lootContext('hac1');
  assert.deepEqual({x:live.x,y:live.y},route.long);
  for (const candidate of craneRoutes) for (const point of [candidate,candidate.to,candidate.long]) {
    assert.ok(kheTrucCanWalk(point.x,point.y),candidate.id);
  }
});
