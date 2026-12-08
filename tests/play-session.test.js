import {herbs} from '../src/maps/tong-mon/layout.js';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {applyPlayAction} from '../scripts/play-session.mjs';
import {initiationLessons} from '../src/quests/initiation-lessons.js';

function fixture() {
  return {tier:'pham-nhan',currency:{linhThach:3},cultivation:{progress:0},
    spiritRoots:{awakened:true,rootIds:['kim']},
    journeys:{'tong-mon':{sealed:true},'chuong-1':{flags:initiationLessons.map(({event})=>event)},'tu-luyen':{learned:true,element:'kim'}},
    location:{map:'tong-mon',x:1760,y:1039}};
}
function settle(location = {map:'tieu-vu',x:640,y:450}, profile = fixture()) {
  let state,saved={progress:{...profile,location}};

  return (action,now,tab='first',hash='login',details) => {
    const response=applyPlayAction(state,saved,{action,now,tab,hash,details});
    if (response.status===200 && response.view) {
      state=response.state;
      if (response.progress) saved={progress:response.progress};
    }
    return response;
  };
}

test('The server projects practice, resumes it at takeover, and settles only once',()=>{
  const play=settle();
  play('claim',1000);
  assert.equal(play('start',1000).view.active,true);
  assert.equal(play('sync',3000).view.progress,.002);
  assert.equal(play('claim',3100,'second').status,423);
  assert.equal(play('takeover',4000,'second').view.progress,.003);
  assert.equal(play('release',4100).status,423);
  assert.equal(play('stop',6000,'second').progress.cultivation.progress,.005);
  assert.equal(play('stop',7000,'second').progress,undefined);
});

test('Disconnected accounts accrue up to the last confirmed heartbeat and keep a single controller',()=>{
  const play=settle();
  play('claim',1000);
  play('start',1000);
  play('pulse',3000);
  assert.equal(play('disconnect',6000).view.progress,.002);
  assert.equal(play('sync',8000).view.progress,.002);
  assert.equal(play('revoke',9000).view.active,false);
  assert.equal(play('claim',9500,'other','replacement').view.progress,.002);
});

test('Nạp nhiều viên áp dụng ×1,5 cho đủ 60 giây mỗi viên, chỉ tính khi đang vận công',()=>{
  const play=settle();
  play('claim',1000);
  play('start',1000);
  const boost=play('boost',2000,'first','login',{count:2});
  assert.equal(boost.view.balance,1);
  assert.equal(boost.view.stoneTime,120);
  assert.equal(play('boost',2000,'first','login',{count:3}).view.changed,false);
  const stopped=play('stop',12000);
  assert.equal(stopped.view.progress,.016);
  assert.equal(stopped.view.stoneTime,110);
  assert.equal(play('sync',30000).view.stoneTime,110);
});

test('Máy chủ luyện đan và chỉ tiến tầng khi mọi căn đầy, tiêu đan đúng một lần', () => {
  const progress=fixture();
  progress.tier='luyen-khi-1';
  progress.spiritRoots.rootIds.push('moc');
  progress.journeys['tu-luyen'].rootProgress={kim:1,moc:.99};
  progress.journeys['tu-luyen'].alchemy={materials:{herb:1,core:1},pills:{'so-ky':3}};
  const play=settle(undefined,progress);
  play('claim',1000);
  assert.equal(play('advance',1001).view.changed,false);
  assert.equal(play('brew',1002,'first','login',{recipe:'so-ky'}).view.alchemy.pills['so-ky'],4);
  assert.equal(play('brew',1003,'first','login',{recipe:'so-ky'}).view.changed,false);
  assert.equal(play('select-root',1004,'first','login',{element:'moc'}).view.progress,.99);
  play('start',1010);
  const filled=play('sync',11010);
  assert.deepEqual(filled.view.roots,{kim:1,moc:1});
  assert.equal(filled.view.active,false);
  const advanced=play('advance',11011);
  assert.equal(advanced.view.tier,'luyen-khi-2');
  assert.deepEqual(advanced.view.roots,{kim:0,moc:0});
  assert.equal(advanced.view.alchemy.pills['so-ky'],0);
  assert.equal(play('advance',11012).view.changed,false);
});

test('Vận công ngoài Linh Trì cộng 0,001% mỗi giây và chốt theo nhịp kết nối', () => {
  const play=settle({map:'tong-mon',x:1700,y:2020});
  play('claim',1000);
  const started=play('start',1000);
  assert.equal(started.view.active,true);
  assert.equal(started.view.inPool,false);
  assert.equal(play('boost',2000).view.balance,3);
  play('pulse',4000);
  assert.ok(Math.abs(play('disconnect',20000).progress.cultivation.progress-.00003)<1e-12);
  assert.ok(Math.abs(play('sync',30000).view.progress-.00003)<1e-12);
});

test('Phàm Nhân phải tự hái và luyện Nhập Môn Đan rồi dùng trong Linh Trì dù Tu Vi ở 0%', () => {
  const progress=fixture();
  progress.spiritRoots.rootIds.push('moc');
  progress.journeys['chuong-1'].flags.push('lesson-wear-forged','lesson-armor-defense');
  const {x,y}=herbs[0];
  progress.location={map:'tong-mon',x,y};
  const request={hash:'login',tab:'first',now:60_001};
  let saved={progress};
  let state=applyPlayAction(undefined,saved,{...request,action:'claim'}).state;
  const play=(action,details)=>{
    const result=applyPlayAction(state,saved,{...request,action,details});
    state=result.state;
    if(result.progress) saved={progress:result.progress};
    return result;
  };
  assert.equal(play('brew',{recipe:'nhap-mon'}).view.changed,false);
  assert.equal(play('gather').view.changed,true);
  assert.equal(play('brew',{recipe:'nhap-mon'}).view.changed,true);
  assert.equal(play('advance').view.changed,false);
  saved.progress.location={map:'tieu-vu',x:640,y:450};
  assert.equal(saved.progress.cultivation.progress,0);
  const promoted=play('advance');
  assert.equal(promoted.view.changed,true);
  assert.equal(promoted.progress.tier,'luyen-khi-1');
  assert.deepEqual(promoted.view.roots,{kim:0,moc:0});
  assert.equal(promoted.view.alchemy.pills['nhap-mon'],0);
  assert.equal(play('advance').view.changed,false);
});

test('Linh căn mở thêm bắt đầu ở tầng 1, tu đuổi riêng và chỉ trừ một giao dịch tiến tầng chung', () => {
  const progress=fixture();
  progress.tier='luyen-khi-3';
  progress.journeys['tu-luyen'].rootFragments=3;
  progress.journeys['tu-luyen'].rootProgress={kim:1};
  progress.journeys['tu-luyen'].alchemy={pills:{'so-ky':5,'trung-ky':2}};
  let saved={progress},state;
  const play=(action,details)=>{
    const result=applyPlayAction(state,saved,{action,details,hash:'login',tab:'first',now:1000});
    state=result.state;
    if (result.progress) saved={progress:result.progress};
    return result;
  };
  play('claim');
  assert.equal(play('unlock-root',{element:'thuy'}).view.changed,true);
  assert.equal(play('unlock-root',{element:'thuy'}).view.changed,false);
  assert.equal(play('advance').view.changed,false);
  play('select-root',{element:'thuy'});
  for (const [target,cost] of [[2,2],[3,3]]) {
    saved.progress.cultivation.progress=1;
    saved.progress.cultivation.initiation.rootProgress.thuy=1;
    assert.equal(play('advance').view.catchUp,true);
    assert.equal(saved.progress.tier,'luyen-khi-3');
    assert.equal(saved.progress.cultivation.initiation.rootTiers.thuy,target);
    assert.equal(saved.progress.cultivation.initiation.rootProgress.kim,1);
    assert.equal(saved.progress.cultivation.initiation.alchemy.pills['so-ky'],target===2 ? 5-cost : 0);
  }
  saved.progress.cultivation.progress=1;
  saved.progress.cultivation.initiation.rootProgress.thuy=1;
  const advance=play('advance');
  assert.equal(advance.view.catchUp,false);
  assert.equal(advance.view.tier,'luyen-khi-4');
  assert.deepEqual(advance.view.rootTiers,{kim:4,thuy:4});
  assert.equal(advance.view.alchemy.pills['trung-ky'],0);
  assert.equal(play('advance').view.changed,false);
});

test('Hái Linh thảo báo rõ lý do: chưa tới luống, đang chờ mọc lại, hay chưa đủ điều kiện', () => {
  const progress=fixture();
  progress.spiritRoots.rootIds.push('moc');
  progress.journeys['chuong-1'].flags.push('lesson-wear-forged','lesson-armor-defense');
  const {x,y}=herbs[0];
  let saved={progress:{...progress,location:{map:'tong-mon',x:x+300,y}}};
  const request={hash:'login',tab:'first',now:120_000};
  let state=applyPlayAction(undefined,saved,{...request,action:'claim'}).state;
  const play=(now=request.now)=>{
    const result=applyPlayAction(state,saved,{...request,now,action:'gather'});
    state=result.state;
    if(result.progress) saved={progress:result.progress};
    return result.view;
  };
  assert.match(play().reason,/Hãy đứng cạnh luống linh thảo/);
  saved.progress.location={map:'tong-mon',x,y};
  const first=play();
  assert.equal(first.changed,true);
  assert.equal(first.reason,'Đã hái 1 Linh thảo.');
  const early=play(request.now+20_000);
  assert.equal(early.changed,false);
  assert.match(early.reason,/chờ 40 giây/);
  assert.equal(play(request.now+60_001).changed,true);
});
