import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {createRegionalHunts} from '../scripts/regional-hunts.mjs';
import {createTrialRoom} from '../scripts/trial-room.mjs';
import {trialById,trialSpawns} from '../src/maps/trials.js';
import {huntCamps,huntSpecies} from '../src/maps/regional-hunts.js';
import {lootSources,foundationDrops} from '../src/characters/loot-catalog.js';
import {canWalk,encounters,landscape,markers,spawn,sealY,altar,camps} from '../src/maps/kiem-trung/layout.js';
import {frames} from '../src/maps/kiem-trung/atlas.js';
import {canWalk as desertWalk} from '../src/maps/sa-mac/layout.js';
import {describeItem} from '../src/ui/item-detail.js';

// Loang từ cổng vào, bước 8 px, trả về hàm hỏi "tới được không".
function reachable(open) {
  const seen=new Set(), queue=[spawn], key=(x,y)=>x*10000+y;
  seen.add(key(...spawn));
  for (let i=0;i<queue.length;i++) for (const [dx,dy] of [[8,0],[-8,0],[0,8],[0,-8]]) {
    const x=queue[i][0]+dx, y=queue[i][1]+dy;
    if (seen.has(key(x,y)) || !canWalk(x,y,open)) continue;
    seen.add(key(x,y)); queue.push([x,y]);
  }
  return (x,y)=>[-8,0,8].some(a=>[-8,0,8].some(b=>seen.has(key(Math.round((x-spawn[0])/8)*8+spawn[0]+a,Math.round((y-spawn[1])/8)*8+spawn[1]+b))));
}

test('Kiếm Trủng: đi được tới mọi khu và mọi quái, Vạn Kiếm Đài chỉ mở khi phá kết giới',()=>{
  const closed=reachable(false), open=reachable(true);
  for (const {name,x,y} of markers.slice(0,-1)) assert.ok(closed(x,y),name);
  assert.ok(!closed(altar.x,altar.y+200) && !closed(altar.x,sealY-60));
  assert.ok(open(altar.x,altar.y+200));
  for (const {rank,x,y} of encounters()) {
    assert.ok(canWalk(x,y,true),rank);
    assert.ok(rank==='boss'?open(x,y):closed(x,y),`${rank} ${x} ${y}`);
  }
  // Vừa vào không bị quái vây: trại gần nhất còn ngoài tầm nhìn thấy.
  assert.ok(camps.every(([,x,y])=>Math.hypot(x-spawn[0],y-spawn[1])>400));
  for (const {kind} of landscape().props) assert.ok(frames[kind],kind);
  for (const art of ['co-vat','yeu-thu']) assert.ok(existsSync(new URL(`../assets/maps/kiem-trung/${art}.webp`,import.meta.url)));
});

test('Kiếm Trủng: máy chủ mở phòng đủ quái, hạ hết quái và hộ pháp mới tới boss',()=>{
  const plan=trialById.get('kiem-trung'), spawns=trialSpawns(plan);
  assert.equal(plan.level,11);
  assert.deepEqual(['normal','elite','mini','boss'].map(rank=>spawns.filter(s=>s.rank===rank).length),[...plan.counts,1]);
  const room=createTrialRoom(plan,{preview:true,mode:0,expiresAt:9e9},1,()=>true,()=>1,()=>{}), home=spawns.at(-1);
  const [boss]=room.nearby(home), mob=boss.snapshot(1000);
  assert.equal(mob.species,'kiem-trung-boss-0');
  assert.equal(huntSpecies.get(mob.species).name,'Vạn Kiếm Khôi');
  assert.equal(boss.pull,undefined,'boss không bị chiêu nào kéo');
});

const lord=huntCamps.get('sa-mac').find(camp=>camp.id==='hau-tho-thach-quan');
const [home]=lord.points;
const hero=(id,x,y,realmId='truc-co')=>({accountId:id,realmId,map:'sa-mac',health:{hp:9000,deadUntil:0},state:{x,y,d:1},trail:[],
  stats:{attack:1,defense:20,maxHp:9000}});
function field({store=async()=>[],hitPlayer=()=>true}={}) {
  const hunts=createRegionalHunts(new Map([['sa-mac',desertWalk]]),{store,notify(){},hitPlayer});
  const find=()=>hunts.nearby('sa-mac',{x:home[0],y:home[1]}).find(hunt=>hunt.key.startsWith(lord.id));
  return {hunts,find};
}

test('Hậu Thổ Thạch Quân: đứng nơi rộng, không đánh khách qua đường, bị đánh mới đuổi',()=>{
  const {hunts,find}=field(), boss=find();
  for (let a=0;a<12;a++) assert.ok(desertWalk(home[0]+130*Math.cos(a*Math.PI/6),home[1]+110*Math.sin(a*Math.PI/6)),'góc '+a);
  for (const camp of huntCamps.get('sa-mac')) if (camp!==lord) for (const [x,y] of camp.points) assert.ok(Math.hypot(x-home[0],y-home[1])>300,camp.name);
  let now=1000;
  const run=(player,ms)=>{ const phases=new Set(); for (const end=now+ms;now<end;now+=100) { hunts.tick([player],now,.1); phases.add(boss.snapshot(now).phase); } return phases; };
  const passer=hero(1,home[0]+230,home[1]);
  assert.deepEqual([...run(passer,6000)],['idle']);
  assert.ok(hunts.snapshots('sa-mac',{x:home[0]+700,y:home[1]},now).some(mob=>mob.species===lord.id),'nhìn thấy từ xa');
  assert.ok(boss.hit(passer,1,now,{reflected:100}));
  assert.ok(run(passer,6000).has('windup'));
  // Chạy xa thì nó bỏ cuộc và hồi đầy máu.
  run(hero(1,home[0],home[1]+900),16000);
  assert.equal(boss.snapshot(now).hp,lord.hp);
});

test('Hậu Thổ Thạch Quân: ai góp từ 10% máu đều có thưởng, mười phút sau mới sống lại',async ()=>{
  const saved=[];
  const {hunts,find}=field({store:async(source,event,ids)=>{ saved.push({source,ids}); return []; }}), boss=find();
  const [a,b,c]=[hero(1,home[0]+60,home[1]),hero(2,home[0],home[1]+60),hero(3,home[0]-60,home[1])];
  assert.ok(boss.hit(a,1,1000,{reflected:lord.hp*.5}));
  assert.ok(boss.hit(b,1,1100,{reflected:lord.hp*.05}));
  assert.ok(boss.hit(c,1,1200,{reflected:lord.hp}));
  await hunts.flush(1300);
  assert.equal(saved[0].source,lord.id);
  assert.deepEqual(saved[0].ids.sort(),[1,3]);
  hunts.tick([],1200+lord.respawn-1000,.1);
  assert.equal(boss.snapshot(1300).hp,0);
  hunts.tick([],1200+lord.respawn,.1);
  assert.equal(boss.snapshot(1300).hp,lord.hp);
});

// Hậu Thổ Thạch Quân là boss ngoài đồng, không chia độ khó nên chỉ có một mức tỷ lệ.
test('Mỗi loại Tinh có đúng một nguồn, tỷ lệ và số lượng tăng theo độ khó, được ghi trong mô tả',()=>{
  const from={kim:'kiem-trung',moc:'van-moc',thuy:'ice-boss',hoa:'xich-diem',tho:'hau-tho-thach-quan'};
  for (const [element,source] of Object.entries(from)) {
    const id='alchemy:tinh-'+element;
    assert.deepEqual(Object.entries(lootSources).filter(([,s])=>s.foundation?.gift.id===id).map(([key])=>key),[source]);
    const {odds,counts}=lootSources[source].foundation;
    assert.deepEqual([odds,counts],element==='tho'?[[50],[3]]:[[50,65,80],[3,4,5]]);
    assert.ok(describeItem(id,{equipment:{inventory:[],materials:{},enhancements:{},equipped:{}},cultivation:{initiation:{}}}).sources.some(line=>line.includes((element==='tho'?'50%':'50/65/80%')+' · ×3'+(element==='tho'?'':'/4/5')+' khi đã Trúc Cơ')),id);
  }
  assert.deepEqual(lootSources['thien-loi'].foundation.counts,[4,6,9]);
  // Quặng Huyền cấp cũng tăng theo độ khó và không nằm trong phần ai cũng nhận.
  for (const [source,id] of [['thien-loi','loi-van-thiet'],['kiem-trung','tang-kiem-thiet']]) {
    const {odds,counts}=foundationDrops(lootSources[source]).find(({gift})=>gift.id===id);
    assert.deepEqual([odds,counts],[[50,65,80],[4,6,9]]);
    assert.ok(!lootSources[source].guaranteed.some(gift=>gift.id===id));
  }
});
