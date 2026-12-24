import {trialById,trialSpawns,trialGroups} from '../src/maps/trials.js';
import {huntSpecies} from '../src/maps/regional-hunts.js';
import {sharedPveMaps} from '../src/maps/shared-pve.js';
import {createTrialRoom} from '../scripts/trial-room.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {sites,paths,bridges,landscape,canWalk,spawn,cols,rows,cell,DECK} from '../src/maps/xich-diem/layout.js';

test('all palace sites connect to the entrance, except the sealed throne when closed',()=>{
  const index=(x,y)=>Math.round(y/cell)*cols+Math.round(x/cell);
  for(const open of [false,true]){
    const seen=new Set([index(...spawn)]);
    for(const id of seen){
      const x=id%cols,y=Math.floor(id/cols);
      for(const [u,v] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){
        if(u<0||v<0||u>=cols||v>=rows||seen.has(v*cols+u))continue;
        if(canWalk(u*cell,v*cell,open))seen.add(v*cols+u);
      }
    }
    for(const [name,x,y] of sites)assert.equal(seen.has(index(x,y)),open||name!=='Ma Viên Điện',name);
    for(const {x,y,rank} of trialSpawns(trialById.get('xich-diem')))assert.equal(seen.has(index(x,y)),open||rank!=='boss',[rank,x,y].join());
    for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
      if(canWalk(x*cell,y*cell,open)&&!seen.has(y*cols+x))assert.fail('Isolated walkable cell '+[x*cell,y*cell]);
    }
  }
});
test('roads and bridges remain passable after scattering props',()=>{
  for(const [x,y] of bridges)assert.equal(landscape().at(x,y),DECK);
  for(const route of paths)for(let i=1;i<route.length;i++){
    const [x,y]=route[i-1],[a,b]=route[i],n=Math.ceil(Math.hypot(a-x,b-y));
    for(let j=0;j<=n;j++){
      const u=x+(a-x)*j/n,v=y+(b-y)*j/n;
      assert.ok(canWalk(u,v),u+','+v);
    }
  }
});

test('projected basalt needles, ore and trees stay clear of all lava channels',()=>{
  const {props,dry}=landscape();
  for(const {kind,x,y,width,size} of props){
    assert.notEqual(kind,'crag');
    if(['tree','gem','needle','spire'].includes(kind)){
      assert.ok(dry(x-width/2,y-size*1.5,x+width/2,y+size*.16),kind+' '+x+','+y);
    }
  }
});

test('solid masonry reaches both corners but leaves the entrance steps free',()=>{
  for(const {kind,x,y,size} of landscape().props){
    if(!['jail','ruin','idol','forge'].includes(kind))continue;
    for(const side of [-1,1])assert.equal(canWalk(x+side*size*.39,y-8),false,kind);
    assert.ok(canWalk(x,y+16),kind);
  }
});

test('Xích Diễm · 25 bãi, hai hộ pháp và một boss dùng chung địa hình máy chủ',()=>{
  const plan=trialById.get('xich-diem'),slots=trialSpawns(plan);
  assert.deepEqual(sharedPveMaps.get(plan.id).spawn,spawn);
  assert.deepEqual(trialGroups.map(rank=>slots.filter(s=>s.rank===rank).length),[...plan.counts,1]);
  assert.equal(new Set(slots.map(s=>huntSpecies.get(s.species).skin)).size,7);
  assert.equal(new Set(slots.map(s=>[s.x,s.y].join())).size,slots.length);
  for(const {rank,x,y} of slots){
    assert.equal(canWalk(x,y,false),rank!=='boss');
    assert.ok(Math.hypot(x-spawn[0],y-spawn[1])>400);
    for(let i=0;i<8;i++)assert.ok(canWalk(x+32*Math.cos(i*Math.PI/4),y+32*Math.sin(i*Math.PI/4),true));
  }
  assert.deepEqual(slots.filter(s=>s.rank==='mini').map(s=>[s.x,s.y]),sites.slice(4,6).map(s=>s.slice(1)));
  for(let pack=0;pack<25;pack++)assert.equal(slots.filter(s=>s.pack===pack&&s.rank==='normal').length,2);
});

test('Ma Viên · báo trước đủ bốn chiêu và để lại vùng lửa gây sát thương',()=>{
  const plan=trialById.get('xich-diem'),hits=[];
  const room=createTrialRoom(plan,{mode:0,expiresAt:900000},1,(p,s,power)=>hits.push([p.accountId,power]),()=>1,()=>{});
  const player={accountId:1,health:{},stats:{defense:20}};
  const slots=trialSpawns(plan),boss=slots.pop();
  let now=1000;
  for(const slot of slots){
    player.state={x:slot.x,y:slot.y};
    const unit=[...room.nearby(slot)].find(u=>u.home.x===slot.x&&u.home.y===slot.y);
    unit.hit(player,1,now++,{reflected:1e6});
  }
  player.state={x:boss.x-100,y:boss.y};
  const moves=new Set(),party=[player];
  for(let i=0;i<700&&moves.size<4;i++){
    room.tick(.05,now+=50,party);
    const m=room.snapshot(now).mobs[0];
    if(m.attack && huntSpecies.get(m.species).attacks[m.attack.index].basic)continue;
    if(m.phase==='windup')moves.add(huntSpecies.get(m.species).attacks[m.attack.index].name);
  }
  for(let i=0;i<60;i++){
    room.tick(.05,now+=50,party);
    if(room.snapshot(now).mobs[0].phase==='recovery'&&party.length===1)party.push({...player,accountId:2});
  }
  assert.deepEqual([...moves],['Liệt Hỏa Quyền','Ma Viên Giáng','Địa Chấn','Nham Thạch Bạo']);
  assert.ok(hits.some(([id,power])=>id===1 && power===1));
  assert.ok(hits.some(([id,power])=>id===2 && power===.55),'Người tới sau vẫn bị lửa còn lại gây sát thương');
});
test('Xích Diễm · chặn lan can và góc trụ, giữ lối giữa thông cả hai đầu',()=>{
  for(const [x,y,w,h] of bridges){
    for(const side of [-1,1]){
      const v=y+side*h/2;
      for(let u=x-w/2;u<=x+w/2;u++)assert.equal(canWalk(u,v),false);
      for(const dir of [-1,1]){
        const post=x+dir*(w/2-10);
        for(let d=-8;d<=8;d++)
          assert.equal(canWalk(post+dir*d,v-side*d),false);
      }
    }
    for(let u=x-w/2-16;u<=x+w/2+16;u+=4)
      for(const v of [y-24,y,y+24])assert.ok(canWalk(u,v),u+','+v);
  }
});
