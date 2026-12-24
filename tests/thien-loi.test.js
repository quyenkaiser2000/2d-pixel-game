import {trialById,trialSpawns,trialGroups} from '../src/maps/trials.js';
import {huntSpecies} from '../src/maps/regional-hunts.js';
import {sharedPveMaps} from '../src/maps/shared-pve.js';
import {createTrialRoom} from '../scripts/trial-room.mjs';
import {shorePoint,waterAt} from '../src/maps/thien-loi/layout.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {landscape,spawn,sites,cols,cell,canWalk,LAND,POOL,VOID,DECK} from '../src/maps/thien-loi/layout.js';

test('Thiên Lôi · đi từ Thiên Môn Khẩu đến hai điện và cả 11 điểm tham quan',()=>{
  const plan=trialById.get('thien-loi');
  const index=(x,y)=>Math.round(y/cell)*cols+Math.round(x/cell);
  for(const open of [false,true]){
    const seen=new Set([index(...spawn)]);
    for(const i of seen){
      for(const j of [i-1,i+1,i-cols,i+cols]){
        if(!seen.has(j)&&canWalk(j%cols*cell,Math.floor(j/cols)*cell,open))seen.add(j);
      }
    }
    for(const {rank,x,y} of trialSpawns(plan)){
      const bank=waterAt(x,y)?shorePoint(x,y):{x,y};
      assert.equal(seen.has(index(bank.x,bank.y)),open||rank!=='boss',[rank,x,y].join());
    }
    for(const [name,x,y] of sites)assert.equal(seen.has(index(x,y)),open||name!==plan.bossArea,name);
  }
});

test('Thiên Lôi · các cầu khớp đường đi, mặt cầu và vực sâu',()=>{
  const {bridges,at}=landscape();
  assert.equal(bridges.length,16);
  for(const bridge of bridges){
    const {start,end,along,length}=bridge;
    assert.ok(end>start);
    for(let d=0;d<length;d+=2){
      const {x,y}=along(d);
      assert.ok(canWalk(x,y),[x,y].join());
      if(d>=start&&d<=end)assert.equal(at(x,y),DECK);
    }
    const {x,y,tx,ty}=along((start+end)/2);
    for(const side of [-1,1])assert.ok(!canWalk(x+ty*side*84,y-tx*side*84));
  }
});
test('Thiên Lôi · trụ và cây có chân trên đảo, hồ và vực chặn người đi bộ',()=>{
  const {props,at}=landscape();
  for(const p of props)assert.ok(![POOL,VOID,DECK].includes(at(p.x,p.y)),[p.kind,p.x,p.y].join());
  for(const [x,y] of [[7304,3032],[7384,3464],[6072,1304],[6520,1304],[20,20]])assert.ok(!canWalk(x,y));
  assert.ok(canWalk(4200,1576));
});

test('Thiên Lôi · toàn bộ chân cụm cây và tinh thạch nằm trên đất, cách lối đi và bờ hồ',()=>{
  const {props,at,bank}=landscape();
  for(const {kind,x,y,w} of props){
    if(!['maple','pine','gem','peak','dead'].includes(kind))continue;
    const label=[kind,x,y].join();
    assert.ok(bank(x,y)>=30,label);
    for(const t of [-.39,-.2,0,.2,.39])assert.equal(at(x+t*w,y),LAND,label);
  }
});

test('Thiên Lôi · 30 bãi, hai sứ giả và Lôi Long',()=>{
  const plan=trialById.get('thien-loi'),slots=trialSpawns(plan);
  assert.deepEqual(sharedPveMaps.get(plan.id).spawn,spawn);
  assert.deepEqual(trialGroups.map(rank=>slots.filter(s=>s.rank===rank).length),[...plan.counts,1]);
  assert.equal(new Set(slots.map(s=>huntSpecies.get(s.species).skin)).size,7);
  assert.equal(new Set(slots.map(s=>[s.x,s.y].join())).size,slots.length);
  for(const {x,y} of slots){
    assert.ok(Math.hypot(x-spawn[0],y-spawn[1])>400);
    if(!waterAt(x,y))for(let i=0;i<8;i++)assert.ok(canWalk(x+32*Math.cos(i*Math.PI/4),y+32*Math.sin(i*Math.PI/4),true));
  }
  for(let pack=0;pack<30;pack++)assert.equal(slots.filter(s=>s.pack===pack&&s.rank==='normal').length,2);
});
test('Lôi Long · báo trước đủ ba chiêu và để lại vùng sét gây sát thương',()=>{
  const plan=trialById.get('thien-loi'),hits=[];
  const room=createTrialRoom(plan,{mode:0,expiresAt:900000},1,(p,s,power)=>hits.push([p.accountId,power]),()=>1,()=>{});
  const player={accountId:1,health:{},stats:{defense:20}};
  const slots=trialSpawns(plan),boss=slots.pop();
  let now=1000;
  for(const slot of slots){
    player.state=shorePoint(slot.x,slot.y);
    const unit=[...room.nearby(slot)].find(u=>u.home.x===slot.x&&u.home.y===slot.y);
    unit.hit(player,1,now++,{reflected:1e6});
  }
  player.state={x:boss.x-100,y:boss.y};
  const moves=new Set(),party=[player];
  for(let i=0;i<600;i++){
    room.tick(.05,now+=50,party);
    const m=room.snapshot(now).mobs[0];
    if(hits.some(h=>h[0]===2))break;
    if(m.attack && huntSpecies.get(m.species).attacks[m.attack.index].basic)continue;
    if(m.phase==='windup')moves.add(huntSpecies.get(m.species).attacks[m.attack.index].name);
    if(m.phase==='recovery'&&m.attack.index===2&&party.length===1)
      party.push({...player,accountId:2});
  }
  assert.deepEqual([...moves],plan.moves);
  assert.deepEqual(hits.filter(h=>h[1]!==.65),[[1,1],[1,1],[1,1],[2,.55]]);
  assert.ok(hits.filter(h=>h[1]===.65).length>=4,'Có đánh thường giữa các chiêu');
  hits.length=0;
  const dragon=[...room.nearby(player.state)][0];
  assert.ok(dragon.hit(player,1,now,{reflected:plan.hp/2}));
  for(let i=0;i<65&&!hits.length;i++)room.tick(.05,now+=50,party);
  assert.ok(hits[0][1]>1);
});

test('Mây Thiên Lôi vẫn phủ mọi vùng vực, kể cả sát rìa đảo',async()=>{
  const {skyMask}=await import('../src/maps/thien-loi/storm.js');
  const {mapWidth,mapHeight}=await import('../src/maps/thien-loi/layout.js');
  const {bank}=landscape(),clip=skyMask(bank);
  const covered=new Uint8Array(cols*(mapHeight/cell));
  const g={beginPath(){},clip(){},rect(x,y,w,h){
    for(let v=y;v<y+h;v+=cell)covered.fill(1,(v/cell)*cols+x/cell,(v/cell)*cols+Math.min(cols,(x+w)/cell));
  }};
  assert.ok(clip(g,{x:0,y:0,width:mapWidth,height:mapHeight}));
  assert.ok(covered.includes(0));
  for(let y=0;y<mapHeight;y+=cell)for(let x=0;x<mapWidth;x+=cell){
    if(bank(x,y)<0)assert.equal(covered[(y/cell)*cols+x/cell],1);
  }
});
