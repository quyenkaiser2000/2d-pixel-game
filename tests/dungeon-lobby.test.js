import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createSocial,sqliteSocialSchema,socialQuery} from '../scripts/social.mjs';
import {runSqlite,sqlitePartySchema,managePartyDungeons} from '../scripts/party-dungeons.mjs';

const dungeon='dong-bang-mach';
function setup(t){
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  db.exec(`create table accounts(id integer primary key,username text);
    create table character_appearances(account_id integer primary key,name text);
    create table dungeon_admissions(account_id integer,dungeon_id text,day text,used integer,admitted_until integer);
    insert into accounts values (1,'Lan'),(2,'Bình'),(3,'Tâm'),(4,'Hà');`+sqlitePartySchema+sqliteSocialSchema);
  const players=new Map();
  const connect=id=>players.set(id,{accountId:id,ws:id,play:{},map:'tong-mon',realmAccess:{dungeon:true},
    name:'P'+id,realm:'Luyện Khí tầng 6',power:1600,points:6,health:{hp:100},stats:{maxHp:100},log:[]});
  for(let id=1;id<=4;id++)connect(id);
  const store={social:(id,args)=>runSqlite(db,socialQuery(id,args))};
  const service=createSocial(players,(ws,event)=>players.get(ws).log.push(event),p=>p.map,store);
  let now=100000;
  const run=async(id,action,extra={})=>{
    const player=players.get(id);
    await service.receive(player,{op:'lobby',action,dungeon,mode:0,level:5,power:0,...extra},now+=1100);
    return player.log.at(-1).lobby;
  };
  return {db,players,run,connect,party:(id,action)=>runSqlite(db,managePartyDungeons(id,{action,id:dungeon},now))};
}

test('Sảnh bí cảnh: đăng tuyển, từ chối, duyệt, xác nhận lại, kết nối lại và chống vào phòng đang chạy',async t=>{
  const {run,db,players,connect,party}=setup(t);
  assert.ok((await run(1,'host',{mode:1})).error);
  const {key}=(await run(1,'host')).mine.listing;
  assert.ok((await run(1,'post',{key})).notice);
  assert.equal(players.get(2).log.at(-1).post.recruit,key);
  assert.ok((await run(1,'post',{key})).error);
  assert.ok((await run(2,'apply',{key})).notice);
  assert.equal((await run(1,'view')).waiting.length,1);
  assert.ok((await run(3,'accept',{target:2,key})).error);
  await run(1,'reject',{target:2,key});
  assert.equal((await run(1,'view')).waiting.length,0);
  party(1,'ready');
  await run(2,'apply',{key});
  assert.equal((await run(1,'accept',{target:2,key})).mine.members.length,2);
  assert.ok(party(1,'view').party.members.every(m=>!m.ready));
  connect(2);
  assert.equal((await run(2,'view')).mine.members.length,2);
  await run(3,'apply',{key});
  party(1,'ready');party(2,'ready');
  assert.equal(party(1,'enter').status,200);
  assert.ok((await run(1,'accept',{target:3,key})).error);
  assert.equal(db.prepare('select count(*) as n from party_members').get().n,2);
});
test('Sảnh bí cảnh: khóa riêng, điều kiện thật, chặn và rút đơn',async t=>{
  const {run,db,players}=setup(t);
  await run(1,'host',{private:true});
  assert.equal((await run(2,'view')).list.length,0);
  const {key}=(await run(1,'host',{level:7,power:2000})).mine.listing;
  assert.ok((await run(2,'apply',{key,power:10000})).error);
  players.get(2).points=8;
  assert.ok((await run(2,'apply',{key})).error);
  players.get(2).power=2100;
  await run(2,'apply',{key});
  await run(2,'cancel');
  assert.equal((await run(1,'view')).waiting.length,0);
  db.exec("insert into social_links values(2,1,'block')");
  assert.equal((await run(2,'view')).list.length,0);
  assert.ok((await run(2,'apply',{key})).error);
  await run(1,'close',{key});
  assert.equal((await run(3,'view')).list.length,0);
});
test('Ghép đồng thời không vượt 3 người, tách độ khó và không tự nhập đội duyệt đơn',async t=>{
  const {run,db}=setup(t);
  const [a,b,c,d]=await Promise.all([1,2,3,4].map(id=>run(id,'match')));
  assert.equal(a.mine.leader,1);
  assert.equal(b.mine.leader,1);
  assert.equal(c.mine.members.length,3);
  assert.equal(d.mine.leader,4);
  assert.equal(db.prepare('select count(*) as n from parties').get().n,2);
  assert.deepEqual((await run(4,'view')).list.map(r=>r.leader),[4]);
  const other=setup(t);
  other.db.exec("insert into dungeon_clears values(1,'dong-bang-mach',0)");
  await other.run(1,'host',{auto:true,mode:1});
  await other.run(2,'host');
  assert.equal((await other.run(3,'match')).mine.leader,3);
});

test('Trưởng đội kết nối lại giữa hai lần tải sảnh vẫn giữ tin tuyển, đơn và trạng thái sẵn sàng',async t=>{
  const {run,connect,party,db}=setup(t);
  const {key}=(await run(1,'host')).mine.listing;
  await run(2,'apply',{key});
  party(1,'ready');
  connect(1);
  assert.equal((await run(3,'view')).list.length,0);
  const back=await run(1,'view');
  assert.equal(back.mine.listing.key,key);
  assert.equal(back.waiting[0].id,2);
  assert.equal(back.mine.members[0].ready,true);
  assert.equal((await run(2,'view')).list[0].pending,true);
  await run(1,'accept',{key,target:2});
  assert.ok((await run(2,'view')).mine.members.every(m=>!m.ready));
  party(1,'ready');party(2,'ready');
  assert.ok((await run(2,'view')).mine.members.every(m=>m.ready));
  db.exec('update party_members set ready_until=1 where account_id=2');
  assert.deepEqual((await run(1,'view')).mine.members.map(m=>m.ready),[true,false]);
});
