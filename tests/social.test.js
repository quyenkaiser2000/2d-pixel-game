import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
import {createSocial,sqliteSocialSchema,socialQuery} from '../scripts/social.mjs';
import {runSqlite,runPostgres} from '../scripts/party-dungeons.mjs';

const setup=`
create table accounts(id integer primary key,username text);
create table character_appearances(account_id integer primary key,name text);
create table party_members(account_id integer primary key,party_id text);
insert into accounts values (1,'a'),(2,'b'),(3,'c');
insert into character_appearances values (1,'Vân'),(2,'Vũ'),(3,'Lam');
insert into party_members values(1,'team'),(3,'team');`;

function session(t) {
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  db.exec(setup+sqliteSocialSchema);
  const social=(id,args)=>runSqlite(db,socialQuery(id,args));
  const actors=[1,2,3].map(id=>({ws:[],id:'a'+id,accountId:id,name:'hero'+id,play:{},map:'snow',
    room:id===3?'other':'cave',realmId:id===3?'pham-nhan':'luyen-khi'}));
  const players=new Map(actors.map(p=>[p.ws,p]));
  const {receive,news}=createSocial(players,(ws,data)=>ws.push(data),p=>p.room,{social,
    socialAccount:()=>({progress:{equipment:{inventory:['hoang-ha-weapon'],enhancements:{'hoang-ha-weapon':3}}}})});
  let now=0;
  const post=(id,channel,args={},delay=1500)=>receive(actors[id-1],{op:'post',channel,text:channel+now,...args},now+=delay);
  const last=id=>actors[id-1].ws.at(-1);
  return {actors,social,post,last,news};
}

test('social isolates rooms, parties and private inboxes, ignores forged identity and rejects mortal world posts',async t=>{
  const {actors,social,post,last}=session(t);
  await post(1,'map',{from:3,name:'fake'});
  assert.equal(last(2).post.name,'hero1');
  assert.equal(last(3),undefined);
  await post(1,'party');
  assert.equal(last(3).post.channel,'party');
  assert.equal(last(2).post.channel,'map');
  await post(2,'party');
  assert.match(last(2).error,/tổ đội/);
  await post(1,'dm',{target:2});
  assert.equal(last(2).post.channel,'dm');
  assert.equal(last(3).post.channel,'party');
  assert.equal(social(3,{op:'sync'}).recent.length,0);
  assert.equal(social(2,{op:'sync'}).recent.length,1);
  await post(3,'world');
  assert.match(last(3).error,/Luyện Khí/);
  actors[1].disconnectUntil=9999;
  await post(1,'dm',{target:2});
  assert.match(last(1).error,/trực tuyến/);
});

test('item links require ownership, use saved enhancement and limit spam',async t=>{
  const {post,last}=session(t);
  await post(1,'world',{item:'hoang-ha-armor'});
  assert.ok(last(1).error);
  assert.equal(last(2),undefined);
  await post(1,'world',{item:'hoang-ha-weapon',level:99});
  assert.equal(last(2).post.item.level,3);
  await post(1,'map',{},5);
  assert.match(last(1).error,/đợi/);
  await post(1,'map',{text:'a'.repeat(161)});
  assert.match(last(1).error,/160/);
  await post(1,'news');
  assert.equal(last(2).post.channel,'world');
});

async function relations(query) {
  const op=(id,action,target)=>query(id,{op:action,target});
  assert.ok((await op(2,'accept',1)).error);
  await op(1,'invite',2);
  assert.equal((await op(2,'sync')).contacts[0].kind,'request');
  await op(2,'accept',1);
  assert.equal((await op(1,'sync')).contacts[0].kind,'friend');
  await op(1,'block',2);
  assert.equal((await op(2,'sync')).contacts.length,0);
  assert.ok((await op(2,'invite',1)).error);
  await op(2,'block',1);
  await op(1,'unblock',2);
  assert.ok((await op(1,'inspect',2)).error);
  await op(2,'unblock',1);
  assert.deepEqual((await op(1,'sync')).blocked,[]);
  await query(1,{op:'post',post:{channel:'world',from:1}});
  assert.equal((await op(2,'sync')).recent.length,1);
}

test('SQLite friends, two-way blocks, capped feed and server notices',async t=>{
  const {social,news,post,last}=session(t);
  await relations(social);
  for (let i=0;i<65;i++) social(0,{op:'news',post:{channel:'news',text:String(i)}});
  const feed=social(2,{op:'sync'}).recent;
  assert.equal(feed.length,60);
  assert.equal(feed[0].text,'5');
  social(1,{op:'block',target:2});
  await post(2,'dm',{target:1});
  assert.ok(last(2).error);
  await post(1,'world');
  assert.equal(last(2).post,undefined);
  news('Trúc Cơ');
  assert.equal(last(2).post.channel,'news');
});

test('Postgres migration, friend operations and chat history',async t=>{
  const {PGlite}=await import('@electric-sql/pglite');
  const pg=new PGlite();
  t.after(()=>pg.close());
  await pg.exec('create role anon;create role authenticated;create schema game;set search_path=game;'+setup);
  await pg.exec(await readFile(new URL('../supabase/migrations/20261216090000_social.sql',import.meta.url),'utf8'));
  await relations((id,args)=>runPostgres(async (sql,params)=>(await pg.query(sql,params)).rows,socialQuery(id,args)));
});
