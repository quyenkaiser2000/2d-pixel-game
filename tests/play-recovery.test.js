import assert from 'node:assert/strict';
import {test} from 'node:test';
import {applyPlayAction} from '../scripts/play-session.mjs';
import {createPlayRecovery} from '../src/ui/play-recovery.js';
import {initiationLessons} from '../src/quests/initiation-lessons.js';

function server() {
  let state, saved={progress:{tier:'pham-nhan',currency:{linhThach:3},cultivation:{progress:0},
    spiritRoots:{awakened:true,rootIds:['kim']},
    journeys:{'tong-mon':{sealed:true},'chuong-1':{flags:initiationLessons.map(({event})=>event)},'tu-luyen':{learned:true,element:'kim'}},
    location:{map:'tieu-vu',x:640,y:450}}};
  return (action,now,tab='idle-tab') => {
    const response=applyPlayAction(state,saved,{action,now,tab,hash:'login'});
    if (response.status===200 && response.view) {
      state=response.state;
      if (response.progress) saved={progress:response.progress};
    }
    return response;
  };
}

test('Tab để yên mất kết nối quá hạn giữ quyền: máy chủ từ chối, nhưng cho chính tab đó xin lại', () => {
  const play=server();
  assert.equal(play('claim',1000).status,200);
  assert.equal(play('pulse',20_000).status,200);
  play('disconnect',30_000);
  // Không có tab nào khác, nhưng hạn 45 giây đã trôi qua khi tab nối lại.
  assert.equal(play('sync',90_000).status,423);
  assert.equal(play('claim',90_100).status,200);
  assert.equal(play('sync',91_000).status,200);
});

test('Tab khác đang chơi thật thì xin lại vẫn bị từ chối', () => {
  const play=server();
  play('claim',1000);
  play('takeover',2000,'other-tab');
  assert.equal(play('sync',3000).status,423);
  assert.equal(play('claim',3100).status,423);
});

function recovery({claimResult, clock}) {
  const log=[];
  const refused=createPlayRecovery({
    claim:async ()=>{ log.push('claim'); if (claimResult()!==200) throw Object.assign(new Error('x'),{status:claimResult()}); },
    lose:code=>log.push('lose '+code),
    resumed:()=>log.push('resumed'),
    now:()=>clock.at
  });
  return {refused,log};
}

test('423 khi tab vẫn giữ quyền: xin lại im lặng rồi nối lại, không báo tab khác', async () => {
  const clock={at:1000};
  const {refused,log}=recovery({claimResult:()=>200, clock});
  const [first,second]=await Promise.all([refused(423),refused(423)]);
  assert.equal(first,true);
  assert.equal(second,true);
  assert.deepEqual(log,['claim','resumed']);
});

test('Xin lại bị từ chối vì tab khác đang chơi: hiện thông báo như cũ', async () => {
  const clock={at:1000};
  const {refused,log}=recovery({claimResult:()=>423, clock});
  assert.equal(await refused(423),false);
  assert.deepEqual(log,['claim','lose 423']);
});

test('401, tab đã mất quyền, hay bị từ chối lại ngay sau khi xin lại: không thử nữa', async () => {
  const clock={at:1000};
  const {refused,log}=recovery({claimResult:()=>200, clock});
  await refused(401);
  await refused(423,{holding:false});
  assert.deepEqual(log,['lose 401','lose 423']);
  log.length=0;
  await refused(423);
  clock.at=5000;
  // Câu trả lời của một yêu cầu gửi trước lần xin lại thì bỏ qua, chỉ nối lại.
  assert.equal(await refused(423,{sentAt:900}),true);
  assert.equal(await refused(423),false);
  clock.at=40_000;
  assert.equal(await refused(423),true);
  assert.deepEqual(log,['claim','resumed','resumed','lose 423','claim','resumed']);
});
