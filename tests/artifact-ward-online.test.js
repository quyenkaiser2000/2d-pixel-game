import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {setTimeout as wait} from 'node:timers/promises';
import {test} from 'node:test';
import WebSocket from 'ws';
import {attachPresence} from '../scripts/presence.mjs';

test('Người đứng cạnh nhận được lượng khiên của Huyền Kim Chung, hết khiên thì thôi',async t=>{
  let offset=0;
  const actualNow=Date.now.bind(Date);
  t.mock.method(Date,'now',()=>actualNow()+offset);
  const server=createServer();
  const presence=attachPresence(server,async req=>{
    const name=req.headers['x-test-account'];
    return {accountId:name,name,artifact:name==='owner' ? ['huyen-chung',5] : undefined,
      stats:{maxHp:1000,maxQi:60,maxStamina:100,attack:40,defense:5}};
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>{presence.close();server.close();});
  async function open(name) {
    const ws=new WebSocket(`ws://127.0.0.1:${server.address().port}/ws`,{headers:{'X-Test-Account':name}}), inbox=[];
    ws.on('message',data=>inbox.push(JSON.parse(data)));
    await new Promise((resolve,reject)=>{ws.once('open',resolve);ws.once('error',reject);});
    t.after(()=>ws.close());
    return {send:data=>ws.send(JSON.stringify(data)),async next(match) {
      const until=performance.now()+2500;
      while (performance.now()<until) {
        const index=inbox.findIndex(match);
        if (index>=0) return inbox.splice(0,index+1).at(-1);
        await wait(10);
      }
      assert.fail('hết giờ chờ tin nhắn');
    }};
  }
  const [owner,watcher]=await Promise.all(['owner','watcher'].map(open)), m='sa-mac';
  owner.send({t:'s',m,x:500,y:500,d:1});
  watcher.send({t:'s',m,x:560,y:500,d:1});
  const seen=await watcher.next(e=>e.t==='w' && e.p.some(p=>p.n==='owner'));
  const {id}=seen.p.find(p=>p.n==='owner');
  owner.send({t:'artifact-cast',m});
  const shielded=await watcher.next(e=>e.t==='w' && e.p.some(p=>p.id===id && p.ward>0));
  assert.equal(shielded.p.find(p=>p.id===id).ward,210);
  offset+=5100;
  owner.send({t:'s',m,x:501,y:500,d:1});
  await watcher.next(e=>e.t==='w' && e.p.some(p=>p.id===id && !p.ward));
});
