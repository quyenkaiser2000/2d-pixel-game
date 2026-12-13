import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createServer} from 'node:http';
import {test} from 'node:test';
import {setTimeout as wait} from 'node:timers/promises';
import WebSocket from 'ws';
import {attachPresence} from '../scripts/presence.mjs';
import {pullPlayer,reconcilePull,resolveSwordArt} from '../scripts/sword-arts.mjs';
import {iceBoss} from '../src/maps/dong-bang-mach/boss-rules.js';
import {calculateHitDamage} from '../src/skills/combat-stats.js';
import {riftDamage,riftRange,swordArts} from '../src/skills/sword-arts.js';
import {swordGuardSkillId} from '../src/skills/sword-guard.js';

const stats={maxHp:5000,maxQi:120,maxStamina:100,attack:40,defense:5};
const damage=multiplier=>calculateHitDamage(multiplier,stats.attack,stats.defense);
const hits=peer=>peer.inbox.filter(event=>event.t==='hit');

// Keep network I/O and server ticks real, but advance the game clock at exact skill beats.
async function room(t,map='sa-mac',startY=600,firstStep=3000) {
  let now=Date.now();
  t.mock.method(Date,'now',()=>now);
  const dungeon=map==='dong-bang-mach';
  const server=createServer();
  const presence=attachPresence(server,req=>{
    const name=req.headers['x-test-account'];
    return {name,stats,accountId:name,play:dungeon?{}:undefined,
      learnedSkills:name==='caster'?Object.values(swordArts).map(skill=>skill.id):[swordGuardSkillId]};
  },dungeon ? {
    play:async()=>({status:200}),
    dungeonRun:async name=>({id:name==='other'?'outside':'inside',enteredAt:now,expiresAt:now+60_000,
      position:{x:iceBoss.home.x-38,y:iceBoss.home.y}})
  } : undefined);
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(async()=>{await presence.close();server.close();});
  async function connect(name,x) {
    const ws=new WebSocket('ws://127.0.0.1:'+server.address().port+'/ws',{headers:{'X-Test-Account':name}});
    const inbox=[];
    ws.on('message',data=>inbox.push(JSON.parse(data)));
    await once(ws,'open');
    const send=event=>ws.send(JSON.stringify({m:map,...event}));
    const next=async match=>{
      const until=performance.now()+2500;
      while (performance.now()<until) {
        const index=inbox.findIndex(match);
        if (index>=0) return inbox.splice(index,1)[0];
        await wait(5);
      }
      assert.fail(name+' timed out waiting for '+match);
    };
    const move=(x,y=600,extra)=>send({t:'s',x,y,d:1,...extra});
    if (dungeon) {
      send({t:'map'});
      await next(event=>event.iceBoss);
      send({t:'s',q:1,d:1,move:[0,0]});
    } else move(x,startY);
    return {send,next,inbox,move,cast:(action,c,x,y=600,charge=0)=>send({t:'sword-art',action,c,x,y,charge})};
  }
  const [caster,target,other]=await Promise.all([connect('caster',500),connect('target',570),connect('other',575)]);
  const first=await caster.next(e=>e.t==='w' && e.p.length===(dungeon?1:2));
  const ids=Object.fromEntries(first.p.map(p=>[p.n,p.id]));
  async function step(ms) {
    now+=ms;
    const [snapshot]=await Promise.all([caster,target,other].map(peer=>peer.next(e=>e.t==='w' && e.at===now)));
    return snapshot;
  }
  await step(firstStep);
  return {caster,target,other,ids,step};
}

test('Vạn Kiếm kiểm tra kỹ năng, tầm, hồi chiêu và đỡ cả trận bằng một lần Hộ Thể',async t=>{
  const {caster,target,other,ids,step}=await room(t);
  const action='myriad-swords', {effect}=swordArts[action];
  other.send({t:'grc'});
  await caster.next(e=>e.t==='grd' && e.on);
  target.cast(action,1,570);
  caster.cast(action,2,500+effect.range+10);
  caster.cast('constructor',3,570);
  caster.cast(action,4,570);
  const event=await target.next(e=>e.t==='sword-art');
  assert.deepEqual([event.c,event.action,event.origin,event.direction],[4,action,{x:500,y:600},1]);
  await step(1080);
  assert.deepEqual(hits(caster).map(e=>e.v),[ids.target]);
  assert.equal(caster.inbox.filter(e=>e.t==='grd' && e.broke).length,1);
  await step(800);
  assert.deepEqual(hits(caster).map(e=>e.dmg),Array(4).fill(damage(effect.waveMultiplier)));
  await step(600);
  const final=hits(caster).at(-1);
  assert.deepEqual([final.s,final.b,final.dmg],[action,'x',damage(effect.damageMultiplier)]);
  await step(500);
  caster.cast(action,5,570);
  await step(100);
  assert.equal(target.inbox.some(e=>e.t==='sword-art'),false);
  assert.deepEqual(hits(caster).map(e=>e.v),Array(5).fill(ids.target));
});

test('Cách Thế chỉ đánh dấu khi lướt và chém trễ cả khi nạn nhân rời đường kiếm',async t=>{
  const {caster,target,other,ids,step}=await room(t);
  const action='rift-slash';
  other.move(570,645);
  caster.cast(action,1,696,600,1);
  caster.send({t:'sword-art',action,phase:'begin'});
  await step(1);
  await step(600);
  caster.cast(action,2,696,600,1);
  const event=await target.next(e=>e.t==='sword-art');
  assert.equal(event.c,2);
  assert.ok(event.charge>=.5 && event.charge<.502);
  assert.ok(Math.abs(event.x-500-riftRange(event.charge))<.01);
  await step(195);
  target.move(570,690);
  other.move(570,600);
  await step(499);
  assert.equal(hits(caster).length,0);
  await step(1);
  assert.deepEqual(hits(caster).map(e=>[e.v,e.y,e.dmg]),[[ids.target,690,damage(riftDamage(event.charge))]]);
});

test('Tinh Hà báo trước khi hút người chơi, không kéo qua hộ thể và chỉ nổ trong vùng',async t=>{
  const {caster,target,other,ids,step}=await room(t);
  const action='star-vortex', {effect}=swordArts[action];
  other.send({t:'grc'});
  await caster.next(e=>e.t==='grd' && e.on);
  caster.cast(action,1,515);
  await target.next(e=>e.t==='sword-art');
  await step(460);
  assert.equal(target.inbox.some(e=>e.t==='sword-pull'),false);
  const world=await step(500);
  const pull=await target.next(e=>e.t==='sword-pull');
  assert.ok(Math.abs(pull.dx+effect.pvpPullSpeed/2)<.001);
  assert.equal(world.p.find(p=>p.id===ids.other).x,575);
  assert.equal(hits(caster).length,0);
  await step(1040);
  assert.deepEqual(hits(caster).map(e=>[e.v,e.dmg]),[[ids.target,damage(effect.damageMultiplier)]]);
});

test('Tinh Hà không kéo boss, gây sát thương đúng phòng và không đánh đồng đội trong bí cảnh',async t=>{
  const {caster,target,other,step}=await room(t,'dong-bang-mach');
  caster.cast('star-vortex',1,iceBoss.home.x+42,iceBoss.home.y);
  await target.next(e=>e.t==='sword-art');
  const during=await step(900);
  assert.equal(during.iceBoss.x,iceBoss.home.x);
  const final=await step(1100);
  assert.ok(final.iceBoss.hp<iceBoss.maxHp);
  assert.equal(other.inbox.some(e=>e.t==='sword-art' || e.iceBoss?.hp<iceBoss.maxHp),false);
  assert.equal(hits(caster).length,0);
});

test('Tinh Hà hút và đánh quái vùng nhưng bỏ qua người còn được bảo vệ khi vào bản đồ',async t=>{
  const {caster,target,step}=await room(t,'sa-mac',1040,1);
  caster.cast('star-vortex',1,555,1040);
  await target.next(e=>e.t==='sword-art');
  const hunt=world=>world.hunts.find(mob=>mob.id==='sa-giap-hat:2');
  const during=await step(960);
  assert.ok(hunt(during).x>530);
  const final=await step(1040);
  assert.ok(hunt(final).hp<hunt(final).maxHp);
  assert.equal(target.inbox.some(e=>e.t==='sword-pull' || e.t==='hit'),false);
});

test('Đường lướt và lực hút dừng ở vật cản, mẫu đi bộ cũ vẫn giữ độ dịch chuyển',()=>{
  const canWalk=(x,y)=>x<60 && y===10;
  const input={action:'rift-slash',c:1,x:180,y:10,charge:1};
  const dash=resolveSwordArt(input,{x:10,y:10},0,1200,canWalk);
  assert.equal(dash.x,59);
  const victim={state:{x:55,y:10},trail:[]};
  const pull=pullPlayer({x:95,y:10},victim,.5,canWalk,100);
  assert.ok(victim.state.x<60);
  const stale={x:54,y:10};
  reconcilePull(victim,stale,140);
  assert.equal(stale.x,54+pull.dx);
  const acknowledged={x:58,y:10,pull:pull.q};
  reconcilePull(victim,acknowledged,180);
  assert.equal(acknowledged.x,58);
});
