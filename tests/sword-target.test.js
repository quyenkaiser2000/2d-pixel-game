import test from 'node:test';
import assert from 'node:assert/strict';
import {pickSwordTarget} from '../src/skills/sword-target.js';
import {pickFlyingSwordTarget} from '../src/skills/flying-sword.js';
import {createCombat} from '../src/skills/combat.js';
import {createSwordsman} from '../src/characters/swordsman.js';
import {createAutoCombat} from '../src/engine/auto-combat.js';
import {presence} from '../src/net/presence.js';
import {createPvp} from '../src/net/pvp.js';
import {seaMapId} from '../src/maps/bac-minh/layout.js';
import {kunBoss} from '../src/maps/bac-minh/boss-rules.js';
import {iceVeinMapId} from '../src/maps/dong-bang-mach/layout.js';
import {iceBatCampEntrance,iceBatIds} from '../src/maps/dong-bang-mach/bat-rules.js';

const origin = {x:0,y:0};

test('Hỗ trợ ngắm chỉ chọn quái hợp lệ gần nhất trong góc 45 độ trước mặt',()=>{
  const aim = {x:8,y:0};
  const nearby = {x:14,y:14};
  const candidates = [
    {x:18,y:11}, {x:-2,y:0}, {x:5,y:6}, {x:4,y:0,key:'p:42'},
    {x:9,y:0,playerTarget:true}, {x:8,y:1,ko:true}, {x:5,y:3,protected:true},
    {x:1,y:0,hp:0}, {x:NaN,y:10}, nearby
  ];
  assert.equal(pickSwordTarget(origin, aim, candidates, 20),nearby);
  assert.equal(pickSwordTarget(origin, aim, candidates, 19),undefined);
  assert.equal(pickSwordTarget(origin, origin, candidates, 20),undefined);
  assert.equal(pickFlyingSwordTarget(origin, aim, candidates),nearby);
  const post = {key:'post:1',x:6,y:1,post:{}};
  assert.equal(pickSwordTarget(origin, aim, [post], 20),undefined);
  assert.equal(pickFlyingSwordTarget(origin, aim, [post]),post);
});

test('Đổi góc ngắm theo hướng chạy chéo và không chọn quái sau vật cản',()=>{
  const right = {x:18,y:0}, down = {x:0,y:25};
  const candidates = [right,down];
  assert.equal(pickSwordTarget(origin,{x:1,y:1},candidates,30),right);
  assert.equal(pickSwordTarget(origin,{x:-1,y:1},candidates,30),down);
  assert.equal(pickSwordTarget(origin,{x:1,y:1},candidates,30,x=>x<10),down);
});

test('Bấm hướng hủy hỗ trợ ngắm ở hang dơi nhưng giữ mục tiêu đã chọn thủ công',t=>{
  const hero = {...iceBatCampEntrance,hp:100};
  const bat = {id:iceBatIds[0],x:hero.x-70,y:hero.y,hp:100,radius:10};
  t.mock.method(presence,'map',()=>iceVeinMapId);
  t.mock.method(presence,'me',()=>({h:hero.hp}));
  t.mock.method(presence,'iceBats',()=>[bat]);
  const pvp = createPvp({hero,hud:{showTarget(){}}});
  t.after(()=>pvp.dispose());
  pvp.acquireBasicAttackTarget();
  assert.equal(pvp.targetDirection(),-1);
  pvp.acquireBasicAttackTarget(1);
  assert.equal(pvp.targetDirection(),0);
  assert.equal(pvp.flyingSwordLock(),undefined);
  pvp.acquireBasicAttackTarget();
  assert.equal(pvp.flyingSwordLock(1),undefined);
  assert.ok(pvp.lockAt(bat.x,bat.y));
  pvp.acquireBasicAttackTarget(1);
  assert.equal(pvp.targetDirection(),-1);
  assert.equal(pvp.flyingSwordLock(1).key,bat.id);
  bat.hp=0;
  assert.equal(pvp.flyingSwordLock(1),undefined);
});

test('Chuyển đánh tay dừng chạy Auto, giữ mục tiêu và Auto tự đánh tiếp sau đó',()=>{
  const hero = {...origin,hp:100};
  const actions = [];
  const session = {
    canAutoCombat:()=>true,autoTarget:()=>({id:'mob',x:160,y:0}),world:{canWalk:()=>true},
    async goTo(){actions.push('walk'); return true;},
    cancelRun(){actions.push('cancel');},clearAutoTarget(){actions.push('unlock');}
  };
  const auto = createAutoCombat(active=>actions.push(active));
  auto.toggle(session);
  auto.tick(0,session,hero,false,()=>false);
  auto.interrupt();
  auto.tick(500,session,hero,false,()=>assert.fail('Auto vẫn đánh'));
  assert.deepEqual(actions,[true,'walk','cancel']);
  assert.equal(auto.active,true);
  auto.tick(2000,session,hero,false,()=>false);
  assert.deepEqual(actions,[true,'walk','cancel','walk']);
});

test('Giữ hướng di chuyển khi gửi vị trí ngay trước đợt phi kiếm và vòng kiếm',t=>{
  const hero = {...origin,hp:100};
  const sent = [], intent = {move:[1,-1]};
  t.mock.method(presence,'publish',(player,combat,now,force,walk)=>{
    assert.equal(player,hero);
    assert.equal(force,true);
    assert.equal(walk,intent);
    sent.push('move');
  });
  t.mock.method(presence,'sendMoonSword',()=>sent.push('moon'));
  t.mock.method(presence,'sendFlyingSwordCast',()=>sent.push('flying'));
  t.mock.method(presence,'sendGuard',()=>sent.push('guard'));
  const pvp = createPvp({hero,walkIntent:()=>intent});
  t.after(()=>pvp.dispose());
  pvp.announceMoonSword();
  pvp.announceFlyingSword({});
  pvp.announceGuard();
  assert.deepEqual(sent,['move','moon','move','flying','move','guard']);
});

test('Ngự Kiếm lấy điểm cắm trên thân boss từ gốc thi triển khi nhân vật chạy ngang',t=>{
  const hero = {x:kunBoss.focus.x-400,y:kunBoss.focus.y,hp:100};
  t.mock.method(presence,'map',()=>seaMapId);
  t.mock.method(presence,'worldBoss',()=>({...kunBoss.home,hp:1000}));
  const pvp = createPvp({hero});
  t.after(()=>pvp.dispose());
  const caster = {...hero};
  const [mark] = pvp.flyingSwordTargets();
  assert.equal(mark.key,kunBoss.id);
  hero.y += 90;
  assert.deepEqual(pvp.flyingSwordTargets(caster),[mark]);
  assert.notDeepEqual(pvp.flyingSwordTargets(),[mark]);
});

test('Thiên Kiếm ưu tiên khóa tay, giữ hướng đã đệm và không tự chuyển sang mục tiêu khác',()=>{
  const axes = {x:1,y:0}, input = {axes:()=>axes};
  const canWalk = ()=>true, leavesFootprint = ()=>false;
  const character = createSwordsman([100,100],canWalk,leavesFootprint,input);
  const back = {key:'left',x:50,y:100}, front = {key:'right',x:175,y:90};
  let lock = back, aim;
  const combat = createCombat(character,{canWalk,leavesFootprint,trainingPosts:[]},input,
    {reducedEffects:{matches:true}},{showStatus(){}},{
      flyingSwordTargets:()=>[back,front],
      flyingSwordLock:()=>lock,
      announceHeavenSword:cast=>{ aim = [cast.x, cast.y]; }
    });
  const cast = ()=>combat.castHeavenSword();
  const locked = combat.captureSwordAim();
  lock=front;
  assert.equal(combat.withSwordAim(locked,cast),false);
  assert.equal(aim,undefined);
  lock=undefined;
  const aimed = combat.captureSwordAim();
  axes.x=-1;
  assert.equal(combat.withSwordAim(aimed,cast),true);
  assert.deepEqual(aim,[front.x,front.y]);
});

test('Đồng bộ khu dùng kiếm kỹ ở Động Băng Mạch và Bắc Minh khi chơi trực tuyến',t=>{
  let map=iceVeinMapId, online=true;
  const hero={x:1680,y:2112,hp:100};
  t.mock.method(presence,'map',()=>map);
  t.mock.method(presence,'serverMotion',()=>online);
  const pvp=createPvp({hero});
  t.after(()=>pvp.dispose());
  assert.equal(pvp.inSwordCastZone(),false);
  Object.assign(hero,iceBatCampEntrance);
  assert.ok(pvp.inSwordCastZone());
  map=seaMapId;
  assert.equal(pvp.inSwordCastZone(),false);
  Object.assign(hero,kunBoss.focus);
  assert.ok(pvp.inSwordCastZone());
  online=false;
  Object.assign(hero,origin);
  assert.ok(pvp.inSwordCastZone());
});

test('Ngắm cá từ bờ cho phép đường kiếm qua nước nhưng không qua vách',()=>{
  const aim={x:1,y:0},bank=x=>x<16;
  const fish={key:'van-moc-normal-2:9',x:48,y:0,hp:10,crossWater:x=>x>=16};
  assert.equal(pickSwordTarget(origin,aim,[fish],80,bank),fish);
  assert.equal(pickSwordTarget(origin,aim,[{...fish,crossWater:x=>x>=24}],80,bank),undefined);
  assert.equal(pickSwordTarget(origin,aim,[{...fish,crossWater:undefined}],80,bank),undefined);
});
