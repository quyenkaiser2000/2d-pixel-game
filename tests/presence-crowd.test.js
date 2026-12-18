import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createServer} from 'node:http';
import {setTimeout as wait} from 'node:timers/promises';
import WebSocket from 'ws';
import {attachPresence} from '../scripts/presence.mjs';
import {mergePresenceLook} from '../src/net/presence-look.js';

const map='sa-mac';

async function crowd(t,count) {
  let next=0;
  const server=createServer();
  const presence=attachPresence(server,()=>{const id=++next;return {accountId:id,name:'Người '+id,location:{map,x:400,y:1050}};});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const clients=[];
  for (let i=0;i<count;i++) {
    const socket=new WebSocket('ws://127.0.0.1:'+server.address().port+'/ws');
    const inbox=[];
    socket.on('message',raw=>{const data=JSON.parse(raw);if (data.t==='w') inbox.push(data);});
    await new Promise(resolve=>socket.once('open',resolve));
    clients.push({socket,inbox,send:msg=>socket.send(JSON.stringify(msg))});
  }
  t.after(async()=>{for (const {socket} of clients) socket.terminate();await presence.close();await new Promise(resolve=>server.close(resolve));});
  return clients;
}

async function latest(client,check=()=>true) {
  for (let i=0;i<100;i++) {
    const found=client.inbox.findLast(check);
    if (found) { client.inbox.length=0; return found; }
    await wait(20);
  }
  assert.fail('Chưa nhận được gói w');
}

test('Khách báo gói gọn chỉ nhận tên, ngoại hình lần đầu, sau đó ghép lại vẫn đủ',async t=>{
  const [viewer,other]=await crowd(t,2);
  viewer.send({t:'caps',lean:1});
  viewer.send({t:'s',m:map,x:400,y:1050,d:2});
  other.send({t:'s',m:map,x:420,y:1050,d:2});
  const looks=new Map();
  const first=await latest(viewer,w=>w.p.length===1 && !w.p[0].ls);
  const full=mergePresenceLook(looks,first.p[0]);
  assert.equal(full.n,'Người 2');
  const second=await latest(viewer,w=>w.p.length===1 && w.p[0].ls);
  assert.equal(second.p[0].n,undefined);
  assert.equal(mergePresenceLook(looks,second.p[0]).n,'Người 2');
  const plain=await latest(other,w=>w.p.length===1);
  assert.equal(plain.p[0].n,'Người 1');
  assert.equal(plain.p[0].ls,undefined);
});

test('Map đông người: mỗi người chỉ nhận người trong tầm nhìn',async t=>{
  const clients=await crowd(t,18);
  clients.forEach(({send},i)=>send({t:'s',m:map,x:i<9?400+i*10:2600+i*10,y:1050,d:2}));
  const near=await latest(clients[0],w=>w.p.length>0 && w.p.length<17);
  assert.equal(near.p.length,8);
  assert.ok(near.p.every(entry=>entry.x<1500));
});
