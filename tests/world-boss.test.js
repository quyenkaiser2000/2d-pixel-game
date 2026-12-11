import assert from 'node:assert/strict';
import test from 'node:test';
import {createServer} from 'node:http';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {createAccountApi} from '../scripts/accounts.mjs';
import {rankWorldBossDamage} from '../scripts/world-boss.mjs';
import {attachPresence} from '../scripts/presence.mjs';
import {kunBoss} from '../src/maps/bac-minh/boss-rules.js';
import {scheduledWindows,worldBossSchedule} from '../src/maps/bac-minh/boss-schedule.js';
import {seedLegacyAccounts} from './helpers/seed.js';

const bossId=kunBoss.id;

test('Trạng thái boss thế giới và sát thương từng người được lưu, cộng dồn theo đời boss', async t=>{
  const folder=await mkdtemp(join(tmpdir(),'world-boss-'));
  const file=join(folder,'game.sqlite');
  const {file:legacy}=await seedLegacyAccounts(folder,['a','b'].map(username=>({username,progress:{tier:'luyen-khi-1'}})));
  const api=await createAccountApi(file,legacy,{databaseUrl:null});
  const db=new DatabaseSync(file);
  t.after(async()=>{ api.close(); db.close(); await rm(folder,{recursive:true,force:true}); });
  const ids=db.prepare('select id from accounts order by id').all().map(row=>row.id);

  assert.equal(await api.loadWorldBoss(bossId),undefined);
  await api.saveWorldBoss(bossId,{lifeId:'life-1',hp:20000,respawnAt:0},1000);
  assert.deepEqual(await api.loadWorldBoss(bossId),{lifeId:'life-1',hp:20000,respawnAt:0,updatedAt:1000});
  await api.saveWorldBoss(bossId,{lifeId:'life-1',hp:0,respawnAt:181000},2000);
  assert.deepEqual(await api.loadWorldBoss(bossId),{lifeId:'life-1',hp:0,respawnAt:181000,updatedAt:2000});

  await api.addWorldBossDamage(bossId,'life-1',[{accountId:ids[0],damage:1500.5},{accountId:ids[1],damage:700}]);
  await api.addWorldBossDamage(bossId,'life-1',[{accountId:ids[0],damage:500},{accountId:ids[1],damage:0}]);
  await api.addWorldBossDamage(bossId,'life-2',[{accountId:ids[1],damage:99}]);
  assert.deepEqual(await api.worldBossContributions(bossId,'life-1'),
    [{accountId:ids[0],damage:2000.5},{accountId:ids[1],damage:700}]);
  assert.deepEqual(await api.worldBossContributions(bossId,'life-2'),[{accountId:ids[1],damage:99}]);
});

async function runPresence(t,row) {
  const saved=[];
  let loaded=false;
  const persistence={
    loadWorldBoss:async()=>{ await new Promise(resolve=>setTimeout(resolve,150)); loaded=true; return row; },
    saveWorldBoss:async(id,state)=>{ assert.equal(loaded,true,'không được ghi trước khi nạp xong'); saved.push({id,...state}); },
    addWorldBossDamage:async()=>{}
  };
  const server=createServer();
  const presence=attachPresence(server,async()=>undefined,persistence,
    {bossSchedule:()=>({open:true,windowStart:0,closesAt:Date.now()+3_600_000,nextStart:0})});
  t.after(()=>presence.close());
  await new Promise(resolve=>setTimeout(resolve,400));
  await presence.close();
  return saved;
}

test('Presence không ghi đè bản boss đã nạp khi chưa có gì thay đổi',async t=>{
  assert.deepEqual(await runPresence(t,{lifeId:'restored',hp:4321,respawnAt:0,updatedAt:Date.now()}),[]);
});

test('Presence ghi trạng thái boss ban đầu sau khi nạp xong khi chưa có bản lưu',async t=>{
  const saved=await runPresence(t,undefined);
  assert.ok(saved.length>=1);
  assert.equal(saved.at(-1).hp,kunBoss.maxHp);
  assert.equal(saved.at(-1).id,bossId);
});

test('Mặc định Côn Tổ mở 24/24',()=>{
  assert.equal(worldBossSchedule(Date.parse('2026-12-08T03:00:00Z')).open,true);
  assert.equal(worldBossSchedule(Date.parse('2026-12-08T03:00:00Z')).closesAt,undefined);
});

test('Lịch Côn Tổ khi bật khung giờ: hai khung mỗi ngày theo giờ Việt Nam',()=>{
  const at=iso=>Date.parse(iso);
  // 12:00 giờ VN = 05:00 UTC.
  let status=worldBossSchedule(at('2026-12-08T04:59:59Z'),scheduledWindows);
  assert.equal(status.open,false);
  assert.equal(status.opensAt,at('2026-12-08T05:00:00Z'));
  status=worldBossSchedule(at('2026-12-08T05:00:00Z'),scheduledWindows);
  assert.equal(status.open,true);
  assert.equal(status.closesAt,at('2026-12-08T06:00:00Z'));
  assert.equal(status.windowStart,at('2026-12-08T05:00:00Z'));
  assert.equal(worldBossSchedule(at('2026-12-08T06:00:00Z'),scheduledWindows).open,false);
  // Khung tối 20:00 VN = 13:00 UTC; sau 21:00 VN mở lại 12:00 VN hôm sau.
  assert.equal(worldBossSchedule(at('2026-12-08T13:30:00Z'),scheduledWindows).open,true);
  assert.equal(worldBossSchedule(at('2026-12-08T14:00:00Z'),scheduledWindows).opensAt,at('2026-12-09T05:00:00Z'));
  // Qua nửa đêm giờ VN vẫn đúng ngày.
  assert.equal(worldBossSchedule(at('2026-12-08T17:30:00Z'),scheduledWindows).opensAt,at('2026-12-09T05:00:00Z'));
});

test('Đóng cửa biển Bắc Minh ngoài khung giờ',async t=>{
  const {kunBoss:rules}=await import('../src/maps/bac-minh/boss-rules.js');
  const {default:WebSocket}=await import('ws');
  const {once}=await import('node:events');
  const server=createServer();
  const presence=attachPresence(server,async()=>({accountId:1,name:'khach',stats:{attack:10,defense:5,maxHp:200,maxQi:50,maxStamina:50}}),undefined,
    {bossSchedule:()=>({open:false,opensAt:Date.now()+60_000,nextStart:Date.now()+60_000})});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(async()=>{ await presence.close(); await new Promise(resolve=>server.close(resolve)); });
  const socket=new WebSocket('ws://127.0.0.1:'+server.address().port+'/ws');
  await once(socket,'open');
  const messages=[];
  socket.on('message',buffer=>messages.push(JSON.parse(buffer)));
  socket.send(JSON.stringify({t:'map',m:'bac-minh'}));
  await new Promise(resolve=>setTimeout(resolve,300));
  assert.ok(messages.some(m=>m.t==='dungeon-denied' && m.m==='bac-minh'));
  assert.ok(messages.some(m=>m.t==='world-boss' && m.open===false && m.maxHp===rules.maxHp));
  socket.close();
});

test('Cùng sát thương đồng hạng và luôn tìm được dòng của mỗi người',()=>{
  const {rows,positions}=rankWorldBossDamage([
    {accountId:2,name:'Linh Chi',damage:123.5},
    {accountId:1,name:'Thanh Vân',damage:123.5},
    {accountId:8,name:'Giang Hạ',damage:48},
    {accountId:3,name:'Người đứng xem',damage:0}
  ]);
  assert.deepEqual(rows,[
    {rank:1,name:'Thanh Vân',damage:123.5},
    {rank:1,name:'Linh Chi',damage:123.5},
    {rank:3,name:'Giang Hạ',damage:48}
  ]);
  assert.equal(positions.get(2),1);
  assert.equal(positions.has(3),false);
});
