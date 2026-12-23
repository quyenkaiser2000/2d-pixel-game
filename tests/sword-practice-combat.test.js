import test from 'node:test';
import assert from 'node:assert/strict';
import {createPlayer} from '../src/characters/player.js';
import {createSwordsman} from '../src/characters/swordsman.js';
import {createTrainingTargets} from '../src/npcs/training-target.js';
import {createCombat} from '../src/skills/combat.js';
import {getSkillCatalog} from '../src/skills/skill-catalog.js';
import {swordDomainEffect} from '../src/skills/sword-domain.js';
import {tuyetHocJourney} from '../src/skills/tuyet-hoc.js';

const learned=getSkillCatalog('kiem-tu').map(skill=>skill.id);

function setup(positions=[],options={},passives=[]) {
  const input={axes:()=>({x:0,y:0})};
  const posts=createTrainingTargets(positions);
  const world={canWalk:()=>true,leavesFootprint:()=>false,trainingPosts:posts};
  const player=createPlayer(undefined,{savedSkills:{learned,sword:{learned:passives,passives}}});
  const actor=createSwordsman([500,500],world.canWalk,world.leavesFootprint,input,undefined,player);
  actor.hero.direction=1;
  const fx={update(){},burst(){},scatterPowder(){},beginSwordWind(){},impact:{force:0},reducedEffects:{matches:true}};
  const combat=createCombat(actor,world,input,fx,{showStatus(){}},options);
  function advance(seconds) {
    for (let frame=0;frame<seconds*60;frame++) combat.update(1/60);
  }
  return {hero:actor.hero,combat,posts,advance,archive:player.skillBook.sword};
}

test('Kiếm Khí nhận điểm từng thức trúng, không nhân theo số cọc và thưởng riêng thức kết',()=>{
  const {combat,posts,advance,archive}=setup([[575,500],[580,505]]);
  const before=archive.trainingLeft();
  for (let i=0;i<3;i++) assert.ok(combat.attack());
  assert.equal(archive.xp('kiem-khi'),0);
  advance(.2);
  assert.equal(archive.xp('kiem-khi'),1);
  advance(1);
  assert.deepEqual(posts.map(post=>post.hitCount),[3,3]);
  assert.equal(archive.xp('kiem-khi'),4);
  assert.equal(archive.trainingLeft(),before-4);
});

test('Dẫn Khí Quy Kiếm hồi đúng 4 khí ở đòn thứ ba dù chém trúng hai cọc',()=>{
  function combo(equipped) {
    const {hero,combat,advance,archive}=setup([[575,500],[580,505]]);
    assert.ok(archive.learnPassive('dan-khi-quy-kiem'));
    if (equipped) assert.ok(archive.assignPassive(1,'dan-khi-quy-kiem'));
    hero.qi=10;
    for (let i=0;i<3;i++) assert.ok(combat.attack());
    advance(.6);
    const before=hero.qi;
    advance(.4);
    return {before,after:hero.qi};
  }
  const empty=combo(false), equipped=combo(true);
  assert.equal(empty.before,equipped.before);
  assert.ok(Math.abs(equipped.after-empty.after-4)<1e-8);
});

const casts=[
  ['tang-phong-bo','castSwordLunge'],
  ['kim-lang-phe','castSwordSweep'],
  ['thien-kiem-liet-dia','castHeavenSword',2],
  ['thien-kiem-tram','castHeavenBlade',2],
  ['luong-nghi-hoi-kiem','castMoonSword'],
  ['linh-kiem-ho-than','castGuardianSword'],
  ['ngu-kiem-phi-hong','castFlyingSword'],
  ['kiem-vuc','castSwordDomain']
];
for (const [id,method,points=1] of casts) {
  test(`${id} chỉ ghi nhận một lần thi triển dù trúng nhiều nhịp`,()=>{
    const {combat,posts,advance,archive}=setup([[580,500]]);
    assert.ok(combat[method]());
    assert.equal(archive.xp(id),0);
    advance(5);
    assert.ok(posts[0].hitCount>0);
    assert.equal(archive.xp(id),points);
  });
}

test('Đạp Tuyết hồi thể lực sau lướt thường, không tính lao bằng Phá Phong Kiếm',()=>{
  const {hero,combat,advance}=setup([[610,500]],{},['dap-tuyet']);
  hero.stamina=50;
  assert.ok(combat.requestDash());
  const afterDash=hero.stamina;
  advance(.25);
  assert.ok(combat.attack());
  advance(.2);
  assert.equal(hero.stamina,afterDash+10);
  function afterLunge(passives) {
    const lunge=setup([[580,500]],{},passives);
    lunge.hero.stamina=50;
    assert.ok(lunge.combat.castSwordLunge());
    lunge.advance(.4);
    return lunge.hero.stamina;
  }
  assert.equal(afterLunge(['dap-tuyet']),afterLunge([]));
});

test('Kiếm Tâm chỉ kích hoạt ở nửa gần Thiên Kiếm Trảm và vùng tâm Thiên Kiếm Liệt Địa',()=>{
  for (const [id,method] of casts.filter(([id])=>id.startsWith('thien-kiem-'))) {
    for (const [x,precision] of [[580,true],[650,false]]) {
      const {hero,combat,archive,advance}=setup([[x,500]],{},['kiem-tam']);
      hero.qi=10;
      assert.ok(combat[method]());
      advance(1.5);
      assert.equal(archive.xp(id),precision?2:1);
      assert.equal(hero.qi,precision?16:10);
    }
  }
});

test('Tụ Khí xét ID quái khác nhau trong một nhát, điểm tại máy khi online dùng hạn mức luyện tập',()=>{
  function strike(keys) {
    const {hero,combat,advance,archive}=setup([],{hitEnemy:()=>keys,onlineHealth:()=>true},['tu-khi']);
    hero.qi=10;
    const before=archive.trainingLeft();
    assert.ok(combat.attack());
    advance(.25);
    assert.equal(archive.xp('kiem-khi'),1);
    assert.equal(archive.trainingLeft(),before-1);
    return hero.qi;
  }
  assert.ok(Math.abs(strike(['camp:a','camp:b'])-strike(['camp:a','camp:a'])-5)<1e-8);
});

test('Kiếm Ảnh chờ Kiếm Khí đánh trúng sau Linh Kiếm Hộ Thân',()=>{
  const {hero,combat,advance,posts}=setup([[580,500]],{},['kiem-anh']);
  hero.qi=10;
  assert.ok(combat.castGuardianSword());
  advance(1.25);
  assert.equal(posts[0].hitCount,1);
  assert.equal(hero.qi,10);
  assert.ok(combat.attack());
  advance(.2);
  assert.equal(hero.qi,15);
});

test('Thủ Trận hồi thể lực một lần cho cả đợt kiếm xoay',()=>{
  function afterSweep(passives) {
    const {hero,combat,advance,posts}=setup([[580,500]],{},passives);
    hero.stamina=10;
    assert.ok(combat.castMoonSword());
    advance(1.2);
    assert.equal(posts[0].hitCount,3);
    return hero.stamina;
  }
  assert.ok(Math.abs(afterSweep(['thu-tran'])-afterSweep([])-12)<1e-8);
});

test('Hộ Thể chỉ ghi nhận khi chính mình đỡ thành công, không lặp theo thông báo',()=>{
  const {hero,combat,archive}=setup();
  const xp=()=>archive.xp('kiem-khi-ho-the');
  combat.guardBroken(hero);
  assert.ok(combat.castSwordGuard());
  combat.guardBroken({x:530,y:500},hero);
  assert.equal(xp(),0);
  combat.guardBroken(hero);
  const first=xp();
  assert.ok(first>0);
  combat.guardBroken(hero);
  assert.equal(xp(),first);
  const online=setup([],{onlineHealth:()=>true});
  assert.ok(online.combat.castSwordGuard());
  online.combat.guardBroken(online.hero);
  assert.equal(online.archive.xp('kiem-khi-ho-the'),0);
});

test('Đòn trượt và hiệu ứng từ người khác không cộng điểm',()=>{
  const {combat,archive,advance}=setup([[450,500]]);
  combat.addRemoteMoonSword(500,500);
  combat.addRemoteSwordDomain({id:1,x:500,y:500});
  combat.addRemoteHeavenSword(450,500,1,1);
  assert.ok(combat.attack());
  advance(5);
  for (const id of learned) assert.equal(archive.xp(id),0);
});

test('Tư thế Thể Tu và Phù Tu không học Kiếm Khí khi đánh cọc',()=>{
  for (const stance of ['bodyStance','talismanStance']) {
    const {hero,combat,posts,archive,advance}=setup([[580,500]]);
    hero[stance]=true;
    assert.ok(combat.attack());
    advance(.3);
    assert.equal(posts[0].hitCount,1);
    assert.equal(archive.xp('kiem-khi'),0);
  }
});

test('Phi kiếm vẫn gửi va chạm dự đoán nhưng chờ máy chủ xác nhận trước khi cộng điểm',()=>{
  for (const target of [{key:'p:1'},{key:'wolf',serverOwned:true}]) {
    let sent=0;
    const mob={...target,x:580,y:500,hit(){ sent++; }};
    const {combat,archive,advance}=setup([],{flyingSwordTargets:()=>[mob]});
    assert.ok(combat.castFlyingSword());
    advance(5);
    assert.ok(sent>0);
    assert.equal(archive.xp('ngu-kiem-phi-hong'),0);
  }
});

test('Mục tiêu từ chối sát thương không cộng điểm. Trúng quái tại máy không dùng lượt cọc',()=>{
  let accepted=false;
  const mob={key:'camp',x:580,y:500,hit:()=>accepted};
  const {combat,archive,advance}=setup([],{domainTargets:()=>[mob]});
  const before=archive.trainingLeft();
  assert.ok(combat.castSwordSweep());
  advance(2);
  assert.equal(archive.xp('kim-lang-phe'),0);
  accepted=true;
  assert.ok(combat.castSwordSweep());
  advance(2);
  assert.ok(archive.xp('kim-lang-phe')>0);
  assert.equal(archive.trainingLeft(),before);
});

test('Cọc ở bản đồ PK không cộng trùng với đòn đánh do máy chủ xác nhận', () => {
  const {combat,advance,archive,posts} = setup([[575,500]], {onlineHealth:()=>true,pvpActive:()=>true});
  assert.ok(combat.attack());
  advance(1);
  assert.ok(combat.castSwordSweep());
  advance(2);
  assert.equal(posts[0].hitCount,2);
  assert.equal(archive.xp('kiem-khi'),0);
  assert.equal(archive.xp('kim-lang-phe'),0);
});

test('Kiếm Vực choáng rồi làm chậm quái đúng một lần, ở nhịp trúng đầu tiên',()=>{
  const calls=[];
  let accepted=true;
  const mob={key:'camp',x:580,y:500,hit:()=>accepted,
    stun:seconds=>calls.push(['stun',seconds]),slow:(seconds,fraction)=>calls.push(['slow',seconds,fraction])};
  const {combat,advance,hero}=setup([],{domainTargets:()=>[mob]});
  const {slowSeconds,slowFraction}=swordDomainEffect;
  for (const [rank,stun] of [[1,0],[2,1],[3,2]]) {
    calls.length=0;
    (hero.player.journeys??={})[tuyetHocJourney]={'kiem-vuc':rank};
    mob.x=500+280*rank/3-6;
    assert.ok(combat.castSwordDomain());
    advance(6);
    assert.deepEqual(calls,[...(stun ? [['stun',stun]] : []),['slow',stun+slowSeconds,slowFraction]]);
    // Ngoài phạm vi của bậc thì không trúng.
    calls.length=0;
    mob.x=500+280*rank/3+6;
    assert.ok(combat.castSwordDomain());
    advance(6);
    assert.deepEqual(calls,[]);
  }
});
