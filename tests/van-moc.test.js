import {spring,bank,centre,lip} from '../src/maps/van-moc/spring.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as forest from '../src/maps/van-moc/layout.js';
import {findWalkingRoute} from '../src/engine/walking-route.js';
import {trialSpawns,trialById} from '../src/maps/trials.js';
import {sharedPveMaps} from '../src/maps/shared-pve.js';

test('Vạn Mộc · đường đi đến từng bãi và hai lối vào Cổ Thụ',async()=>{
  const mobs=trialSpawns(trialById.get('van-moc')),boss=mobs.pop();
  const {spawn,canWalk,mapWidth,mapHeight}=forest;
  const start={x:spawn[0],y:spawn[1]};
  assert.deepEqual(sharedPveMaps.get('van-moc').spawn,spawn);
  assert.equal(mobs.length,47);
  const approaches=mobs.map(({x,y})=>forest.shorePoint(x,y));
  for(const {x,y} of approaches)assert.ok(canWalk(x,y),[x,y].join());
  const seen=new Set(),todo=[spawn];
  for(let i=0;i<todo.length;i++){
    const [x,y]=todo[i];
    for(const [u,v] of [[x-8,y],[x+8,y],[x,y-8],[x,y+8]]){
      const key=u+mapWidth*v;
      if(!seen.has(key)&&canWalk(u,v)){seen.add(key);todo.push([u,v]);}
    }
  }
  for(const {x,y} of approaches)assert.ok(seen.has((x-x%8)+mapWidth*(y-y%8)),[x,y].join());
  assert.ok(!canWalk(boss.x,boss.y));
  for(const [x,y,w] of forest.gates){
    const outside={x:x+(w?0:45),y:y+(w?45:0)};
    assert.ok(!canWalk(x-(w?0:4),y-(w?4:0)));
    assert.ok(await findWalkingRoute({canWalk,mapWidth,mapHeight},start,outside));
    assert.ok(await findWalkingRoute(sharedPveMaps.get('van-moc'),outside,boss));
  }
  for(const [x,y] of forest.bridges){
    assert.ok(canWalk(x,y));assert.ok(!canWalk(x,y+105));
  }
  assert.ok(!canWalk(1550,2600));
  for(const {x,y} of forest.markers)assert.ok(canWalk(x,y,true));
});

test('Vạn Mộc · chân cây, biển và đèn nằm trên đất, lối lên cầu thông thoáng',()=>{
  const {props,at}=forest.landscape();
  for(const {kind,x,y} of props){
    const terrain=at(x,y);
    assert.notEqual(terrain,forest.WATER,kind+' '+x+','+y);
    assert.notEqual(terrain,forest.DECK);
    if(kind==='bamboo')assert.notEqual(terrain,forest.PATH);
  }
  for(const [x,y,w] of forest.bridges){
    for(let i=-w/2-36;i<=w/2+36;i+=4)assert.ok(forest.canWalk(x+i,y),[x+i,y].join());
  }
});

test('Vạn Mộc · suối đi dưới cầu rồi đổ qua vách xuống hồ',()=>{
  const {at}=forest.landscape();
  for(const [x,y] of spring){
    assert.ok([forest.WATER,forest.DECK].includes(at(x,y)),[x,y].join());
  }
  assert.equal(at(centre,lip),forest.WATER);
  assert.equal(at(centre,lip+60),forest.FOREST);
  assert.equal(at(centre,bank(centre)+18),forest.WATER);
});

test('Vạn Mộc · bãi nằm ngoài đường, Linh Oa và Đằng Ngư ở ven nước',()=>{
  const {at}=forest.landscape();
  const mobs=forest.encounters();
  assert.equal(new Set(mobs.map(m=>m.pack)).size,26);
  assert.ok(forest.den[0]>forest.mapWidth-600);
  for(const {type,rank,x,y,pack} of mobs){
    const location='bãi '+(pack+1)+' tại '+x+','+y;
    if(forest.waterAt(x,y)){
      assert.ok(rank==='normal'&&type!==0);
      assert.ok(forest.shorePoint(x,y));
      continue;
    }
    assert.notEqual(type,2);
    assert.equal(at(x,y),forest.GRASS,location);
    let shore=false;
    for(let i=-200;i<=200;i+=8)for(let j=-200;j<=200;j+=8){
      const terrain=at(x+i,y+j),distance=Math.hypot(i,j);
      if(distance<70)assert.notEqual(terrain,forest.PATH,location);
      if(distance<18)assert.ok(forest.canWalk(x+i,y+j,true),location);
      if(distance<=200&&terrain===forest.WATER)shore=true;
    }
    if(rank==='normal'&&type!==0)assert.ok(shore,location);
  }
});

test('Vạn Mộc · đá rêu chỉ ghép vào vách Hang Nhện',()=>{
  const [x,y]=forest.den;
  const rocks=forest.landscape().props.filter(p=>p.kind==='rock');
  assert.ok(rocks.length>0);
  for(const p of rocks)assert.ok(Math.hypot(p.x-x,p.y-y)<510,[p.x,p.y].join());
});

test('Vạn Mộc · độ nổi và đất mòn liền mạch giữa các ô nền',async()=>{
  const {floorProfile}=await import('../src/maps/van-moc/forest-floor.js');
  const {at}=forest.landscape();
  for(const [x,y] of [[1280,3520],[2240,2880],[3520,640],[5760,2560]]){
    const tile=floorProfile(x,y,320,at),overlap=floorProfile(x+160,y+160,320,at);
    const levels=new Set();
    for(let u=0;u<160;u+=8)for(let v=0;v<160;v+=8){
      const sample=tile(160+u,160+v);
      assert.deepEqual(sample,overlap(u,v));
      levels.add(sample.value);
    }
    assert.ok(levels.size>5);
  }
});
