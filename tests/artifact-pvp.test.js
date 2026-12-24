import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {setTimeout as wait} from 'node:timers/promises';
import {test} from 'node:test';
import WebSocket from 'ws';
import {attachPresence} from '../scripts/presence.mjs';
import {swordSweepEffect,swordSweepSkill} from '../src/skills/sword-sweep.js';

test('Pháp bảo đánh trúng người chơi: thêm sát thương và cả hai bên đều thấy hiệu ứng tại mục tiêu',async t=>{
  let offset=0;
  const actualNow=Date.now.bind(Date);
  t.mock.method(Date,'now',()=>actualNow()+offset);
  for (const id of ['loi-an','nhat-nguyet']) {
    const server=createServer();
    const presence=attachPresence(server,async req=>{
      const name=req.headers['x-test-account'];
      return {accountId:id+name,name,artifact:name==='caster' ? [id,5] : undefined,learnedSkills:name==='caster' ? [swordSweepSkill.id] : [],
        stats:{maxHp:50000,maxQi:60,maxStamina:100,attack:400,defense:5}};
    });
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    t.after(()=>{presence.close();server.close();});
    const m='sa-mac', clients=await Promise.all(['caster','victim'].map(async name=>{
      const ws=new WebSocket(`ws://127.0.0.1:${server.address().port}/ws`,{headers:{'X-Test-Account':name}}), inbox=[];
      ws.on('message',data=>inbox.push(JSON.parse(data)));
      await new Promise((resolve,reject)=>{ws.once('open',resolve);ws.once('error',reject);});
      t.after(()=>ws.close());
      return {send:data=>ws.send(JSON.stringify(data)),async next(match) {
        const until=performance.now()+2500;
        while (performance.now()<until) {
          const index=inbox.findIndex(match);
          if (index>=0) return inbox.splice(index,1)[0];
          await wait(10);
        }
        assert.fail('hết giờ chờ tin nhắn');
      }};
    }));
    const [caster,victim]=clients;
    const stand=()=>{caster.send({t:'s',m,x:500,y:500,d:1});victim.send({t:'s',m,x:600,y:500,d:1});};
    stand();
    await caster.next(e=>e.t==='w' && e.p.length===1);
    async function sweep(c) {
      offset+=swordSweepSkill.cooldown*1000+100;
      stand();
      await wait(80);
      if (c===2) { caster.send({t:'artifact-cast',m}); await caster.next(e=>e.t==='artifact-cast' && e.status==='armed'); }
      caster.send({t:'sword-sweep',m,c,ax:1000,ay:0});
      await victim.next(e=>e.t==='sword-sweep' && e.c===c);
      offset+=swordSweepEffect.strikeAt*1000+35;
      return (await victim.next(e=>e.t==='hit' && e.s==='sword-sweep')).dmg;
    }
    const plain=await sweep(1), powered=await sweep(2);
    assert.ok(powered>plain*1.2,`${id}: ${plain} -> ${powered}`);
    for (const client of clients) {
      const event=await client.next(e=>e.t==='artifact-skill');
      assert.deepEqual([event.id,event.tx,event.ty],[id,600,500]);
    }
  }
});

test('Pháp bảo đánh trúng boss Bắc Minh: thêm sát thương và hiệu ứng nằm ở chỗ boss',async t=>{
  const {kunBoss:{home,maxHp}}=await import('../src/maps/bac-minh/boss-rules.js');
  const m='bac-minh', x=home.x-151, y=home.y;
  const server=createServer();
  const presence=attachPresence(server,()=>({accountId:1,name:'a',location:{map:m,x,y},artifact:['loi-an',5],
    stats:{attack:64,defense:90,maxHp:2000,maxQi:120,maxStamina:120}}),undefined,
    {bossSchedule:()=>({open:true,windowStart:0,closesAt:Date.now()+3_600_000,nextStart:0})});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(async()=>{await presence.close();server.close();});
  const ws=new WebSocket(`ws://127.0.0.1:${server.address().port}/ws`), inbox=[];
  ws.on('message',data=>inbox.push(JSON.parse(data)));
  await new Promise((resolve,reject)=>{ws.once('open',resolve);ws.once('error',reject);});
  t.after(()=>ws.close());
  const send=data=>ws.send(JSON.stringify(data));
  async function next(match) {
    const until=performance.now()+2500;
    while (performance.now()<until) {
      const index=inbox.findIndex(match);
      if (index>=0) return inbox.splice(index,1)[0];
      await wait(10);
    }
    assert.fail('hết giờ chờ tin nhắn');
  }
  let q=0;
  const pose=f=>send({t:'s',m,q:++q,x,y,d:1,f});
  send({t:'map',m});
  await wait(100);
  pose(0);
  await next(e=>e.kunBoss?.hp===maxHp);
  send({t:'artifact-cast',m});
  await next(e=>e.t==='artifact-cast' && e.status==='armed');
  pose([0,1,.02]);
  await wait(95);
  pose([0,1,.159]);
  send({t:'melee',m});
  const event=await next(e=>e.t==='artifact-skill');
  assert.equal(event.id,'loi-an');
  assert.ok(event.extra>0);
  assert.ok(Math.hypot(event.tx-home.x,event.ty-home.y)<160);
});
