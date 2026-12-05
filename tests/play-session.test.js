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
function settle() {
  let state,saved={progress:fixture()};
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
