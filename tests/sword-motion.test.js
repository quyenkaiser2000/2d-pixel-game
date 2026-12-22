import test from 'node:test';
import assert from 'node:assert/strict';
import {createSwordsman} from '../src/characters/swordsman.js';
import {createAutoRun} from '../src/engine/walking-route.js';
import {createCombat} from '../src/skills/combat.js';
import {techniques} from '../src/skills/sword-combo.js';
import {createSwordControls} from '../src/skills/sword-action-buffer.js';
import {createSkillCasting} from '../src/skills/skill-casting.js';
import {getSkillCatalog} from '../src/skills/skill-catalog.js';
import {castLockDuration} from '../src/skills/sword-motion.js';

function rig(options={},posts=[]) {
  const axes={x:0,y:0};
  const input={axes:()=>axes};
  const world={canWalk:()=>true,leavesFootprint:()=>false,mapWidth:2000,mapHeight:2000,trainingPosts:posts};
  const route=createAutoRun(world);
  const actor=createSwordsman([500,500],world.canWalk,world.leavesFootprint,input,undefined,undefined,undefined,route);
  const {hero}=actor;
  const hud={showStatus(){}};
  const effects={update(){},burst(){},scatterPowder(){},beginSwordWind(){},impact:{force:0},reducedEffects:{matches:true}};
  const combat=createCombat(actor,world,input,effects,hud,options);
  const controls=createSwordControls(combat,hero,route,{knockedOut:()=>false},input,hud);
  function advance(seconds,hz=60) {
    for (let i=0;i<Math.round(seconds*hz);i++) controls.advanceCombat(1/hz);
  }
  return {hero,combat,controls,axes,advance,route,input};
}

test('Đã xuống thú ngay khi gửi tư thế đầu tiên của Ngự Kiếm và Hộ Thể',()=>{
  for (const [method,announce] of [['castFlyingSword','announceFlyingSword'],['castSwordGuard','announceGuard']]) {
    const sent=[];
    const {hero,combat,controls}=rig({[announce]:()=>sent.push(hero.mounted)});
    assert.equal(combat.toggleMount,undefined);
    hero.mounted='con-bac-minh'; // A stale local pose from before the conversion.
    assert.ok(hero.mounted);
    assert.ok(controls[method]());
    assert.deepEqual(sent,[undefined]);
  }
});

test('Chạy ngang trong cả ba thức vẫn chém về mục tiêu và không cộng dồn bước đâm',()=>{
  for (const hz of [30,60,120]) {
    const hits=[];
    const {hero,combat,controls,axes,advance}=rig({targetDirection:()=>-2,
      hitEnemy:(technique,axis)=>{hits.push([technique.id,axis.y,hero.x]);return true;}});
    axes.x=1;
    for (let i=0;i<3;i++) assert.equal(controls.attack(),true);
    let x=hero.x;
    for (let i=0;i<Math.ceil(1.1*hz);i++) {
      advance(1/hz,hz);
      assert.ok(hero.x>x);
      assert.equal(hero.y,500);
      if (combat.fight.index>=0) assert.equal(hero.direction,-2);
      x=hero.x;
    }
    assert.equal(combat.fight.index,-1);
    assert.deepEqual(hits.map(([id,y])=>[id,y]),techniques.map(t=>[t.id,-1]));
    assert.ok(hits[0][2]>500 && hits[0][2]<520);
  }
});

test('Bước chém tại chỗ chạm cùng vị trí ở 30, 60 và 120 Hz',()=>{
  function positions(hz) {
    const contact=[];
    const {hero,controls,advance}=rig({hitEnemy:()=>{contact.push(Math.round(hero.y*100));return true;}});
    for (const _ of techniques) controls.attack();
    advance(1.2,hz);
    assert.equal(contact.length,3);
    return contact;
  }
  assert.deepEqual(positions(30),positions(60));
  assert.deepEqual(positions(60),positions(120));
});

test('Chốt tâm khi vận chiêu, trả bước chân độc lập với quyền tung chiêu tiếp',()=>{
  for (const [method,action] of [['castMoonSword','moon-sword'],['castFlyingSword','flying-sword'],
      ['castSwordSweep','sword-sweep'],['castHeavenSword','heaven-sword'],['castSwordDomain','sword-domain'],
      ['castHeavenBlade','heaven-blade']]) {
    const {hero,combat,controls,advance,axes}=rig();
    axes.x=1;
    assert.ok(controls[method](),method);
    const length=castLockDuration[action];
    advance(.2);
    assert.equal(combat.spiritCasterPose().action,action);
    assert.equal(controls.attack(),false);
    if (action==='sword-domain') {
      assert.equal(hero.x,500);
      assert.ok(combat.spiritCasterPose().height>0);
    } else assert.ok(hero.x>500,action);
    const initial=hero.x;
    advance(length-.25);
    assert.ok(hero.x>initial,action);
    assert.equal(controls.attack(),false);
    advance(.09);
    assert.equal(controls.attack(),true);
  }
});

test('Lệnh đệm ở PvE thay nhát chém kế tiếp sau khi trúng, lướt bị từ chối không xóa lệnh',()=>{
  const {combat,controls,advance,hero}=rig({hitEnemy:()=>true});
  controls.attack();
  controls.attack();
  advance(.10);
  assert.equal(controls.castMoonSword(),false);
  assert.ok(controls.swordActions.queue('moon-sword',controls.castMoonSword));
  hero.stamina=0;
  controls.dash();
  assert.equal(controls.queuedAction(),'moon-sword');
  advance(.15);
  assert.equal(combat.fight.hits,1);
  assert.equal(combat.fight.index,-1);
  assert.equal(combat.spiritCasterPose().action,'moon-sword');
  assert.equal(controls.queuedAction(),undefined);
});

test('Không nhân đôi sát thương hoặc tiêu hao khi nhận lệnh trước lúc hết hồi chiêu',t=>{
  let now=0;
  t.mock.method(performance,'now',()=>now);
  const {hero,controls,combat}=rig();
  const skill=getSkillCatalog('kiem-tu').find(s=>s.action==='sword-lunge');
  const book=createSkillCasting();
  const cast=()=>book.castSkill(hero,skill,controls.castSwordLunge);
  const start=hero.qi;
  assert.ok(cast());
  controls.advanceCombat(.4);
  now=skill.cooldown*1000-220;
  const queue=()=>controls.swordActions.queue(skill.action,cast,book.remaining(hero.player,skill.id));
  assert.equal(queue(),false);
  now+=100;
  assert.ok(queue());
  controls.advanceCombat(.02);
  assert.equal(hero.qi,start-skill.qiCost);
  now+=120;
  controls.advanceCombat(.02);
  assert.equal(hero.qi,start-2*skill.qiCost);
  assert.ok(combat.dash.swordLunge);
  assert.equal(controls.swordActions.action,undefined);
});

test('Giữ đường chạy bằng chuột khi chém, hủy khi lướt và giữ nguyên khóa tay',async()=>{
  const {controls,combat,hero,route,advance}=rig({targetDirection:()=>-1});
  assert.ok(await route.goTo(hero,650,500,{manual:true}));
  controls.attack();
  advance(.2);
  assert.equal(hero.direction,-1);
  assert.ok(hero.x>500 && hero.destination);
  controls.dash();
  advance(.05);
  assert.ok(combat.dash.active);
  assert.equal(hero.destination,undefined);
});

test('Nhảy đệm và chém khi đáp, mất focus không được tự nối đòn',()=>{
  const {combat,controls,advance,hero}=rig();
  controls.attack();
  advance(.1);
  controls.jump();
  assert.equal(controls.queuedAction(),'jump');
  advance(.16);
  assert.ok(hero.jumpProgress>0);
  controls.attack();
  assert.equal(controls.queuedAction(),'basic-attack');
  controls.clearInputs();
  advance(.55);
  assert.equal(combat.fight.index,-1);
  assert.equal(controls.queuedAction(),undefined);
});

test('Đang di chuyển, bật hộ thể không thay đổi tâm và tư thế vận kiếm',()=>{
  const {combat,controls,hero,axes,advance}=rig();
  axes.x=1;
  assert.ok(controls.castFlyingSword());
  const direction=hero.direction;
  axes.x=-1;
  advance(.5);
  assert.ok(controls.castSwordGuard());
  assert.ok(controls.castGuardianSword());
  assert.equal(combat.spiritCasterPose().action,'flying-sword');
  assert.equal(hero.direction,direction);
  assert.ok(hero.x<500);
  advance(.94);
  assert.ok(controls.swordActions.queue('basic-attack',controls.attack));
  advance(.15);
  assert.equal(combat.fight.index,0);
  assert.equal(hero.direction,-1);
});

test('Ngoài khu giao chiến không trừ chân khí hoặc hồi chiêu và vẫn có thể nhảy, lướt, chém',()=>{
  const {hero,controls,combat}=rig({inSwordCastZone:()=>false});
  const book=createSkillCasting();
  const qi=hero.qi;
  for (const [action,cast] of [['sword-domain',controls.castSwordDomain],['sword-lunge',controls.castSwordLunge],
      ['guardian-sword',controls.castGuardianSword],['sword-guard',controls.castSwordGuard]]) {
    const skill=getSkillCatalog('kiem-tu').find(s=>s.action===action);
    assert.ok(skill);
    assert.equal(book.castSkill(hero,skill,cast),false);
    assert.equal(book.remaining(hero.player,skill.id),0);
    assert.equal(hero.qi,qi);
  }
  assert.equal(combat.spiritCasterPose(),undefined);
  assert.ok(combat.requestJump());
  assert.ok(combat.requestDash());
  assert.ok(controls.attack());
});

test('Chỉ Kiếm Tu nhận lệnh lướt sớm 180 ms',()=>{
  for (const stance of ['bodyStance','talismanStance',null]) {
    const {hero,combat}=rig();
    if (stance) hero[stance]=true;
    combat.dash.cooldown=.15;
    assert.equal(combat.requestDash(),!stance);
  }
});
