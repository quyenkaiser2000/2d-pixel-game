import assert from 'node:assert/strict';
import test from 'node:test';
import {createServer} from 'node:http';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {once} from 'node:events';
import WebSocket from 'ws';
import {createAccountApi} from '../scripts/accounts.mjs';
import {dungeonView,nextDungeonAdmission} from '../scripts/dungeon-admission.mjs';
import {attachPresence} from '../scripts/presence.mjs';
import {encounters,waterAt} from '../src/maps/van-moc/layout.js';
import {seedLegacyAccounts} from './helpers/seed.js';

const id='dong-bang-mach';
const dungeon={id,dailyLimit:3};

test('Lượt bí cảnh sang ngày mới lúc 00:00 giờ Việt Nam',()=>{
  const before=Date.parse('2026-12-08T16:59:59Z');
  const admitted=nextDungeonAdmission(dungeon,undefined,before);
  assert.equal(dungeonView(dungeon,admitted,before).used,1);
  const after=before+1000;
  assert.deepEqual(dungeonView(dungeon,admitted,after),{id,limit:3,used:0,active:true});
  assert.equal(nextDungeonAdmission(dungeon,admitted,after),undefined);
  assert.equal(nextDungeonAdmission(dungeon,{...admitted,admitted_until:0},after).day,'2026-12-09');
});

async function setupTeam(t,tier='luyen-khi-1'){
  const folder=await mkdtemp(join(tmpdir(),'party-dungeon-'));
  const file=join(folder,'game.sqlite');
  const names=['leader','member','third','outsider'];
  const {file:legacy,cookies}=await seedLegacyAccounts(folder,names.map(username=>({username,progress:{tier}})));
  const api=await createAccountApi(file,legacy,{databaseUrl:null});
  const db=new DatabaseSync(file);
  const server=createServer((req,res)=>api(req,res,req.url));
  const presence=attachPresence(server,api.identify,api);
  api.partyChanged=presence.partyChanged;
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(async()=>{
    await presence.close();
    await new Promise(resolve=>server.close(resolve));
    api.close();
    db.close();
    await rm(folder,{recursive:true,force:true});
  });
  const origin='127.0.0.1:'+server.address().port;
  const clients=new Map();
  for (const [index,name] of names.entries()) {
    const headers={Cookie:cookies[name],'Content-Type':'application/json'};
    const call=(path,body)=>fetch('http://'+origin+'/api/'+path,{headers,
      method:body?'POST':'GET',body:body&&JSON.stringify(body)});
    const {account}=await (await call('account')).json();
    Object.assign(headers,{'X-Game-Session':account.session,'X-Game-Tab':String(index).repeat(36)});
    assert.equal((await call('play',{action:'claim'})).status,200);
    const accountId=db.prepare('select id from accounts where username=?').get(name).id;
    const connect=async()=>{
      const socket=new WebSocket('ws://'+origin+'/ws?tab='+headers['X-Game-Tab']+'&session='+account.session,{headers});
      await once(socket,'open');
      return socket;
    };
    clients.set(name,{accountId,call,connect,enter:()=>call('dungeons/enter',{id})});
  }

  return {clients,db,api};
}

test('Tổ đội vào miễn phí, giữ phòng khi kết nối lại và chặn người ngoài', {timeout:10000}, async t=>{
  const {clients,db,api}=await setupTeam(t);
  const leader=clients.get('leader'),member=clients.get('member'),third=clients.get('third'),outsider=clients.get('outsider');
  assert.equal((await leader.call('party',{action:'create'})).status,200);
  assert.equal((await leader.enter()).status,409);
  assert.equal((await leader.call('party',{action:'join',accountId:member.accountId})).status,400);
  // Membership is provisioned by trusted test setup, just like a future accepted invitation.
  const {party_id:partyId}=db.prepare('select party_id from party_members where account_id=?').get(leader.accountId);
  const add=db.prepare('insert into party_members(account_id,party_id) values (?,?)');
  for (const player of [member,third]) add.run(player.accountId,partyId);
  assert.equal((await member.call('party',{action:'open',id})).status,409);
  assert.equal((await leader.call('party',{action:'ready',id})).status,409);
  const {deadline}=await (await leader.call('party',{action:'open',id})).json();
  for (const player of [leader,member]) assert.equal((await player.call('party',{action:'ready',id,deadline})).status,200);
  assert.equal((await leader.enter()).status,409);
  assert.deepEqual((await (await leader.call('dungeons')).json()).items.filter(d=>d.id==='dong-bang-mach'),[{id,used:0,limit:3,active:false,mode:0,cleared:[]}]);
  assert.equal((await member.enter()).status,409);
  assert.equal((await third.call('party',{action:'ready',id,deadline})).status,200);
  assert.ok(api.dungeonRun(member.accountId,id));
  const results=await Promise.all([leader.enter(),leader.enter()]);
  for (const result of results) {
    assert.equal(result.status,200);
    assert.deepEqual((await result.json()).items.filter(d=>d.id==='dong-bang-mach'),[{id,used:0,limit:3,active:true,mode:0,cleared:[],revives:5}]);
  }
  const run=api.dungeonRun(leader.accountId,id);
  assert.ok(run?.id);
  assert.deepEqual(api.dungeonRun(member.accountId,id),run);
  assert.deepEqual(api.dungeonRun(third.accountId,id),run);
  assert.equal(api.dungeonRun(outsider.accountId,id),undefined);

  let request=0;
  async function mapReply(socket,match,map=id) {
    const reply=new Promise(resolve=>{
      const handle=buffer=>{
        const message=JSON.parse(buffer);
        if (!match(message)) return;
        socket.off('message',handle);
        resolve(message);
      };
      socket.on('message',handle);
    });
    socket.send(JSON.stringify({t:'map',m:map,request:++request,runId:run.id}));
    return reply;
  }
  const arrive=socket=>mapReply(socket,m=>m.t==='travel-result' && m.position,'tong-mon');
  const outsiderSocket=await outsider.connect();
  await arrive(outsiderSocket);
  assert.match((await mapReply(outsiderSocket,m=>m.t==='travel-result' && m.m===id)).message,/Lượt vào bí cảnh/);
  outsiderSocket.close();
  let memberSocket=await member.connect();
  await arrive(memberSocket);
  const roomMessage=m=>m.m===id && m.iceBoss;
  assert.ok(await mapReply(memberSocket,roomMessage));
  const used=async player=>(await (await player.call('dungeons')).json()).items[0].used;
  assert.equal(await used(member),0);
  assert.equal(await used(leader),0);
  assert.equal(await used(third),0);
  const closed=once(memberSocket,'close');
  memberSocket.terminate();
  await closed;
  assert.equal((await member.call('play',{action:'claim'})).status,200);
  memberSocket=await member.connect();
  await arrive(memberSocket);
  assert.ok(await mapReply(memberSocket,roomMessage));
  assert.equal(await used(member),0);
  memberSocket.close();
  assert.deepEqual((await (await member.enter()).json()).items.filter(d=>d.id==='dong-bang-mach'),[{id,used:0,limit:3,active:true,mode:0,cleared:[],revives:5}]);

  // Người chưa vào không tiêu lượt hồi sinh. Sau 5 lần hồi sinh, đội gục sẽ đóng phòng.
  await api.eliminateDungeonRun(run.id,leader.accountId,Date.now());
  assert.equal(api.dungeonRun(leader.accountId,id)?.id,run.id);
  for(let left=4;left>=0;left--){
    await api.eliminateDungeonRun(run.id,member.accountId,Date.now());
    assert.equal(api.dungeonRun(member.accountId,id).revives,left);
  }
  await api.eliminateDungeonRun(run.id,member.accountId,Date.now());
  assert.equal(api.dungeonRun(member.accountId,id),undefined);
  assert.equal(api.dungeonRun(third.accountId,id),undefined);

  await api.finishDungeonRun(run.id,Date.now());
  assert.equal(api.dungeonRun(member.accountId,id),undefined);
  assert.equal((await leader.enter()).status,409);
});

test('Chỉ trưởng đội đổi độ khó, đổi mức hủy sẵn sàng và kiểm tra mốc vượt của từng người',async t=>{
  const {sqlitePartySchema,runSqlite,managePartyDungeons,findDungeonRun}=await import('../scripts/party-dungeons.mjs');
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  db.exec(`create table accounts(id integer primary key, username text);
    create table character_appearances(account_id integer,name text);
    create table dungeon_admissions(account_id integer,dungeon_id text,day text,used integer,admitted_until integer);
    insert into accounts values(1,'Quân'),(2,'Vân');
    ${sqlitePartySchema}`);
  const call=(uid,action,mode,deadline,now=1000)=>runSqlite(db,managePartyDungeons(uid,{action,id,mode,deadline},now));
  call(1,'create');
  db.exec('insert into party_members(account_id,party_id) select 2,id from parties');
  assert.equal(call(1,'mode',-1).status,409);
  assert.equal(call(1,'mode',1).status,409);
  db.prepare('insert into dungeon_clears values(1,?,0)').run(id);
  assert.equal(call(2,'mode',1).status,409);
  const first=call(1,'open',0).event.deadline;
  assert.equal(first,11000);
  assert.equal(call(2,'ready',0,first).status,200);
  assert.equal(call(1,'ready',0,first,first).status,409);
  assert.equal(call(1,'enter',0).status,409);
  const choose=uid=>runSqlite(db,managePartyDungeons(uid,{action:"mode",id:"van-moc",mode:0},1000));
  assert.equal(choose(2).status,409);
  const moved=choose(1);
  assert.equal(moved.party.destination,"van-moc");
  assert.ok(moved.party.members.every(m=>!m.ready));
  assert.equal(call(2,"ready",0).status,409);
  const changed=call(1,'mode',1);
  assert.ok(changed.party.members.every(m=>!m.ready));
  assert.equal(call(2,'ready',0).status,409);
  assert.equal(call(1,'open',1).status,409);
  assert.equal(call(1,'enter',1).status,409);
  db.prepare('insert into dungeon_clears values(2,?,0)').run(id);
  const check=call(1,'open',1).event;
  assert.equal(call(2,'ready',1,check.deadline).status,200);
  assert.equal(call(1,'ready',1,check.deadline).event.started,true);
  assert.equal(call(1,'enter',1).status,200);
  assert.equal(call(1,'mode',0).status,409);
  const run=runSqlite(db,findDungeonRun(2,id,1001));
  assert.deepEqual([run.mode,run.size,run.revives],[1,2,3]);
});

for(const [id,name,tier,locked,count] of [
  ['van-moc','Vạn Mộc','luyen-khi-7','xich-diem',47],
  ['xich-diem','Xích Diễm','luyen-khi-9','thien-loi',60],
  ['thien-loi','Thiên Lôi','truc-co-1',null,72]
])test(name+' kiểm cảnh giới, đồng bộ phòng hai kết nối và cho phép quay lại', {timeout:10000},async t=>{
  const {clients,db,api}=await setupTeam(t,tier);
  const leader=clients.get('leader'),member=clients.get('member');
  assert.equal((await leader.call('party',{action:'create'})).status,200);
  db.prepare('insert into party_members(account_id,party_id) select ?,id from parties').run(member.accountId);
  if(locked)assert.equal((await leader.call('party',{action:'mode',id:locked,mode:0})).status,403);
  assert.equal((await leader.call('party',{action:'mode',id,mode:0})).status,200);
  const {deadline}=await (await leader.call('party',{action:'open',id,mode:0})).json();
  for(const client of [leader,member])assert.equal((await client.call('party',{action:'ready',id,mode:0,deadline})).status,200);
  assert.equal((await leader.call('dungeons/enter',{id,mode:0})).status,200);
  const run=api.dungeonRun(leader.accountId,id);
  assert.equal(run.size,2);
  assert.equal(api.dungeonRun(member.accountId,id).id,run.id);
  async function join(client){
    const ws=await client.connect();
    let request=0;
    async function travel(map){
      ws.send(JSON.stringify({t:'map',m:map,request:++request,runId:run.id}));
      for(;;){
        const [raw]=await once(ws,'message');
        const result=JSON.parse(raw);
        if(result.t==='travel-result')assert.ok(result.position,result.message);
        if(map===id?result.trial:result.t==='travel-result')return result.trial;
      }
    }
    await travel('tong-mon');
    return {ws,progress:await travel(id)};
  }
  const a=await join(leader),b=await join(member);
  assert.equal(a.progress.dots.length,count);
  assert.equal(a.progress.open,false);
  // Swimming mobs move between sequential logins. Compare the same
  // server tick for both clients, including every coordinate and rank.
  const frames=new Map();
  await new Promise(resolve=>{
    function receive(raw){
      const {trial}=JSON.parse(raw);
      if(!trial)return;
      const prior=frames.get(trial.remaining);
      if(prior&&prior.ws!==this){
        a.ws.off('message',receive);b.ws.off('message',receive);
        resolve([prior.trial,trial]);
      }else frames.set(trial.remaining,{ws:this,trial});
    }
    a.ws.on('message',receive);b.ws.on('message',receive);
  }).then(([first,second])=>{
    assert.equal(first.dots.length,count);
    assert.deepEqual(first.dots,second.dots);
    if(id==='van-moc'){
      encounters().forEach((home,i)=>{
        if(home.rank!=='normal'||home.type!==2)return;
        const [x,y,rank]=first.dots[i];
        assert.equal(rank,0);
        assert.ok(waterAt(x,y));
        assert.ok(Math.hypot(x-home.x,y-home.y)<=18.01);
      });
    }
  });
  b.ws.close();
  await once(b.ws,'close');
  assert.equal((await member.call('play',{action:'claim'})).status,200);
  const c=await join(member);
  assert.deepEqual(c.progress.counts,a.progress.counts);
  assert.ok(c.progress.remaining<a.progress.remaining);
  // A manual exit only releases the caller. Reconnecting above kept both seats.
  async function exit(ws){
    ws.send(JSON.stringify({t:'map',m:'tong-mon',request:3}));
    for(;;){
      const [raw]=await once(ws,'message');
      const reply=JSON.parse(raw);
      if(reply.t!=='travel-result'||reply.request!==3)continue;
      assert.ok(reply.position,reply.message);
      return;
    }
  }
  const [first,last]=id==='van-moc'?[[member,c],[leader,a]]:[[leader,a],[member,c]];
  assert.equal((await (await first[0].call('dungeons')).json()).items[0].used,0);
  await exit(first[1].ws);
  assert.equal(api.dungeonRun(first[0].accountId,id),undefined);
  assert.equal(api.dungeonRun(last[0].accountId,id).id,run.id);
  assert.equal(api.dungeonRun(last[0].accountId,id).revives,run.revives);
  const departed=await (await first[0].call('dungeons')).json();
  assert.equal(departed.party,null);
  assert.ok(departed.items.every(item=>!item.active&&item.used===1));
  const remaining=await (await last[0].call('dungeons')).json();
  assert.equal(remaining.party.leader,true);
  assert.equal(remaining.party.members.length,1);
  assert.equal(remaining.items[0].used,0);
  await api.leaveDungeonRun(run.id,first[0].accountId);
  assert.equal((await (await first[0].call('dungeons')).json()).items[0].used,1);
  await exit(last[1].ws);
  assert.equal(api.dungeonRun(last[0].accountId,id),undefined);
  const final=await (await last[0].call('dungeons')).json();
  assert.equal(final.party,null);
  assert.equal(final.items[0].used,1);
  a.ws.close();c.ws.close();
});

test('Rời bí cảnh một mình đóng ngay phòng, đổi được cả bốn bản đồ khi hết lượt thưởng', {timeout:15000},async t=>{
  const {clients,api,db}=await setupTeam(t,'truc-co-1');
  const leader=clients.get('leader');
  db.prepare('insert into dungeon_admissions(account_id,dungeon_id,day,used,admitted_until) values(?,?,?,?,0)')
    .run(leader.accountId,'daily-chests',new Date(Date.now()+7*3600000).toISOString().slice(0,10),3);
  const ws=await leader.connect();
  let request=0;
  async function travel(m){
    ws.send(JSON.stringify({t:'map',m,request:++request}));
    for(;;){
      const [raw]=await once(ws,'message');
      const reply=JSON.parse(raw);
      if(reply.t==='travel-result'&&reply.request===request)return reply;
    }
  }
  assert.ok((await travel('tong-mon')).position);
  for(const id of ['thien-loi','van-moc','xich-diem','dong-bang-mach']){
    assert.equal((await leader.call('party',{action:'create'})).status,200);
    assert.equal((await leader.call('party',{action:'mode',id,mode:0})).status,200);
    assert.equal((await leader.call('dungeons/enter',{id,mode:0,solo:true})).status,200);
    const entry=await travel(id);
    assert.ok(entry.position,entry.message);
    const run=api.dungeonRun(leader.accountId,id);
    assert.ok(run.enteredAt);
    assert.ok(!(await travel('not-a-map')).position);
    assert.equal(api.dungeonRun(leader.accountId,id).id,run.id);
    const exit=await travel('tong-mon');
    assert.ok(exit.position,exit.message);
    assert.equal(api.dungeonRun(leader.accountId,id),undefined);
    const {items}=await (await leader.call('dungeons')).json();
    assert.ok(items.every(item=>!item.active&&item.used===3));
    assert.equal(db.prepare('select revives from dungeon_rules where run_id=?').get(run.id).revives,run.revives);
  }
  assert.equal((await (await leader.call('dungeons')).json()).party,null);
  ws.close();
});

test('Mời cả đội qua WebSocket, từ chối, mở lại và tự vào khi đủ người', {timeout:10000}, async t=>{
  const {clients,db,api}=await setupTeam(t);
  const leader=clients.get('leader'),member=clients.get('member');
  await leader.call('party',{action:'create'});
  db.prepare('insert into party_members(account_id,party_id) select ?,id from parties').run(member.accountId);
  const sockets=await Promise.all([leader.connect(),member.connect()]);
  try {
    const next=ws=>new Promise(resolve=>{
      function read(raw){
        const {dungeonCheck}=JSON.parse(raw);
        if (!dungeonCheck) return;
        ws.off('message',read);
        resolve(dungeonCheck);
      }
      ws.on('message',read);
    });
    async function act(client,action,deadline){
      const both=Promise.all(sockets.map(next));
      assert.equal((await client.call('party',{action,id,deadline})).status,200);
      const [a,b]=await both;
      assert.notEqual(a.index,b.index);
      assert.equal(a.deadline,b.deadline);
      return a;
    }
    const first=await act(leader,'open');
    assert.ok(first.remaining>0 && first.remaining<=10000);
    assert.ok(first.members.every(m=>!m.ready));
    assert.ok((await act(member,'decline',first.deadline)).cancelled);
    assert.equal(api.dungeonRun(leader.accountId,id),undefined);
    const second=await act(leader,'open');
    assert.equal((await member.call('party',{action:'ready',id,deadline:first.deadline})).status,409);
    const partial=await act(member,'ready',second.deadline);
    assert.equal(partial.members.filter(m=>m.ready).length,1);
    assert.equal(api.dungeonRun(leader.accountId,id),undefined);
    assert.ok((await act(leader,'ready',second.deadline)).started);
    assert.ok(api.dungeonRun(leader.accountId,id));
  } finally { for(const ws of sockets)ws.close(); }
});
