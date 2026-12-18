import test from 'node:test';
import assert from 'node:assert/strict';
import {alchemyStudy,learnAlchemy,brewOdds,brewPill,recipeMastery,alchemistTrial,promoteAlchemist} from '../src/characters/alchemy.js';
import {restorePlayer,snapshotPlayer} from '../src/characters/player-save.js';
import {applyPlayAction,protectCultivation} from '../scripts/play-session.mjs';

const create=(master={xp:400},furnaces)=>restorePlayer({tier:'luyen-khi-7',spiritRoots:{awakened:true,rootIds:['kim']},
  cultivation:{initiation:{learned:true,element:'kim',alchemy:{master,furnaces,materials:{herb:100,core:30,'tuyet-lien':30}}}}}).player;
const skill=(p,id,level=0)=>learnAlchemy(p,{kind:'art',id,level});
const choose=(p,id)=>learnAlchemy(p,{kind:'school',id});
const roll=(...values)=>()=>values.shift()??.99;
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-9);

test('Phẩm cũ cấp bù điểm, không cộng lại khi đăng nhập, kiểm tra điều kiện và cấp tối đa',()=>{
  assert.equal(skill(create({xp:39}),'fire'),false);
  const low=create({xp:40});
  assert.ok(skill(low,'fire'));
  assert.equal(skill(low,'split'),false);
  assert.ok(skill(low,'fire',1));
  assert.equal(skill(low,'herbs'),false);
  const p=create();
  assert.equal(alchemyStudy(p).points,6);
  assert.equal(skill(p,'refine'),false);
  assert.equal(skill(p,'unknown'),false);
  for(let i=0;i<3;i++) assert.ok(skill(p,'condense',i));
  assert.equal(skill(p,'condense',3),false);
  assert.ok(skill(p,'refine'));
  const restored=restorePlayer(snapshotPlayer(p)).player;
  assert.equal(alchemyStudy(restored).points,2);
  assert.equal(skill(restored,'refine'),false);
  assert.equal(alchemyStudy(restored).points,2);
});

test('Khảo hạch tăng đúng hai điểm và chỉ cho phép một chuyên môn từ Tam phẩm',()=>{
  const p=create({xp:400,grade:2,recipes:{'so-ky':6,'ho-mach':1},best:{'so-ky':'trung','ho-mach':'thuong'}});
  assert.equal(choose(p,'healer'),false);
  assert.ok(skill(p,'fire'));
  assert.ok(alchemistTrial(p).ready);
  assert.ok(promoteAlchemist(p,3));
  assert.equal(alchemyStudy(p).points,5);
  assert.equal(choose(p,'invalid'),false);
  assert.ok(choose(p,'healer'));
  assert.equal(choose(p,'pyro'),false);
  assert.equal(alchemyStudy(restorePlayer(snapshotPlayer(p)).player).school.id,'healer');
  close(brewOdds(p,'so-ky').success,.78+.09+.03+.02+.03);
});

test('Dược Lý cứu phần bị mất, Đan Tâm tích kinh nghiệm lẻ qua bản lưu, không áp dụng bài hướng dẫn',()=>{
  let p=create();
  skill(p,'herbs');
  skill(p,'heart');
  choose(p,'healer');
  const fail=brewPill(p,'so-ky',roll(.99,.1,.9,.1,.9));
  assert.equal(fail.success,false);
  assert.deepEqual(fail.refund,{herb:2,core:1});
  assert.equal(brewPill(p,'nhap-mon',()=>0).xp,2);
  p=restorePlayer(snapshotPlayer(p)).player;
  assert.equal(p.cultivation.initiation.alchemy.master.carry,15);
  const normal=()=>brewPill(p,'so-ky',()=>.5).xp;
  assert.deepEqual([normal(),normal(),normal()],[6,6,7]);
});

test('Tinh Luyện chỉ nâng một phẩm, ghi nhận thành tích và áp dụng cho cả mẻ bạo đan',()=>{
  const p=create();
  skill(p,'condense');
  skill(p,'refine');
  choose(p,'sage');
  const odds=brewOdds(p,'so-ky');
  close(odds.quality.cuc,odds.base.thuong*.09);
  const batch=brewPill(p,'so-ky',roll(.2,.01,.6,.01,.01));
  assert.ok(batch.burst && batch.refined);
  assert.equal(batch.quality,'cuc');
  assert.equal(recipeMastery(p,'so-ky').best,'cuc');
  assert.equal(p.cultivation.initiation.alchemy.graded['so-ky'].cuc,2);
  assert.equal(brewPill(p,'so-ky',roll(.1,.99,.99,0)).quality,'trung');
});

test('Ngũ phẩm cộng dồn với lò +5 vẫn đúng trần và tổng xác suất bằng 1',()=>{
  for (const id of ['bronze','ember','jade']) {
    const p=create({xp:1800,recipes:{'so-ky':70}},{levels:{[id]:5},active:id});
    const keys=id==='jade'?['condense','refine']:['fire','split'];
    for (const key of keys) for(let i=0;i<3;i++) assert.ok(skill(p,key,i));
    assert.ok(choose(p,id==='jade'?'sage':'pyro'));
    const odds=brewOdds(p,'so-ky');
    assert.equal(odds.success,.97);
    if(id==='ember') assert.equal(odds.burst,.35);
    for (const dist of [odds.base,odds.quality]) {
      assert.ok(Object.values(dist).every(n=>n>=0));
      close(Object.values(dist).reduce((a,b)=>a+b),1);
    }
  }
});

test('Máy chủ chặn yêu cầu lặp và không nhận điểm, chuyên môn giả từ tự lưu',()=>{
  const original=snapshotPlayer(create());
  original.location={map:'tieu-vu',x:640,y:450};
  const saved={progress:original};
  let state;
  function play(study) {
    const result=applyPlayAction(state,saved,{action:study?'alchemy-study':'claim',tab:'tab',hash:'h',now:1000,details:{study}});
    state=result.state;
    if (result.progress) saved.progress=result.progress;
    return result.view;
  }
  play();
  const cmd={kind:'art',id:'fire',level:0,points:100};
  assert.ok(play(cmd).changed);
  assert.equal(play(cmd).changed,false);
  assert.equal(play({...cmd,level:5}).changed,false);
  original.cultivation.initiation.alchemy.master={xp:1800,grade:5,school:'sage'};
  const verified=alchemyStudy(restorePlayer(protectCultivation(saved.progress,original)).player);
  assert.equal(verified.school,null);
  assert.equal(verified.points,5);
});
