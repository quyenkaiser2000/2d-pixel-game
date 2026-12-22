import {chapterCamps} from '../src/maps/snow-camp-layout.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import {DatabaseSync} from 'node:sqlite';
import {createRegionalHunts} from '../scripts/regional-hunts.mjs';
import {createSharedWolf} from '../scripts/pve-wolf.mjs';
import {createFieldParty,fieldAction,allies,recordTeamHit} from '../scripts/field-party.mjs';
import {rankingQuery,saveRank} from '../scripts/realm-ranking.mjs';
import {runPostgres,runSqlite,sqlitePartySchema} from '../scripts/party-dungeons.mjs';
import {sqliteSocialSchema} from '../scripts/social.mjs';
import {restorePlayer} from '../src/characters/player-save.js';

function setup(t) {
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  db.exec(`create table accounts(id integer primary key,username text);
    create table character_appearances(account_id integer primary key,name text);
    create table dungeon_admissions(account_id integer,dungeon_id text,day text,used integer,admitted_until integer);
    insert into accounts values (1,'A'),(2,'B'),(3,'C'),(4,'D');`+sqlitePartySchema+sqliteSocialSchema);
  const actors=[1,2,3,4].map(id=>({id:'p'+id,name:'Hero '+id,accountId:id,realmAccess:{dungeon:true},play:{},
    map:'rung-tuyet',health:{hp:200},stats:{maxHp:200,attack:20,defense:12,maxQi:20,maxStamina:100},
    state:{x:324,y:280,d:1},stateAt:Date.now(),trail:[],events:[]}));
  const store={social:(id,args)=>runSqlite(db,fieldAction(id,args))};
  const party=createFieldParty(()=>actors,(p,e)=>p.events.push(e),store,p=>p.map);
  let now=0;
  const run=async(p,action,target,token)=>{
    await party.handle(p,{action,target:target?.accountId,token},now+=3000);
    return p.events.at(-1);
  };
  const invite=async guest=>{
    await run(actors[0],'invite',guest);
    return guest.events.at(-1)?.partyInvite?.token;
  };
  return {db,actors,run,invite,party,expire:()=>now+=61000};
}

test('invites are bound to the recipient, single use, limited to three and preserve the team when a member leaves',async t=>{
  const {actors:[a,b,c,d],run,invite,expire,db,party}=setup(t);
  a.realmAccess.dungeon=false;
  assert.match((await run(a,'create')).error,/tầng 5/);
  a.realmAccess.dungeon=true;
  const expired=await invite(b);
  expire();
  assert.ok((await run(b,'join',null,expired)).error);
  const token=await invite(b);
  assert.ok((await run(c,'join',null,token)).error);
  await run(b,'join',null,token);
  assert.equal(a.fieldTeam.members.length,2);
  assert.ok((await run(b,'join',null,token)).error);
  assert.ok((await run(b,'kick',a)).error);
  const third=await invite(c),fourth=await invite(d);
  await run(c,'join',null,third);
  assert.equal(d.events.at(-1).cancelInvite,fourth);
  assert.match(d.events.at(-1).reason,/đủ 3 người/);
  assert.match((await run(d,'join',null,fourth)).error,/hết hạn/);
  assert.equal(b.fieldTeam.members.length,3);
  db.prepare("insert into dungeon_runs values('run',?,'ice',999999,null)").run(a.fieldTeam.id);
  assert.match((await run(b,'leave')).error,/bí cảnh/);
  assert.match((await run(a,'kick',b)).error,/bí cảnh/);
  db.exec('update dungeon_runs set completed_at=100');
  await run(c,'leave');
  assert.equal(c.fieldTeam,null);
  assert.deepEqual(a.fieldTeam.members.map(m=>m.id),[1,2]);
  assert.deepEqual(a.fieldTeam,b.fieldTeam);
  b.fieldTeam=null;
  await party.refresh(b);
  assert.equal(b.fieldTeam.id,a.fieldTeam.id);
  await run(a,'leave');
  assert.equal(a.fieldTeam,null);
  assert.equal(b.fieldTeam,null);
});

test('party HUD follows appearance and health across maps and clears stale health offline',async t=>{
  const {actors,run,invite,party}=setup(t);
  const [a,b]=actors;
  Object.assign(b,{appearance:'female',skin:'nguyet-hoa',map:'other'});
  await run(b,'join',null,await invite(b));
  const latest=()=>a.events.findLast(e=>e.team)?.team.members.find(m=>m.id===b.accountId);
  assert.equal(latest().appearance,'female');
  assert.equal(latest().skin,'nguyet-hoa');
  assert.equal(latest().max,200);
  b.skin='truc-anh';
  b.health.hp=36;
  party.tick(9000);
  assert.equal(latest().skin,'truc-anh');
  assert.equal(latest().hp,36);
  actors.splice(1,1);
  party.tick(10000);
  assert.equal(latest().online,false);
  assert.equal(latest().hp,undefined);
});

test('only nearby living teammates with sufficient contribution can earn shared loot',async t=>{
  const {actors:[a,b,c],run,invite}=setup(t);
  await run(b,'join',null,await invite(b));
  const log=new Map();
  recordTeamHit(log,b,9);recordTeamHit(log,c,100);
  assert.equal(allies(log,a,100).length,0);
  recordTeamHit(log,b,1);
  assert.equal(allies(log,a,100)[0],b);
  b.fieldDisconnected=true;assert.equal(allies(log,a,100).length,0);b.fieldDisconnected=false;
  b.state.x+=481;assert.equal(allies(log,a,100).length,0);
  b.state.x-=481;b.health.hp=0;assert.equal(allies(log,a,100).length,0);
  b.health.hp=1;b.map='tong-mon';assert.equal(allies(log,a,100).length,0);
  b.map=a.map;await run(a,'kick',b);
  assert.equal(allies(log,a,100).length,0);
});

test('team hunt and wolf grant one eligibility per participant, no idle share',async t=>{
  const {actors:[a,b,c],run,invite}=setup(t);
  await run(b,'join',null,await invite(b));
  await run(c,'join',null,await invite(c));
  const at=Date.now(),events=[];
  const hunts=createRegionalHunts(new Map([[a.map,()=>true]]),{
    store:async(source,event,ids)=>{events.push(ids);},notify(){},hitPlayer(){}
  });
  // Stand the whole team next to the first pack on the expanded snow map.
  const [x,y]=chapterCamps['han-nha-thu'].spawns[0];
  for(const p of [a,b,c]) Object.assign(p.state,{x:x-12,y});
  const mob=hunts.nearby(a.map,a.state).find(e=>e.key==='han-nha-thu:1');
  b.stats.attack=120;
  assert.ok(mob.hit(a,.6,at));
  assert.ok(mob.hit(b,2,at+1));
  await hunts.flush(at+1);
  await hunts.flush(at+2);
  assert.deepEqual(events,[[2,1]]);
  for (const p of [a,b,c]) Object.assign(p.state,{x:855,y:172});
  const wolf=createSharedWolf({hurt(){},onCombat(){},defeated:(_p,_at,_rank,players)=>events.push(players.map(p=>p.accountId))},()=>true);
  wolf.forPlayer(a).target().hitDirect(1);
  wolf.forPlayer(b).target().hitDirect(5);
  assert.deepEqual(events[1],[2,1]);
});

test('power and realm order use different primary keys, handle ties and retain self beyond top 50',t=>{
  const {db}=setup(t);
  for(let id=5;id<=52;id++) db.prepare('insert into accounts values(?,?)').run(id,'A'+id);
  for(let id=1;id<=52;id++) db.prepare('insert into realm_rankings values(?,?,?)').run(id,id===1?300:id===52?1:200,id===2?8:5);
  const board=order=>runSqlite(db,rankingQuery(52,{order}));
  assert.equal(board('power')[0].id,1);
  assert.equal(board('realm')[0].id,2);
  assert.equal(board('realm')[2].id,3);
  assert.equal(board('realm').length,51);
  assert.equal(board('realm').at(-1).rank,52);
  runSqlite(db,saveRank(52,restorePlayer({tier:'truc-co-1'}).player));
  assert.equal(board('realm')[0].id,52);
});

test('Postgres resolves party membership and ranks offline characters',async t=>{
  const {PGlite}=await import('@electric-sql/pglite').catch(()=>({}));
  if (!PGlite) return t.skip('pglite chưa cài');
  const {readdir,readFile}=await import('node:fs/promises');
  const pg=new PGlite();
  t.after(()=>pg.close());
  await pg.exec('create role anon; create role authenticated;');
  const dir=new URL('../supabase/migrations/',import.meta.url);
  for (const name of (await readdir(dir)).filter(n=>n.endsWith('.sql')).sort())
    await pg.exec(await readFile(new URL(name,dir),'utf8'));
  const {rows}=await pg.query("insert into game.accounts(username,salt,password_hash) values ('alpha','s','p'),('bravo','s','p') returning id");
  const [leader,guest]=rows.map(r=>Number(r.id));
  const run=op=>runPostgres(async(sql,params)=>(await pg.query(sql,params)).rows,op);
  const now=Date.now();
  const {team}=await run(fieldAction(leader,{action:'invite',target:guest,now}));
  const joined=await run(fieldAction(guest,{action:'join',target:leader,team:team.id,now}));
  assert.equal(joined.team.members.length,2);
  const transfer=await run(fieldAction(leader,{action:'transfer',target:guest,team:team.id,now}));
  assert.equal(transfer.team.leader,guest);
  await run(saveRank(guest,restorePlayer({tier:'truc-co-1'}).player));
  await run(rankingQuery(leader,{initial:[{id:guest,progress:{}},{id:leader,progress:{}}]}));
  const board=await run(rankingQuery(leader,{order:'realm'}));
  assert.deepEqual(board.map(r=>r.id),[guest,leader]);
});

test('a failed invite leaves the sender free and transfer revokes old invitations',async t=>{
  const {actors:[a,b,c,d],run,invite,db}=setup(t);
  await run(b,'create');
  assert.match((await run(a,'invite',b)).error,/đã có/);
  assert.equal(a.fieldTeam,undefined);
  assert.equal(db.prepare('select count(*) n from parties').get().n,1);
  await run(b,'leave');
  await run(b,'join',null,await invite(b));
  const token=await invite(c);
  assert.ok((await run(b,'transfer',a)).error);
  assert.ok((await run(a,'transfer',d)).error);
  const id=a.fieldTeam.id;
  db.prepare("insert into dungeon_runs values('run',?,'ice',999999,null)").run(id);
  assert.ok((await run(a,'transfer',b)).error);
  db.exec('update dungeon_runs set completed_at=100');
  await run(a,'transfer',b);
  assert.equal(a.fieldTeam.leader,2);
  assert.equal(b.fieldTeam.id,id);
  assert.equal(c.events.at(-1).cancelInvite,token);
  assert.ok((await run(a,'kick',b)).error);
  await run(b,'kick',a);
  assert.equal(a.fieldTeam,null);
});

test('field damage survives refresh and leadership change but not rejoining',async t=>{
  const {actors:[a,b],run,invite,party}=setup(t);
  await run(b,'join',null,await invite(b));
  const log=new Map();
  recordTeamHit(log,b,12);
  await party.refresh(b);
  await run(a,'transfer',b);
  assert.equal(allies(log,a,100).length,1);
  await run(b,'transfer',a);
  for (const action of ['kick','leave']) {
    if (action==='kick') await run(a,'kick',b);
    else await run(b,'leave');
    await run(b,'join',null,await invite(b));
    assert.equal(allies(log,a,100).length,0);
    recordTeamHit(log,b,1);
    assert.equal(allies(log,a,100).length,0);
    recordTeamHit(log,b,9);
    assert.equal(allies(log,a,100).length,1);
  }
});

test('two parties contest the same wolf through all four lives including Tuyết Lang Vương',async t=>{
  const {actors,run,invite}=setup(t);
  const [a,b,c,d]=actors;
  await run(b,'join',null,await invite(b));
  await run(c,'invite',d);
  await run(d,'join',null,d.events.at(-1).partyInvite.token);
  assert.notEqual(a.fieldTeam.id,c.fieldTeam.id);
  const events=[];
  const wolf=createSharedWolf({hurt(){},onCombat(){},defeated:(_p,_at,rank,players)=>events.push([rank,players.map(p=>p.accountId).sort()])},()=>true);
  let now=Date.now();
  for (const p of actors) Object.assign(p.state,{x:855,y:172});
  for (let rank=0;rank<4;rank++) {
    wolf.tick(actors,.016,now+=60000);
    for (const p of [a,c,d,b]) {
      p.stats.attack=rank===3?90:20;
      wolf.forPlayer(p).target().hitDirect(p===b?50:1);
    }
  }
  assert.deepEqual(events,[[0,[1,2]],[1,[1,2]],[2,[1,2]],[3,[1,2,3,4]]]);
});

test('đội trưởng mở bí cảnh thì chỉ đội viên đang trực tuyến được báo để tự vào theo',async t=>{
  const {actors:[a,b,c,d],run,invite,party}=setup(t);
  await run(a,'create');
  await run(b,'join',null,await invite(b));
  await run(c,'join',null,await invite(c));
  for (const p of [a,b,c,d]) p.events.length=0;
  assert.equal(party.started(b.accountId,'van-moc',1),0);
  assert.equal(b.events.length+c.events.length,0);
  assert.equal(party.started(a.accountId,'van-moc',1),2);
  assert.deepEqual(b.events.at(-1),{dungeonStart:{dungeon:'van-moc',mode:1,leader:'Hero 1'}});
  assert.deepEqual(c.events.at(-1),{dungeonStart:{dungeon:'van-moc',mode:1,leader:'Hero 1'}});
  assert.equal(a.events.length+d.events.length,0);
  assert.equal(party.started(d.accountId,'van-moc',0),0);
});

test('Lời mời chỉ gửi người mời, hoạt động và số người, cập nhật khi có người vào',async t=>{
  const {actors:[a,b,c,d],run,invite,db}=setup(t);
  const first=await invite(b);
  assert.deepEqual(b.events.at(-1).partyInvite,{token:first,name:a.name,size:1,map:'rung-tuyet'});
  const second=await invite(c);
  await run(b,'join',null,first);
  assert.deepEqual(c.events.at(-1).inviteSize,{token:second,size:2});
  db.prepare('insert into dungeon_destinations values (?,?)').run(a.fieldTeam.id,'van-moc');
  db.prepare('insert into dungeon_choices values (?,?)').run(a.fieldTeam.id,1);
  const token=await invite(d);
  assert.deepEqual(d.events.at(-1).partyInvite,{token,name:a.name,size:2,dungeon:'van-moc',mode:1});
  await run(d,'decline',null,token);
  assert.equal(d.events.at(-1).cancelInvite,token);
  assert.equal(a.fieldTeam.members.length,2);
});

test('Hai người đồng ý cùng lúc khi còn một chỗ, chỉ một người được vào',async t=>{
  const {actors:[a,b,c,d],run,invite,db}=setup(t);
  await run(b,'join',null,await invite(b));
  const tc=await invite(c),td=await invite(d);
  await Promise.all([run(c,'join',null,tc),run(d,'join',null,td)]);
  assert.equal(db.prepare('select count(*) as n from party_members').get().n,3);
  assert.equal(a.fieldTeam.members.length,3);
  const rejected=[c,d].filter(p=>!p.fieldTeam);
  assert.equal(rejected.length,1);
  const guest=rejected[0];
  assert.equal(db.prepare('select * from party_members where account_id=?').get(guest.accountId),undefined);
  assert.match(guest.events.at(-1).reason,/đủ 3 người/);
  assert.equal(guest.events.at(-1).cancelInvite,guest===c?tc:td);
});
