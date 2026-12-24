import test from 'node:test';
import assert from 'node:assert/strict';
import {createIcePassage} from '../scripts/pve-ice-passage.mjs';
import {iceBatIds,iceScaleSite,inIceBatCamp} from '../src/maps/dong-bang-mach/bat-rules.js';
import {batGateStop,canWalk,iceCheckpoint,iceCrystal,iceGates,road,rooms,spawn} from '../src/maps/dong-bang-mach/layout.js';
import {crystalPads,padAt,chargeMs,padRadiusX,padRadiusY} from '../src/maps/dong-bang-mach/crystal-pads.js';
import {ritualLabel} from '../src/maps/dong-bang-mach/crystal-court.js';
import {harvestSites} from '../src/maps/harvest-sites.js';
import {traceWalk} from '../src/engine/walk-collision.js';

const player=(id,state)=>({id,accountId:id,state,health:{}});
function channelSolo(run) {
  const solo=player('solo',crystalPads(1)[0]);
  assert.ok(run.canWalk(solo.state.x,solo.state.y));
  run.channel([solo],0);
  run.channel([solo],chargeMs);
}

test('Tinh Trụ có một bệ đi được cho mỗi thành viên, chân bệ khớp với vùng nhận lực',()=>{
  const run=createIcePassage();
  for(const count of [1,2,3]) {
    const slots=crystalPads(count);
    assert.equal(slots.length,count);
    for(const [i,{x,y}] of slots.entries()) {
      for(const [dx,dy] of [[0,0],[padRadiusX,0],[-padRadiusX,0],[0,padRadiusY],[0,-padRadiusY]]) {
        assert.ok(run.canWalk(x+dx,y+dy));
        assert.equal(padAt(x+dx,y+dy,count),i);
      }
      assert.equal(padAt(x+padRadiusX+1,y,count),-1);
      assert.equal(padAt(x,y-padRadiusY-1,count),-1);
    }
  }
});

test('Tinh Trụ báo thời gian của phòng và chỉ mở sau đủ 10 giây',()=>{
  const run=createIcePassage(),team=[player(1,crystalPads(1)[0])];
  run.channel(team,0);
  assert.equal(ritualLabel(run.progress.ritual),'Đứng trên bệ 10 giây');
  assert.equal(ritualLabel({durationMs:5000}),'Đứng trên bệ 5 giây');
  assert.equal(ritualLabel({required:1,mask:0,charge:0}),'Đứng trên bệ truyền lực');
  for(const ms of [3000,5000,9999]){
    run.channel(team,ms);
    assert.equal(run.progress.crystal,false);
    assert.equal(run.progress.ritual.charge,Math.floor(ms/10)/1000);
    assert.ok(ritualLabel(run.progress.ritual).endsWith(' · '+Math.ceil((10000-ms)/1000)+'s'));
  }
  run.channel(team,10000);
  assert.equal(run.progress.crystal,true);
});

test('Tinh Trụ cần đủ ba người trên ba bệ riêng liên tục 10 giây, đổi bệ hoặc rời bệ làm ngắt truyền',()=>{
  const run=createIcePassage();
  const [a,b,c]=crystalPads(3),team=[player(1,a),player(2,a),player(3,c)];
  const ritual=()=>run.progress.ritual;
  run.channel(team,0);
  run.channel(team,4000);
  assert.deepEqual(ritual(),{required:3,mask:5,durationMs:chargeMs,charge:0});
  team[1].state=b;
  run.channel(team,4010);
  run.channel(team.slice().reverse(),4010+chargeMs/2);
  assert.deepEqual(ritual(),{required:3,mask:7,durationMs:chargeMs,charge:.5});
  team[1].state=a;
  team[0].state=b;
  run.channel(team,9510);
  assert.equal(ritual().charge,0);
  team[1].state=rooms.mine;
  run.channel(team,10000);
  assert.deepEqual(ritual(),{required:3,mask:6,durationMs:chargeMs,charge:0});
  team[1].state=a;
  run.channel(team,10200);
  run.channel(team,10200+chargeMs-1);
  assert.ok(ritual().charge<1 && !run.progress.crystal);
  run.channel(team,10200+chargeMs);
  assert.ok(run.progress.crystal);
  run.channel([],10200+chargeMs+1000);
  assert.deepEqual(run.progress,{crystal:true,bats:0,camp:false});
});

test('Tinh Trụ chỉ nhận người sống ở mặt đất, đổi số người và ngắt kết nối đều hủy nhịp cũ',()=>{
  const run=createIcePassage();
  const [a,b]=crystalPads(2),[solo]=crystalPads(1);
  const left=player(1,a),right=player(2,b),team=[left,right];
  const sample=(time,group=team)=>{run.channel(group,time);return run.progress.ritual;};
  right.health.deadUntil=9000;
  assert.deepEqual(sample(0),{required:2,mask:1,durationMs:chargeMs,charge:0});
  right.health.deadUntil=0;
  right.state={...b,j:[17,.4,false]};
  assert.equal(sample(120).mask,1);
  right.state=b;
  sample(500);
  assert.equal(sample(500+chargeMs/2).charge,.5);
  right.disconnectUntil=8000;
  left.state=solo;
  assert.deepEqual(sample(5600),{required:1,mask:1,durationMs:chargeMs,charge:0});
  sample(6000,[]);
  assert.equal(sample(7000,[left]).charge,0);
  const replacement={...left,id:'reconnected'};
  assert.equal(sample(8000,[left,replacement]).required,1);
  assert.equal(sample(8000+chargeMs/2,[replacement]).charge,.5);
  assert.ok(!run.progress.crystal);
});

test('Băng Mạch khóa đúng hai cửa, ghi nhận từng ổ dơi một lần và giữ mốc hồi sinh cho cả lượt',()=>{
  const run=createIcePassage(),other=createIcePassage();
  const {mine,bats}=iceGates;
  const moveMine=()=>traceWalk(run.canWalk,mine.x,mine.y+60,0,-120);
  const moveCamp=()=>traceWalk(run.canWalk,bats.x+60,bats.y,-120,0);
  assert.equal(moveMine().blocked,true);
  assert.ok(run.canWalk(mine.x,mine.y+60));
  assert.ok(!run.canWalk(mine.x,mine.y-60));
  assert.deepEqual(run.reentry(),{x:spawn[0],y:spawn[1]});
  run.advance(iceCrystal);
  run.defeat(iceBatIds[0]);
  run.advance(iceCheckpoint);
  assert.deepEqual(run.progress,{crystal:false,bats:0,camp:false});
  run.advance({x:iceCrystal.x-115,y:iceCrystal.y});
  assert.equal(moveMine().blocked,true,'Đứng gần Tinh Trụ không tự mở cổng');
  channelSolo(run);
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

test('Hai đầu kết giới Hàn Dực tựa vào đá, chặn đúng hướng và không mở do làm tròn vị trí',()=>{
  const gate=iceGates.bats,run=createIcePassage();
  channelSolo(run);
  for(let y=4285;y<4984;y++){
    const stop=batGateStop(y);
    if(Math.abs(y-gate.y)>=gate.dy){
      assert.ok(!canWalk(stop,y),'Khe hở ngoài trụ ở y='+y);
    }else if(Math.abs(y-gate.y)<=175){
      const hit=traceWalk(run.canWalk,stop+24,y,-60,0,1);
      assert.ok(hit.blocked && Math.abs(hit.x-stop)<1.01);
    }
  }
  const y=gate.y+51;
  const saved=run.restore({x:Math.floor(batGateStop(y)),y});
  assert.ok(run.canWalk(saved.x,y));
  assert.equal(run.progress.bats,0);
  for(const id of iceBatIds)run.defeat(id);
  for(let i=-120;i<=120;i+=15){
    const y=gate.y+i,x=batGateStop(y);
    assert.ok(!traceWalk(run.canWalk,x+80,y,-160,0).blocked);
    assert.ok(!traceWalk(run.canWalk,x-80,y,160,0).blocked);
  }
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
    if(x===rooms.mine.x && y===rooms.mine.y){
      const pad=crystalPads(1)[0];
      assert.equal(traceWalk(run.canWalk,x,y,pad.x-x,pad.y-y).blocked,false);
      channelSolo(run);
    }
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
  run.restore(crystalPads(1)[0]);
  const saved=run.restore({x:iceGates.mine.x,y:iceGates.mine.y+8});
  assert.ok(saved.y>iceGates.mine.y && run.canWalk(saved.x,saved.y));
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
  channelSolo(run);
  assert.equal(run.canWalk(site.x,site.y),true);
});
