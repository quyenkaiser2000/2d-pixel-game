import {spring,bank,centre,lip} from '../src/maps/van-moc/spring.js';
import {bankProfile} from '../src/maps/van-moc/banks.js';
import {prepareScenery} from '../src/maps/van-moc/trees.js';
import {bambooWind,bambooLeafOrigin,drawBamboo} from '../src/maps/van-moc/bamboo.js';
import {drawBambooAir} from '../src/maps/van-moc/bamboo-air.js';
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

test('Vạn Mộc · rễ cổ thụ nằm trong bờ rừng, đi vòng được dưới tán ở cả hai phía',()=>{
  const props=forest.landscape().props.filter(p=>p.kind==='grove');
  assert.equal(props.length,1);
  const [tree]=prepareScenery(props,{mocTam:{width:1536,height:1024}});
  const {x,y,w,h,anchor,size}=tree;
  assert.ok(size>=w/2);
  assert.ok(y+anchor<forest.bossSeat[1]-140);
  // Project the outer root tips and the rear path from the sprite's coordinates.
  for(const [col,row] of [[85,967],[188,982],[400,991],[768,977],[1152,999],[1450,946]]){
    const u=x+w*(col/1536-.5),v=y+anchor-h*(1-row/1024);
    assert.ok(!forest.canWalk(u,v,true),[u,v].join());
    assert.ok(forest.canWalk(u,y+56,true));
    assert.ok(forest.canWalk(u,y-h*.4,true));
  }
  for(const side of [-1,1]){
    for(let v=y-152;v<=y+32;v+=4)assert.ok(forest.canWalk(x+side*(w/2+20),v,true));
  }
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

test('Vạn Mộc · bờ nước nối liền qua biên ô và không tạo bờ giả dưới cầu',()=>{
  const {at}=forest.landscape();
  for(const [x,y,w] of forest.bridges){
    const u=8*Math.round((x+w/2-180)/8),v=8*Math.round((y-160)/8);
    const left=bankProfile(u,v,320,at),right=bankProfile(u+160,v,320,at);
    for(let j=-16;j<320;j+=6)for(let i=160;i<320;i+=6)
      assert.equal(left(i,j),right(i-160,j));
    const below=bankProfile(x-160,y-160,320,at);
    assert.ok(below(160,160)>0);
  }
  const bank=bankProfile(0,0,320,(x,y)=>x<=16?forest.GRASS:y===96?forest.DECK:forest.WATER);
  assert.equal(bank(16,96),0);
  assert.equal(bank(20,96),.5);
  assert.equal(bank(32,96),bank(32,88));
  assert.ok(bank(48,96)>bank(32,96));
});

test('Vạn Mộc · tấm biển chỉ đường hiện trước trúc, giữ nguyên vị trí gốc',()=>{
  const {props}=forest.landscape();
  const group=props.filter(p=>Math.abs(p.x-1370)<80&&Math.abs(p.y-3840)<26);
  const scenery=prepareScenery(group,{});
  assert.ok(scenery.filter(p=>p.kind==='bamboo').length>=2);
  assert.equal(scenery.at(-1).kind,'sign');
  for(const p of scenery)assert.ok(group.some(q=>q.kind===p.kind&&q.x===p.x&&q.y===p.y));
});

test('Vạn Mộc · trúc dùng chung mẫu, điểm thả lá đi theo ngọn và gió lan qua rừng',()=>{
  const plants=forest.landscape().props.filter(p=>p.kind==='bamboo');
  const trees=prepareScenery(plants,{});
  const designs=new Set(trees.map(p=>p.bamboo));
  assert.ok(designs.size>1&&designs.size<plants.length/10);
  assert.equal(trees.length,plants.length);
  const checked=new Set();
  for(const p of trees){
    assert.ok(p.bamboo&&!p.image);
    assert.ok(!forest.canWalk(p.x,p.y,true));
    if(checked.has(p.bamboo))continue;
    checked.add(p.bamboo);
    let [x,y]=bambooLeafOrigin(p,0),min=x,max=x;
    for(let i=1;i<=600;i++){
      const [u,v]=bambooLeafOrigin(p,i/60);
      assert.ok(v<0&&v>-p.h&&Math.abs(u)<p.w/2);
      assert.ok(Math.hypot(u-x,v-y)<p.size*.005);
      min=Math.min(min,u);max=Math.max(max,u);
      x=u;y=v;
    }
    assert.ok(max-min>p.size*.01);
  }
  const gust=x=>bambooWind(x,3840,4);
  assert.ok(Math.abs(gust(1250)-gust(1251))<.02);
  assert.ok(Math.abs(gust(1250)-gust(1650))>.05);
});

test('Vạn Mộc · gốc trúc đứng yên, tán chuyển động liên tục và dừng khi tắt gió',()=>{
  const noop=()=>{};
  let turns=[];
  const ctx={save:noop,restore:noop,translate:noop,scale:noop,rotate:a=>turns.push(a)};
  const p={x:100,y:100,phase:1,sx:1,sy:1,bamboo:{
    bases:()=>assert.deepEqual(turns,[]),bed:noop,
    stems:[{x:1,y:1,pivot:3,rise:-25,flex:1,phase:0,paint:noop,
      tips:[{x:14,y:-130,angle:.4,side:-1,paint:noop}]}]
  }};
  function pose(t,moving){
    turns=[];
    drawBamboo(ctx,p,{x:100,y:110},t,moving);
    return turns;
  }
  assert.deepEqual(pose(3,false),[0,.4]);
  assert.deepEqual(pose(15,false),[0,.4]);
  const poses=Array.from({length:60},(_,i)=>pose(i/60,true));
  for(const k of [0,1])assert.equal(new Set(poses.map(a=>a[k])).size,60);
  const options={foliage:true,particles:100};
  const visible=[{...p,size:180}];
  drawBambooAir(null,visible,1,options,true);
  drawBambooAir(null,visible,1,{...options,foliage:false},false);
  drawBambooAir(null,visible,1,{...options,particles:0},false);
});
