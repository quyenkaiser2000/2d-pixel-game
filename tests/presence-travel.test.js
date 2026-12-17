import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createServer} from 'node:http';
import {setTimeout as wait} from 'node:timers/promises';
import WebSocket from 'ws';
import {attachPresence} from '../scripts/presence.mjs';
import {spawn} from '../src/maps/tong-mon/layout.js';
import {mapLandings} from '../src/maps/travel.js';

test('Tàng Vân Các giữ bước sát chân đèn, rẽ qua góc và chặn xuyên trụ',async t=>{
  let offset=0;
  const clock=Date.now.bind(Date);
  t.mock.method(Date,'now',()=>clock()+offset);
  const server=createServer(),map='tong-mon';
  const presence=attachPresence(server,()=>({accountId:7,location:{map,x:3191,y:538.31}}),undefined,{strictTravel:true});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const socket=new WebSocket('ws://127.0.0.1:'+server.address().port+'/ws');
  t.after(async()=>{socket.terminate();await presence.close();await new Promise(resolve=>server.close(resolve));});
  const messages=[];
  socket.on('message',raw=>messages.push(JSON.parse(raw)));
  await new Promise(resolve=>socket.once('open',resolve));
  const position=()=>presence.livePosition({accountId:7});
  async function until(check) {
    for(let i=0;i<100;i++) {
      if(check()) return;
      await wait(10);
    }
    assert.fail('Chưa nhận được vị trí mong đợi, đang ở '+JSON.stringify(position()));
  }
  socket.send(JSON.stringify({t:'map',m:map,request:1}));
  await until(()=>messages.some(m=>m.t==='travel-result' && m.position));
  offset=1000;
  const step=(x,y)=>socket.send(JSON.stringify({t:'s',m:map,d:1,x,y}));
  for(const x of [3196,3202,3207,3213,3219]) step(x,538.31);
  await until(()=>position().x===3219);
  assert.equal(position().y,538.31);
  step(3212,534);
  step(3203,541);
  await until(()=>position().x===3203 && position().y===541);
  assert.ok(!messages.some(m=>m.t==='position-correction'));
  step(3203,526);
  await until(()=>messages.some(m=>m.t==='position-correction'));
  assert.ok(position().y>538 && position().y<541);
});

test('Điểm vào lấy từ bản lưu, vách và hồ chặn di chuyển trước khi xét tương tác',async t=>{
  let offset=0;
  const clock=Date.now.bind(Date);
  t.mock.method(Date,'now',()=>clock()+offset);
  const server=createServer();
  const presence=attachPresence(server,()=>({accountId:7,play:{hash:'actor',tab:'a'.repeat(36)},
    location:{map:'khe-truc',x:880,y:420}}),{play:async()=>({status:200})},{strictTravel:true});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const socket=new WebSocket('ws://127.0.0.1:'+server.address().port+'/ws');
  t.after(async()=>{socket.terminate();await presence.close();await new Promise(resolve=>server.close(resolve));});
  const messages=[];
  socket.on('message',raw=>messages.push(JSON.parse(raw)));
  await new Promise(resolve=>socket.once('open',resolve));
  const send=msg=>socket.send(JSON.stringify(msg));
  async function result(request) {
    for (let i=0;i<100;i++) {
      const found=messages.find(m=>m.t==='travel-result' && m.request===request);
      if (found) return found;
      await wait(10);
    }
    assert.fail('Thiếu kết quả chuyển bản đồ');
  }
  send({t:'map',m:'vong-trieu',request:1});
  assert.match((await result(1)).message,/đã lưu/);
  send({t:'map',m:'khe-truc',request:2});
  assert.deepEqual((await result(2)).position,{map:'khe-truc',x:880,y:420});
  offset=1000;
  send({t:'s',m:'khe-truc',d:1,x:1095,y:420});
  await wait(100);
  const actual=presence.livePosition({accountId:7});
  assert.ok(actual.x<930 && actual.x>=880);
  assert.equal(actual.map,'khe-truc');
  send({t:'map',m:'tong-mon',request:3});
  assert.match((await result(3)).message,/điểm xuất phát/);
  send({t:'s',m:'vong-trieu',x:731,y:307,d:1});
  await wait(50);
  assert.deepEqual(presence.livePosition({accountId:7}),actual);
});

test('Rời đúng cửa map và đến điểm xuất phát do máy chủ chọn',async t=>{
  const map='khe-truc', [x,y]=mapLandings.get(map);
  const server=createServer(), presence=attachPresence(server,()=>({accountId:10,location:{map,x,y}}),undefined,{strictTravel:true});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const socket=new WebSocket('ws://127.0.0.1:'+server.address().port+'/ws');
  t.after(async()=>{socket.terminate();await presence.close();await new Promise(resolve=>server.close(resolve));});
  await new Promise(resolve=>socket.once('open',resolve));
  const enter=(m,request)=>new Promise(resolve=>{
    const receive=raw=>{
      const data=JSON.parse(raw);
      if (data.t==='travel-result' && data.request===request) {socket.off('message',receive);resolve(data);}
    };
    socket.on('message',receive);
    socket.send(JSON.stringify({t:'map',m,request}));
  });
  assert.ok((await enter(map,1)).position);
  const arrived=await enter('tong-mon',2);
  const [sx,sy]=mapLandings.get('tong-mon');
  assert.deepEqual(arrived.position,{x:sx,y:sy});
});

test('Bí cảnh và Biển Bắc Minh vào qua bảng giao diện, không bắt đứng ở điểm xuất phát',async t=>{
  let offset=0;
  const clock=Date.now.bind(Date);
  t.mock.method(Date,'now',()=>clock()+offset);
  async function enter(start,target) {
    const server=createServer();
    const presence=attachPresence(server,()=>({accountId:7,play:{hash:'actor',tab:'a'.repeat(36)},location:start}),
      {play:async()=>({status:200}),dungeonRun:async()=>({id:'run',expiresAt:clock()+3_600_000}),enterDungeonRun:async()=>true},
      {strictTravel:true,bossSchedule:()=>({open:true})});
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const socket=new WebSocket('ws://127.0.0.1:'+server.address().port+'/ws');
    t.after(async()=>{socket.terminate();await presence.close();await new Promise(resolve=>server.close(resolve));});
    const messages=[];
    socket.on('message',raw=>messages.push(JSON.parse(raw)));
    await new Promise(resolve=>socket.once('open',resolve));
    const send=msg=>socket.send(JSON.stringify(msg));
    async function result(request) {
      for (let i=0;i<100;i++) {
        const found=messages.find(m=>m.t==='travel-result' && m.request===request);
        if (found) return found;
        await wait(10);
      }
      assert.fail('Thiếu kết quả chuyển bản đồ');
    }
    send({t:'map',m:start.map,request:1});
    await result(1);
    offset+=6000;
    send({t:'map',m:target,request:2});
    return result(2);
  }
  // Giữa quảng trường Tông Môn, xa điểm xuất phát của bản đồ.
  const dungeon=await enter({map:'tong-mon',x:1700,y:1095},'dong-bang-mach');
  assert.equal(dungeon.message,undefined);
  assert.deepEqual(dungeon.position,{x:mapLandings.get('dong-bang-mach')[0],y:mapLandings.get('dong-bang-mach')[1]});
  // Vừa tới Vọng Triều, còn cách Quầy đổi hơn 64 px.
  const [x,y]=mapLandings.get('vong-trieu');
  const sea=await enter({map:'vong-trieu',x,y},'bac-minh');
  assert.equal(sea.message,undefined);
  // Biển Bắc Minh là bản đồ boss thế giới: vào thẳng từ mọi bản đồ thường.
  const elsewhere=await enter({map:'tong-mon',x:1700,y:1095},'bac-minh');
  assert.equal(elsewhere.message,undefined);
  const desert=await enter({map:'sa-mac',x:900,y:900},'bac-minh');
  assert.equal(desert.message,undefined);
});

test('Máy chủ cho đi qua giới hạn cũ xuống cuối đường đá Sơn Môn',async t=>{
  const map='tong-mon', x=spawn[0]-18, start=spawn[1]+74, end=spawn[1]+204;
  const server=createServer();
  const presence=attachPresence(server,()=>({accountId:17,location:{map,x,y:start}}),undefined,{strictTravel:true});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const socket=new WebSocket('ws://127.0.0.1:'+server.address().port+'/ws');
  t.after(async()=>{socket.terminate();await presence.close();await new Promise(resolve=>server.close(resolve));});
  await new Promise(resolve=>socket.once('open',resolve));
  const send=msg=>socket.send(JSON.stringify(msg));
  send({t:'map',m:map,request:1});
  for(let y=start+10;y<=end;y+=10) {
    await wait(100);
    send({t:'s',m:map,d:1,x,y});
  }
  await wait(100);
  assert.deepEqual(presence.livePosition({accountId:17}),{map,x,y:end});
});
