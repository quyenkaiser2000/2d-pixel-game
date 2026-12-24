import assert from 'node:assert/strict';
import {test} from 'node:test';
import {cameraKick,kickCamera,stopCameraKick} from '../src/effects/camera-kick.js';
import {centeredView} from '../src/engine/player-camera.js';
import {createHuntReactions,huntFlash,huntRecoil} from '../src/maps/hunt-reactions.js';
import {impactFrame,impactTurn} from '../src/effects/impact-art.js';
import {swordHitDisplacement,swordHitShake} from '../src/characters/hit-poses.js';
import {graphics} from '../src/engine/graphics.js';

const right={x:1,y:0};

test('Rung màn hình đẩy theo hướng chém rồi về đúng chỗ, không vượt mép bản đồ',t=>{
  t.after(stopCameraKick);
  assert.deepEqual(cameraKick(0),{x:0,y:0});
  kickCamera(right,4,.2,{},1000);
  assert.ok(cameraKick(1000).x>3.9);
  assert.ok(Math.abs(cameraKick(1150).x)<1);
  assert.deepEqual(cameraKick(1200),{x:0,y:0});
  kickCamera(right,50,.2,{},2000);
  assert.ok(cameraKick(2000).x<=6.5);
  // Cú nhẹ không cắt ngang cú nặng còn đang rung.
  kickCamera({x:0,y:1},1,.2,{},2010);
  assert.ok(cameraKick(2010).x>4);
  stopCameraKick();
  kickCamera(right,5,10,{},performance.now());
  assert.equal(centeredView({x:10,y:10},640,360,2000,1200,2).cx,0);
  assert.ok(centeredView({x:1000,y:600},640,360,2000,1200,2).cx>683);
  stopCameraKick();
  assert.equal(centeredView({x:1000,y:600},640,360,2000,1200,2).cx,680);
});

test('Tắt Rung màn hình hoặc giảm chuyển động thì khung nhìn đứng yên',t=>{
  const shake=graphics.shake;
  t.after(()=>{ graphics.shake=shake; stopCameraKick(); });
  kickCamera(right,4,.2,{reduced:true},0);
  assert.deepEqual(cameraKick(1),{x:0,y:0});
  graphics.shake=false;
  kickCamera(right,4,.2,{},0);
  assert.deepEqual(cameraKick(1),{x:0,y:0});
});

test('Quái trúng đòn bật ra xa người chém rồi về chỗ cũ, chết thì văng, boss chỉ nhúc nhích',()=>{
  const hero={x:0,y:0}, mob={id:'a',x:40,y:0,dx:-1,dy:0,hp:100,maxHp:100}, reactions=createHuntReactions();
  assert.equal(reactions.read(mob,hero,0),undefined);
  const light=reactions.read({...mob,hp:95},hero,100);
  assert.deepEqual([light.kind,light.axis,light.heavy],['light',{x:1,y:0},false]);
  assert.equal(reactions.read({...mob,hp:95},hero,120),light);
  // Nhịp nhỏ sát nhau không khởi động lại; cú nặng thì có.
  assert.equal(reactions.read({...mob,hp:93},hero,150),light);
  const heavy=reactions.read({...mob,hp:60},hero,170);
  assert.equal(heavy.kind,'heavy');
  const peak=Math.max(...Array.from({length:60},(_,i)=>huntRecoil(heavy,i*5).x));
  assert.ok(peak>10 && peak<18,String(peak));
  assert.ok(huntRecoil(heavy,10).x<peak*.4);
  assert.deepEqual(huntRecoil(heavy,400),{x:0,y:0,lift:0});
  assert.deepEqual(huntRecoil(heavy,60,true),{x:0,y:0,lift:0});
  // Khuất tầm nhìn rồi quay lại: máu đã mất từ trước không diễn thành cú trúng mới.
  assert.equal(reactions.read({...mob,hp:20},hero,900),undefined);
  const dead=reactions.read({...mob,hp:0},hero,920);
  assert.ok(dead.dying && huntRecoil(dead,400).x>20);
  assert.equal(reactions.read({...mob,hp:0},hero,1500),undefined);
  reactions.read({...mob,id:'boss',hp:16000,maxHp:16000},hero,0,{boss:true});
  const boss=reactions.read({...mob,id:'boss',hp:15500,maxHp:16000},hero,50,{boss:true});
  assert.ok(boss.heavy && boss.reach<=4);
  assert.ok(huntFlash(boss,0)<huntFlash(heavy,0));
  assert.equal(huntFlash(heavy,200),0);
});

test('Người trúng đòn khựng rồi mới bật lùi, đòn nặng lùi xa hơn đòn nhẹ',()=>{
  const heavy={heavy:true}, light={};
  assert.equal(swordHitDisplacement(heavy,0,265),0);
  assert.ok(swordHitDisplacement(heavy,40,225)<4);
  assert.ok(swordHitDisplacement(heavy,95,170)>14);
  assert.ok(swordHitDisplacement(light,65,120)<10);
  assert.notEqual(swordHitShake(heavy,0),swordHitShake(heavy,17));
  assert.equal(swordHitShake(heavy,60),0);
  assert.equal(swordHitShake({pulse:true},0),0);
});

test('Hình va chạm chọn đúng khung và đúng hướng',()=>{
  const ends=[10,20,30];
  assert.deepEqual([-1,0,9,10,29,30].map(age=>impactFrame(ends,age)),[-1,0,0,1,2,-1]);
  assert.deepEqual([[1,0],[0,1],[-1,0],[0,-1],[1,-1]].map(([x,y])=>impactTurn({x,y})),[0,2,4,6,7]);
});
