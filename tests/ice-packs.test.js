import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {setTimeout as wait} from 'node:timers/promises';
import WebSocket from 'ws';
import {attachPresence} from '../scripts/presence.mjs';
import {createIcePacks,iceTrialProgress} from '../scripts/pve-ice-packs.mjs';
import {createIcePassage} from '../scripts/pve-ice-passage.mjs';
import {iceBatIds} from '../src/maps/dong-bang-mach/bat-rules.js';
import {iceGuardianSpecies,icePackSpawns,icePlan,iceStep} from '../src/maps/dong-bang-mach/pack-rules.js';
import {iceGates,rooms,road,spawn,iceCheckpoint} from '../src/maps/dong-bang-mach/layout.js';
import {huntSpecies} from '../src/maps/regional-hunts.js';
import {dungeonMinutes,dungeons} from '../src/maps/dungeons.js';
import {traceWalk} from '../src/engine/walk-collision.js';

const setup=(mode=0,size=1)=>{
  const ice=createIcePassage();
  return {ice,packs:createIcePacks({mode,size,canWalk:ice.canWalk,hitPlayer:()=>true,multiplier:()=>1,onGuardian:ice.openMine})};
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

test('Động Băng Mạch: chỉ hạ boss phụ mới mở phong ấn mỏ, quái không hồi sinh',()=>{
  const {ice,packs}=setup();
  const blocked=()=>traceWalk(ice.canWalk,iceGates.mine.x,iceGates.mine.y+60,0,-120).blocked;
  let now=1000;
  for(const slot of icePackSpawns()) {
    const player={accountId:1,health:{},state:{x:slot.x,y:slot.y},stats:{attack:10,defense:9}};
    const foe=packs.nearby(slot).find(u=>u.home.x===slot.x && u.home.y===slot.y);
    assert.equal(blocked(),true);
    assert.ok(foe.hit(player,1,now++,{reflected:1e6}));
  }
  assert.equal(icePackSpawns().at(-1).species.id,iceGuardianSpecies);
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
  assert.equal(dungeonMinutes(dungeons.get('dong-bang-mach'),2),undefined);
});

test('Động Băng Mạch: đánh gục boss phụ qua máy chủ thì phong ấn mỏ mở',async t=>{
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
  for (let i=0;i<8 && !inbox.some(e=>e.me?.iceProgress?.crystal);i++) {
    pose([0,1,.02]);
    await wait(95);
    pose([0,1,.159]);
    send({t:'melee',m});
    await wait(330);
    pose(0);
  }
  await next(e=>e.me?.iceProgress?.crystal);
  await next(e=>e.trial?.counts[2]===1 && e.trial.crystal);
  assert.ok(inbox.some(e=>/Phong ấn ở mỏ đã mở/.test(e.lobbyNotice??'')));
});

test('Bảng tiến độ Động Băng Mạch: đi đúng ba chặng, nút Tìm dẫn tới mục tiêu của chặng',()=>{
  const {ice,packs}=setup();
  const bats=iceBatIds.map((id,i)=>({id,target:()=>({x:i,y:9})}));
  const room={ice,packs,bats,boss:{target:()=>({x:7,y:8})},mode:0,revives:5,expiresAt:5000};
  let data=iceTrialProgress(room,1000);
  assert.deepEqual([data.counts,data.open,data.cleared,data.remaining],[[0,0,0,0],false,false,4000]);
  assert.equal(data.counts.length,icePlan.counts.length);
  assert.equal(data.dots.length,icePlan.counts.reduce((a,b)=>a+b,0));
  assert.deepEqual(data.goals.map(goal=>goal[2]),[2]);
  assert.equal(iceStep(data),'Hạ Trấn Mỏ Trư Vương');
  const slot=icePackSpawns().at(-1);
  packs.nearby(slot).find(u=>u.rank===2).hit({accountId:1,health:{},state:{x:slot.x,y:slot.y},stats:{attack:1,defense:1}},1,1000,{reflected:1e6});
  data=iceTrialProgress(room,1000);
  assert.deepEqual([data.counts[2],data.goals.length,iceStep(data)],[1,3,'Hạ dơi băng']);
  iceBatIds.forEach(ice.defeat);
  data=iceTrialProgress(room,1000);
  assert.deepEqual([data.open,data.counts[3],data.goals],[true,3,[[7,8,3]]]);
});
