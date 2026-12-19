import {test} from 'node:test';
import assert from 'node:assert/strict';
import {kunBranch as branch,kunMountIds} from '../src/characters/kun.js';
import {canWalk,waterAt} from '../src/maps/lien-vu/layout.js';
import {huntCamps,huntLeash} from '../src/maps/regional-hunts.js';
import {mountTravelRate} from '../src/characters/mounts.js';
import {restorePlayer,snapshotPlayer} from '../src/characters/player-save.js';
import {createCraneCapture} from '../scripts/crane-capture.mjs';
import {applyGroundAction} from '../scripts/ground-progress.mjs';
import {readQuests,questRows} from '../scripts/account-store.mjs';
import {guardProgress} from '../scripts/progress-guard.mjs';
import {createMountCombat,absorbCraneShield,kunHit,tickKunRecovery} from '../scripts/mount-combat.mjs';

const roundTrip=journeys=>readQuests(questRows(journeys).map(([map,objective])=>({map,objective})));

test('Chỉ nhân vật có bản lưu trước cập nhật giữ Côn miễn phí',()=>{
  assert.equal(roundTrip(readQuests([])).kun.legacy,true);
  const journeys=roundTrip({});
  assert.equal(journeys.kun.legacy,false);
  const save=snapshotPlayer(restorePlayer({journeys}).player);
  const incoming=structuredClone(save);
  incoming.journeys.kun.legacy=true;
  assert.equal(guardProgress(save,incoming).progress.journeys.kun.legacy,false);
});

test('Đàn Linh Ngư tách khỏi Khê Trúc và vùng truy đuổi, ẩn tư chất',()=>{
  const capture=createCraneCapture({includeKun:true,includeTiger:true,includeDeer:true});
  const now=Date.now();
  for (let i=0;i<20;i++) {
    capture.tick(now+i*200);
    const fish=capture.snapshot(branch.map).birds;
    assert.equal(fish.length,4);
    for (const {x,y,kind,trait,potential} of fish) {
      assert.equal(kind,'kun');
      assert.ok(!trait && !potential && canWalk(x,y) && waterAt(x,y));
      for (const camp of huntCamps.get(branch.map)) for (const [a,b] of camp.points)
        assert.ok(Math.hypot(x-a,y-b)>huntLeash);
    }
  }
  assert.ok(capture.snapshot('khe-truc').birds.every(a=>a.kind!=='kun'));
  for (const {x,y} of branch.sites) assert.ok(canWalk(x,y));
  capture.close();
});

test('Bắt không cần mồi, tiến hóa đủ năm bậc, cần Vảy Côn Tổ và giữ trang bị sau đăng nhập',()=>{
  const {player}=restorePlayer({tier:'truc-co-1'});
  const stock=player.equipment.materials;
  const run=(id,live={})=>{
    const result=applyGroundAction(branch,player,{id,live,captureProfile:{trait:3,potential:[500,510,520,530]}});
    assert.ok(!result.error,result.error);
    for (const {id,count} of result.gifts) stock[id]=(stock[id]??0)+count;
  };
  run('kun-hoang-1');
  const pet=branch.activeRecord(player);
  assert.equal(pet.tier,1);
  for (let i=0;i<25;i++) run('kun-hai-thao');
  while (branch.profile(player).level<5) run('feed');
  run('kun-cham-soc');
  run('evolve');
  run('deploy');
  for (const trail of branch.trails) {
    const mountId=kunMountIds[pet.tier-1];
    for (const point of trail.points) run(point.id,{mountId});
    while (branch.profile(player).level<branch.trials[pet.tier-1].level) run('feed');
    if (pet.tier===4) {
      const before=stock[branch.fiber];
      assert.ok(applyGroundAction(branch,player,{id:'evolve'}).error);
      assert.equal(stock[branch.fiber],before);
      stock['vay-con-to']=1;
    }
    run('evolve');
  }
  assert.equal(stock['vay-con-to'],0);
  assert.deepEqual(pet.skills,branch.skills.map(skill=>skill.id));
  run('equip-skill:hai-trieu');
  run('kun-hai-thao');
  run('talent-1');
  run('forge:yen');
  run('equip-gear:yen');
  run('deploy');
  const saved=restorePlayer({...snapshotPlayer(player),journeys:roundTrip(player.journeys)}).player;
  assert.deepEqual(branch.profile(saved),branch.profile(player));
  assert.ok(mountTravelRate({player:saved,mounted:kunMountIds[4]})>1.5);
});

test('Năm kỹ năng tự kích hoạt khi cưỡi hoặc xuất chiến, giới hạn hồi máu và thời lượng',()=>{
  for (const deployed of [false,true]) for (const {id,duration} of branch.skills) {
    const kun=branch.restore({id:'pet',tier:5,skills:[id],skill:id,deployed,trait:1});
    delete kun.spirit; // Compatibility with the archived tower combat format.
    const player={accountId:1,kun,stats:{maxHp:1000},health:{hp:500},state:{mt:deployed?undefined:kunMountIds[4]}};
    const battle=createMountCombat();
    if (id==='con-bang-ngu-hai') {
      battle.cast(player,1);
      assert.ok(!battle.snapshot(player,1).kunSupport.effect);
      player.health.hp=300;
    }
    battle.cast(player,100);
    assert.equal(battle.snapshot(player,100).kunSupport.effect.id,id);
    if (id==='thuy-linh') {
      tickKunRecovery(player,3100);
      tickKunRecovery(player,3100);
      assert.equal(player.health.hp,530);
    }
    if (id==='huyen-thuy-giap') assert.equal(absorbCraneShield(player,120,101),100);
    if (id==='hai-trieu') assert.equal(kunHit(player,20,150),duration-50);
    if (id==='bac-minh-thon-phe') {
      kunHit(player,500,101);
      assert.equal(player.health.hp,540);
      kunHit(player,5000,102);
      assert.equal(player.health.hp,600);
    }
    if (id==='con-bang-ngu-hai') {
      assert.equal(player.health.hp,380);
      assert.equal(absorbCraneShield(player,100,101),25);
    }
    battle.cast(player,100+duration);
    assert.ok(!battle.snapshot(player,100+duration).kunSupport.effect);
  }
});
