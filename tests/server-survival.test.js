import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import net from 'node:net';
import {setTimeout as wait} from 'node:timers/promises';
import test from 'node:test';
import WebSocket from 'ws';
import {attachPresence} from '../scripts/presence.mjs';
import {fiveElements} from '../src/skills/five-elements.js';
import {crossing} from '../src/maps/kiem-trung/layout.js';

// Phòng bí cảnh chỉ nằm trong bộ nhớ: máy chủ sập là cả đội phải đánh lại từ đầu. Các bài này giữ cho nó không sập.
async function open(t,identify,persistence,options) {
  const server=createServer(), presence=attachPresence(server,identify,persistence,options), sockets=[];
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const {port}=server.address();
  t.after(async()=>{
    for (const ws of sockets) ws.terminate();
    await presence.close();
    server.close();
  });
  async function join(name) {
    const ws=new WebSocket(`ws://127.0.0.1:${port}/ws`,{headers:{'x-test-account':name}}), inbox=[];
    sockets.push(ws);
    ws.on('message',data=>inbox.push(JSON.parse(data)));
    await new Promise((resolve,reject)=>{ ws.once('open',resolve); ws.once('error',reject); });
    async function next(match,label) {
      for (const until=performance.now()+4000;performance.now()<until;await wait(10)) {
        const index=inbox.findIndex(match);
        if (index>=0) return inbox.splice(0,index+1).at(-1);
      }
      assert.fail(label);
    }
    return {ws,inbox,next,send:message=>ws.send(JSON.stringify(message))};
  }
  return {port,join};
}

test('Mạng đứt lúc đang xác minh tài khoản và yêu cầu kết nối méo không làm sập máy chủ',async t=>{
  const {port,join}=await open(t,async()=>{ await wait(60); return {accountId:1,name:'a'}; });
  const knock=(path,origin,after)=>new Promise(done=>{
    const socket=net.connect(port,'127.0.0.1',()=>{
      socket.write(`GET ${path} HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\nOrigin: ${origin}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n`+
        'Sec-WebSocket-Version: 13\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\n\r\n');
      if (after) setTimeout(()=>socket.resetAndDestroy(),after);
    });
    socket.on('error',()=>{});
    socket.on('close',done);
  });
  const here=`http://127.0.0.1:${port}`;
  await Promise.all([knock('/ws',here,20),knock('/ws','null'),knock('//',here),knock('/ws','khong-phai-dia-chi')]);
  await wait(80);
  const player=await join('a');
  player.send({t:'map',m:'rung-tuyet'});
  player.send({t:'s',m:'rung-tuyet',x:500,y:500,d:1,st:0});
  await player.next(e=>e.t==='w','Máy chủ không còn trả lời');
});

test('Chiêu của một người bị lỗi thì chỉ người đó mất chiêu, máy chủ và người khác chạy tiếp',async t=>{
  const logged=t.mock.method(console,'error',()=>{});
  let broken=false;
  const stats={attack:50,defense:5,maxHp:100,maxQi:100,maxStamina:100};
  const roots={awakened:true,rootIds:fiveElements.map(({id})=>id)};
  const faulty={...roots,get convergenceAwakened() { if (broken) throw new Error('linh căn hỏng'); return true; }};
  const {join}=await open(t,async req=>{
    const name=req.headers['x-test-account'];
    return {accountId:name==='hong'?1:2,name,stats,spiritRoots:name==='hong'?faulty:roots};
  });
  const map='rung-tuyet', hong=await join('hong'), lanh=await join('lanh');
  for (const [player,x] of [[hong,500],[lanh,530]]) player.send({t:'s',m:map,x,y:500,d:1,st:0});
  await lanh.next(e=>e.t==='w' && e.p.length===1,'Chưa thấy nhau');
  broken=true;
  hong.send({t:'dao',m:map,action:'tam-tai-phi-kiem',c:1,x:520,y:500});
  const {at}=await lanh.next(e=>e.t==='w','Mất nhịp');
  await lanh.next(e=>e.t==='w' && e.at>at+500,'Người lành mất nhịp');
  assert.ok(logged.mock.calls.some(({arguments:[text]})=>text.includes('hong')),'lỗi phải được ghi kèm tên người chơi');
  assert.ok(logged.mock.calls.length<=6,'cùng một lỗi phải gộp lại, không tràn log');
  broken=false;
  await hong.next(e=>e.t==='w' && e.at>at+500,'Người gặp lỗi không chơi tiếp được');
});

test('Rớt mạng trong bí cảnh rồi nối lại khi kết nối cũ còn treo: đứng đúng chỗ, không để lại bóng',async t=>{
  const map='kiem-trung', entered={x:crossing[1]-80,y:crossing[2]};
  const run={id:'run',mode:0,size:1,revives:5,expiresAt:Date.now()+3_600_000,position:entered};
  const {join}=await open(t,async()=>({accountId:1,name:'a',play:{hash:'h',tab:'t'},cultivationPoints:20,location:{map},
    stats:{attack:1,defense:9000,maxHp:900000,maxQi:100,maxStamina:100}}),{play:async()=>({status:200}),enterDungeonRun:async()=>true,
    // Cơ sở dữ liệu chưa kịp có chỗ đứng mới.
    saveDungeonPosition:async()=>{},dungeonRun:async()=>run});
  const before=await join('a');
  before.send({t:'map',m:map,request:1});
  await before.next(e=>e.t==='travel-result' || e.t==='w','Chưa vào phòng');
  for (let q=1;q<=20;q++) { before.send({t:'s',m:map,q,d:2,move:[1,0]}); await wait(40); }
  before.send({t:'s',m:map,q:21,d:2,move:[0,0]});
  const spot=e=>e.t==='w' && e.me?.caveMotion;
  await wait(250);
  const [,x,y]=before.inbox.filter(spot).at(-1).me.caveMotion;
  assert.ok(Math.hypot(x-entered.x,y-entered.y)>40,'chưa đi khỏi chỗ vào');
  before.ws._socket.pause();
  const after=await join('a');
  after.send({t:'map',m:map,request:1});
  const back=await after.next(e=>e.t==='travel-result','Không vào lại được phòng');
  assert.ok(Math.hypot(back.position.x-x,back.position.y-y)<3,JSON.stringify([back.position,{x,y}]));
  const world=await after.next(e=>e.t==='w' && e.trial?.id===map,'Mất phòng bí cảnh');
  assert.deepEqual(world.p,[]);
});
