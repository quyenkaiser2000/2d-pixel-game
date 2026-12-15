import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createServer} from 'node:http';
import {setTimeout as wait} from 'node:timers/promises';
import WebSocket from 'ws';
import {attachPresence} from '../scripts/presence.mjs';
import {mapLandings} from '../src/maps/travel.js';

// Giữa quảng trường Tông Môn, xa cổng (điểm xuất hiện mặc định của bản đồ).
const plaza={map:'tong-mon',x:1700,y:1095};

async function serve(t,location) {
  let offset=0;
  const clock=Date.now.bind(Date);
  t.mock.method(Date,'now',()=>clock()+offset);
  const server=createServer();
  const profile={accountId:7,play:{hash:'actor',tab:'a'.repeat(36)},location};
  const presence=attachPresence(server,()=>({...profile}),
    {play:async()=>({status:200}),dungeonRun:async()=>({id:'run',expiresAt:clock()+3_600_000}),enterDungeonRun:async()=>true},
    {strictTravel:true,bossSchedule:()=>({open:true})});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const sockets=[];
  t.after(async()=>{for (const socket of sockets) socket.terminate();await presence.close();await new Promise(resolve=>server.close(resolve));});
  async function connect() {
    const socket=new WebSocket('ws://127.0.0.1:'+server.address().port+'/ws');
    sockets.push(socket);
    const messages=[];
    socket.on('message',raw=>messages.push(JSON.parse(raw)));
    await new Promise(resolve=>socket.once('open',resolve));
    let request=0;
    return {
      socket,messages,
      async travel(map) {
        const id=++request;
        offset+=6000;
        socket.send(JSON.stringify({t:'map',m:map,request:id}));
        for (let i=0;i<100;i++) {
          const found=messages.find(m=>m.t==='travel-result' && m.request===id);
          if (found) return found;
          await wait(10);
        }
        assert.fail('Thiếu kết quả chuyển bản đồ');
      },
      async me(map) {
        for (let i=0;i<100;i++) {
          const world=messages.findLast(m=>m.t==='w' && m.m===map && m.me);
          if (world) return world.me;
          await wait(10);
        }
        assert.fail('Thiếu ảnh chụp người chơi');
      }
    };
  }
  return {profile,connect};
}

for (const target of ['bac-minh','dong-bang-mach']) {
  test(`Rời ${target} về đúng chỗ đứng lúc vào, không về điểm xuất hiện của Tông Môn`,async t=>{
    const {connect}=await serve(t,plaza);
    const client=await connect();
    await client.travel(plaza.map);
    const entered=await client.travel(target);
    assert.equal(entered.message,undefined);
    assert.equal((await client.me(target)).returnMap,'tong-mon');
    const left=await client.travel('tong-mon');
    assert.equal(left.message,undefined);
    assert.deepEqual(left.position,{x:plaza.x,y:plaza.y});
    assert.notDeepEqual(left.position,{x:mapLandings.get('tong-mon')[0],y:mapLandings.get('tong-mon')[1]});
  });
}

test('Tải lại trang khi đang ở Biển Bắc Minh vẫn nhớ bản đồ và chỗ lúc vào',async t=>{
  const {profile,connect}=await serve(t,plaza);
  const first=await connect();
  await first.travel(plaza.map);
  const entered=await first.travel('bac-minh');
  first.socket.terminate();
  await wait(50);
  // The saved location is now inside the sea.
  profile.location={map:'bac-minh',...entered.position};
  const second=await connect();
  await second.travel('bac-minh');
  assert.equal((await second.me('bac-minh')).returnMap,'tong-mon');
  const left=await second.travel('tong-mon');
  assert.equal(left.message,undefined);
  assert.deepEqual(left.position,{x:plaza.x,y:plaza.y});
});
