import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {setTimeout as wait} from 'node:timers/promises';
import {test} from 'node:test';
import WebSocket from 'ws';
import {attachPresence} from '../scripts/presence.mjs';
import {swordSweepEffect,swordSweepSkill} from '../src/skills/sword-sweep.js';
import {swordGuardSkillId} from '../src/skills/sword-guard.js';
import {convergence,fiveElements} from '../src/skills/five-elements.js';
import {calculateHitDamage} from '../src/skills/combat-stats.js';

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

async function fight(t,m='sa-mac') {
  let offset=0;
  const actualNow=Date.now.bind(Date);
  t.mock.method(Date,'now',()=>actualNow()+offset);
  const stats={maxHp:50000,maxQi:60,maxStamina:100,attack:40,defense:5};
  const server=createServer();
  const presence=attachPresence(server,async req=>{
    const name=req.headers['x-test-account'];
    return {accountId:name,name,stats,learnedSkills:name==='caster' ? [swordSweepSkill.id] : [swordGuardSkillId],
      ...(name==='caster' && {spiritRoots:{awakened:true,convergenceAwakened:true,rootIds:fiveElements.map(({id})=>id)}})};
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>{presence.close();server.close();});
  const [caster,near,behind,far]=await Promise.all(['caster','near','behind','far'].map(name=>connect(server.address().port,name)));
  t.after(()=>{for (const client of [caster,near,behind,far]) client.ws.close();});
  const move=(client,x,y)=>client.send({t:'s',m,x,y,d:1});
  const stand=()=>{move(caster,500,500);move(near,600,500);move(behind,340,500);move(far,900,500);};
  stand();
  const initial=await caster.next(e=>e.t==='w' && e.p.length===3);
  const ids=Object.fromEntries(initial.p.map(profile=>[profile.n,profile.id]));
  // Mỗi lần quét trúng tích một hành; lần thứ năm mở vòng nổ.
  async function sweep(c) {
    offset+=swordSweepSkill.cooldown*1000+100;
    stand();
    await wait(80);
    caster.send({t:'sword-sweep',m,c,ax:1000,ay:0});
    await near.next(e=>e.t==='sword-sweep' && e.c===c);
    offset+=swordSweepEffect.strikeAt*1000+35;
    await near.next(e=>e.t==='hit' && e.s==='sword-sweep' && e.v===ids.near);
  }
  return {stats,caster,near,behind,far,ids,sweep,skip:ms=>{offset+=ms;}};
}

test('Ngũ Hành trong PK: đánh trúng người thì tích hành, đủ năm thì nổ và choáng người trong vòng',async t=>{
  const {stats,caster,near,behind,far,ids,sweep,skip}=await fight(t);
  for (let step=1;step<=5;step++) {
    await sweep(step);
    if (step<5) await caster.next(e=>e.t==='w' && e.me?.ng===step);
  }
  await caster.next(e=>e.t==='w' && e.me?.ngBurst);
  assert.ok(near.inbox.some(e=>e.t==='hit' && e.b==='chay' && e.dmg>0),'Hành Hỏa phải thiêu người');
  behind.inbox.length=0;
  skip(convergence.windupMs);
  const burst=await behind.next(e=>e.t==='hit' && e.s==='ngu-hanh' && !e.b && e.v===ids.behind);
  assert.equal(burst.dmg,calculateHitDamage(convergence.damage,stats.attack,stats.defense,{direct:false}));
  assert.equal(burst.down,convergence.stunMs);
  await near.next(e=>e.t==='hit' && e.s==='ngu-hanh' && !e.b && e.v===ids.near);
  await caster.next(e=>e.t==='w' && e.p.some(p=>p.id===ids.behind && p.sn===1));
  await wait(150);
  assert.equal(far.inbox.some(e=>e.t==='hit' && e.v===ids.far),false);
  assert.equal(caster.inbox.some(e=>e.t==='hit' && e.v===burst.a),false);
});

test('Hộ Thể đỡ vòng nổ Ngũ Hành, không mất máu và không choáng',async t=>{
  const {caster,behind,ids,sweep,skip}=await fight(t);
  for (let step=1;step<=5;step++) await sweep(step);
  behind.send({t:'grc',m:'sa-mac'});
  await caster.next(e=>e.t==='grd' && e.on);
  skip(convergence.windupMs);
  await caster.next(e=>e.t==='grd' && e.broke && e.a===ids.behind);
  await wait(150);
  assert.equal(behind.inbox.some(e=>e.t==='hit' && e.v===ids.behind),false);
});
