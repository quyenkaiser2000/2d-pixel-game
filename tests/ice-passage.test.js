import test from 'node:test';
import assert from 'node:assert/strict';
import {createIcePassage} from '../scripts/pve-ice-passage.mjs';
import {iceBatIds,iceScaleSite,inIceBatCamp} from '../src/maps/dong-bang-mach/bat-rules.js';
import {canWalk,iceCheckpoint,iceCrystal,iceGates,road,rooms,spawn} from '../src/maps/dong-bang-mach/layout.js';
import {harvestSites} from '../src/maps/harvest-sites.js';
import {traceWalk} from '../src/engine/walk-collision.js';

test('Băng Mạch khóa đúng hai cửa, ghi nhận từng ổ dơi một lần và giữ mốc hồi sinh cho cả lượt',()=>{
  const run=createIcePassage(),other=createIcePassage();
  const {mine,bats}=iceGates;
  const moveMine=()=>traceWalk(run.canWalk,mine.x,mine.y+60,0,-120);
  const moveCamp=()=>traceWalk(run.canWalk,bats.x+60,bats.y,-120,0);
  assert.equal(moveMine().blocked,true);
  assert.ok(run.canWalk(mine.x,mine.y+60));
  assert.ok(!run.canWalk(mine.x,mine.y-60));
  assert.deepEqual(run.reentry(),{x:spawn[0],y:spawn[1]});
  run.advance({x:iceCrystal.x-116,y:iceCrystal.y});
  run.defeat(iceBatIds[0]);
  run.advance(iceCheckpoint);
  assert.deepEqual(run.progress,{crystal:false,bats:0,camp:false});
  run.advance({x:iceCrystal.x-115,y:iceCrystal.y});
  assert.equal(moveMine().blocked,false);
  assert.equal(traceWalk(run.canWalk,mine.x,mine.y-60,0,120).blocked,false);
  run.defeat(iceBatIds[0]);
  run.defeat(iceBatIds[0]);
  run.defeat('ice-boss');
  run.defeat(iceBatIds[2]);
  assert.equal(run.progress.bats,2);
  assert.equal(moveCamp().blocked,true);
  run.defeat(iceBatIds[1]);
  assert.equal(moveCamp().blocked,false);
  run.advance({x:bats.x-60,y:bats.y});
  assert.equal(run.progress.camp,false,'Đi qua cửa chưa đến Bãi Nghỉ');
  run.advance(iceCheckpoint);
  run.advance(iceCrystal);
  run.defeat(iceBatIds[1]);
  assert.deepEqual(run.progress,{crystal:true,bats:3,camp:true});
  assert.deepEqual(run.reentry(),iceCheckpoint);
  assert.ok(run.canWalk(iceCheckpoint.x,iceCheckpoint.y));
  assert.deepEqual(other.progress,{crystal:false,bats:0,camp:false});
  assert.equal(other.canWalk(rooms.lake.x,rooms.lake.y),false);
});

test('Đi từ điểm xuất phát tới hồ theo đường lát đá, không bỏ qua hai phong ấn',()=>{
  const run=createIcePassage();
  const {bats,camp,lake,vault}=rooms;
  const reachable=({x,y})=>run.canWalk(x,y);
  const start=road.findIndex(([x,y])=>x===spawn[0] && y===spawn[1]);
  assert.ok(start>=0);
  assert.ok([bats,camp,lake,vault].every(point=>!reachable(point)));
  for(const [x,y] of road.slice(start)){
    assert.ok(run.canWalk(x,y),`Không đến được ${x},${y}`);
    run.advance({x,y});
    if(Math.hypot(x-bats.x,y-bats.y)<40 && run.progress.bats===0){
      assert.ok(run.progress.crystal);
      for(const id of iceBatIds){
        assert.ok([camp,lake,vault].every(point=>!reachable(point)));
        run.defeat(id);
      }
    }
  }
  assert.ok(reachable(lake) && reachable(vault));
  assert.deepEqual(run.reentry(),iceCheckpoint);
  assert.ok(road.every(([x,y])=>run.canWalk(x,y)),'Đã mở thì có thể quay lại các chặng cũ');
});

test('Băng Mạch khôi phục theo vị trí phòng đã lưu, dữ liệu ngoài địa hình không mở cửa',()=>{
  const run=createIcePassage();
  run.restore({x:10,y:20});
  assert.deepEqual(run.progress,{crystal:false,bats:0,camp:false});
  run.restore(rooms.bats);
  assert.deepEqual(run.progress,{crystal:true,bats:0,camp:false});
  run.restore(rooms.lake);
  assert.deepEqual(run.progress,{crystal:true,bats:3,camp:true});
  run.restore(rooms.entrance);
  assert.deepEqual(run.reentry(),iceCheckpoint);
});

test('Vảy Hàn Tinh nằm trong Hang Dơi Hàn Dực và có thể tiếp cận khi chưa mở Bãi Nghỉ',()=>{
  const site=harvestSites.find(site=>site.id==='vay-han-tinh');
  assert.deepEqual({x:site.x,y:site.y},iceScaleSite);
  assert.ok(inIceBatCamp(site.x,site.y) && canWalk(site.x,site.y));
  const run=createIcePassage();
  assert.equal(run.canWalk(site.x,site.y),false);
  run.advance(iceCrystal);
  assert.equal(run.canWalk(site.x,site.y),true);
});
