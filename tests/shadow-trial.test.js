import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {createAccountApi} from '../scripts/accounts.mjs';
import {createPlayer,playerStats} from '../src/characters/player.js';
import {cultivationTiers} from '../src/characters/cultivation-tiers.js';
import {restorePlayer,snapshotPlayer} from '../src/characters/player-save.js';
import {createShadowMind} from '../src/tower/shadow-mind.js';
import {createShadowMirror,createShadowTrial,trialIntro,trialTimeLimit} from '../src/tower/shadow.js';
import {domainRank,domainScroll,domainTrial,openDomainTrial,tuyetHocJourney,winDomainTrial,drawScrolls,scrollOdds} from '../src/skills/tuyet-hoc.js';
import {swordStudy,comprehendSwordSkill} from '../src/skills/sword-study.js';
import {settleTower} from '../scripts/tower-store.mjs';
import {rewardTideScrolls} from '../scripts/loot-store.mjs';
import {marketItem} from '../src/characters/market.js';
import {createTowerRooms} from '../scripts/tower-room.mjs';
import {questRows,readQuests} from '../scripts/account-store.mjs';
import {relicCounter} from '../src/maps/harvest-sites.js';

const slots=['kiem-khi','ngu-kiem-phi-hong','kim-lang-phe','kiem-khi-ho-the','thien-kiem-tram','luong-nghi-hoi-kiem','thien-kiem-liet-dia','van-kiem-quy-tong'];
const hero=(tier='truc-co-1',learned=slots)=>createPlayer(cultivationTiers.find(t=>t.id===tier),{savedSkills:{learned,slots:learned.slice(0,8)}});
function clock(t) {
  let now=0;
  t.mock.method(performance,'now',()=>now);
  return (seconds,step)=>{ for (let i=0;i<seconds*60;i++) { now+=1000/60; if (step(1/60)===false) return; } };
}

test('Kiếm Vực cần ghép đủ mảnh, đủ tu vi rồi thắng trận, lên lần lượt từng bậc',()=>{
  const player=hero('luyen-khi-8');
  assert.equal(domainRank(player),0);
  assert.equal(swordStudy(player,'kiem-vuc').canComprehend,false);
  assert.equal(comprehendSwordSkill(player,'kiem-vuc').ok,false);
  player.equipment.materials[domainScroll]=7;
  assert.equal(openDomainTrial(player),false);
  player.equipment.materials[domainScroll]=10;
  assert.ok(openDomainTrial(player));
  assert.equal(openDomainTrial(player),false);
  assert.equal(player.equipment.materials[domainScroll],2);
  assert.equal(winDomainTrial(player,2),false);
  assert.ok(winDomainTrial(player,1));
  assert.equal(domainRank(player),1);
  assert.ok(player.skillBook.hasLearned('kiem-vuc'));
  assert.ok(openDomainTrial(player));
  // Đã ghép bí tịch bậc Trung nhưng chưa đủ tu vi.
  assert.deepEqual([domainTrial(player).rank,domainTrial(player).ready],[2,false]);
  assert.equal(winDomainTrial(player,2),false);
  const kept=restorePlayer({...snapshotPlayer(player),journeys:readQuests(questRows(player.journeys,player.cultivation.initiation).map(([map,objective])=>({map,objective})))}).player;
  assert.deepEqual(kept.journeys[tuyetHocJourney],{'kiem-vuc':1,mo:2});
});

test('Người học Kiếm Vực từ trước được tính bậc Trung, chỉ cần 4 mảnh để thử bậc Thượng',()=>{
  const player=hero('truc-co-1',['kiem-khi','kiem-vuc']);
  assert.equal(domainRank(player),2);
  assert.deepEqual([domainTrial(player).rank,domainTrial(player).scrolls],[3,4]);
});

test('Bóng chép đúng chỉ số người khiêu chiến và cả hai bên đều mất máu, trận luôn phân thắng bại',t=>{
  const run=clock(t);
  const player=hero();
  const duel=createShadowTrial(player,{rank:1});
  assert.deepEqual(duel.twin.stats,player.stats);
  assert.deepEqual(duel.twin.skillBook.snapshot().slots,player.skillBook.snapshot().slots);
  assert.ok(duel.shadow.arsenal().some(skill=>skill.id==='kiem-vuc'));
  run(trialIntro-.1,dt=>duel.advance(dt));
  assert.equal(duel.hero.hp,player.stats.maxHp);
  let i=0, lowest=Infinity;
  const acts=['basic-attack','moon-sword','basic-attack','sword-sweep','heaven-sword'];
  run(170,dt=>{
    if (++i%25===0) duel.receive({x:0,y:0,act:acts[i/25%acts.length]});
    duel.advance(dt);
    lowest=Math.min(lowest,duel.shadow.hero.hp);
    return duel.hero.hp>0 && !duel.state().won;
  });
  assert.equal(duel.hero.hp,0);
  assert.ok(lowest<player.stats.maxHp);
});

test('Trình duyệt diễn lại đúng chiêu của bóng mà không tự gây sát thương',t=>{
  const run=clock(t);
  const duel=createShadowTrial(hero(),{rank:1}), seen=new Set(), played=new Set();
  const view=createShadowMirror(hero(),{rank:1,send:()=>{}});
  let frame=0;
  run(14,dt=>{
    duel.advance(dt);
    if (++frame%4===0) {
      const packet=JSON.parse(JSON.stringify(duel.snapshot()));
      for (const cast of packet.shadow.casts) seen.add(cast.act);
      view.accept(packet);
      assert.equal(view.hero.hp,duel.hero.hp);
    }
    view.advance(dt);
    if (view.shadow.combat.threats().length) played.add(view.shadow.combat.threats()[0].kind);
    return duel.hero.hp>0;
  });
  assert.ok(seen.size>=3);
  assert.ok(played.size>=2);
});

test('Phòng đấu trên máy chủ chỉ mở tại Tàng Vân Các, thắng mới trao bậc',async t=>{
  t.mock.method(console,'error',()=>{});
  const player=hero('luyen-khi-8',slots.slice(0,6));
  player.equipment.materials[domainScroll]=8;
  let saved={progress:snapshotPlayer(player),revision:1};
  const store=async(id,command,now)=>{
    const result=settleTower(id,saved,command,now).next().value;
    if (result.ok) saved={progress:JSON.parse(JSON.stringify(result.progress)),revision:result.revision};
    return result;
  };
  const sent=[], ws={readyState:1,OPEN:1,bufferedAmount:0};
  const actor={accountId:7,map:'tong-mon',name:'Thử',health:{hp:10},state:{x:100,y:100}};
  const players=new Map([[ws,actor]]);
  const rooms=createTowerRooms({players,send:(_,data)=>sent.push(data),store});
  const ask=async command=>{ await rooms.request(ws,actor,{request:1,command},0); return sent.pop().result; };
  assert.ok((await ask({type:'trial-open'})).ok);
  assert.equal((await ask({type:'trial',rank:1})).ok,false);
  actor.state={x:relicCounter.x,y:relicCounter.y+20};
  assert.equal((await ask({type:'trial',rank:3})).ok,false);
  const started=await ask({type:'trial',rank:1});
  assert.ok(started.ok);
  // Chiêu của người chơi phải được máy chủ nhận, không chỉ hiện trên trình duyệt.
  let now=Date.now();
  for (let i=0;i<40;i++) rooms.tick(now+=66);
  rooms.input(ws,{runId:started.runId,x:0,y:0,act:'moon-sword'},now);
  rooms.tick(now+=66);
  assert.ok(sent.at(-1).snapshot.hero.qi<started.snapshot.hero.qi);
  rooms.input(ws,{runId:started.runId,leave:true},now);
  assert.equal(domainRank(restorePlayer(saved.progress).player),0);
  assert.equal((await ask({type:'trial-win',rank:1})).ok,false);

  // Hạ được bóng thì máy chủ mới lưu bậc.
  const winning=createTowerRooms({players,send:(_,data)=>sent.push(data),store,createTrial:(player,options)=>{
    const duel=createShadowTrial(player,options);
    duel.shadow.hero.hp=0;
    return duel;
  }});
  await winning.request(ws,actor,{request:2,command:{type:'trial',rank:1}},0);
  winning.tick(Date.now()+80);
  for (let i=0;i<20 && sent.at(-1).t!=='tower-result';i++) await new Promise(resolve=>setTimeout(resolve,5));
  assert.equal(sent.at(-1).won,true);
  assert.equal(domainRank(restorePlayer(saved.progress).player),1);
});

test('Tàn quyển: đủ 10, 20, 30 người chắc chắn rơi 1, 2, 3 mảnh; dưới 10 người theo tổng tỷ lệ',()=>{
  const people=n=>Array.from({length:n},(_,i)=>i+1);
  for (const [n,count] of [[10,1],[19,1],[20,2],[29,2],[30,3],[80,3]]) {
    for (let i=0;i<50;i++) {
      const won=drawScrolls(people(n));
      assert.equal(new Set(won).size,count);
      assert.ok(won.every(id=>id<=30));
    }
  }
  assert.equal(scrollOdds(1),5);
  const total=people(30).reduce((sum,rank)=>sum+scrollOdds(rank),0);
  assert.ok(Math.abs(total-100)<1e-9);
  const five=people(5).reduce((sum,rank)=>sum+scrollOdds(rank),0)/100;
  assert.equal(drawScrolls(people(5),()=>five+.001).length,0);
  assert.deepEqual(drawScrolls(people(5),()=>0),[1]);
  assert.deepEqual(drawScrolls([]),[]);
});

test('Mỗi người chỉ tính 3 trận mỗi ngày, một trận không quay hai lần, mảnh bán được ở chợ',()=>{
  const receipts=[];
  const run=(ids,event,roll)=>{
    const work=rewardTideScrolls(event,ids,Date.UTC(2026,11,23),roll);
    let step=work.next();
    while (!step.done) {
      const {sql,params}=step.value;
      let rows=[];
      if (sql.startsWith('select id')) rows=[{id:params[0]}];
      else if (sql.includes('count(*)')) rows=[{total:receipts.filter(r=>r[0]===params[0] && r[2]===params[1]).length}];
      else if (sql.startsWith('select event_id')) rows=receipts.filter(r=>r[0]===params[0] && r[1]===params[1]);
      else if (sql.startsWith('insert into @loot_receipts')) receipts.push(params);
      step=work.next(rows);
    }
    return step.value;
  };
  const ids=Array.from({length:10},(_,i)=>i+1);
  for (let i=1;i<=3;i++) assert.equal(run(ids,'e'+i).filter(r=>r.gifts?.length).length,1);
  assert.equal(receipts.length,30);
  assert.ok(run(ids,'e4').every(r=>r.gifts===null));
  assert.equal(receipts.length,30);
  const before=receipts.length;
  run([50],'solo',()=>0);
  assert.equal(JSON.parse(receipts[before][6])[0].id,domainScroll);
  assert.ok(run([50],'solo',()=>0).every(r=>r.gifts===null));
  const {min,max,daily}=marketItem(domainScroll);
  assert.deepEqual([min,max,daily],[150,600,2]);
});

test('Danh hiệu Truyền Nhân Kiếm Vực chỉ trưng bày được khi đạt bậc Thượng',async t=>{
  const folder=mkdtempSync(join(tmpdir(),'danh-hieu-'));
  const file=join(folder,'game.sqlite');
  const api=await createAccountApi(file);
  const server=createServer((req,res)=>api(req,res,req.url));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(async()=>{ await new Promise(resolve=>server.close(resolve)); api.close?.(); rmSync(folder,{recursive:true,force:true}); });
  let token, session;
  const tab='a'.repeat(36);
  const call=async(path,method='GET',body)=>{
    const response=await fetch('http://127.0.0.1:'+server.address().port+'/api/'+path,{method,body:body && JSON.stringify(body),
      headers:{...(body && {'Content-Type':'application/json'}),...(token && {Cookie:token}),...(session && {'X-Game-Tab':tab,'X-Game-Session':session})}});
    token??=response.headers.get('set-cookie')?.split(';')[0];
    return {status:response.status,data:await response.json()};
  };
  await call('register','POST',{username:'kiem_vuc',password:'mat-khau-thu-1'});
  await call('character','POST',{name:'Linh Vũ',appearance:'female'});
  session=(await call('account')).data.account.session;
  assert.equal((await call('play','POST',{action:'claim'})).status,200);
  const progress=snapshotPlayer(hero('truc-co-1',['kiem-khi']));
  assert.equal((await call('progress','PUT',{revision:0,progress})).status,200);
  const title='truyen-nhan-kiem-vuc', find=async()=>(await call('achievements')).data.items.find(item=>item.id===title);
  const db=new DatabaseSync(file);
  t.after(()=>db.close());
  const id=db.prepare('select id from accounts').get().id;
  const reach=rank=>{
    db.prepare("delete from quest_progress where account_id=? and map='tuyet-hoc'").run(id);
    db.prepare('insert into quest_progress(account_id,map,objective) values(?,?,?)').run(id,'tuyet-hoc',JSON.stringify({'kiem-vuc':rank,mo:rank}));
  };
  assert.ok((await find()).locked);
  reach(2);
  assert.equal((await call('achievements','PUT',{id:title})).status,400);
  reach(3);
  assert.equal((await find()).locked,undefined);
  assert.equal((await call('achievements','PUT',{id:title})).status,200);
  assert.equal((await call('achievements')).data.equipped.name,'Truyền Nhân Kiếm Vực');
});

test('Kiếm Ảnh né xong phải lấy hơi, không né liền hai đòn',()=>{
  const threat=center=>({kind:'blade',age:1,start:.4,end:.45,power:4,center,inside:()=>true});
  let threats=[];
  const actor=(x,extra)=>({hero:{x,y:320,hp:100,stamina:100,player:{stats:{maxHp:100}}},guarding:()=>false,arsenal:()=>[],artifactReady:()=>false,
    battle:{status:{stun:0}},combat:{threats:()=>[],statusLeft:()=>0,castLockLeft:()=>0,dash:{active:false,cooldown:0,requested:0},fight:{index:-1}},...extra});
  const dashes=[];
  const self=actor(400,{receive:({act})=>{ if (act==='dash') dashes.push(clock); return true; }});
  self.combat.dash={cooldown:0,active:false,get requested(){ return 1; }};
  const foe=actor(500);
  foe.combat.threats=()=>threats;
  let clock=0;
  const mind=createShadowMind(self,foe,{rank:3,random:()=>.99});
  const run=seconds=>{ for (let i=0;i<seconds*60;i++) { clock+=1/60; mind.think(1/60); } };
  threats=[threat({x:1,y:1})]; threats[0].start=.1;
  run(.3);
  assert.ok(dashes.length>0);
  threats=[];
  run(.2);
  const first=dashes.length;
  threats=[{...threat({x:2,y:2}),start:.1}];
  run(.8);
  assert.equal(dashes.length,first);
  run(1.3);
  assert.ok(dashes.length>first);
});

test('Mạng trễ không kéo nhân vật lùi về chỗ cũ, lệch thật thì vẫn sửa',t=>{
  let now=0;
  t.mock.method(performance,'now',()=>now*1000);
  const delay=.15, up=[], down=[];
  let axes={x:1,y:0}, tick=0;
  const server=createShadowTrial(hero(),{rank:1});
  server.shadow.hero.hp=1e9;
  const view=createShadowMirror(hero(),{rank:1,input:{axes:()=>axes},send:message=>up.push([now+delay,{...message}])});
  const step=()=>{
    now+=1/60;
    while (up[0]?.[0]<=now) server.receive(up.shift()[1]);
    if (now>=tick) {
      tick=now+.066;
      server.hero.hp=server.twin.stats.maxHp;
      server.advance(.066);
      down.push([now+delay,JSON.parse(JSON.stringify(server.snapshot()))]);
    }
    view.advance(1/60);
    let jump=0;
    while (down[0]?.[0]<=now) {
      const {x,y}=view.hero;
      view.accept(down.shift()[1]);
      jump=Math.max(jump,Math.hypot(view.hero.x-x,view.hero.y-y));
    }
    return jump;
  };
  for (let i=0;i<150;i++) step();
  let worst=0;
  for (let i=0;i<600;i++) {
    if (i%40===0) axes=[{x:1,y:0},{x:0,y:1},{x:-1,y:0},{x:0,y:-1}][i/40%4];
    worst=Math.max(worst,step());
  }
  assert.ok(worst<9,'kéo '+worst.toFixed(1));
  // Bấm chuột để chạy cũng phải êm như bấm phím.
  axes={x:0,y:0};
  for (let i=0;i<600;i++) {
    if (i%45===0) view.goTo(...[[700,400],[250,180],[600,150],[300,480]][i/45%4]);
    worst=Math.max(worst,step());
  }
  assert.ok(worst<9,'chuột kéo '+worst.toFixed(1));
  view.cancelRun();
  axes={x:0,y:0};
  for (let i=0;i<150;i++) step();
  assert.ok(Math.hypot(view.hero.x-server.hero.x,view.hero.y-server.hero.y)<6);
  // Lệch hẳn thì đặt lại đúng chỗ.
  Object.assign(server.hero,{x:200,y:200});
  for (let i=0;i<40;i++) step();
  assert.ok(Math.hypot(view.hero.x-server.hero.x,view.hero.y-server.hero.y)<12);
});

test('Kiếm Ảnh không hồi máu; mang pháp bảo hồi máu thì nó có sẵn thêm máu, chỉ số khác giữ nguyên',t=>{
  const run=clock(t);
  const plain=createShadowTrial(hero(),{rank:3});
  assert.equal(plain.shadow.hero.hp,hero().stats.maxHp);
  const healer=hero();
  Object.assign(healer.equipment.artifacts,{levels:{'thanh-lien':5},active:'thanh-lien'});
  healer.stats=playerStats(healer);
  const duel=createShadowTrial(healer,{rank:3});
  assert.equal(duel.twin.stats.maxHp,Math.round(healer.stats.maxHp*2));
  for (const key of ['attack','defense','maxQi','maxStamina']) assert.equal(duel.twin.stats[key],healer.stats[key],key);
  assert.equal(duel.snapshot().enemies[0].maxHp,duel.twin.stats.maxHp);
  run(trialIntro+.2,dt=>duel.advance(dt));
  duel.shadow.hero.hp=60;
  let last=60;
  run(25,dt=>{
    duel.hero.hp=healer.stats.maxHp;
    duel.advance(dt);
    assert.ok(duel.shadow.hero.hp<=last,'từ '+last+' lên '+duel.shadow.hero.hp);
    last=duel.shadow.hero.hp;
    return last>0;
  });
  // Linh căn Mộc và Ngũ Hành hồi máu theo thời gian, bóng cũng không được hưởng.
  const rooted=hero();
  rooted.setSpiritRootProfile({awakened:true,rootIds:['kim','moc','thuy','hoa','tho'],primaryId:'moc',convergenceAwakened:true});
  rooted.stats=playerStats(rooted);
  const wood=createShadowTrial(rooted,{rank:3});
  assert.ok(wood.twin.stats.maxHp>rooted.stats.maxHp*1.2);
  run(trialIntro+.2,dt=>wood.advance(dt));
  wood.shadow.combat.markCombat(true);
  wood.shadow.hero.hp=100;
  let wound=100;
  run(20,dt=>{
    wood.hero.hp=rooted.stats.maxHp;
    wood.advance(dt);
    assert.ok(wood.shadow.hero.hp<=wound);
    wound=wood.shadow.hero.hp;
    return wound>0;
  });
  // Trận truyền thừa dài hơn một lượt tháp.
  assert.equal(trialTimeLimit,300_000);
});
