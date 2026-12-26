import assert from 'node:assert/strict';
import test from 'node:test';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {setTimeout as wait} from 'node:timers/promises';
import WebSocket from 'ws';
import {createAccountApi} from '../scripts/accounts.mjs';
import {dungeonResult,mergeGifts,resultMs,resultReady} from '../scripts/dungeon-result.mjs';
import {attachPresence} from '../scripts/presence.mjs';
import {iceBoss} from '../src/maps/dong-bang-mach/boss-rules.js';
import {iceVeinMapId} from '../src/maps/dong-bang-mach/layout.js';
import {spawn as lakeSpawn} from '../src/maps/lien-vu/layout.js';
import {geography,trialById,trialSpawns} from '../src/maps/trials.js';
import {swordSweepEffect,swordSweepSkill} from '../src/skills/sword-sweep.js';
import {bindDungeonResult, resultSummary} from '../src/ui/dungeon-result.js';
import {seedLegacyAccounts} from './helpers/seed.js';

const home={map:'tong-mon',x:1700,y:1130};
const spot=({x,y}={})=>({x,y});

// Tin nhắn của một kết nối, lấy theo điều kiện, không phụ thuộc thứ tự.
function mailbox(ws) {
  const inbox=[];
  ws.on('message',raw=>inbox.push(JSON.parse(raw)));
  return async function next(match,limit=8000) {
    for (const until=performance.now()+limit;performance.now()<until;await wait(10)) {
      const index=inbox.findIndex(match);
      if (index>=0) return inbox.splice(index,1)[0];
    }
    assert.fail('hết giờ chờ tin nhắn');
  };
}

// Hai người thật trên máy chủ và kho SQLite thật, đã cùng vào một lượt Vạn Mộc.
async function team(t,{revives,expires,from=home}={}) {
  const folder=await mkdtemp(join(tmpdir(),'ket-toan-')),file=join(folder,'game.sqlite'),id='van-moc';
  const names=['truong','ban'];
  const {file:legacy,cookies}=await seedLegacyAccounts(folder,names.map(username=>({username,progress:{tier:'luyen-khi-7',location:from}})));
  const api=await createAccountApi(file,legacy,{databaseUrl:null}),db=new DatabaseSync(file);
  const server=createServer((req,res)=>api(req,res,req.url));
  const presence=attachPresence(server,api.identify,api);
  api.partyChanged=presence.partyChanged;
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(async()=>{ await presence.close(); await new Promise(resolve=>server.close(resolve)); api.close(); db.close(); await rm(folder,{recursive:true,force:true}); });
  const origin='127.0.0.1:'+server.address().port,players=[];
  for (const [index,name] of names.entries()) {
    const headers={Cookie:cookies[name],'Content-Type':'application/json'};
    const call=async(path,body)=>{
      const response=await fetch('http://'+origin+'/api/'+path,{headers,method:body?'POST':'GET',body:body&&JSON.stringify(body)});
      const data=await response.json();
      assert.equal(response.status,200,JSON.stringify(data));
      return data;
    };
    const {account}=await call('account');
    Object.assign(headers,{'X-Game-Session':account.session,'X-Game-Tab':String(index).repeat(36)});
    await call('play',{action:'claim'});
    players.push({call,accountId:db.prepare('select id from accounts where username=?').get(name).id,
      connect:async()=>{ const ws=new WebSocket('ws://'+origin+'/ws?tab='+headers['X-Game-Tab']+'&session='+account.session,{headers}); const next=mailbox(ws); await once(ws,'open'); return {ws,next}; }});
  }
  const [leader,member]=players;
  await leader.call('party',{action:'create'});
  db.prepare('insert into party_members(account_id,party_id) select ?,id from parties').run(member.accountId);
  await leader.call('party',{action:'mode',id,mode:0});
  const {deadline}=await leader.call('party',{action:'open',id,mode:0});
  for (const player of players) await player.call('party',{action:'ready',id,mode:0,deadline});
  const run=api.dungeonRun(leader.accountId,id);
  if (revives!==undefined) {
    db.prepare('update dungeon_rules set revives=? where run_id=?').run(revives,run.id);
    // Đứng cạnh quái để bị hạ gục.
    const foe=trialSpawns(trialById.get(id)).find(s=>s.rank==='elite' && geography(id).canWalk(s.x,s.y+45,false));
    db.prepare('update dungeon_run_members set x=?,y=? where run_id=?').run(foe.x,foe.y+45,run.id);
    for (const {accountId} of players) db.prepare('insert into character_health(account_id,hp,dead_until,hurt_at,last_combat_at) values(?,1,0,0,0)').run(accountId);
  }
  if (expires) db.prepare('update dungeon_runs set expires_at=? where id=?').run(Date.now()+expires,run.id);
  for (const player of players) {
    Object.assign(player,await player.connect());
    let request=0;
    player.travel=async m=>{ player.ws.send(JSON.stringify({t:'map',m,request:++request})); const n=request; return player.next(e=>e.t==='travel-result' && e.request===n); };
    let q=0;
    player.stand=()=>player.ws.send(JSON.stringify({t:'s',m:id,q:++q,d:1,move:[0,0]}));
    player.from=(await player.travel(from.map)).position;
    const entry=await player.travel(id);
    assert.ok(entry.position,entry.message);
    player.stand();
  }
  const party=async player=>(await player.call('dungeons')).party;
  const used=async player=>(await player.call('dungeons')).items[0].used;
  return {id,run,db,api,leader,member,players,party,used};
}

test('Hết giờ: cả đội nhận kết toán thất bại, rời thì về đúng chỗ cũ, giữ đội, không trừ rương',{timeout:20000},async t=>{
  const {id,players,party,used}=await team(t,{expires:2500});
  for (const player of players) {
    const result=await player.next(e=>e.t==='dungeon-result');
    assert.deepEqual([result.outcome,result.dungeon,result.inside,result.returnMap,result.exact,result.gifts],['timeout',id,true,home.map,true,[]]);
    assert.ok(result.closesIn>resultMs-5000 && result.closesIn<=resultMs);
    // Chưa bấm rời thì vẫn ở trong phòng, không bị đưa về Tông Môn.
    await player.next(e=>e.t==='w' && e.m===id && e.trial);
  }
  for (const player of players) {
    const {position,message}=await player.travel(home.map);
    assert.deepEqual(spot(position),spot(player.from),message);
    assert.equal((await party(player)).members.length,2);
    assert.equal(await used(player),0);
  }
});

test('Cả đội gục hết lượt hồi sinh: nằm lại xem kết toán, rời là sống lại đúng chỗ cũ và còn đội',{timeout:40000},async t=>{
  const {id,players,party,used}=await team(t,{revives:0});
  const pulse=setInterval(()=>players.forEach(player=>player.stand()),200);
  t.after(()=>clearInterval(pulse));
  const results=await Promise.all(players.map(player=>player.next(e=>e.t==='dungeon-result',30000)));
  assert.ok(results.every(({outcome})=>outcome==='wiped'));
  // Người gục trước đã về Tông Môn, người gục cuối còn nằm trong phòng.
  assert.ok(results.some(({inside})=>inside));
  await wait(6000);
  for (const [index,player] of players.entries()) {
    if (results[index].inside) {
      const down=await player.next(e=>e.t==='w' && e.at>Date.now()-300);
      assert.deepEqual([down.m,down.me.ko],[id,1]);
      const left=Date.now();
      const {position,message}=await player.travel(home.map);
      assert.deepEqual(spot(position),spot(player.from),message);
      // Chỉ nhìn gói gửi sau khi rời: hộp thư còn gói cũ từ lúc đứng ở đây trước khi vào bí cảnh.
      const up=await player.next(e=>e.t==='w' && e.m===home.map && e.at>left);
      assert.equal(up.me.ko,0);
      assert.equal(up.me.h,up.me.mh);
    }
    assert.equal((await party(player)).members.length,2);
    assert.equal(await used(player),0);
  }
});

test('Tự ý bỏ giữa chừng vẫn rời đội và trừ rương như cũ',{timeout:20000},async t=>{
  const {players:[leader,member],party,used}=await team(t);
  const {position}=await member.travel(home.map);
  assert.deepEqual(spot(position),spot(member.from));
  assert.equal(await party(member),null);
  assert.equal(await used(member),1);
  assert.equal((await party(leader)).members.length,1);
  assert.equal(await used(leader),0);
});

// Phòng thật, kho giả: đứng trước boss, hạ một chiêu, thưởng do kho trả về.
async function bossRoom(t,settle) {
  let offset=0,run={id:'run',mode:1,size:2,revives:3,enteredAt:1};
  const actualNow=Date.now.bind(Date);
  t.mock.method(Date,'now',()=>actualNow()+offset);
  const m='van-moc',boss=trialSpawns(trialById.get(m)).at(-1),position={x:boss.x,y:boss.y+90};
  run={...run,enteredAt:Date.now()-90_000,expiresAt:Date.now()+600_000,position};
  const server=createServer();
  const presence=attachPresence(server,()=>({accountId:1,name:'a',play:{hash:'h',tab:'t'.repeat(36)},cultivationPoints:11,localAdmin:true,location:home,
    learnedSkills:[swordSweepSkill.id],stats:{attack:1e9,defense:5,maxHp:900000,maxQi:120,maxStamina:120},spiritRoots:{awakened:true,rootIds:['kim']}}),
  {play:async()=>({status:200}),enterDungeonRun:async()=>true,dungeonRun:async()=>run,...(settle && {settleIceDungeon:settle})},{strictTravel:true});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const connect=async()=>{ const ws=new WebSocket(`ws://127.0.0.1:${server.address().port}/ws`); const next=mailbox(ws); await once(ws,'open'); return {ws,next,send:data=>ws.send(JSON.stringify(data))}; };
  t.after(async()=>{ await presence.close(); server.close(); });
  return {m,connect,skip:ms=>{offset+=ms;},finish:()=>{run=null;}};
}

test('Hạ boss: kết toán thắng, còn được ở lại phòng, rời thì về đúng chỗ cũ',{timeout:20000},async t=>{
  const {m,connect,skip}=await bossRoom(t);
  const {ws,next,send}=await connect();
  send({t:'map',m:home.map,request:1});
  const {position:from}=await next(e=>e.t==='travel-result');
  send({t:'map',m,request:2,preview:'boss'});
  const entry=await next(e=>e.t==='travel-result' && e.request===2);
  assert.ok(entry.position,entry.message);
  let q=0;
  // Bước tới sát boss rồi chém.
  for (let i=0;i<26;i++) { send({t:'s',m,q:++q,d:-1,move:[0,-1]}); await wait(60); }
  for (let c=1;c<=6;c++) {
    skip(swordSweepSkill.cooldown*1000+100);
    send({t:'s',m,q:++q,d:1,move:[0,0]});
    await wait(80);
    send({t:'sword-sweep',m,c,ax:0,ay:-1000});
    await wait(80);
    skip(swordSweepEffect.strikeAt*1000+35);
    await wait(120);
  }
  const result=await next(e=>e.t==='dungeon-result');
  assert.deepEqual([result.outcome,result.inside,result.returnMap,result.preview],['cleared',true,home.map,true]);
  send({t:'map',m:home.map,request:3});
  const exit=await next(e=>e.t==='travel-result' && e.request===3);
  assert.deepEqual(spot(exit.position),spot(from),exit.message);
  ws.close();
});

test('Động Băng Mạch: rương vừa rơi hiện đúng trong bảng, mất mạng nối lại vẫn nhận bảng và rời đúng chỗ',{timeout:20000},async t=>{
  let offset=0,run={id:'bang',mode:0,size:1,revives:5,enteredAt:Date.now()-60_000,expiresAt:Date.now()+600_000,position:{x:iceBoss.home.x,y:iceBoss.home.y+70}};
  const actualNow=Date.now.bind(Date),m=iceVeinMapId,settled=[];
  t.mock.method(Date,'now',()=>actualNow()+offset);
  const server=createServer(),presence=attachPresence(server,()=>({accountId:1,name:'a',play:{hash:'h',tab:'t'.repeat(36)},cultivationPoints:11,location:home,
    learnedSkills:[swordSweepSkill.id],stats:{attack:1e9,defense:5,maxHp:900000,maxQi:120,maxStamina:120},spiritRoots:{awakened:true,rootIds:['kim']}}),
  {play:async()=>({status:200}),enterDungeonRun:async()=>true,dungeonRun:async()=>run,
    leaveDungeonRun:async()=>assert.fail('lượt đã kết toán thì không được gọi rời đội'),
    settleIceDungeon:async(id,ids)=>{ settled.push([id,ids]); run=undefined;
      return [{accountId:1,source:'ice-boss',event:'clear:'+id,left:2,first:true,gifts:[{id:'linh-thach',name:'Linh Thạch',count:30},{id:'frost',name:'Hàn Tinh',count:2}]}]; }},{strictTravel:true});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(async()=>{ await presence.close(); server.close(); });
  const connect=async()=>{ const ws=new WebSocket(`ws://127.0.0.1:${server.address().port}/ws`); const next=mailbox(ws); await once(ws,'open'); return {ws,next,send:data=>ws.send(JSON.stringify(data))}; };
  const first=await connect();
  first.send({t:'map',m:home.map,request:1});
  const {position:from}=await first.next(e=>e.t==='travel-result');
  first.send({t:'map',m,request:2});
  const entry=await first.next(e=>e.t==='travel-result' && e.request===2);
  assert.ok(entry.position,entry.message);
  for (let c=1,q=0;c<=5 && !settled.length;c++) {
    offset+=swordSweepSkill.cooldown*1000+100;
    first.send({t:'s',m,q:++q,d:1,move:[0,0]});
    await wait(80);
    first.send({t:'sword-sweep',m,c,ax:0,ay:-1000});
    await wait(80);
    offset+=swordSweepEffect.strikeAt*1000+35;
    await wait(150);
  }
  const result=await first.next(e=>e.t==='dungeon-result');
  assert.deepEqual(settled,[['bang',[1]]]);
  assert.deepEqual([result.outcome,result.chest,result.left,result.first],['cleared','given',2,true]);
  assert.deepEqual(result.gifts,[{id:'linh-thach',name:'Linh Thạch',count:30},{id:'frost',name:'Hàn Tinh',count:2}]);
  // Đóng hẳn kết nối rồi vào lại: lượt đã xong trong kho nhưng phòng vẫn chờ người của nó.
  first.ws.close();
  await wait(100);
  const second=await connect();
  second.send({t:'map',m,request:2});
  const back=await second.next(e=>e.t==='travel-result' && e.request===2);
  assert.ok(back.position,back.message);
  assert.deepEqual((await second.next(e=>e.t==='dungeon-result')).gifts,result.gifts);
  second.send({t:'map',m:home.map,request:3});
  const exit=await second.next(e=>e.t==='travel-result' && e.request===3);
  assert.deepEqual(spot(exit.position),spot(from),exit.message);
  second.ws.close();
});

test('Gục về Tông Môn rồi vào lại cùng lượt: hết giờ vẫn về chỗ đứng lúc mở bí cảnh',{timeout:30000},async t=>{
  const start={map:'lien-vu',x:lakeSpawn[0],y:lakeSpawn[1]};
  const {id,run,players:[leader],db}=await team(t,{revives:3,from:start});
  assert.deepEqual(spot(leader.from),spot(start));
  const pulse=setInterval(()=>leader.stand(),200);
  t.after(()=>clearInterval(pulse));
  await leader.next(e=>e.t==='respawn',15000);
  clearInterval(pulse);
  leader.ws.send(JSON.stringify({t:'map',m:home.map}));
  await wait(200);
  // Vừa gục xong còn tính là giao tranh vài giây, màn hình cũng tự chờ rồi xin lại như vầy.
  let again;
  for (let i=0;i<10 && !(again=await leader.travel(id)).position;i++) await wait(1000);
  assert.ok(again.position,again.message);
  assert.equal(db.prepare('select revives from dungeon_rules where run_id=?').get(run.id).revives<3,true);
  const seen=await leader.next(e=>e.t==='w' && e.m===id && e.me.returnMap);
  assert.equal(seen.me.returnMap,start.map);
  await leader.travel(start.map).then(({position,message})=>assert.deepEqual(spot(position),spot(start),message));
});

const room=(outcome,seat,extra={})=>({id:'r',map:'xich-diem',mode:1,outcome,openedAt:1000,endedAt:510_000,closesAt:570_000,batRewards:[],completed:true,
  roster:new Map([[1,{loot:[],...seat}],[2,{loot:[{id:'bi-mat',name:'Đồ của đồng đội',count:9}]}]]),...extra});
const names=id=>({'lien-vu':'Liên Vụ Hồ'})[id];

test('Bảng kết toán chỉ có phần của mình, gộp món trùng và nói rõ lý do khi không có rương',()=>{
  assert.deepEqual(mergeGifts([{id:'a',name:'A',count:2},{id:'b',name:'B',count:1},{id:'a',name:'A',count:3}]),[{id:'a',name:'A',count:5},{id:'b',name:'B',count:1}]);
  const at={inside:true,returnMap:'lien-vu',exact:true,now:510_000};
  const won=dungeonResult(room('cleared',{chest:'given',left:1,first:true,loot:[{id:'linh-thach',name:'Linh Thạch',count:45},{id:'hoa-tinh',name:'Hỏa Tinh',count:4}]}),1,at);
  assert.doesNotMatch(JSON.stringify(won),/đồng đội/);
  const view=resultSummary(won,names);
  assert.equal(view.title,'Vượt bí cảnh thành công');
  assert.deepEqual(view.facts,[['Bí cảnh','Xích Diễm Địa Cung'],['Độ khó','Khó'],['Thời gian','08:29']]);
  assert.deepEqual(view.gifts.map(({name,count})=>[name,count]),[['Linh Thạch',45],['Hỏa Tinh',4]]);
  assert.deepEqual(view.notes,['Đã gồm thưởng Linh Thạch lần đầu vượt độ khó này.','Hôm nay còn 1/3 lượt rương.']);
  assert.equal(view.exit,'Rời bí cảnh sẽ về Liên Vụ Hồ, đúng chỗ bạn đứng lúc vào. Tổ đội được giữ nguyên.');
  assert.equal(view.button,'Rời bí cảnh');
  // Máy chủ vừa khởi động lại nên không còn nhớ chỗ đứng: không được hứa về đúng chỗ.
  assert.equal(resultSummary({...won,exact:undefined},names).exit,'Rời bí cảnh sẽ về Liên Vụ Hồ. Tổ đội được giữ nguyên.');
  for (const [seat,pattern] of [[{chest:'limited',left:0},/hết 3 lượt rương/],[{out:true},/bị loại trước khi boss gục/],[{},/chưa gây sát thương/]]) {
    const {notes,empty}=resultSummary(dungeonResult(room('cleared',seat),1,at),names);
    assert.match(notes[0],pattern);
    assert.equal(empty,'Không nhận được vật phẩm nào.');
  }
  for (const [outcome,pattern] of [['timeout',/hết giờ/],['wiped',/hết lượt hồi sinh/]]) {
    const lost=resultSummary(dungeonResult(room(outcome,{}),1,{...at,inside:false}),names);
    assert.equal(lost.title,'Bí cảnh thất bại');
    assert.match(lost.reason,pattern);
    assert.deepEqual([lost.exit,lost.button,lost.notes[0]],['','Đóng','Thất bại không trừ lượt rương trong ngày.']);
  }
});

test('Chỉ gửi kết toán khi thưởng đã ghi xong, người ngoài lượt không nhận gì',()=>{
  assert.equal(resultReady(room('cleared',{},{completed:false})),false);
  assert.equal(resultReady(room('wiped',{},{completed:false,batRewards:[{}]})),false);
  assert.equal(resultReady(room('timeout',{},{completed:false})),true);
  assert.equal(resultReady(room(undefined,{})),false);
  assert.equal(dungeonResult(room('cleared',{}),7,{inside:false,now:0}),undefined);
});

// Khung giả đủ cho bảng kết toán: chỉ cần biết bảng đang mở hay đóng và bấm được nút.
function panelStub(t) {
  const node=()=>({dataset:{},style:{setProperty(){}},hidden:false,handlers:{},append(){},replaceChildren(){},
    addEventListener(type,run){ this.handlers[type]=run; }});
  const parts=new Map(), dialog=Object.assign(node(),{open:false,close(){ this.open=false; },
    querySelector(selector){ if (!parts.has(selector)) parts.set(selector,node()); return parts.get(selector); }});
  const before=globalThis.document;
  globalThis.document={createElement:node};
  t.after(()=>{ globalThis.document=before; });
  return {dialog,press:()=>parts.get('[data-leave]').handlers.click()};
}

test('Bấm rời trong bảng kết toán: bảng đóng ngay để hiện màn hình chuyển bản đồ, rời không được thì mở lại',{timeout:10000},async t=>{
  const {dialog,press}=panelStub(t);
  let finish;
  const panel=bindDungeonResult({dialog,openDialog:target=>{ target.open=true; },busy:()=>false,mapName:id=>id,
    leave:()=>new Promise(resolve=>{ finish=resolve; })});
  t.after(()=>panel.hide());
  panel.receive({run:'a',dungeon:'thien-loi',outcome:'timeout',elapsed:1000,inside:true,returnMap:'tong-mon',closesIn:60000});
  while (!dialog.open) await wait(50);
  let leaving=press();
  assert.equal(dialog.open,false);
  finish(false);
  await leaving;
  assert.equal(dialog.open,true);
  leaving=press();
  assert.equal(dialog.open,false);
  finish(true);
  await leaving;
  assert.equal(dialog.open,false);
  assert.equal(panel.pending,false);
});
