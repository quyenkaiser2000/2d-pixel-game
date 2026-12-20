import assert from 'node:assert/strict';
import test from 'node:test';
import {findWalkingRoute} from '../src/engine/walking-route.js';
import {maps} from '../src/maps/index.js';
import {safeMaps} from '../src/net/pvp-rules.js';
import {createExploration} from '../src/maps/dong-bang-mach/fog.js';
import {beds, canWalk, floorAt, gardenBridges, iceVeinMapId, mapWidth, mapHeight, obstacles, pillars, rooms, spawn} from '../src/maps/dong-bang-mach/layout.js';

test('Cửa Động nối Hồ Lõi qua mỗi nhánh, còn vực giữa ngã rẽ và Bãi Nghỉ chặn đường thẳng',async()=>{
  assert.equal(maps.get(iceVeinMapId)?.name,'Động Băng Mạch');
  assert.ok(safeMaps.has(iceVeinMapId));
  const [x,y]=spawn;
  const start={x,y};
  const lake={x:rooms.lake.x,y:rooms.lake.y};
  for(const [branch,withinBranch] of [
    ['garden',x=>x<2100],
    ['mine',x=>x>1260]
  ]) {
    const world={mapWidth,mapHeight,canWalk:(x,y)=>withinBranch(x) && canWalk(x,y)};
    const route=await findWalkingRoute(world,start,lake);
    assert.ok(route?.some(p=>Math.abs(p.x-rooms[branch].x)<270),`Đi được qua nhánh ${branch}`);
    assert.deepEqual(route.at(-1),lake);
  }
  const middle={mapWidth,mapHeight,canWalk:(x,y)=>Math.abs(x-spawn[0])<280 && canWalk(x,y)};
  assert.equal(await findWalkingRoute(middle,start,lake),null);
  assert.ok(await findWalkingRoute({mapWidth,mapHeight,canWalk},lake,rooms.vault));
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
  for (const {x,y,w} of gardenBridges) {
    for (let dx=-w/2; dx<=w/2; dx+=2) assert.ok(canWalk(x+dx,y),`Mặt cầu · ${x+dx},${y}`);
  }
  assert.equal(canWalk(476,1556),false);
});

test('Kích thước map tăng gấp đôi, các luống dược nằm trên nền và thay đá trang trí',()=>{
  assert.deepEqual([mapWidth,mapHeight],[3360,2304]);
  const gardenFloor=floorAt(rooms.garden.x,rooms.garden.y);
  assert.ok(beds.length>=10);
  assert.ok(!obstacles.some(({x,y,sprite})=>sprite==='boulder' && floorAt(x,y)===gardenFloor));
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
  assert.equal(exploration.isExplored(307,201),false);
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
