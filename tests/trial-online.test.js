import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {setTimeout as wait} from 'node:timers/promises';
import {test} from 'node:test';
import WebSocket from 'ws';
import {attachPresence} from '../scripts/presence.mjs';
import {geography,trialById,trialSpawns} from '../src/maps/trials.js';
import {dungeons} from '../src/maps/dungeons.js';
import {iceVeinMapId} from '../src/maps/dong-bang-mach/layout.js';
import {icePackSpawns} from '../src/maps/dong-bang-mach/pack-rules.js';
import {swordGuardSkillId} from '../src/skills/sword-guard.js';
import {swordSweepEffect,swordSweepSkill} from '../src/skills/sword-sweep.js';
import {convergence,fiveElements} from '../src/skills/five-elements.js';

async function enter(t,attack,{m='xich-diem',sword}={}) {
  let offset=0;
  const actualNow=Date.now.bind(Date);
  t.mock.method(Date,'now',()=>actualNow()+offset);
  // Đứng ngay dưới một con quái. Bản đồ vẽ lại có thể đặt tường ở đó, máy chủ sẽ đưa người chơi về cổng, nên chọn con có chỗ trống.
  const foe=m===iceVeinMapId?icePackSpawns()[0]:
    trialSpawns(trialById.get(m)).find(s=>s.rank==='elite' && geography(m).canWalk(s.x,s.y+45,false));
  const position={x:foe.x,y:foe.y+45};
  const server=createServer();
  const presence=attachPresence(server,()=>({accountId:1,name:'a',play:{},cultivationPoints:11,location:{map:m,...position},
    learnedSkills:[swordGuardSkillId,swordSweepSkill.id],sword,stats:{attack,defense:5,maxHp:900000,maxQi:120,maxStamina:120},
    spiritRoots:{awakened:true,convergenceAwakened:true,rootIds:fiveElements.map(({id})=>id)}}),
  {play:async()=>({status:200}),enterDungeonRun:async()=>true,
    dungeonRun:async()=>({id:'run',mode:0,size:1,revives:5,expiresAt:Date.now()+3_600_000,position})});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const ws=new WebSocket(`ws://127.0.0.1:${server.address().port}/ws`), inbox=[];
  t.after(async()=>{ws.close();await presence.close();server.close();});
  ws.on('message',data=>inbox.push(JSON.parse(data)));
  await new Promise((resolve,reject)=>{ws.once('open',resolve);ws.once('error',reject);});
  const send=data=>ws.send(JSON.stringify(data));
  async function next(match,limit=4000) {
    for (const until=performance.now()+limit;performance.now()<until;await wait(10)) {
      const index=inbox.findIndex(match);
      if (index>=0) return inbox.splice(index,1)[0];
    }
    assert.fail('hết giờ chờ tin nhắn');
  }
  let q=0;
  const pose=()=>send({t:'s',m,q:++q,d:1,move:[0,0]});
  send({t:'map',m});
  await wait(100);
  pose();
  await next(e=>e.hunts?.length);
  return {m,send,next,pose,inbox,skip:ms=>{offset+=ms;}};
}

test('Kiếm Khí Hộ Thể đỡ đòn của quái bí cảnh',async t=>{
  const {m,send,next,inbox}=await enter(t,5);
  send({t:'grc',m});
  const broke=await next(e=>e.t==='grd' && e.broke);
  assert.match(broke.by,/^xich-diem-/);
  assert.ok(inbox.every(e=>e.t!=='grd' || !e.broke));
});

test('Ngũ Hành nổ làm choáng quái bí cảnh',async t=>{
  const {m,send,next,pose,inbox,skip}=await enter(t,1);
  for (let c=1;c<=5;c++) {
    skip(swordSweepSkill.cooldown*1000+100);
    pose();
    await wait(80);
    send({t:'sword-sweep',m,c,ax:0,ay:-1000});
    await wait(80);
    skip(swordSweepEffect.strikeAt*1000+35);
    await wait(150);
  }
  await next(e=>e.t==='w' && e.me?.ngBurst);
  skip(convergence.windupMs);
  await wait(200);
  // Qua hết choáng của chính nhát quét, quái vẫn phải đứng im vì vòng nổ.
  skip(swordSweepEffect.stunMs/2);
  inbox.length=0;
  await next(e=>e.hunts?.some(h=>h.phase==='stunned'),400);
});

// Lỗi từng làm sập máy chủ: mưa kiếm nổ từ chiêu không thuộc Kiếm Đạo, mọi phòng bí cảnh mất và người chơi phải đánh lại từ đầu.
for (const {id,name} of dungeons.values()) test(name+': mưa kiếm nổ từ chiêu thường, phòng vẫn chạy tiếp',async t=>{
  const {m,send,next,pose,skip}=await enter(t,1,{m:id,sword:{dao:'khi',passives:[]}});
  let rain;
  for (let c=1;c<=7 && !rain;c++) {
    skip(swordSweepSkill.cooldown*1000+100);
    pose();
    await wait(80);
    send({t:'sword-sweep',m,c,ax:0,ay:-1000});
    await wait(80);
    skip(swordSweepEffect.strikeAt*1000+35);
    rain=await next(e=>e.t==='dao-status' && e.rain,250).catch(()=>undefined);
  }
  assert.ok(rain,'chưa tích đủ tầng để nổ mưa kiếm');
  skip(200);
  await wait(150);
  // Sau trận mưa, máy chủ vẫn gửi nhịp mới và giữ đúng phòng.
  await next(e=>e.t==='w' && e.at>rain.at+200 && e.trial?.id===id);
});
