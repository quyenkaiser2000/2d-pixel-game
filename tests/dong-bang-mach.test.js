import assert from 'node:assert/strict';
import test from 'node:test';
import {findWalkingRoute} from '../src/engine/walking-route.js';
import {maps} from '../src/maps/index.js';
import {safeMaps} from '../src/net/pvp-rules.js';
import {createExploration} from '../src/maps/dong-bang-mach/fog.js';
import {iceMarkers} from '../src/maps/dong-bang-mach/ice-overview.js';
import {beds, bridgeInfo, canCrossIce, canWalk, elevation, floorAt, gardenBridges, gardenStream, gardenStreamAt,
  groundPointAt, iceGates, iceStageAt, iceVeinMapId, mapWidth, mapHeight, obstacles, pillars, project, road, rooms, spawn, temple} from '../src/maps/dong-bang-mach/layout.js';

test('Băng Mạch đi từ nam lên bắc, cao dần từ Cửa Động tới Hồ Lõi',()=>{
  const {entrance,garden,mine,bats,camp,bridge,lake,vault}=rooms;
  const route=[entrance,garden,mine,bats,camp,bridge,lake];
  assert.ok(spawn[1]>.8*mapHeight && lake.y<.2*mapHeight);
  assert.ok(garden.y<temple.y && temple.y<spawn[1]);
  assert.ok(canCrossIce(temple.x,temple.y,{}));
  assert.equal(elevation(...spawn),0);
  assert.equal(elevation(lake.x,lake.y),360);
  assert.ok(vault.y<lake.y);
  const markers=iceMarkers({crystal:true,bats:3,camp:true});
  assert.deepEqual(markers.map(marker=>marker.name),route.map(room=>room.name));
  for(const [index,{x,y}] of route.entries()){
    assert.deepEqual(markers[index].target,{x,y});
    assert.ok(canWalk(x,y));
    assert.equal(iceStageAt(x,y),index+1);
    const [px,py]=project(x,y);
    assert.equal(px,x);
    assert.equal(py,y-elevation(x,y));
    if(!index)continue;
    const prev=route[index-1];
    assert.ok(prev.y>y && project(prev.x,prev.y)[1]>py);
    assert.ok(elevation(prev.x,prev.y)<=elevation(x,y));
  }
});

test('Bảy chặng liên thông khi mở ấn, lối chính đủ rộng và không thể cắt ngang vực',async()=>{
  assert.equal(maps.get(iceVeinMapId)?.name,'Động Băng Mạch');
  assert.ok(safeMaps.has(iceVeinMapId));
  const open={crystal:true,bats:3};
  const stages=new Set();
  for(let j=1;j<road.length;j++){
    const [a,b]=road[j-1], [c,d]=road[j];
    const n=Math.ceil(Math.hypot(c-a,d-b)/4);
    for(let k=0;k<n;k++){
      const x=a+(c-a)*k/n,y=b+(d-b)*k/n;
      assert.ok(canCrossIce(x,y,open),'Đường chính bị chặn tại '+x+','+y);
      stages.add(iceStageAt(x,y));
    }
  }
  assert.deepEqual([...stages],[1,2,3,4,5,6,7]);
  const {mine,bats}=iceGates;
  for(let i=-330;i<=330;i+=3){
    assert.ok(!canCrossIce(mine.x+i,mine.y,{}));
    const sx=bats.x-bats.dx*Math.max(-1,Math.min(1,i/bats.dy));
    assert.ok(!canCrossIce(sx,bats.y+i,{crystal:true,bats:2}));
  }
  assert.ok(!canWalk(2550,5424));
  let start={x:spawn[0],y:spawn[1]};
  for(const dest of [rooms.garden,rooms.mine,rooms.bats,rooms.camp,rooms.lake,rooms.vault]){
    const n=iceStageAt(dest.x,dest.y);
    const progress={crystal:n>=4,bats:n>=5?3:0};
    const route=await findWalkingRoute({mapWidth,mapHeight,canWalk:(x,y)=>canCrossIce(x,y,progress)},start,dest);
    assert.ok(route?.length,`Không tìm được đường tới ${dest.name}`);
    assert.equal(route.at(-1).x,dest.x);
    assert.equal(route.at(-1).y,dest.y);
    start=dest;
  }
});

test('Hai đầu cầu, thanh chắn và phép chiếu trên dốc dùng chung mặt đất',()=>{
  const {ax,ay,bx,by}=bridgeInfo;
  assert.ok(ay>by && elevation(ax,ay)<elevation(bx,by));
  const length=Math.hypot(bx-ax,by-ay);
  const u=(bx-ax)/length,v=(by-ay)/length;
  for(let i=0;i<=64;i++){
    const x=ax+(bx-ax)*i/64,y=ay+(by-ay)*i/64;
    for(const s of [-1,1]){
      assert.ok(canWalk(x+s*110*v,y-s*110*u));
      assert.ok(!canWalk(x+s*138*v,y-s*138*u));
    }
  }
  for(let y=0;y<mapHeight;y+=19){
    const [x,py]=project(2155,y);
    assert.ok(Math.abs(groundPointAt(x,py).y-y)<.02);
    assert.ok(elevation(x,y)>=elevation(x,y+1));
  }
  assert.equal(elevation(0,0),360);
  assert.equal(elevation(0,mapHeight),0);
});

test('Bốn trụ chặn tại chân đế và còn khoảng đi vòng',()=>{
  assert.equal(pillars.length,4);
  for(const {x,y} of pillars) {
    assert.equal(canWalk(x,y),false);
    assert.equal(canWalk(x-40,y),true);
    assert.equal(canWalk(x+40,y),true);
    assert.equal(canWalk(x,y+26),true);
  }
});

test('Chân đá, tinh thể và cảnh trí đều nằm trên nền hang',()=>{
  for(const {x,y,rx,ry,sprite} of obstacles) {
    assert.ok(floorAt(x,y),`${sprite} · ${x},${y}`);
    for(let index=0;index<12;index++) {
      const angle=index*Math.PI/6;
      assert.ok(floorAt(x+rx*Math.cos(angle),y+ry*Math.sin(angle)),`${sprite} · ${x},${y}`);
    }
    assert.equal(canWalk(x,y),false);
  }
});

test('Hai cầu đá nối hai bờ còn nước giữa cầu vẫn chặn nhân vật',()=>{
  for (const {x,y,w,h} of gardenBridges) {
    for (let dx=-w/2; dx<=w/2; dx+=2) {
      assert.ok(canWalk(x+dx,y),`Mặt cầu · ${x+dx},${y}`);
      for (const side of [-1,1]) {
        const rail=y+side*(h/2-4);
        assert.ok(!canWalk(x+dx,rail),`Thành cầu · ${x+dx},${rail}`);
      }
    }
  }
  assert.ok(gardenStreamAt(1350,7634));
  assert.equal(canWalk(1350,7634),false);
  // The brook still runs downhill after the direction of travel is reversed.
  for(let i=1;i<gardenStream.length;i++){
    assert.ok(gardenStream[i-1][1]<=gardenStream[i][1]);
    assert.ok(elevation(...gardenStream[i-1])>=elevation(...gardenStream[i]));
  }
});

test('Tất cả luống dược nằm trên thềm Dược Cốc',()=>{
  assert.deepEqual([mapWidth,mapHeight],[5376,9984]);
  const gardenFloor=floorAt(rooms.garden.x,rooms.garden.y);
  assert.ok(beds.length>=10);
  assert.ok(canWalk(...spawn));
  for (const {x,y,w,h} of beds) for (const dx of [-w/2,w/2]) for (const dy of [-h/2,h/2]) {
    assert.equal(floorAt(x+dx,y+dy),gardenFloor,`Luống dược · ${x},${y}`);
  }
});

test('Vào Hồ Lõi sẽ mở hết bản đồ đến cuối phiên khám phá',()=>{
  const exploration=createExploration();
  exploration.reveal(...spawn);
  assert.equal(exploration.fullyRevealed,false);
  assert.equal(exploration.isExplored(rooms.mine.x,rooms.mine.y),false);
  exploration.reveal(rooms.lake.x,rooms.lake.y+rooms.lake.ry-24);
  assert.equal(exploration.fullyRevealed,true);
  const revision=exploration.revision;
  exploration.reveal(...spawn);
  assert.equal(exploration.revision,revision);
  for (const {x,y} of Object.values(rooms)) assert.ok(exploration.isExplored(x,y));
});

test('Sương mở quanh người chơi, dừng ở bờ vực và giữ vùng đã khám phá',()=>{
  const exploration=createExploration(x=>x<448 || x>472);
  exploration.reveal(416,408);
  assert.ok(exploration.isExplored(380,406));
  assert.equal(exploration.isExplored(488,408),false);
  assert.equal(exploration.isExplored(52,86),false);
  const firstRevision=exploration.revision;
  exploration.reveal(416,408);
  assert.equal(exploration.revision,firstRevision);
  exploration.reveal(513,410);
  assert.ok(exploration.isExplored(488,408));
  assert.ok(exploration.isExplored(380,406));
  assert.ok(exploration.revision>firstRevision);
});

test('Mặt nạ sương chỉ cập nhật vùng mới và vẫn đúng khi bỏ qua khung hình',async t=>{
  const {createFog}=await import('../src/maps/dong-bang-mach/fog.js');
  const old=globalThis.document;
  t.after(()=>{if(old)globalThis.document=old;else delete globalThis.document;});
  const patches=[];
  const g={
    createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
    putImageData:(image,x,y,left,top,w,h)=>patches.push([w,h]),
    save(){},restore(){},drawImage(){}
  };
  globalThis.document={createElement:()=>({getContext:()=>g})};
  const fog=createFog(createExploration(()=>true));
  const draw=()=>fog.draw(g,0,0,mapWidth,mapHeight);
  draw();
  fog.reveal(280,1500);
  draw();
  assert.ok(patches[1][0]<patches[0][0] && patches[1][1]<patches[0][1]);
  draw();
  assert.equal(patches.length,2);
  fog.reveal(350,1500);
  fog.reveal(600,1500);
  draw();
  assert.deepEqual(patches[2],patches[0]);
});
