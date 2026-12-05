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
function settle(location = {map:'tieu-vu',x:640,y:450}) {
  let state,saved={progress:{...fixture(),location}};

  return (action,now,tab='first',hash='login') => {
    const response=applyPlayAction(state,saved,{action,now,tab,hash});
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
  assert.equal(play('sync',3000).view.progress,.2);
  assert.equal(play('claim',3100,'second').status,423);
  assert.equal(play('takeover',4000,'second').view.progress,.3);
  assert.equal(play('release',4100).status,423);
  assert.equal(play('stop',6000,'second').progress.cultivation.progress,.5);
  assert.equal(play('stop',7000,'second').progress,undefined);
});

test('Disconnected accounts accrue up to the last confirmed heartbeat and keep a single controller',()=>{
  const play=settle();
  play('claim',1000);
  play('start',1000);
  play('pulse',3000);
  assert.equal(play('disconnect',6000).view.progress,.2);
  assert.equal(play('sync',8000).view.progress,.2);
  assert.equal(play('revoke',9000).view.active,false);
  assert.equal(play('claim',9500,'other','replacement').view.progress,.2);
});

test('Using a stone costs one and applies only its allotted seconds of boost',()=>{
  const play=settle();
  play('claim',1000);
  play('start',1000);
  const boost=play('boost',2000);
  assert.equal(boost.view.balance,2);
  assert.equal(boost.view.stoneTime,5);
  const stopped=play('stop',5000);
  assert.equal(stopped.view.progress,.7);
  assert.equal(stopped.view.stoneTime,2);
  play('start',6000);
  const full=play('pulse',10000);
  assert.equal(full.view.progress,1);
  assert.equal(full.view.active,false);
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

test('Phàm Nhân chỉ tiến tầng sau khi hoàn tất nhập môn, đầy Tu vi và đang ở vùng nước', () => {
  const progress={...fixture(),cultivation:{progress:1,initiation:{learned:true,element:'kim'}}};
  const claim={action:'claim',hash:'login',tab:'first',now:1000};
  const attempt={...claim,action:'advance',now:2000};
  const state=applyPlayAction(undefined,{progress},claim).state;
  const outside=applyPlayAction(state,{progress},attempt);
  assert.equal(outside.view.changed,false);
  assert.match(outside.view.reason,/Linh Trì/);
  progress.location={map:'tieu-vu',x:640,y:450};
  assert.equal(applyPlayAction(state,{progress},attempt).view.changed,false);
  progress.journeys['chuong-1'].flags.push('lesson-wear-forged','lesson-retreat-entrance');
  assert.equal(applyPlayAction(state,{progress},attempt).view.changed,false);
  progress.journeys['chuong-1'].flags.push('lesson-armor-defense');
  const promoted=applyPlayAction(state,{progress},attempt);
  assert.equal(promoted.view.changed,true);
  assert.equal(promoted.progress.tier,'luyen-khi-1');
  assert.equal(promoted.progress.cultivation.progress,0);
});
