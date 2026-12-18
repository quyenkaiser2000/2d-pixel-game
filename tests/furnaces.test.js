import test from 'node:test';
import assert from 'node:assert/strict';
import {activeFurnace,brewOdds,brewPill,furnaceInfo,manageFurnace,restoreAlchemy} from '../src/characters/alchemy.js';
import {restorePlayer,snapshotPlayer} from '../src/characters/player-save.js';
import {applyPlayAction,protectCultivation} from '../scripts/play-session.mjs';

function make(xp=150) {
  return restorePlayer({tier:'luyen-khi-5',currency:{linhThach:1200},
    spiritRoots:{awakened:true,rootIds:['kim']},cultivation:{initiation:{learned:true,element:'kim',
      alchemy:{master:{xp,recipes:{'truc-co':15}},materials:{core:80,frost:80,'tru-dam':10,'bang-tam':10}}}}}).player;
}
const command=(player,id,operation,level=0)=>manageFurnace(player,{id,operation,level});
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8);

test('Nhất phẩm nhận lò kể cả hồ sơ cũ, chưa trang bị không cộng tỷ lệ',()=>{
  const novice=make(39);
  assert.equal(command(novice,'bronze','equip'),false);
  assert.equal(command(novice,'jade','craft'),false);
  const p=make(40);
  assert.ok(furnaceInfo(p,'bronze').owned);
  assert.equal(activeFurnace(p),undefined);
  const original=brewOdds(p,'truc-co');
  assert.ok(command(p,'bronze','equip'));
  close(brewOdds(p,'truc-co').success,original.success+.03);
  assert.ok(command(p,'bronze','remove'));
  assert.deepEqual(brewOdds(p,'truc-co'),original);
});

test('Chế tạo và nâng cấp chỉ tiêu hao một lần, không thiếu nguyên liệu hay vượt +5',()=>{
  const p=make(),a=p.cultivation.initiation.alchemy;
  assert.equal(command(p,'jade','equip'),false);
  assert.equal(command(p,'jade','upgrade'),false);
  assert.equal(command(p,'bad','craft'),false);
  a.materials.frost=1;
  assert.equal(command(p,'jade','craft'),false);
  assert.equal(p.currency.linhThach,1200);
  assert.equal(a.materials['tru-dam'],10);
  a.materials.frost=80;
  assert.ok(command(p,'jade','craft'));
  assert.equal(command(p,'jade','craft'),false);
  assert.equal(p.currency.linhThach,1080);
  assert.equal(a.materials['tru-dam'],7);
  assert.ok(command(p,'bronze','equip'));
  for(let i=0;i<5;i++) {
    assert.ok(command(p,'bronze','upgrade',i));
    assert.equal(command(p,'bronze','upgrade',i),false);
  }
  assert.equal(command(p,'bronze','upgrade',5),false);
  assert.equal(p.currency.linhThach,855);
  assert.equal(a.materials.core,65);
  close(brewOdds(p,'truc-co').success,.70);
  const restored=restorePlayer(snapshotPlayer(p)).player;
  assert.equal(activeFurnace(restored).level,5);
  assert.ok(furnaceInfo(restored,'jade').owned);
  restored.currency.linhThach=0;
  assert.equal(command(restored,'jade','upgrade'),false);
});

test('Ba lò loại trừ nhau, giới hạn tỷ lệ, chỉ đổi Hạ phẩm thành Thượng phẩm',()=>{
  const p=make(1800),a=p.cultivation.initiation.alchemy;
  a.master.recipes['so-ky']=70;
  const odds=()=>brewOdds(p,'so-ky');
  const base=odds(),intro=brewOdds(p,'nhap-mon');
  for(const id of ['bronze','ember','jade']) {
    if (id!=='bronze') assert.ok(command(p,id,'craft'));
    assert.ok(command(p,id,'equip'));
    for(let i=0;i<5;i++) assert.ok(command(p,id,'upgrade',i));
    assert.equal(activeFurnace(p).id,id);
    assert.deepEqual(brewOdds(p,'nhap-mon'),intro);
    assert.equal(odds().success,.97);
    close(odds().burst,id==='ember' ? .345 : base.burst);
    close(odds().quality.thuong,base.quality.thuong+(id==='jade' ? .1 : 0));
    close(odds().quality.cuc,base.quality.cuc);
    close(Object.values(odds().quality).reduce((a,b)=>a+b),1);
  }
  Object.assign(a.materials,{herb:5,'tuyet-lien':1});
  const rolls=[.1,.99,.53];
  assert.equal(brewPill(p,'so-ky',()=>rolls.shift()).quality,'thuong');
});

test('Máy chủ kiểm tra cấp lò, giữ trạng thái qua tự lưu và từ chối dữ liệu giả',()=>{
  const original=snapshotPlayer(make());
  original.location={map:'tieu-vu',x:640,y:450};
  const saved={progress:original};
  let state;
  function play(action,furnace) {
    const result=applyPlayAction(state,saved,{action,details:{furnace},hash:'h',tab:'t',now:1234});
    state=result.state;
    if(result.progress) saved.progress=result.progress;
    return result.view;
  }
  play('claim');
  assert.ok(play('furnace',{operation:'craft',id:'ember',level:0}).changed);
  assert.ok(play('furnace',{operation:'equip',id:'ember',level:0}).changed);
  assert.ok(play('furnace',{operation:'upgrade',id:'ember',level:0}).changed);
  assert.equal(play('furnace',{operation:'upgrade',id:'ember',level:0}).changed,false);
  assert.equal(saved.progress.currency.linhThach,1125);
  assert.equal(activeFurnace(restorePlayer(protectCultivation(saved.progress,original)).player).level,1);
  assert.deepEqual(restoreAlchemy({furnaces:{levels:{jade:9,ember:-1},active:'jade'}}).furnaces,{levels:{},active:null});
});
