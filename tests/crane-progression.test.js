import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createServer} from 'node:http';
import {setTimeout as wait} from 'node:timers/promises';
import WebSocket from 'ws';
import {attachPresence} from '../scripts/presence.mjs';
import {readQuests,questRows} from '../scripts/account-store.mjs';
import {applyCraneAction} from '../scripts/crane-progress.mjs';
import {guardProgress} from '../scripts/progress-guard.mjs';
import {craneJourney,craneRoutes,craneProfile,craneProgress,craneXpThresholds} from '../src/characters/crane.js';
import {restorePlayer,snapshotPlayer} from '../src/characters/player-save.js';
import {kheTrucCanWalk} from '../src/maps/khe-truc-layout.js';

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
