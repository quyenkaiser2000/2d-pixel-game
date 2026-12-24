import {crystalPads,chargeMs} from '../src/maps/dong-bang-mach/crystal-pads.js';
function channel(ice){const players=[{id:1,accountId:1,health:{},state:crystalPads(1)[0]}];ice.channel(players,1);ice.channel(players,1+chargeMs);}
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {setTimeout as wait} from 'node:timers/promises';
import WebSocket from 'ws';
import {attachPresence} from '../scripts/presence.mjs';
import {createIcePacks,iceTrialProgress} from '../scripts/pve-ice-packs.mjs';
import {createIcePassage} from '../scripts/pve-ice-passage.mjs';
import {createIceBoss} from '../scripts/pve-ice-boss.mjs';
import {iceBoss} from '../src/maps/dong-bang-mach/boss-rules.js';
import {iceBatIds} from '../src/maps/dong-bang-mach/bat-rules.js';
import {iceGuardianSpecies,icePackSpawns,icePackStats,icePlan,iceStep} from '../src/maps/dong-bang-mach/pack-rules.js';
import {iceGates,rooms,road,spawn,iceCheckpoint} from '../src/maps/dong-bang-mach/layout.js';
import {huntSpecies} from '../src/maps/regional-hunts.js';
import {dungeonMinutes,dungeons} from '../src/maps/dungeons.js';
import {traceWalk} from '../src/engine/walk-collision.js';

const setup=(mode=0,size=1)=>{
  const ice=createIcePassage({requiresClear:true});
  return {ice,packs:createIcePacks({mode,size,canWalk:ice.canWalk,hitPlayer:()=>true,multiplier:()=>1,onCleared:ice.enableRitual})};
};
const inside=(p,r)=>((p.x-r.x)/r.rx)**2+((p.y-r.y)/r.ry)**2<=1;

test('Động Băng Mạch: quái đứng đúng khu, đi được, không đứng ở điểm vào và Bãi Nghỉ',()=>{
  const {ice}=setup(), slots=icePackSpawns();
  assert.deepEqual(['normal','elite','mini'].map(rank=>slots.filter(s=>s.species.rank===rank).length),[24,4,1]);
  for(const slot of slots) {
    assert.ok(ice.canWalk(slot.x,slot.y),slot.species.name+' '+slot.x+','+slot.y);
    assert.ok(inside(slot,rooms.garden) || inside(slot,rooms.mine),slot.species.name);
    assert.ok(Math.hypot(slot.x-spawn[0],slot.y-spawn[1])>500 && Math.hypot(slot.x-iceCheckpoint.x,slot.y-iceCheckpoint.y)>500);
    assert.equal(huntSpecies.get(slot.species.id),slot.species);
    // Mỗi con đều có đường tới gần lối đi chính.
    assert.ok(road.some(([x,y])=>Math.hypot(x-slot.x,y-slot.y)<330 && !traceWalk(ice.canWalk,x,y,slot.x-x,slot.y-y).blocked),slot.species.name);
  }
});

test('Động Băng Mạch: hạ hết quái mới mở phong ấn mỏ, quái không hồi sinh',()=>{
  const {ice,packs}=setup();
  const blocked=()=>traceWalk(ice.canWalk,iceGates.mine.x,iceGates.mine.y+60,0,-120).blocked;
  channel(ice);
  let now=1000;
  for(const slot of icePackSpawns()) {
    const player={accountId:1,health:{},state:{x:slot.x,y:slot.y},stats:{attack:10,defense:9}};
    const foe=packs.nearby(slot).find(u=>u.home.x===slot.x && u.home.y===slot.y);
    assert.equal(blocked(),true);
    assert.ok(foe.hit(player,1,now++,{reflected:1e6}));
  }
  assert.equal(icePackSpawns().at(-1).species.id,iceGuardianSpecies);
  assert.equal(blocked(),true);
  channel(ice);
  assert.equal(blocked(),false);
  for(let i=0;i<50;i++)packs.tick(1,now+=2000,[]);
  assert.equal(packs.near(rooms.mine),false);
  assert.deepEqual(packs.snapshots(rooms.mine,now),[]);
});

test('Động Băng Mạch: quái mạnh lên theo mức và số người như boss',()=>{
  const hp=(mode,size)=>setup(mode,size).packs.nearby(rooms.mine).find(u=>u.key.startsWith(iceGuardianSpecies)).snapshot(0).maxHp;
  assert.equal(hp(0,1),1200);
  assert.equal(hp(2,1),2880);
  assert.equal(hp(0,3),2040);
});

test('Mức Khó và Cực hạn có thêm thời gian',()=>{
  assert.deepEqual([0,1,2].map(mode=>dungeonMinutes(dungeons.get('thien-loi'),mode)),[20,25,30]);
  assert.deepEqual([0,1,2].map(mode=>dungeonMinutes(dungeons.get('dong-bang-mach'),mode)),[12,17,22]);
});

test('Động Băng Mạch: đánh gục boss phụ qua máy chủ thì bảng tiến độ ghi nhận, phong ấn vẫn chờ hết quái',async t=>{
  const m='dong-bang-mach', boss=icePackSpawns().at(-1), position={x:boss.x-40,y:boss.y};
  const server=createServer();
  const presence=attachPresence(server,()=>({accountId:1,name:'a',play:{},location:{map:m,...position},
    stats:{attack:9000,defense:12,maxHp:60000,maxQi:120,maxStamina:120}}),
  {play:async()=>({status:200}),enterDungeonRun:async()=>true,
    dungeonRun:async()=>({id:'run',mode:0,size:1,revives:5,expiresAt:Date.now()+60_000,position})});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const ws=new WebSocket(`ws://127.0.0.1:${server.address().port}/ws`), inbox=[];
  t.after(async()=>{ws.close();await presence.close();server.close();});
  ws.on('message',data=>inbox.push(JSON.parse(data)));
  await new Promise((resolve,reject)=>{ws.once('open',resolve);ws.once('error',reject);});
  const send=data=>ws.send(JSON.stringify(data));
  async function next(match) {
    for (const until=performance.now()+4000;performance.now()<until;await wait(10)) {
      const index=inbox.findIndex(match);
      if (index>=0) return inbox.splice(index,1)[0];
    }
    assert.fail('hết giờ chờ tin nhắn');
  }
  let q=0;
  const pose=f=>send({t:'s',m,q:++q,d:1,move:[0,0],f});
  send({t:'map',m});
  await wait(100);
  pose(0);
  const first=await next(e=>e.hunts?.length);
  assert.ok(first.hunts.some(h=>h.species===iceGuardianSpecies) && first.me.iceProgress.crystal===false);
  assert.deepEqual([first.trial.id,first.trial.counts,first.trial.revives,first.trial.dots.length],[m,[0,0,0,0],5,32]);
  for (let i=0;i<8 && !inbox.some(e=>e.trial?.counts[2]);i++) {
    pose([0,1,.02]);
    await wait(95);
    pose([0,1,.159]);
    send({t:'melee',m});
    await wait(330);
    pose(0);
  }
  const done=await next(e=>e.trial?.counts[2]===1);
  assert.deepEqual([done.trial.crystal,done.me.iceProgress.crystal],[false,false]);
});

test('Bảng tiến độ Động Băng Mạch: đi đúng ba chặng, nút Tìm dẫn tới mục tiêu của chặng',()=>{
  const {ice,packs}=setup();
  const bats=iceBatIds.map((id,i)=>({id,target:()=>({x:i,y:9})}));
  const room={ice,packs,bats,boss:{target:()=>({x:7,y:8})},mode:0,revives:5,expiresAt:5000};
  let data=iceTrialProgress(room,1000);
  assert.deepEqual([data.counts,data.open,data.cleared,data.remaining],[[0,0,0,0],false,false,4000]);
  assert.equal(data.counts.length,icePlan.counts.length);
  assert.equal(data.dots.length,icePlan.counts.reduce((a,b)=>a+b,0));
  assert.equal(data.goals.length,29);
  assert.equal(iceStep(data),'Phá phong ấn mỏ');
  for (const slot of icePackSpawns()) packs.nearby(slot).find(u=>u.home.x===slot.x && u.home.y===slot.y)
    .hit({accountId:1,health:{},state:{x:slot.x,y:slot.y},stats:{attack:1,defense:1}},1,1000,{reflected:1e6});
  channel(ice);
  data=iceTrialProgress(room,1000);
  assert.deepEqual([data.counts[2],data.goals.length,iceStep(data)],[1,3,'Hạ dơi băng']);
  iceBatIds.forEach(ice.defeat);
  data=iceTrialProgress(room,1000);
  assert.deepEqual([data.open,data.counts[3],data.goals],[true,3,[[7,8,3]]]);
});

test('Khó và Cực hạn: quái, dơi và boss băng ra đòn nhanh hơn, thủ cao hơn; vùng xanh vùng đỏ giữ nguyên giờ',()=>{
  const [slot]=icePackSpawns(), base=slot.species;
  const mob=mode=>icePackStats(base,mode,1);
  assert.deepEqual([0,1,2].map(mode=>mob(mode).attacks[0].windup),[560,487,431]);
  assert.deepEqual([0,1,2].map(mode=>mob(mode).defense),[8,10,12]);
  const {home}=iceBoss, hero={name:'a',accountId:1,state:{x:home.x+50,y:home.y},health:{},stats:{attack:1,defense:9}};
  const bite=mode=>{ const boss=createIceBoss({mode,onHitPlayer:()=>true}); boss.tick(.05,1000,[hero]); return boss.snapshot(1000); };
  assert.deepEqual([0,2].map(mode=>Math.round(bite(mode).windupMs)),[300,231]);
  const boss=createIceBoss({mode:2,onHitPlayer:()=>true});
  boss.hit(hero,1,900,{reflected:boss.snapshot(0).maxHp*.35});
  boss.tick(.05,1000,[hero]);
  assert.deepEqual([boss.snapshot(1000).attack.kind,boss.snapshot(1000).windupMs],['shelter',iceBoss.shelter.windup]);
});
