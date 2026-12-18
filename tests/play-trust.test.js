import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createServer} from 'node:http';
import {setTimeout as wait} from 'node:timers/promises';
import WebSocket from 'ws';
import {attachPresence} from '../scripts/presence.mjs';

async function setup(t,play) {
  let offset=0;
  const clock=Date.now.bind(Date);
  t.mock.method(Date,'now',()=>clock()+offset);
  const calls=[];
  const server=createServer();
  const presence=attachPresence(server,()=>({accountId:7,play:{hash:'actor',tab:'a'.repeat(36)},location:{map:'khe-truc',x:880,y:420}}),
    {play:async(...args)=>{calls.push(args[2]);return play(args);}});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const socket=new WebSocket('ws://127.0.0.1:'+server.address().port+'/ws');
  t.after(async()=>{socket.terminate();await presence.close();await new Promise(resolve=>server.close(resolve));});
  await new Promise(resolve=>socket.once('open',resolve));
  return {calls,socket,send:msg=>socket.send(JSON.stringify(msg)),advance:ms=>{offset+=ms;}};
}

test('Đòn đánh ngay sau khi vào không chờ kiểm tra phiên vận công',async t=>{
  const {calls,send}=await setup(t,()=>({status:200}));
  for (let i=0;i<5;i++) send({t:'melee',m:'khe-truc'});
  await wait(50);
  assert.deepEqual(calls,[]);
});

test('Phiên cũ hơn 5 giây được xác minh lại ở nền, chỉ một lần dù nhiều đòn',async t=>{
  let finish;
  const {calls,send,advance}=await setup(t,()=>finish ? {status:200} : new Promise(resolve=>{finish=resolve;}));
  advance(6000);
  for (let i=0;i<5;i++) send({t:'melee',m:'khe-truc'});
  await wait(50);
  assert.deepEqual(calls,['verify']);
  finish({status:200});
  await wait(20);
  for (let i=0;i<3;i++) send({t:'melee',m:'khe-truc'});
  await wait(50);
  assert.deepEqual(calls,['verify']);
});

test('Xác minh ở nền thấy phiên đã mất thì đóng kết nối',async t=>{
  const {calls,socket,send,advance}=await setup(t,()=>({status:401}));
  const closed=new Promise(resolve=>socket.once('close',resolve));
  advance(6000);
  send({t:'melee',m:'khe-truc'});
  assert.equal(await closed,4001);
  assert.deepEqual(calls,['verify']);
});

test('Quá lâu không xác minh được thì đòn đánh chờ kiểm tra như trước',async t=>{
  const {calls,send,advance}=await setup(t,()=>({status:200}));
  advance(31_000);
  send({t:'melee',m:'khe-truc'});
  send({t:'melee',m:'khe-truc'});
  await wait(50);
  assert.ok(calls.length>=1 && calls.every(action=>action==='verify'));
});
