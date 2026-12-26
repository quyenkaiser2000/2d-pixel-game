import assert from 'node:assert/strict';
import {test} from 'node:test';

import {readQuests,questRows} from '../scripts/account-store.mjs';
import {applyCraneAction} from '../scripts/crane-progress.mjs';
import {applyDeerAction} from '../scripts/deer-progress.mjs';
import {guardProgress} from '../scripts/progress-guard.mjs';
import {craneProfile} from '../src/characters/crane.js';
import {deerFood,deerHuntBonus,deerProfile} from '../src/characters/deer.js';
import {mountStableSlots,otherCompanion} from '../src/characters/mount-stable.js';
import {restorePlayer,snapshotPlayer} from '../src/characters/player-save.js';

const potential=[480,495,514,544];
const captureProfile={trait:3,potential};

test('Hạc và Lộc chia bốn ô còn lại, thả đúng con rồi dùng lại chính ô đó',()=>{
  const {player}=restorePlayer({tier:'truc-co-1'});
  const stock=player.equipment.materials;
  const addDeer=score=>{
    stock['trung-loc']=1;
    return applyDeerAction(player,{id:'hatch',captureProfile:{...captureProfile,potential:score}});
  };
  const addCrane=()=>{
    return applyCraneAction(player,{id:'hac-hoang-1',captureProfile});
  };
  assert.ok(addDeer(potential).message);
  const first=deerProfile(player);
  assert.ok(addCrane().message);
  assert.ok(addDeer([544,541,537,520]).message);
  assert.ok(addCrane().message);
  assert.equal(mountStableSlots(player).length,4);
  assert.equal(mountStableSlots(player)[1].id,craneProfile(player).id);
  assert.ok(addDeer(potential).error);
  assert.equal(stock['trung-loc'],1);
  assert.ok(addCrane().error);
  assert.ok(!stock[deerFood]);
  assert.ok(applyDeerAction(player,{id:'release-deer',targetId:first.id,live:{mounted:true}}).error);
  assert.ok(applyDeerAction(player,{id:'release-deer',targetId:first.id,live:{mounted:false}}).message);
  assert.deepEqual(deerProfile(player).potential,[544,541,537,520]);
  assert.ok(addCrane().message);
  assert.ok(mountStableSlots(player).every(Boolean));
});

test('Lộc giữ tên, cấp và tư chất sau khi đăng nhập lại, bản gửi lên không sửa được',()=>{
  const {player}=restorePlayer({tier:'truc-co-1'});
  const stock=player.equipment.materials;
  const action=(id,targetId)=>applyDeerAction(player,{id,live:{},targetId,captureProfile});
  Object.assign(stock,{[deerFood]:5,'trung-loc':1});
  assert.ok(action('feed').error);
  assert.ok(action('hatch').message);
  assert.ok(action('hatch').error);
  assert.ok(action('rename','Lộc Bạch Ngọc').message);
  for (let i=0;i<5;i++) assert.ok(action('feed').message);
  assert.equal(deerProfile(player).level,6);
  const saved=snapshotPlayer(player);
  const rows=questRows(saved.journeys).map(([map,objective])=>({map,objective}));
  assert.deepEqual(deerProfile(restorePlayer({...saved,journeys:readQuests(rows)}).player),deerProfile(player));
  const forged=structuredClone(saved);
  forged.journeys.loc.slots[0].potential.fill(544);
  forged.journeys.loc.slots[0].spirit.grade=3;
  assert.deepEqual(deerProfile(restorePlayer(guardProgress(saved,forged).progress).player),deerProfile(player));
});

test('Tư chất Lộc quyết định mức sát thương cộng khi săn quái vùng',()=>{
  assert.equal(deerHuntBonus({aptitude:1920}),0);
  assert.equal(deerHuntBonus({aptitude:2048}),.02);
  assert.equal(deerHuntBonus({aptitude:2176}),.04);
});

test('Lộc và Hạc dùng chung một lượt xuất chiến và lưu đúng thú đã triệu',()=>{
  const {player}=restorePlayer({tier:'truc-co-1'});
  const live={mounted:false,map:'khe-truc'};
  player.equipment.materials['trung-loc']=2;
  for (let i=0;i<2;i++) assert.ok(applyDeerAction(player,{id:'hatch',captureProfile}).message);
  assert.ok(applyCraneAction(player,{id:'hac-hoang-1',captureProfile}).message);
  const [first,second]=player.journeys.loc.slots;
  player.journeys.hac.slots[2].tier=3;
  first.tier=2;
  assert.ok(applyDeerAction(player,{id:'deploy',live}).message);
  first.tier=3;
  assert.ok(applyDeerAction(player,{id:'deploy',live:{...live,mounted:true}}).error);
  const riding={...live,mounted:true,mountId:'bach-loc'};
  second.tier=3;
  assert.ok(applyDeerAction(player,{id:'deploy',targetId:first.id,live:riding}).error);
  assert.ok(applyDeerAction(player,{id:'deploy',targetId:second.id,live:riding}).message);
  const saved=restorePlayer(snapshotPlayer(player)).player;
  assert.equal(deerProfile(saved).id,first.id);
  assert.equal(otherCompanion(saved).animal.id,second.id);
  assert.ok(applyCraneAction(player,{id:'deploy',live:riding}).message);
  assert.equal(second.deployed,false);
  assert.ok(applyDeerAction(player,{id:'deploy',live:{...riding,mountId:'than-ho'}}).message);
  assert.equal(craneProfile(player).deployed,false);
  assert.ok(applyCraneAction(player,{id:'deploy',live}).message);
  assert.ok(applyDeerAction(player,{id:'deploy',live}).message);
  assert.equal(craneProfile(player).deployed,false);
  assert.equal(deerProfile(restorePlayer(snapshotPlayer(player)).player).deployed,true);
  assert.ok(applyDeerAction(player,{id:'release-deer',targetId:first.id,live}).error);
  assert.ok(applyCraneAction(player,{id:'deploy',live}).message);
  assert.equal(deerProfile(player).deployed,false);
  assert.ok(applyDeerAction(player,{id:'deploy',live}).message);
  assert.ok(applyDeerAction(player,{id:'recall',live}).message);
  assert.equal(deerProfile(player).deployed,false);
  assert.ok(applyDeerAction(player,{id:'deploy',live}).message);
  assert.ok(applyDeerAction(player,{id:'select-deer',targetId:second.id,live}).message);
  assert.equal(first.deployed,true);
  assert.equal(otherCompanion(player).animal.id,first.id);
});
