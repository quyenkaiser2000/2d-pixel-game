import assert from 'node:assert/strict';
import {test} from 'node:test';

import {readQuests,questRows} from '../scripts/account-store.mjs';
import {createCraneCapture} from '../scripts/crane-capture.mjs';
import {applyCraneAction} from '../scripts/crane-progress.mjs';
import {applyDeerAction} from '../scripts/deer-progress.mjs';
import {guardProgress} from '../scripts/progress-guard.mjs';
import {craneBait,craneCaptureMs,craneProfile,craneRespawnMs,craneXpThresholds} from '../src/characters/crane.js';
import {deerBait,deerFiber,deerFood,deerHuntBonus,deerMountIds,deerProfile,deerTrails,wildDeerSites} from '../src/characters/deer.js';
import {mountStableSlots,otherCompanion} from '../src/characters/mount-stable.js';
import {restorePlayer,snapshotPlayer} from '../src/characters/player-save.js';

const potential=[480,495,514,544];
const captureProfile={trait:3,potential};

test('Hạc và Lộc chia bốn ô còn lại, thả đúng con rồi dùng lại chính ô đó',()=>{
  const {player}=restorePlayer({tier:'truc-co-1'});
  const stock=player.equipment.materials;
  const addDeer=(id,score)=>{
    stock[deerBait]=1;
    return applyDeerAction(player,{id,captureProfile:{...captureProfile,potential:score}});
  };
  const addCrane=()=>{
    stock[craneBait]=1;
    return applyCraneAction(player,{id:'hac-hoang-1',captureProfile});
  };
  assert.ok(addDeer('loc-hoang-1',potential).message);
  const first=deerProfile(player);
  assert.ok(addCrane().message);
  assert.ok(addDeer('loc-hoang-2',[544,541,537,520]).message);
  assert.ok(addCrane().message);
  assert.equal(mountStableSlots(player).length,4);
  assert.equal(mountStableSlots(player)[1].id,craneProfile(player).id);
  assert.ok(addDeer('loc-hoang-3',potential).error);
  assert.ok(addCrane().error);
  assert.equal(stock[deerBait],1);
  assert.ok(applyDeerAction(player,{id:'release-deer',targetId:first.id,live:{mounted:true}}).error);
  assert.ok(applyDeerAction(player,{id:'release-deer',targetId:first.id,live:{mounted:false}}).message);
  assert.deepEqual(deerProfile(player).potential,[544,541,537,520]);
  assert.ok(addCrane().message);
  assert.ok(mountStableSlots(player).every(Boolean));
});

test('Lộc lưu đủ bậc, chỉ nhận thử thách theo thứ tự với Lộc đang cưỡi',()=>{
  const {player}=restorePlayer({tier:'truc-co-1'});
  const stock=player.equipment.materials;
  const action=(id,live,targetId)=>{
    const result=applyDeerAction(player,{id,live,targetId,captureProfile});
    for (const {id,count} of result.gifts??[]) stock[id]=(stock[id]??0)+count;
    return result;
  };
  stock[deerBait]=1;
  stock[deerFood]=18;
  stock[deerFiber]=90;
  assert.ok(action('loc-hoang-1').message);
  assert.ok(action('rename',{},'Lộc Bạch Ngọc').message);
  assert.ok(action('loc-cham-soc').error);
  for (let i=0;i<5;i++) assert.ok(action('feed').message);
  assert.equal(deerProfile(player).level,5);
  assert.ok(action('loc-cham-soc').message);
  assert.ok(action('loc-cham-soc').error);
  assert.ok(action('loc-linh-dai').message);
  assert.equal(deerProfile(player).skill,'bang-doc');
  const deer=player.journeys.loc.slots[0];
  deer.xp=craneXpThresholds[34];
  for (const {tier,points} of deerTrails) {
    const live={mountId:deerMountIds[tier-1]};
    assert.ok(action(points[1].id,live).error);
    assert.ok(action(points[0].id,{mountId:'con-bac-minh'}).error);
    for (const point of points) {
      assert.ok(action(point.id,live).message);
      assert.ok(action(point.id,live).error);
    }
    assert.ok(action('loc-linh-dai').message);
  }
  assert.ok(action('learn:van-bo').message);
  assert.ok(action('equip-skill:van-bo').message);
  assert.ok(action('talent-2').message);
  assert.ok(action('forge:yen').message);
  assert.ok(action('equip-gear:yen').message);
  assert.equal(deerProfile(player).tier,5);
  const saved=snapshotPlayer(player);
  const rows=questRows(saved.journeys).map(([map,objective])=>({map,objective}));
  const restored=restorePlayer({...saved,journeys:readQuests(rows)}).player;
  assert.deepEqual(deerProfile(restored),deerProfile(player));
  const forged=structuredClone(saved);
  forged.journeys.loc.slots[0].potential.fill(544);
  forged.journeys.loc.slots[0].gear.yen=4;
  const corrected=restorePlayer(guardProgress(saved,forged).progress).player;
  assert.deepEqual(deerProfile(corrected),deerProfile(player));
});

test('Tư chất Lộc quyết định mức sát thương cộng khi săn quái vùng',()=>{
  assert.equal(deerHuntBonus({aptitude:1920}),0);
  assert.equal(deerHuntBonus({aptitude:2048}),.02);
  assert.equal(deerHuntBonus({aptitude:2176}),.04);
});

test('Lộc và Hạc dùng chung một lượt xuất chiến và lưu đúng thú đã triệu',()=>{
  const {player}=restorePlayer({tier:'truc-co-1'});
  const live={mounted:false,map:'khe-truc'};
  const stock=player.equipment.materials;
  stock[deerBait]=2;
  stock[craneBait]=1;
  assert.ok(applyDeerAction(player,{id:'loc-hoang-1',captureProfile}).message);
  assert.ok(applyDeerAction(player,{id:'loc-hoang-2',captureProfile}).message);
  assert.ok(applyCraneAction(player,{id:'hac-hoang-1',captureProfile}).message);
  const [first,second]=player.journeys.loc.slots;
  player.journeys.hac.slots[2].tier=3;
  first.tier=2;
  assert.ok(applyDeerAction(player,{id:'deploy',live}).error);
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

test('Thuần Lộc khóa cá thể trong thời gian bắt, biến mất sau khi lưu và hồi sinh',async t=>{
  let now=100_000;
  t.mock.method(Date,'now',()=>now);
  const capture=createCraneCapture({includeDeer:true});
  const site=wildDeerSites[0];
  const find=()=>capture.snapshot().birds.find(animal=>animal.id===site.id);
  const client=()=>({state:find(),map:site.map,ws:{readyState:1,OPEN:1},
    health:{hurtAt:0,deadUntil:0},stunUntil:0,deerCaptureReady:true});
  assert.equal(find().kind,'deer');
  assert.equal(capture.snapshot().birds.filter(animal=>animal.kind==='deer').length,4);
  const first=client();
  const lease=capture.begin(first,site,now);
  assert.ok(capture.begin(client(),site,now).error);
  assert.equal(capture.progress(first,now).elapsed,0);
  now+=craneCaptureMs;
  capture.tick(now);
  assert.equal(await lease.ready,true);
  assert.equal(capture.progress(first,now).elapsed,craneCaptureMs);
  assert.equal(lease.validate(),true);
  lease.commit();
  lease.release();
  assert.equal(find(),undefined);
  assert.ok(capture.snapshot().gone.includes(site.id));
  now+=craneRespawnMs;
  capture.tick(now);
  assert.ok(find());
});
