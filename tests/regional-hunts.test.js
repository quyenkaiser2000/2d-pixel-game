import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createRegionalHunts} from '../scripts/regional-hunts.mjs';
import {nearbyItemPoints} from '../src/maps/harvest-sites.js';
import {createSharedWolf} from '../scripts/pve-wolf.mjs';
import {createPveMotion} from '../scripts/pve-motion.mjs';
import {createBossSkills} from '../scripts/pve-boss-skills.mjs';

const actor=(id,x,y,attack=14)=>({accountId:id,stats:{attack,defense:12,maxHp:240,maxQi:20,maxStamina:100},
  map:'rung-tuyet',state:{x,y,d:1},stateAt:Date.now(),trail:[],health:{hp:240,deadUntil:0,lastCombatAt:0}});

test('Quái vùng nhận sát thương chung, chỉ kết liễu có thưởng và chờ DB trước khi hồi sinh',async ()=>{
  const recorded=[];
  let finish;
  const hunts=createRegionalHunts(new Map([['rung-tuyet',()=>true]]),{
    store:(source,event,ids)=>{recorded.push({source,event,ids});return new Promise(resolve=>{finish=resolve;});},
    notify(){},hitPlayer(){}
  });
  const now=Date.now(), a=actor(1,324,280),b=actor(2,321,280,100);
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
  const landing=actor(1,445,316), outside=actor(2,334,280);   // cạnh Hàn Nha Thử, cách điểm chuyển 116 px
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
  const a=actor(1,351,278);
  const time=Date.now();
  for (let step=0;step<70;step++) {
    const now=time+step*66;
    hunts.tick([a],now,.066);
    assert.ok(hunts.snapshots(a.map,a.state,now)
      .filter(mob=>mob.species==='han-nha-thu' && mob.phase==='windup').length<=2);
  }
});
