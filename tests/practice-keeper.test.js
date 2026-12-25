import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {setTimeout as wait} from 'node:timers/promises';
import {test} from 'node:test';
import WebSocket from 'ws';
import {attachPresence} from '../scripts/presence.mjs';
import {createPracticeKeeper} from '../src/engine/practice-keeper.js';

function keeper() {
  const sent=[], practice=createPracticeKeeper(action=>sent.push(action));
  return {practice,sent,take:()=>sent.splice(0)};
}

test('Bắt đầu và dừng vận công chỉ gửi một lệnh, đang chạy thì mỗi phút đối chiếu một lần',()=>{
  const {practice,take}=keeper();
  practice.tick(0,true,false);
  assert.deepEqual(take(),['start']);
  for (let now=100;now<60_000;now+=100) practice.tick(now,true,true);
  assert.deepEqual(take(),[]);
  practice.tick(60_000,true,true);
  practice.tick(60_100,true,true);
  assert.deepEqual(take(),['sync']);
  practice.tick(60_200,false,true);
  practice.tick(60_300,false,false);
  assert.deepEqual(take(),['stop']);
});

test('Kết nối rớt làm máy chủ đóng phiên: nối lại thì hỏi lại rồi mở phiên mới ngay',()=>{
  const {practice,take}=keeper();
  practice.reconnected();
  assert.deepEqual(take(),[]);
  practice.tick(0,true,false);
  practice.tick(100,true,true);
  take();
  practice.reconnected();
  assert.deepEqual(take(),['sync']);
  practice.tick(30_000,true,false);
  assert.deepEqual(take(),['start']);
  practice.tick(30_100,true,true);
  assert.deepEqual(take(),[]);
});

test('Máy chủ từ chối thì thử lại thưa dần, không gửi dồn dập',()=>{
  const {practice,take}=keeper(), at=[];
  for (let now=0;now<=300_000;now+=100) {
    practice.tick(now,true,false);
    if (take().includes('start')) at.push(now/1000);
  }
  assert.deepEqual(at,[0,5,10,20,40,80,140,200,260]);
});

test('Nơi khác đã tự dừng thì không gửi thêm lệnh dừng',()=>{
  const {practice,take}=keeper();
  practice.tick(0,true,true);
  practice.forget();
  practice.tick(100,false,false);
  assert.deepEqual(take(),[]);
});

test('Tab ẩn vẫn giữ phiên vận công, và nối lại thì hỏi máy chủ',()=>{
  const main=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
  assert.match(main,/if \(hidden\) syncOnlinePractice\(\);/);
  assert.match(main,/presence\.onReconnect\(practiceKeeper\.reconnected\);/);
});

test('Tab đã nối lại bằng kết nối mới thì đóng kết nối cũ không chốt phiên vận công',async t=>{
  const calls=[], server=createServer();
  const presence=attachPresence(server,()=>({accountId:7,play:{hash:'actor',tab:'a'.repeat(36)},location:{map:'tieu-vu',x:632,y:490}}),
    {play:async(...args)=>{calls.push(args[2]);return {status:200};}});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const connect=async()=>{
    const socket=new WebSocket('ws://127.0.0.1:'+server.address().port+'/ws');
    await new Promise(resolve=>socket.once('open',resolve));
    return socket;
  };
  const old=await connect(), fresh=await connect();
  t.after(async()=>{ fresh.terminate(); await presence.close(); await new Promise(resolve=>server.close(resolve)); });
  old.terminate();
  await wait(80);
  assert.deepEqual(calls,[]);
  // Kết nối cuối cùng của tab mất thì vẫn chốt như trước.
  fresh.terminate();
  await wait(80);
  assert.deepEqual(calls,['disconnect']);
});
