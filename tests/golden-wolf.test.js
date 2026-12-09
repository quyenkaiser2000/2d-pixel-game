import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {setTimeout as wait} from 'node:timers/promises';
import {test} from 'node:test';
import WebSocket from 'ws';
import {attachPresence} from '../scripts/presence.mjs';
import {advanceGoldenWolf, goldenWolfContains, goldenWolfEffect, goldenWolfSkill} from '../src/skills/golden-wolf.js';
import {getSkillCatalog} from '../src/skills/skill-catalog.js';
import {calculateHitDamage} from '../src/skills/combat-stats.js';

test('Kim Lang Phệ chỉ thuộc Kiếm Tu và chỉ khép hàm một lần, kể cả khi bỏ qua một vài khung', () => {
  assert.ok(getSkillCatalog('kiem-tu').includes(goldenWolfSkill));
  assert.equal(getSkillCatalog('the-tu').includes(goldenWolfSkill),false);
  const origin={x:100,y:100};
  assert.equal(goldenWolfContains(origin,{x:100,y:100+goldenWolfEffect.radius}),true);
  assert.equal(goldenWolfContains(origin,{x:100,y:101+goldenWolfEffect.radius}),false);
  assert.equal(goldenWolfContains(origin,{x:140,y:140}),false);
  const cast={...origin};
  let bites=0;
  for (const age of [.1,goldenWolfEffect.biteAt-.001]) advanceGoldenWolf(cast,age,() => bites++);
  assert.equal(bites,0);
  for (const age of [goldenWolfEffect.biteAt+.04,1.1,2]) advanceGoldenWolf(cast,age,() => bites++);
  assert.equal(bites,1);
});

async function connect(port,name) {
  const ws=new WebSocket(`ws://127.0.0.1:${port}/ws`,{headers:{'X-Test-Account':name}});
  const inbox=[];
  ws.on('message',data => inbox.push(JSON.parse(data)));
  await new Promise((resolve,reject) => { ws.once('open',resolve); ws.once('error',reject); });
  return {ws,inbox,send:data=>ws.send(JSON.stringify(data)),async next(match) {
    const until=performance.now()+2500;
    while (performance.now()<until) {
      const index=inbox.findIndex(match);
      if (index>=0) return inbox.splice(index,1)[0];
      await wait(10);
    }
    assert.fail('Timed out waiting for the expected presence event');
  }};
}

test('Máy chủ kiểm tầm pháp trận, cú đớp gây ngã, hồi chiêu và Hộ Thể',async t => {
  let offset=0;
  const actualNow=Date.now.bind(Date);
  t.mock.method(Date,'now',()=>actualNow()+offset);
  const stats={maxHp:5000,maxQi:60,maxStamina:100,attack:40,defense:5};
  const server=createServer();
  const presence=attachPresence(server,async req => {
    const name=req.headers['x-test-account'];
    return {name,stats,learnedSkills:name === 'caster' ? [goldenWolfSkill.id] : ['kiem-khi-ho-the']};
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>{presence.close();server.close();});
  const [caster,hit,leaving]=await Promise.all(['caster','hit','leaving'].map(name=>connect(server.address().port,name)));
  t.after(()=>{for (const client of [caster,hit,leaving]) client.ws.close();});
  const m='sa-mac';
  const move=(client,x,y)=>client.send({t:'s',m,x,y,d:1});
  const cast=(client,c,x)=>client.send({t:'golden-wolf',m,c,x,y:500});
  move(caster,500,500);
  move(hit,654,500);
  move(leaving,600,510);
  const initial=await caster.next(e=>e.t==='w' && e.p.length===2);
  const ids=Object.fromEntries(initial.p.map(profile=>[profile.n,profile.id]));
  offset=3000;
  cast(caster,1,690);
  cast(leaving,2,600);
  cast(caster,3,600);
  const tell=await hit.next(e=>e.t==='golden-wolf');
  assert.deepEqual([tell.c,tell.x,tell.y],[3,600,500]);
  move(leaving,600,557);
  await caster.next(e=>e.t==='w' && e.p.some(p=>p.id===ids.leaving && p.y===557));
  assert.equal(hit.inbox.some(e=>e.t==='hit'),false);
  offset+=goldenWolfEffect.biteAt*1000+35;
  const bite=await hit.next(e=>e.t==='hit' && e.s==='golden-wolf');
  assert.equal(bite.v,ids.hit);
  assert.equal(bite.dmg,calculateHitDamage(goldenWolfEffect.damageMultiplier,stats.attack,stats.defense));
  assert.equal(bite.down,goldenWolfEffect.knockdownMs);
  move(hit,650,500);
  const stunned=await caster.next(e=>e.t==='w' && e.p.some(p=>p.id===ids.hit && p.sn===1));
  assert.equal(stunned.p.find(p=>p.id===ids.hit).x,654);
  cast(caster,4,600);
  await wait(130);
  assert.equal(hit.inbox.some(e=>e.t==='hit' || e.t==='golden-wolf'),false);
  assert.equal(leaving.inbox.some(e=>e.t==='hit' && e.v===ids.leaving),false);

  offset+=goldenWolfEffect.knockdownMs;
  move(hit,650,500);
  await caster.next(e=>e.t==='w' && e.p.some(p=>p.id===ids.hit && p.x===650 && !p.sn));

  offset+=goldenWolfSkill.cooldown*1000;
  hit.send({t:'grc',m});
  await caster.next(e=>e.t==='grd' && e.on);
  cast(caster,5,600);
  await hit.next(e=>e.t==='golden-wolf' && e.c===5);
  offset+=goldenWolfEffect.biteAt*1000+35;
  await caster.next(e=>e.t==='grd' && e.broke);
  assert.equal(hit.inbox.some(e=>e.t==='hit' && e.v===ids.hit),false);
});
