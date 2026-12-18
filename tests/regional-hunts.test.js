import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createRegionalHunts} from '../scripts/regional-hunts.mjs';
import {nearbyItemPoints} from '../src/maps/harvest-sites.js';
import {createSharedWolf,snowCanWalk} from '../scripts/pve-wolf.mjs';
import {createPveMotion} from '../scripts/pve-motion.mjs';
import {createBossSkills} from '../scripts/pve-boss-skills.mjs';
import {chapterCamps,snowHuntSites} from '../src/maps/snow-camp-layout.js';
import {createSnowCamps} from '../src/npcs/snow-camps.js';
import {mapMarkers} from '../src/maps/minimap-markers.js';

const actor=(id,x,y,attack=14)=>({accountId:id,stats:{attack,defense:12,maxHp:240,maxQi:20,maxStamina:100},
  map:'rung-tuyet',state:{x,y,d:1},stateAt:Date.now(),trail:[],health:{hp:240,deadUntil:0,lastCombatAt:0}});
const ratCamp=chapterCamps['han-nha-thu'];
const beetleCamp=chapterCamps['tuyet-dinh-trung'];

test('Quái vùng nhận sát thương chung, chỉ kết liễu có thưởng và chờ DB trước khi hồi sinh',async ()=>{
  const recorded=[];
  let finish;
  const hunts=createRegionalHunts(new Map([['rung-tuyet',()=>true]]),{
    store:(source,event,ids)=>{recorded.push({source,event,ids});return new Promise(resolve=>{finish=resolve;});},
    notify(){},hitPlayer(){}
  });
  const [x,y]=ratCamp.spawns[0];
  const now=Date.now(), a=actor(1,x+5,y),b=actor(2,x+2,y,100);
  const hunt=hunts.nearby(a.map,a.state).find(entry=>entry.key==='han-nha-thu:1');
  const max=hunt.snapshot(now).hp;
  assert.ok(hunt.hit(a,.36,now));
  assert.ok(hunts.nearby(b.map,b.state).find(entry=>entry.key===hunt.key).snapshot(now).hp<max);
  assert.ok(hunt.hit(b,2,now+1));
  assert.equal(hunt.snapshot(now).hp,0);
  const settled=hunts.flush(now+1);
  hunts.tick([],now+20_000,.1);
  assert.equal(hunt.snapshot(now).hp,0);
  assert.equal(hunts.lure(a.map,a.state),undefined);
  assert.deepEqual(recorded.map(r=>r.ids),[[2]]);
  finish();
  await settled;
  hunts.tick([],now+20_001,.1);
  assert.equal(hunt.snapshot(now).hp,max);
});

test('Hai người cùng đánh một Tuyết Lang và chỉ người kết liễu được ghi nhận',()=>{
  const winners=[];
  const wolf=createSharedWolf({hurt(){},onCombat(){},defeated:p=>winners.push(p.accountId)},()=>true);
  const at=Date.now(), a=actor(1,855,172),b=actor(2,857,172,100);
  const left=wolf.forPlayer(a),right=wolf.forPlayer(b);
  left.target().hitDirect(.36);
  assert.ok(wolf.snapshot(at).hp>0 && wolf.snapshot(at).hp<78);
  right.target().hitDirect(5);
  assert.equal(wolf.snapshot(at).hp,0);
  assert.equal(left.target(),undefined);
  assert.deepEqual(winners,[2]);
  // Sau khi gục, tuổi trạng thái 'down' vẫn tăng để client chạy hết hoạt ảnh tan biến.
  assert.equal(wolf.snapshot(at).state,'down');
  for (let i=0;i<30;i++) wolf.tick([a,b],.066,at+i*66);
  assert.ok(wolf.snapshot(at).age>1.5);
  assert.equal(wolf.snapshot(at).hp,0);
});

test('Hồi Chân khí trong mô phỏng kỹ năng boss, đồng bộ lượng hồi và chặn tràn',()=>{
  const player=actor(1,2600,1130);
  const combat=createBossSkills(player,{world:{canWalk:()=>true},pveTargets:()=>[],strikeCast:(_cast,hit)=>hit()});
  assert.ok(combat.cast({skill:'long-hoa'},player.stateAt));
  assert.equal(combat.qi(),4);
  combat.tick(1);
  player.stateAt+=1000;
  assert.equal(combat.cast({skill:'phi-long-quyen'},player.stateAt),false);
  combat.restoreQi(player.stats.maxQi*.3);
  assert.equal(combat.qi(),10);
  assert.ok(combat.cast({skill:'phi-long-quyen'},player.stateAt));
  assert.equal(combat.qi(),3);
  combat.restoreQi(100);
  assert.equal(combat.qi(),20);
});


test('Dưỡng Tức Tán hồi thể lực dùng cho lần lướt kế tiếp trong bí cảnh',()=>{
  const t=Date.now(), player=actor(1,200,200);
  player.health.pveStamina=0;
  const motion=createPveMotion(player,{canWalk:()=>true,origin:player.state,now:t});
  assert.equal(motion.action('dash',1,t),false);
  motion.recoverStamina(35);
  assert.equal(motion.stamina(),35);
  assert.equal(motion.action('dash',1,t),true);
  assert.ok(motion.stamina()<35);
});

test('Quái vùng không đánh người đứng ở điểm chuyển bản đồ Rừng Tuyết',()=>{
  const hits=[];
  const hunts=createRegionalHunts(new Map([['rung-tuyet',()=>true]]),{notify(){},hitPlayer:player=>hits.push(player.accountId)});
  const [x,y]=ratCamp.spawns[0];
  const landing=actor(1,445,316), outside=actor(2,x+15,y);
  let now=Date.now();
  for (let i=0;i<120;i++) { hunts.tick([landing],now,.066); now+=66; }
  assert.deepEqual(hits,[]);
  for (let i=0;i<120;i++) { hunts.tick([outside],now,.066); now+=66; }
  assert.ok(hits.includes(2));
});

test('Điểm tương tác gần nhất lên trước và các điểm chồng lấn vẫn chọn được',()=>{
  const port=nearbyItemPoints('vong-trieu',{x:755,y:291}).map(({id})=>id);
  assert.equal(port[0],'di-vat-vong-trieu');
  assert.ok(port.includes('tide-exchange'));
  assert.equal(nearbyItemPoints('tong-mon',{x:904,y:1571})[0].id,'truc-bi');
});

test('Thủ lĩnh trả thưởng theo đóng góp và không cộng sát thương vượt máu còn lại',async ()=>{
  let recipients;
  const hunts=createRegionalHunts(new Map([['lien-vu',()=>true]]),{
    async store(_source,_event,ids){recipients=ids;},notify(){},hitPlayer(){}
  });
  const time=Date.now();
  const a=actor(1,1048,1411,120), b=actor(2,1048,1412,2000);
  const leader=hunts.nearby('lien-vu',a.state).find(({key})=>key.startsWith('lien-dam-yeu-ngu:'));
  assert.ok(leader.hit(a,1,time));
  assert.ok(leader.hit(b,1,time+1));
  await hunts.flush(time+2);
  assert.deepEqual(recipients,[1,2]);
});

test('Bầy Hàn Nha Thử giới hạn hai con ra đòn cùng lúc',()=>{
  const hunts=createRegionalHunts(new Map([['rung-tuyet',()=>true]]),{notify(){},hitPlayer(){}});
  const a=actor(1,ratCamp.x,ratCamp.y);
  const time=Date.now();
  let peak=0;
  for (let step=0;step<70;step++) {
    const now=time+step*66;
    hunts.tick([a],now,.066);
    const attacking=hunts.snapshots(a.map,a.state,now)
      .filter(mob=>mob.species==='han-nha-thu' && mob.phase==='windup').length;
    peak=Math.max(peak,attacking);
  }
  assert.equal(peak,2);
});

test('Ba bãi xa Rừng Tuyết giữ nguyên mã, vị trí, địa bàn và nguồn thưởng giữa hai chế độ',()=>{
  const map='rung-tuyet', now=Date.now(), canWalk=snowCanWalk;
  const hero={hp:100}, world={canWalk,chapterCamps,spawn:[445,316],wolfArena:{home:{x:885,y:172}}};
  const markers=mapMarkers(map,world);
  const local=createSnowCamps(world,hero);
  const defeated=[];
  const online=createRegionalHunts(new Map([[map,canWalk]]),{
    notify:(species,key)=>defeated.push([species.id,key]),hitPlayer(){}
  });
  assert.equal(snowHuntSites.length,3);
  for (const {id,name,x,y,spawns} of snowHuntSites) {
    const marker=markers.find(pin=>pin.kind==='hunt' && pin.siteName===name);
    assert.deepEqual(marker?.target,{x,y});
    const pack=online.nearby(map,{x,y}).filter(mob=>mob.key.startsWith(id+':'));
    assert.equal(pack.length,3);
    Object.assign(hero,{x,y});
    local.update(1);
    for (const [slot,[a,b]] of spawns.entries()) {
      const key=id+':'+(4+slot);
      const mob=local.mobs.find(m=>m.id===key), hunt=pack.find(h=>h.key===key);
      assert.equal(marker.name,mob.name);
      assert.deepEqual(mob.home,{x:a,y:b});
      assert.deepEqual(hunt.home,mob.home);
      assert.equal(mob.state,'chase');
      assert.ok(hunt.hit(actor(1,x,y,200),1,now));
      assert.deepEqual(defeated.at(-1),[id,key]);
    }
    online.tick([],now+18001,.1);
    assert.ok(pack.every(entry=>entry.snapshot(now+18001).hp>0));
  }
});

test('Hai bầy Tuyết Đinh Trùng có thể tung chiêu độc lập khi cùng có người săn',()=>{
  const map='rung-tuyet', now=Date.now();
  const hunts=createRegionalHunts(new Map([[map,()=>true]]),{notify(){},hitPlayer(){}});
  const players=beetleCamp.sites.map((site,index)=>actor(index+1,...site.spawns[0]));
  assert.equal(players.length,2);
  hunts.tick(players,now,.05);
  for (const player of players) {
    assert.equal(hunts.snapshots(map,player.state,now)
      .filter(mob=>mob.species==='tuyet-dinh-trung' && mob.phase==='windup').length,1);
  }
});

test('Tọa độ bị chặn không làm đổi số thứ tự hạ quái chương một',()=>{
  const [blockedX,blockedY]=beetleCamp.spawns[0];
  const map='rung-tuyet', canWalk=(x,y)=>x!==blockedX || y!==blockedY;
  const local=createSnowCamps({chapterCamps,canWalk},{hp:100});
  const online=createRegionalHunts(new Map([[map,canWalk]]),{notify(){},hitPlayer(){}});
  for (const site of beetleCamp.sites) {
    const keys=online.nearby(map,site).map(m=>m.key).filter(id=>id.startsWith('tuyet-dinh-trung:'));
    assert.deepEqual(keys,local.mobs.filter(m=>m.camp===site).map(m=>m.id));
    assert.equal(keys[0],site===beetleCamp.sites[0]?'tuyet-dinh-trung:2':'tuyet-dinh-trung:4');
  }
});

test('Ba loài mới của Rừng Tuyết mở rộng xuất hiện ở bãi riêng trên máy chủ lẫn bản chơi một mình', async ()=>{
  const {snowWildSites,snowQuestCamps}=await import('../src/maps/snow-camp-layout.js');
  const map='rung-tuyet', now=Date.now(), canWalk=snowCanWalk;
  const defeated=[];
  const online=createRegionalHunts(new Map([[map,canWalk]]),{notify:(species,key)=>defeated.push(key),hitPlayer(){}});
  const local=createSnowCamps({canWalk,chapterCamps:snowQuestCamps},{hp:100,x:0,y:0});
  const markers=mapMarkers(map,{canWalk,chapterCamps,spawn:[445,316],wolfArena:{home:{x:885,y:172}}});
  for (const {id,name,x,y,spawns} of snowWildSites) {
    const pack=online.nearby(map,{x,y}).filter(mob=>mob.key.startsWith(id+':'));
    assert.equal(pack.length,spawns.length,id);
    assert.deepEqual(local.mobs.filter(mob=>mob.campId===id).map(mob=>mob.id),pack.map(mob=>mob.key));
    assert.ok(markers.some(pin=>pin.kind==='hunt' && pin.siteName===name),name);
    for (const hunt of pack) assert.ok(hunt.hit(actor(1,x,y,2000),1,now));
  }
  assert.deepEqual(defeated,['bach-vi-thu:1','bach-vi-thu:2','bach-vi-thu:3','bang-tam:1','bang-tam:2','bang-tam:3','han-son-tru:1']);
});

test('Thưởng của nhiều con quái ghi song song, con nào ghi xong thì con đó hồi sinh',async ()=>{
  const {snowWildSites}=await import('../src/maps/snow-camp-layout.js');
  const map='rung-tuyet', now=Date.now(), started=[], finish=new Map();
  const hunts=createRegionalHunts(new Map([[map,snowCanWalk]]),{
    store:(_source,event,ids)=>{started.push(ids);return new Promise(resolve=>finish.set(started.length,resolve));},
    notify(){},hitPlayer(){}
  });
  const killed=[];
  for (const {id,x,y} of snowWildSites) for (const hunt of hunts.nearby(map,{x,y}).filter(mob=>mob.key.startsWith(id+':'))) {
    assert.ok(hunt.hit(actor(1,x,y,2000),1,now));
    killed.push(hunt);
  }
  assert.ok(killed.length>4);
  const settled=hunts.flush(now+1);
  assert.equal(started.length,4);
  hunts.flush(now+2);
  assert.equal(started.length,4);
  finish.get(1)();
  await new Promise(resolve=>setImmediate(resolve));
  hunts.flush(now+3);
  assert.equal(started.length,5);
  hunts.tick([],now+60_000,.1);
  assert.equal(killed.filter(hunt=>hunt.snapshot(now+60_000).hp>0).length,1);
  const closing=hunts.flush(Infinity);
  for (let i=0;i<20 && finish.size<killed.length;i++) {
    for (const resolve of finish.values()) resolve();
    await new Promise(resolve=>setImmediate(resolve));
  }
  for (const resolve of finish.values()) resolve();
  await closing;
  await settled;
  assert.equal(started.length,killed.length);
  hunts.tick([],now+120_000,.1);
  assert.ok(killed.every(hunt=>hunt.snapshot(now+120_000).hp>0));
});
