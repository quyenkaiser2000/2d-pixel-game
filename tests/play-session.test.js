import {herbs, spiritStone} from '../src/maps/tong-mon/layout.js';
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
// roll .5: lò đan thành, không nổ hũ, Hạ phẩm (ở Đan Đồng).
function settle(location = {map:'tieu-vu',x:640,y:450}, profile = fixture(), initialState, roll = () => .5) {
  let state=initialState,saved={progress:{...profile,location}};

  return (action,now,tab='first',hash='login',details) => {
    const response=applyPlayAction(state,saved,{action,now,tab,hash,details,roll});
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

test('Chọn chủ căn tại Đá Thử Linh không đổi căn dẫn khí hoặc Tu Vi', () => {
  const progress = fixture();
  progress.spiritRoots.rootIds.push('moc');
  progress.journeys['tu-luyen'].rootProgress = {kim:.2, moc:.41};
  const {x,y} = spiritStone;
  const nearStone = settle({map:'tong-mon', x,y}, progress);
  const away = settle({map:'tong-mon', x:x+100,y}, progress);
  for (const play of [nearStone, away]) play('claim',1000);

  const action = 'select-primary-root';
  assert.equal(away(action,1001,'first','login',{element:'moc'}).view.changed, false);
  assert.equal(nearStone(action,1001,'first','login',{element:'thuy'}).view.changed, false);
  const selected = nearStone(action,1002,'first','login',{element:'moc'});
  assert.deepEqual(selected.progress.spiritRoots, {awakened:true,rootIds:['kim','moc'],primaryId:'moc'});
  assert.equal(selected.view.primaryId, 'moc');
  assert.equal(selected.view.element, 'kim');
  assert.deepEqual(selected.view.roots, {kim:.2,moc:.41});
});

test('Máy chủ luyện đan và cho từng Linh căn lên tầng riêng, tiêu đan đúng một lần', () => {
  const progress=fixture();
  progress.tier='luyen-khi-1';
  progress.spiritRoots.rootIds.push('moc');
  progress.journeys['tu-luyen'].rootProgress={kim:1,moc:.99};
  progress.journeys['tu-luyen'].alchemy={materials:{herb:3,core:1,'tuyet-lien':1},pills:{'so-ky':3}};
  const play=settle(undefined,progress);
  play('claim',1000);
  // Kim đã đầy: lên tầng 2 ngay, Mộc giữ nguyên Tu vi.
  const first=play('advance',1001);
  assert.equal(first.view.changed,true);
  assert.equal(first.view.tier,'luyen-khi-2');
  assert.deepEqual(first.view.rootTiers,{kim:2,moc:1});
  assert.deepEqual(first.view.roots,{kim:0,moc:.99});
  assert.equal(first.view.alchemy.pills['so-ky'],1);
  assert.equal(play('advance',1002).view.changed,false);
  assert.equal(play('brew',1003,'first','login',{recipe:'so-ky'}).view.alchemy.pills['so-ky'],2);
  assert.equal(play('brew',1004,'first','login',{recipe:'so-ky'}).view.changed,false);
  assert.equal(play('select-root',1005,'first','login',{element:'moc'}).view.progress,.99);
  play('start',1010);
  const filled=play('sync',11010);
  assert.deepEqual(filled.view.roots,{kim:0,moc:1});
  assert.equal(filled.view.active,false);
  const advanced=play('advance',11011);
  assert.equal(advanced.view.tier,'luyen-khi-2');
  assert.deepEqual(advanced.view.rootTiers,{kim:2,moc:2});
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

test('Máy chủ tu mỗi Linh căn cùng tốc độ và giữ nguyên Tu Vi cũ của căn chưa luyện', () => {
  const progress = fixture();
  progress.tier = 'luyen-khi-1';
  progress.spiritRoots.rootIds.push('moc');
  progress.journeys['tu-luyen'].rootProgress = {kim:.2, moc:.4154321};
  const play = settle(undefined, progress);
  const closeTo = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} ≈ ${expected}`);
  const claim = play('claim', 1000);
  assert.equal(claim.view.rootCount, 2);
  assert.deepEqual(claim.view.roots, {kim:.2, moc:.4154321});

  const started = play('start', 1000, 'first', 'login', {rootCount:5, progress:.95});
  assert.equal(started.view.progress, .2);
  closeTo(play('sync', 3000).view.progress, .2 + 2 / 1000);
  const boost = play('boost', 4000, 'first', 'login', {count:1});
  assert.equal(boost.view.stoneTime, 60);
  closeTo(boost.view.progress, .2 + 3 / 1000);
  const stopped = play('stop', 14000);
  closeTo(stopped.view.progress, .2 + 18 / 1000);
  assert.equal(stopped.view.stoneTime, 50);

  const switched = play('select-root', 15000, 'first', 'login', {element:'moc'});
  assert.equal(switched.view.progress, .4154321);
  assert.deepEqual(switched.progress.cultivation.initiation.rootProgress, stopped.view.roots);
  assert.equal(switched.progress.spiritRoots.primaryId, 'kim');
  play('start', 16000);
  const moc = play('stop', 26000);
  closeTo(moc.view.progress, .4154321 + 15 / 1000);
  assert.equal(moc.view.roots.kim, stopped.view.roots.kim);

  const field = settle({map:'tong-mon', x:1700, y:2020}, progress);
  field('claim', 1000);
  assert.equal(field('start', 1000).view.inPool, false);
  closeTo(field('stop', 11000).view.progress, .2 + 10 / 100000);
});

test('Phàm Nhân đa căn dùng tốc độ vận công nhập môn hiện hành', () => {
  const progress = fixture();
  progress.spiritRoots.rootIds.push('moc', 'thuy');
  const play = settle(undefined, progress);
  play('claim', 1000);
  assert.equal(play('start', 1000).view.rootCount, 1);
  const stopped = play('stop', 11000);
  assert.deepEqual(stopped.view.roots, {kim:.01, moc:0, thuy:0});
});

test('Phiên vận công cũ chốt thời gian đã qua rồi tiếp tục cùng tốc độ', () => {
  const progress = fixture();
  progress.tier = 'luyen-khi-1';
  progress.spiritRoots.rootIds.push('moc');
  progress.journeys['tu-luyen'].rootProgress = {kim:.2, moc:.41};
  const play = settle(undefined, progress, {
    hash:'login', tab:'first', started:1000, seen:1000, element:'kim', inPool:true
  });

  const checkpoint = play('sync', 7000);
  assert.equal(checkpoint.view.active, true);
  assert.equal(checkpoint.view.rootCount, 2);
  const stored = checkpoint.progress.cultivation.initiation.rootProgress;
  assert.ok(Math.abs(stored.kim - .206) < 1e-12);
  assert.equal(stored.moc, .41);
  const stopped = play('stop', 12000);
  assert.ok(Math.abs(stopped.view.progress - (.206 + 5 / 1000)) < 1e-12);
  assert.equal(stopped.view.roots.moc, .41);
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

test('Linh căn mở thêm bắt đầu ở tầng 1, lên tầng riêng với giá đan như căn đầu', () => {
  const progress=fixture();
  progress.tier='luyen-khi-3';
  progress.journeys['tu-luyen'].rootFragments=3;
  progress.journeys['tu-luyen'].rootProgress={kim:1};
  progress.journeys['tu-luyen'].alchemy={pills:{'so-ky':5,'trung-ky':2}};
  let saved={progress},state;
  const play=(action,details)=>{
    const result=applyPlayAction(state,saved,{action,details,hash:'login',tab:'first',now:1000,roll:()=>0});
    state=result.state;
    if (result.progress) saved={progress:result.progress};
    return result;
  };
  play('claim');
  assert.equal(play('unlock-root',{element:'thuy'}).view.changed,true);
  assert.equal(play('unlock-root',{element:'thuy'}).view.changed,false);
  play('select-root',{element:'thuy'});
  assert.equal(play('advance').view.changed,false);
  for (const [target,cost] of [[2,2],[3,3]]) {
    saved.progress.cultivation.progress=1;
    saved.progress.cultivation.initiation.rootProgress.thuy=1;
    assert.equal(play('advance').view.changed,true);
    assert.equal(saved.progress.tier,'luyen-khi-3');
    assert.equal(saved.progress.cultivation.initiation.rootTiers.thuy,target);
    assert.equal(saved.progress.cultivation.initiation.rootProgress.kim,1);
    assert.equal(saved.progress.cultivation.initiation.alchemy.pills['so-ky'],target===2 ? 5-cost : 0);
  }
  play('select-root',{element:'kim'});
  const advance=play('advance');
  assert.equal(advance.view.tier,'luyen-khi-4');
  assert.deepEqual(advance.view.rootTiers,{kim:4,thuy:3});
  assert.equal(advance.view.alchemy.pills['trung-ky'],1);
  assert.equal(play('advance').view.changed,false);
});

test('Máy chủ quay tỷ lệ Trúc Cơ, Hộ Mạch Đan giữ Tu vi khi thất bại', () => {
  const progress=fixture();
  progress.tier='luyen-khi-vien-man';
  progress.spiritRoots.rootIds.push('tho');
  progress.cultivation.breakthroughPills=2;
  progress.journeys['tu-luyen'].rootTiers={kim:9,tho:9};
  progress.journeys['tu-luyen'].rootProgress={kim:1,tho:1};
  progress.journeys['tu-luyen'].alchemy={pills:{'ho-mach':1}};
  let saved={progress:{...progress,location:{map:'tong-mon',x:1700,y:2020}}},state;
  const play=(action,details,roll)=>{
    const result=applyPlayAction(state,saved,{action,details,hash:'login',tab:'first',now:1000,roll});
    state=result.state;
    if (result.progress) saved={progress:result.progress};
    return result;
  };
  play('claim');
  assert.match(play('advance',{protect:true},()=>0).view.reason,/Linh Trì/);
  saved.progress.location={map:'tieu-vu',x:640,y:450};
  const shielded=play('advance',{protect:true},()=>.99);
  assert.equal(shielded.view.outcome,'breakthrough-failed');
  assert.match(shielded.view.reason,/Hộ Mạch Đan/);
  assert.equal(shielded.view.pills,1);
  assert.equal(shielded.view.alchemy.pills['ho-mach'],0);
  assert.deepEqual(shielded.view.roots,{kim:1,tho:1});
  assert.equal(shielded.view.foundationFailures,1);
  const success=play('advance',{protect:true},()=>.7);
  assert.equal(success.view.outcome,'breakthrough');
  assert.equal(success.view.tier,'truc-co-1');
  assert.equal(success.view.pills,0);
  assert.equal(success.view.foundationFailures,0);
});

test('Mở căn mới giữ chủ căn, tầng và Tu Vi hiện có của các căn cũ', () => {
  const progress=fixture();
  progress.tier='luyen-khi-3';
  progress.spiritRoots={awakened:true,rootIds:['kim','moc'],primaryId:'moc'};
  progress.journeys['tu-luyen'].rootFragments=3;
  progress.journeys['tu-luyen'].rootProgress={kim:.62,moc:.47};
  const play=settle(undefined,progress);
  assert.equal(play('claim',1000).view.rootCount,2);

  const unlocked=play('unlock-root',1001,'first','login',{element:'thuy'});
  assert.equal(unlocked.view.changed,true);
  assert.equal(unlocked.view.rootCount,3);
  assert.equal(unlocked.view.rootFragments,0);
  assert.deepEqual(unlocked.view.spiritRoots,{awakened:true,rootIds:['kim','moc','thuy'],primaryId:'moc'});
  assert.deepEqual(unlocked.view.roots,{kim:.62,moc:.47,thuy:0});
  assert.deepEqual(unlocked.view.rootTiers,{kim:3,moc:3,thuy:1});

  const started=play('start',2000);
  assert.equal(started.state.rateRootCount,3);
  const stopped=play('stop',6000);
  assert.ok(Math.abs(stopped.view.roots.kim-.624)<1e-12);
  assert.equal(stopped.view.roots.moc,.47);
  assert.equal(stopped.view.roots.thuy,0);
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

test('Máy chủ kiểm số viên, phẩm, linh căn và tầng trước khi trừ đan, không trừ đan hai lần',()=>{
  const profile=fixture();
  profile.tier='luyen-khi-6';
  Object.assign(profile.journeys['tu-luyen'],{rootProgress:{kim:1},alchemy:{pills:{'hau-ky':7}}});
  const play=settle(undefined,profile,undefined,()=>.99);
  play('claim',1000);
  const choice={element:'kim',target:'luyen-khi-7',grades:['ha']};
  const advance=(extra,now=1100)=>play('advance',now,'first','login',{choice:{...choice,...extra},total:1});
  for (const extra of [{grades:['cuc']},{grades:[]},{grades:['ha','ha']},{grades:['constructor']},{target:'luyen-khi-8'},{element:'tho'}]) {
    const r=advance(extra);
    assert.equal(r.view.outcome,undefined);
    assert.equal(r.view.alchemy.pills['hau-ky'],7);
  }
  const failed=advance({});
  assert.equal(failed.view.outcome,'root-failed');
  assert.equal(failed.view.progress,.9);
  assert.equal(failed.view.preview.total,.7);
  assert.equal(advance({}).view.alchemy.pills['hau-ky'],6);
});
