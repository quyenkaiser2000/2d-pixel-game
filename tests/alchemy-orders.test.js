import test from 'node:test';
import assert from 'node:assert/strict';
import {applyPlayAction,protectCultivation} from '../scripts/play-session.mjs';
import {restorePlayer,snapshotPlayer} from '../src/characters/player-save.js';
import {orderDay,orderView} from '../src/characters/alchemy-orders.js';
import {handleOrder} from '../src/characters/alchemy-service.js';
import {brewOdds,brewPill,gatherAlchemyHerb,pillCount} from '../src/characters/alchemy.js';
import {danElder} from '../src/maps/tong-mon/layout.js';

const now=Date.parse('2026-04-05T16:59:59Z'),day=orderDay(now);
const create=(merit=0)=>restorePlayer({tier:'luyen-khi-7',spiritRoots:{awakened:true,rootIds:['kim']},
  cultivation:{initiation:{learned:true,element:'kim',alchemy:{orders:{merit},lastHarvest:now-300000,
    materials:{herb:100,core:30,'tuyet-lien':30,'bang-tam':30,'tru-dam':30,frost:30}}}}}).player;
const send=(p,action,id,grade)=>handleOrder(p,{day,action,id,grade},now,action!=='use');
const roll=(...values)=>()=>values.shift()??.99;

test('Dược vụ chỉ tính sau khi nhận, theo mẻ thành công và phẩm chất thực tế',()=>{
  const p=create();
  brewPill(p,'so-ky',()=>0,now);
  assert.ok(send(p,'accept'));
  assert.ok(!send(p,'accept'));
  assert.ok(!send(p,'claim','basic'));
  brewPill(p,'so-ky',()=>.99,now);
  assert.ok(!send(p,'claim','basic'));
  assert.ok(gatherAlchemyHerb(p,now));
  assert.ok(brewPill(p,'so-ky',()=>0,now).burst);
  assert.deepEqual(orderView(p,now).jobs.map(j=>j.progress),[2,1,1]);
  for (const id of ['herbs','basic','quality']) {
    assert.ok(send(p,'claim',id));
    assert.ok(!send(p,'claim',id));
  }
  assert.equal(orderView(p,now).merit,35);
  assert.ok(send(p,'learn','thanh-tam'));
  assert.ok(!send(p,'learn','tu-khi'));
  const restored=restorePlayer(snapshotPlayer(p)).player;
  const next=now+1000;
  assert.equal(orderDay(next),day+1);
  assert.equal(orderView(restored,next).merit,5);
  assert.deepEqual(orderView(restored,next).known,['thanh-tam']);
  assert.ok(!handleOrder(restored,{action:'accept',day},next,true));
  assert.ok(handleOrder(restored,{action:'accept',day:day+1},next,true));
  assert.deepEqual(orderView(restored,next).jobs.map(j=>j.progress),[0,0,0]);
});

test('Tụ Khí Đan cần học một lần, dùng viên tốt nhất và chặn cộng dồn',()=>{
  const p=create(20);
  assert.equal(brewPill(p,'tu-khi'),false);
  assert.ok(send(p,'learn','tu-khi'));
  assert.ok(!send(p,'learn','tu-khi'));
  brewPill(p,'tu-khi',roll(0),now);
  brewPill(p,'tu-khi',roll(0,.99,0),now);
  assert.ok(!send(p,'use','tu-khi','ha'));
  assert.ok(send(p,'use','tu-khi','thuong'));
  assert.equal(p.cultivation.initiation.stoneTime,150);
  assert.ok(!send(p,'use','tu-khi','ha'));
  assert.equal(pillCount(p,'tu-khi'),1);
});

test('Dược lực giữ qua đăng nhập, chỉ tiêu cho một mẻ hợp lệ kể cả thất bại',()=>{
  let p=create(50);
  for (const id of ['ngung-than','thanh-tam']) {
    assert.ok(send(p,'learn',id));
    brewPill(p,id,roll(0),now);
  }
  assert.ok(send(p,'use','thanh-tam','ha'));
  assert.ok(!send(p,'use','ngung-than','ha'));
  p=restorePlayer(snapshotPlayer(p)).player;
  brewPill(p,'nhap-mon');
  assert.ok(!brewPill(p,'tu-khi'));
  const boosted=brewOdds(p,'so-ky').success;
  brewPill(p,'so-ky',()=>.99,now);
  assert.ok(Math.abs(boosted-brewOdds(p,'so-ky').success-.04)<1e-9);
  assert.ok(send(p,'use','ngung-than','ha'));
  assert.equal(brewPill(p,'so-ky',roll(0),now).xp,7);
  assert.equal(brewOdds(p,'so-ky').effects.xp,0);
});

test('Máy chủ kiểm vị trí thật, từ chối nhận lặp và sửa cống hiến qua tự lưu',()=>{
  const saved={progress:snapshotPlayer(create(),{map:'tong-mon',x:danElder.x,y:danElder.y+20})};
  let state;
  function play(live) {
    const result=applyPlayAction(state,saved,{action:state?'alchemy-order':'claim',tab:'t',hash:'h',now,
      details:{order:{action:'accept',day,merit:999,near:true},live}});
    state=result.state;
    if (result.progress) saved.progress=result.progress;
    return result.view;
  }
  play();
  assert.equal(play({map:'tong-mon',x:600,y:1500}).changed,false);
  assert.ok(play({map:'tong-mon',x:481,y:1500}).changed);
  assert.equal(play().changed,false);
  const incoming=structuredClone(saved.progress);
  incoming.cultivation.initiation.alchemy.orders={merit:999,known:['tu-khi']};
  const p=restorePlayer(protectCultivation(saved.progress,incoming)).player;
  assert.equal(orderView(p,now).merit,0);
  assert.deepEqual(orderView(p,now).known,[]);
});
