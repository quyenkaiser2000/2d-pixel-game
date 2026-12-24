import test from 'node:test';
import assert from 'node:assert/strict';
import {createSwordsman} from '../src/characters/swordsman.js';
import {directionFromVector} from '../src/characters/directions.js';
import {createCombat} from '../src/skills/combat.js';
import {createSwordControls} from '../src/skills/sword-action-buffer.js';
import {createSkillCasting} from '../src/skills/skill-casting.js';
import {getSkillCatalog} from '../src/skills/skill-catalog.js';
import {createSwordAim,swordAimProfile} from '../src/skills/sword-aim.js';
import {riftRange,swordArts} from '../src/skills/sword-arts.js';
import {phaPhongKiemEffect} from '../src/skills/pha-phong-kiem.js';
import {heavenBladeEffect} from '../src/skills/heaven-blade.js';

function setup(options={},terrain={}) {
  const axes={x:0,y:0}, input={axes:()=>axes};
  const world={canWalk:()=>true,leavesFootprint:()=>false,mapWidth:1200,mapHeight:1200,trainingPosts:[],...terrain};
  const actor=createSwordsman([500,500],world.canWalk,world.leavesFootprint,input);
  const hud={showStatus(){}};
  const fx={update(){},burst(){},scatterPowder(){},beginSwordWind(){},impact:{force:0},reducedEffects:{matches:true}};
  const combat=createCombat(actor,world,input,fx,hud,options);
  const controls=createSwordControls(combat,actor.hero,{cancel(){}},{knockedOut:()=>false},input,hud);
  const casting=createSkillCasting();
  const {hero}=actor;
  const skill=action=>getSkillCatalog('kiem-tu').find(entry=>entry.action===action);
  const use=(aim,cast)=>casting.castSkill(hero,skill(aim.action),()=>cast(aim));
  return {hero,axes,combat,controls,skill,casting,use,preview:controls.previewSwordAim,quick:controls.quickSwordAim};
}

test('Đúng mười sáu kiếm kỹ hỗ trợ ngắm, bấm nhanh vẫn dùng dữ liệu kỹ năng gốc',()=>{
  const book=getSkillCatalog('kiem-tu');
  assert.deepEqual(book.filter(skill=>swordAimProfile(skill.action)).map(s=>s.action).sort(),
    ['chu-thien-kiem-tran','flying-sword','heaven-blade','heaven-sword','kiem-quang-phan-hoa','kinh-hong-nhat-thuan','luu-tinh-kiem',
      'myriad-swords','nhat-kiem-khai-thien','phong-loi-bo-kiem','rift-slash','star-vortex','sword-lunge','sword-sweep','thien-ha-dao-quyen','truy-tinh-kiem']);
  const {controls,combat,hero,casting,skill}=setup();
  assert.ok(casting.castSkill(hero,skill('sword-lunge'),controls.castSwordLunge));
  assert.equal(combat.dash.swordTravel,phaPhongKiemEffect.distance);
});

test('Nhất Kiếm Cách Thế tăng tầm theo lực, đổi trục theo thao tác và dừng trước vật cản',()=>{
  const hero={x:500,y:500}, action='rift-slash';
  const world={canWalk:x=>x<611};
  const {previewSwordAim,quickSwordAim,resolve}=createSwordAim(hero,world,()=>[],()=>{},()=>({x:0,y:1}));
  for (const charge of [0,.5,1]) {
    const aim=quickSwordAim(action,charge);
    assert.deepEqual(aim.end,{x:500,y:500+riftRange(charge),blocked:false});
    assert.equal(aim.charge,charge);
    assert.deepEqual(resolve(action,aim),{x:0,y:1});
  }
  const east={x:600,y:500};
  const full=previewSwordAim(action,east,2);
  assert.equal(full.charge,1);
  assert.deepEqual(full.end,{x:610,y:500,blocked:true});
  assert.deepEqual(resolve(action,full),{x:1,y:0});
  assert.equal(previewSwordAim(action,east,NaN).valid,false);
  hero.x=610;
  assert.equal(previewSwordAim(action,{x:650,y:500},1).valid,false);
});

test('Vạn Kiếm và Tinh Hà phân biệt điểm thả cố định với mục tiêu khóa di chuyển',()=>{
  const hero={x:500,y:500};
  const world={canWalk:()=>true,mapWidth:1024,mapHeight:1024};
  for (const action of ['myriad-swords','star-vortex']) {
    const {range}=swordArts[action].effect;
    const target={x:500+range,y:500,key:'wolf'};
    const {previewSwordAim,quickSwordAim,resolve}=createSwordAim(hero,world,()=>[target],()=>target);
    const tap=quickSwordAim(action);
    const drag=previewSwordAim(action,target);
    target.x--;
    assert.deepEqual(resolve(action,drag),{x:500+range,y:500});
    assert.equal(resolve(action,tap),target);
    target.x=501+range;
    assert.equal(resolve(action,tap),undefined);
    assert.equal(previewSwordAim(action,target).valid,false);
    assert.equal(quickSwordAim(action),undefined);
  }
});

test('Hướng do người chơi kéo độc lập với hướng chạy và Q, trùng hướng phát qua mạng',()=>{
  const axis={x:12/13,y:-5/13},point={x:560,y:475};
  for (const action of ['sword-lunge','heaven-blade']) {
    let sent;
    const {controls,preview,hero,axes,combat}=setup({
      flyingSwordLock:()=>assert.fail('đọc khóa khi đã có hướng'),targetDirection:()=>assert.fail('đổi hướng theo Q'),
      pvpActive:()=>true,hasPvpOpponent:()=>true,
      announceSwordLunge:(direction,aim,manual)=>{ sent={direction,aim,manual}; },
      announceHeavenBlade:cast=>{sent=cast;}
    });
    axes.x=-1;
    assert.equal(preview(action,hero).valid,false);
    const aim=preview(action,point);
    assert.ok(aim.valid);
    assert.deepEqual(aim.axis,axis);
    const length=action==='sword-lunge'?phaPhongKiemEffect.distance:heavenBladeEffect.length;
    assert.ok(Math.abs(Math.hypot(aim.end.x-hero.x,aim.end.y-hero.y)-length)<1e-6);
    const cast=action==='sword-lunge'?controls.castSwordLunge:controls.castHeavenBlade;
    assert.ok(cast(aim));
    assert.equal(sent.direction,directionFromVector(axis.x,axis.y));
    assert.deepEqual(sent.aim,axis);
    if (action==='sword-lunge') {
      assert.equal(sent.manual,true);
      assert.equal(combat.dash.swordTravel,length);
    } else assert.equal(sent.pvp,true);
  }
});

test('Đường Phá Phong dừng tại vật cản, điểm xuất phát bị chắn không tiêu hao',()=>{
  const {controls,hero,preview,use,casting,skill}=setup({}, {canWalk:x=>x<548});
  const aim=preview('sword-lunge',{x:620,y:500});
  assert.ok(aim.valid && aim.end.blocked && aim.end.x<548 && aim.end.x>=545);
  const qi=hero.qi;
  hero.x=547;
  assert.equal(preview('sword-lunge',{x:620,y:500}).valid,false);
  assert.equal(use(aim,controls.castSwordLunge),false);
  assert.equal(casting.remaining(hero.player,skill(aim.action).id),0);
  assert.equal(hero.qi,qi);
  hero.x=500;
  assert.ok(use(aim,controls.castSwordLunge));
  controls.advanceCombat(.35);
  assert.ok(hero.x<548 && Math.abs(hero.x-aim.end.x)<2.5);
});

test('Thiên Kiếm giữ nguyên tâm đánh khi người chơi đổi Q trong lúc đệm',()=>{
  for (const action of ['heaven-sword']) {
    const sends=[];
    const {controls,preview,hero,axes,use,skill}=setup({
      flyingSwordLock:()=>assert.fail('Q không được đổi đích của lệnh kéo'),
      announceHeavenSword:c=>sends.push(c)
    });
    const cast=controls.castHeavenSword;
    const start=hero.qi;
    controls.attack();
    controls.advanceCombat(.08);
    const point={x:548.6,y:471.8};
    const aim=preview(action,point);
    point.x=600;
    assert.ok(aim.valid);
    assert.equal(use(aim,cast),false);
    assert.equal(controls.swordActions.queue(action,()=>use(aim,cast),0,aim),true);
    axes.y=1;
    controls.advanceCombat(.18);
    assert.equal(sends.length,1);
    assert.deepEqual([sends[0].x,sends[0].y],[548.6,471.8]);
    assert.ok(hero.y>500);
    assert.equal(hero.qi,start-skill(action).qiCost);
    assert.equal(controls.queuedAction(),undefined);
  }
});

test('Hoành Tảo quét theo hướng kéo, bấm nhanh thì quét về mục tiêu khóa và báo khi ngoài tầm',()=>{
  const sends=[], lock={key:'wolf',x:580,y:500,radius:12};
  const {controls,hero,casting,skill}=setup({flyingSwordLock:()=>lock,announceSwordSweep:c=>sends.push(c)});
  const cost=hero.qi, sweep=skill('sword-sweep');
  lock.x=700;
  assert.equal(casting.castSkill(hero,sweep,()=>controls.castSwordSweep()),false);
  assert.equal(hero.qi,cost);
  lock.x=580;
  assert.ok(casting.castSkill(hero,sweep,()=>controls.castSwordSweep()));
  assert.deepEqual(sends[0].axis,{x:1,y:0});
  const other=setup({announceSwordSweep:c=>sends.push(c)});
  assert.ok(other.use(other.preview('sword-sweep',{x:500,y:400}),other.controls.castSwordSweep));
  assert.deepEqual(sends[1].axis,{x:0,y:-1});
});

test('Tâm ngoài bản đồ, ra khỏi tầm lúc nhả và vùng cấm không tiêu hao hoặc chờ chiêu',()=>{
  for (const action of ['heaven-sword']) {
    let zone=true;
    const {hero,controls,preview,casting,skill,use}=setup({
      inSwordCastZone:()=>zone,announceHeavenSword:()=>assert.fail()
    }, {mapHeight:525});
    const qi=hero.qi;
    const cast=controls.castHeavenSword;
    const far=preview(action,{x:670,y:500});
    assert.equal(far.valid,false);
    assert.equal(preview(action,{x:500,y:526}).valid,false);
    assert.equal(controls.swordActions.queue(action,()=>use(far,cast),.12,far),false);
    const aim=preview(action,{x:658,y:500});
    assert.ok(aim.valid);
    hero.x-=10;
    assert.equal(use(aim,cast),false);
    hero.x+=10;
    zone=false;
    assert.equal(use(aim,cast),false);
    assert.equal(casting.remaining(hero.player,skill(action).id),0);
    assert.equal(hero.qi,qi);
    assert.equal(controls.queuedAction(),undefined);
  }
});

test('Phi Hồng khóa đúng người trong nhóm quái, theo ID đã thả và bỏ qua người đang được bảo hộ',()=>{
  let volley;
  const protectedPlayer={key:'p:protected',x:580,y:500,protected:true};
  const player={key:'p:3',x:585,y:500,hp:150};
  const mob={key:'wolf',x:555,y:500};
  const {controls,preview,quick}=setup({
    flyingSwordTargets:(_,include)=>include ? [mob,protectedPlayer,player] : [mob],
    flyingSwordLock:()=>mob,announceFlyingSword:cast=>{volley=cast;},pvpActive:()=>true
  });
  assert.equal(quick('flying-sword').target.key,'wolf');
  const aim=preview('flying-sword',{x:580,y:482});
  assert.equal(aim.target.key,'p:3');
  assert.equal(controls.castFlyingSword(aim),true);
  assert.equal(volley.targetKey,player.key);
  assert.equal(volley.pvp,true);
  player.x=590;
  assert.deepEqual(volley.aimPoint(),{x:590,y:500,key:player.key});
});

test('Phi Hồng không đổi đích, không tiêu hao khi mục tiêu bị mất hoặc ra ngoài tầm',()=>{
  const wolf={key:'wolf',x:455,y:500,hp:1};
  let targets=[wolf];
  const {controls,preview,quick,hero,casting,skill,use}=setup({
    flyingSwordTargets:()=>targets,announceFlyingSword:()=>assert.fail()
  });
  const action='flying-sword', cost=hero.qi;
  const aim=preview(action,wolf);
  assert.equal(aim.target.key,'wolf');
  assert.equal(preview(action,{x:530,y:500}).valid,false);
  assert.equal(quick('heaven-sword').target.key,'wolf');
  targets=[{...wolf,key:'p:2'}];
  assert.equal(quick(action),undefined);
  assert.equal(quick('sword-sweep'),undefined);
  assert.equal(use(aim,controls.castFlyingSword),false);
  for (const changes of [{hp:0},{ko:true},{x:680},{protected:true}]) {
    targets=[{...wolf,...changes}];
    assert.equal(use(aim,controls.castFlyingSword),false);
  }
  assert.equal(controls.queuedAction(),undefined);
  assert.equal(casting.remaining(hero.player,skill(action).id),0);
  assert.equal(hero.qi,cost);
});

test('Phi Hồng kiểm tra đường ngắm lần nữa khi kẻ địch đi qua vật cản lúc đệm',()=>{
  const mob={key:'wolf',x:545,y:500};
  const {controls,preview,use,hero}=setup({
    flyingSwordTargets:()=>[mob],announceFlyingSword:()=>assert.fail()
  },{canWalk:x=>x<560 || x>570});
  const qi=hero.qi;
  const aim=preview('flying-sword',mob);
  assert.ok(aim.valid);
  mob.x=600;
  assert.equal(preview('flying-sword',mob).valid,false);
  assert.equal(use(aim,controls.castFlyingSword),false);
  assert.equal(hero.qi,qi);
});

test('Bấm nhanh dùng đúng mục tiêu Q, kể cả khi quái khác gần hơn',()=>{
  const nearer={key:'wolf',x:530,y:500};
  const locked={key:'p:1',x:372,y:500};
  const {quick,controls}=setup({flyingSwordTargets:()=>[nearer,locked],flyingSwordLock:direction=>{
    assert.equal(direction,undefined);
    return locked;
  },announceHeavenSword:cast=>assert.equal(cast.x,locked.x)});
  const aim=quick('heaven-sword');
  assert.equal(aim.target.key,locked.key);
  locked.x=377;
  assert.ok(controls.castHeavenSword(aim));
});

test('Phi Hồng kiểm tra tầm ở mép boss, cho chọn cọc trong sân tập và không tự lôi người chơi vào PK',()=>{
  const boss={key:'con',x:640,y:500,aimX:730,aimY:500,radius:100};
  const post={x:460,y:500};
  let open=true;
  const {quick,preview}=setup({flyingSwordTargets:()=>[boss,{key:'p:9',x:490,y:500}]},
    {trainingPosts:[post],canLockTraining:()=>open});
  const aim=preview('flying-sword',{x:645,y:500});
  assert.equal(aim.target.key,'con');
  assert.equal(aim.target.x,boss.aimX);
  assert.equal(quick('flying-sword').target.key,'post:0');
  assert.equal(quick('heaven-sword').target.key,'con');
  assert.equal(preview('flying-sword',{x:460,y:465}).target.key,'post:0');
  open=false;
  assert.equal(preview('flying-sword',{x:460,y:465}).valid,false);
});
