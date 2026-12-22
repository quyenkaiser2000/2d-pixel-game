import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {setTimeout as wait} from 'node:timers/promises';
import {test} from 'node:test';
import WebSocket from 'ws';
import {attachPresence} from '../scripts/presence.mjs';
import {advanceSwordSweep, swordSweepContains, swordSweepEffect, swordSweepSkill} from '../src/skills/sword-sweep.js';
import {getSkillCatalog} from '../src/skills/skill-catalog.js';
import {createHunt} from '../scripts/regional-hunts.mjs';
import {huntSpecies} from '../src/maps/regional-hunts.js';
import {createEnemy, stunEnemy, updateEnemy} from '../src/maps/tran-uyen/tide.js';
import {calculateHitDamage} from '../src/skills/combat-stats.js';

test('Hoành Tảo giữ id chiêu cũ, chỉ thuộc Kiếm Tu và chỉ đánh một lần dù bỏ qua vài khung', () => {
  assert.equal(swordSweepSkill.id,'kim-lang-phe');
  assert.ok(getSkillCatalog('kiem-tu').includes(swordSweepSkill));
  assert.equal(getSkillCatalog('the-tu').includes(swordSweepSkill),false);
  const cast={};
  let strikes=0;
  for (const age of [.1,swordSweepEffect.strikeAt-.001]) advanceSwordSweep(cast,age,() => strikes++);
  assert.equal(strikes,0);
  for (const age of [swordSweepEffect.strikeAt+.04,1.1,2]) advanceSwordSweep(cast,age,() => strikes++);
  assert.equal(strikes,1);
});

test('Vùng trúng là hình quạt nằm trên mặt sàn, theo mọi hướng quét', () => {
  const {radius,tilt,halfAngle}=swordSweepEffect, origin={x:300,y:300};
  for (const turn of [0,.8,Math.PI/2,2.6,-2]) {
    const axis={x:Math.cos(turn),y:Math.sin(turn)*tilt};
    const at=(r,offset)=>({x:300+Math.cos(turn+offset)*r,y:300+Math.sin(turn+offset)*r*tilt});
    for (const offset of [0,halfAngle-.02,-halfAngle+.02]) {
      assert.equal(swordSweepContains(origin,axis,at(radius-1,offset)),true);
      assert.equal(swordSweepContains(origin,axis,at(radius+1,offset)),false);
    }
    for (const offset of [halfAngle+.02,-halfAngle-.02,Math.PI]) assert.equal(swordSweepContains(origin,axis,at(80,offset)),false);
    // Thân quái to chạm mép quạt vẫn trúng.
    assert.equal(swordSweepContains(origin,axis,at(radius+15,0),20),true);
  }
});

test('Choáng cắt đòn của quái săn và quái Thú Triều, boss không bị choáng', () => {
  const canWalk=()=>true, species=huntSpecies.get([...huntSpecies.keys()].find(id=>huntSpecies.get(id).rank===undefined && !huntSpecies.get(id).theme));
  const hits=[];
  const hunt=(base)=>createHunt(base,{x:500,y:500},{index:0,slot:0},canWalk,()=>{},(...hit)=>{hits.push(hit);return true;},()=>false,new Set(),()=>1);
  const player={accountId:1,state:{x:520,y:500},stats:{},health:{hp:100,deadUntil:0}};
  const mob=hunt(species);
  let now=1000;
  for (let i=0;i<100 && mob.snapshot(now).phase!=='windup';i++) mob.tick([player],now+=66,.066);
  assert.equal(mob.snapshot(now).phase,'windup');
  assert.equal(mob.stun(now,1000),true);
  const until=now+1000;
  while (now+66<until) { mob.tick([player],now+=66,.066); assert.equal(mob.snapshot(now).phase,'stunned'); }
  assert.equal(hits.length,0);
  mob.tick([player],now+=132,.066);
  assert.notEqual(mob.snapshot(now).phase,'stunned');
  assert.equal(hunt({...species,rank:'boss'}).stun(now,1000),false);

  const foe=createEnemy('huyet-nga',1,0,[500,500]);
  Object.assign(foe,{state:'cast',timer:.4,zones:[{}]});
  assert.equal(stunEnemy(foe,1),true);
  const {x,y}=foe;
  for (let i=0;i<9;i++) updateEnemy(foe,.1,[{x:520,y:500,hp:100}],()=>assert.fail('đang choáng không đánh được'));
  assert.deepEqual([foe.x,foe.y,foe.state,foe.zones.length],[x,y,'idle',0]);
  assert.equal(stunEnemy(createEnemy('ma-quan',2,1,[500,500]),1),false);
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

test('Máy chủ quét theo hướng, gây choáng, kiểm hồi chiêu và Hộ Thể',async t => {
  let offset=0;
  const actualNow=Date.now.bind(Date);
  t.mock.method(Date,'now',()=>actualNow()+offset);
  const stats={maxHp:5000,maxQi:60,maxStamina:100,attack:40,defense:5};
  const server=createServer();
  const presence=attachPresence(server,async req => {
    const name=req.headers['x-test-account'];
    return {name,stats,learnedSkills:name === 'caster' ? [swordSweepSkill.id] : ['kiem-khi-ho-the']};
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>{presence.close();server.close();});
  const [caster,hit,leaving]=await Promise.all(['caster','hit','leaving'].map(name=>connect(server.address().port,name)));
  t.after(()=>{for (const client of [caster,hit,leaving]) client.ws.close();});
  const m='sa-mac';
  const move=(client,x,y)=>client.send({t:'s',m,x,y,d:1});
  const cast=(client,c,ax=1000,ay=0)=>client.send({t:'sword-sweep',m,c,ax,ay});
  move(caster,500,500);
  move(hit,600,500);
  move(leaving,600,510);
  const initial=await caster.next(e=>e.t==='w' && e.p.length===2);
  const ids=Object.fromEntries(initial.p.map(profile=>[profile.n,profile.id]));
  offset=3000;
  cast(caster,1,100); // hướng không hợp lệ
  cast(leaving,2);    // chưa học
  cast(caster,3);
  const tell=await hit.next(e=>e.t==='sword-sweep');
  assert.deepEqual([tell.c,tell.x,tell.y,tell.ax,tell.ay],[3,500,500,1000,0]);
  move(leaving,470,520); // vòng ra sau lưng
  await caster.next(e=>e.t==='w' && e.p.some(p=>p.id===ids.leaving && p.y===520));
  assert.equal(hit.inbox.some(e=>e.t==='hit'),false);
  offset+=swordSweepEffect.strikeAt*1000+35;
  const bite=await hit.next(e=>e.t==='hit' && e.s==='sword-sweep');
  assert.equal(bite.v,ids.hit);
  assert.equal(bite.dmg,calculateHitDamage(swordSweepEffect.damageMultiplier,stats.attack,stats.defense));
  assert.equal(bite.down,swordSweepEffect.stunMs);
  move(hit,596,500);
  const stunned=await caster.next(e=>e.t==='w' && e.p.some(p=>p.id===ids.hit && p.sn===1));
  assert.equal(stunned.p.find(p=>p.id===ids.hit).x,600);
  cast(caster,4);
  await wait(130);
  assert.equal(hit.inbox.some(e=>e.t==='hit' || e.t==='sword-sweep'),false);
  assert.equal(leaving.inbox.some(e=>e.t==='hit' && e.v===ids.leaving),false);

  offset+=swordSweepEffect.stunMs;
  move(hit,596,500);
  await caster.next(e=>e.t==='w' && e.p.some(p=>p.id===ids.hit && p.x===596 && !p.sn));

  offset+=swordSweepSkill.cooldown*1000;
  hit.send({t:'grc',m});
  await caster.next(e=>e.t==='grd' && e.on);
  cast(caster,5);
  await hit.next(e=>e.t==='sword-sweep' && e.c===5);
  offset+=swordSweepEffect.strikeAt*1000+35;
  await caster.next(e=>e.t==='grd' && e.broke);
  assert.equal(hit.inbox.some(e=>e.t==='hit' && e.v===ids.hit),false);
});
