import {canEnterRetreat} from '../src/maps/cultivation-retreat.js';
import {awakeningDuration} from '../src/maps/tong-mon/awakening-art.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import {cultivationTiers, mortalTier} from '../src/characters/cultivation-tiers.js';
import {advanceFromPractice, practiceCultivation, selectCultivationElement, startCultivationStone} from '../src/characters/intro-cultivation.js';
import {restorePlayer, snapshotPlayer} from '../src/characters/player-save.js';
import {applyEquipment, createPlayer} from '../src/characters/player.js';
import {craftEquipment} from '../src/characters/equipment-crafting.js';
import {questRows, readQuests} from '../scripts/account-store.mjs';
import {createTrainingTargets, strikeTrainingTarget} from '../src/npcs/training-target.js';
import {canCultivateTier, chapterOneKey, chapterOneView, recordChapterOne, recordInitiationLesson, restoreChapterOne, trainingArmorDefense} from '../src/quests/chapter-one.js';
import {createJourney, getJourneyState} from '../src/maps/tong-mon/activities.js';
import {guides, runeLocations, spiritStone, trainingLocations} from '../src/maps/tong-mon/layout.js';

function sectFixture(tier, chapter, awakened=true) {
  const player=createPlayer(cultivationTiers[tier-1]);
  if(awakened) {
    player.awakenSpiritRoots(()=>0);
    player.cultivation.initiation.learned=true;
    player.cultivation.initiation.practiced=true;
  }
  const hero={player, x:0, y:0, hp:100, qi:60, stamina:100};
  const state=getJourneyState(player);
  Object.assign(state,{guided:true,drilled:true,elder:true,library:true,trialReady:true,warden:true,sealed:true});
  for(let index=0;index<3;index++) {
    state.trainingHits.add(index);
    state.runeHits.add(index);
  }
  if(chapter) player.journeys[chapterOneKey]=restoreChapterOne(chapter);
  const training=createTrainingTargets(trainingLocations);
  const runes=createTrainingTargets(runeLocations);
  const hud=Object.fromEntries(['journeyZone','journeyObjective','journeySpeech','interactButton','interactLabel']
    .map(id=>[id,{textContent:''}]));
  let saves=0;
  hud.onChapterProgress=()=>{ saves++; };
  const journey=createJourney(state,hero,hud,training,runes);
  function goTo(id) {
    const {x,y}=[...guides, spiritStone].find(guide=>guide.id===id);
    Object.assign(hero,{x,y});
    journey.update(0);
    assert.equal(hud.interactButton.hidden,false);
  }
  return {hero, player, hud, training, journey, goTo, saves:()=>saves};
}

test('Lễ ở Đá Thử Linh, khẩu quyết và vận công lưu độc lập với tiến độ truyện cũ', () => {
  const {hero, player, hud, journey, goTo}=sectFixture(0,undefined,false);
  let dialogue;
  const results=[];
  hud.onTrainingAction=event=>recordInitiationLesson(player,event);
  hud.openQuestDialogue=next=>{ dialogue=next; return true; };
  hud.onAwakeningResult=(profile, earned)=>results.push({profile, earned});
  assert.equal(journey.chapterDestination('awakening').npcId,'escort');
  goTo('escort');
  journey.interact();
  assert.equal(player.spiritRoots.awakened,false);
  dialogue.onConfirm();
  assert.deepEqual(journey.chapterDestination('awakening'), {x:spiritStone.x,y:spiritStone.y,radius:16});

  goTo(spiritStone.id);
  assert.equal(journey.openChapterDialogue('awakening'),false);
  hero.x+=100;
  assert.equal(journey.touchStone(spiritStone.x,spiritStone.y-80),false);
  goTo(spiritStone.id);
  journey.interact();
  assert.equal(journey.awakeningAge(),0);
  assert.equal(journey.touchStone(spiritStone.x,spiritStone.y-80),false);
  journey.update(awakeningDuration/2);
  assert.equal(player.spiritRoots.awakened,false);
  assert.equal(results.length,0);
  journey.update(awakeningDuration/2);
  const roots=player.spiritRoots;
  assert.equal(roots.awakened,true);
  assert.deepEqual(results,[{profile:roots,earned:true}]);
  assert.equal(journey.touchStone(spiritStone.x,spiritStone.y-80),true);
  assert.strictEqual(player.spiritRoots,roots);
  assert.deepEqual(results.at(-1),{profile:roots,earned:false});
  assert.equal(player.tier,mortalTier);
  assert.equal(chapterOneView(player).step,'learn-qi');
  assert.equal(player.journeys['tong-mon'].sealed,true);

  goTo('instructor');
  journey.interact();
  const confirm=dialogue.onConfirm;
  confirm();
  confirm();
  assert.equal(player.currency.linhThach,3);
  assert.deepEqual(player.equipment.inventory,[]);
  assert.equal(recordInitiationLesson(player,'lesson-craft'),false);
  assert.equal(canEnterRetreat(player),true);
  assert.equal(canCultivateTier(player),true);
  assert.equal(chapterOneView(player).step,'lesson-channel-root');
  assert.equal(recordInitiationLesson(player,'lesson-channel-root','invalid'),false);
  assert.equal(selectCultivationElement(player,roots.rootIds[0]),true);
  assert.equal(recordInitiationLesson(player,'lesson-channel-root',roots.rootIds[0]),true);
  assert.equal(chapterOneView(player).step,'lesson-map-yard');
  assert.equal(recordInitiationLesson(player,'lesson-receive-sword'),false);
  assert.deepEqual(journey.chapterDestination('lesson-map-yard'),{x:690,y:909,radius:25});
  assert.equal(recordInitiationLesson(player,'lesson-map-yard'),true);
  assert.equal(chapterOneView(player).step,'lesson-receive-sword');
  goTo('trainer');
  journey.interact();
  dialogue.onConfirm();
  assert.equal(chapterOneView(player).step,'lesson-equip');
  assert.equal(recordInitiationLesson(player,'lesson-equip'),false);
  assert.equal(applyEquipment(hero,'weapon','hoang-ha-weapon'),true);
  assert.equal(recordInitiationLesson(player,'lesson-equip'),true);
  for (const event of ['lesson-sword','lesson-dash','lesson-jump']) {
    assert.equal(chapterOneView(player).step,event);
    assert.equal(recordInitiationLesson(player,event),true);
  }
  assert.equal(selectCultivationElement(player,'invalid'),false);
  assert.equal(selectCultivationElement(player,roots.rootIds[0]),true);
  assert.equal(practiceCultivation(player,10,false),true);
  assert.ok(Math.abs(player.cultivation.progress-.0001)<1e-12);
  assert.equal(chapterOneView(player).step,'lesson-smith-supplies');
  assert.equal(journey.chapterDestination('lesson-smith-supplies').npcId,'smith');
  goTo('smith');
  journey.interact();
  dialogue.onConfirm();
  assert.equal(chapterOneView(player).step,'lesson-craft');
  const {item} = craftEquipment(player,'hoang-tung-moc-armor',{mode:'forge',useBooster:true,qualityRoll:()=>.98});
  assert.equal(item.gradeId,'thuong');
  assert.equal(recordInitiationLesson(player,'lesson-craft',item.id),true);
  assert.equal(recordInitiationLesson(player,'lesson-wear-forged'),false);
  assert.equal(chapterOneView(player).step,'lesson-wear-forged');
  const rows = questRows(player.journeys,player.cultivation.initiation).map(([map,objective]) => ({map,objective}));
  assert.equal(readQuests(rows)[chapterOneKey].forgeItem,item.id);
  assert.equal(applyEquipment(hero,'armor',item.id),true);
  assert.equal(recordInitiationLesson(player,'lesson-wear-forged'),true);
  assert.ok(player.equipment.inventory.includes(item.id));
  assert.equal(chapterOneView(player).step,'lesson-armor-defense');
  assert.equal(recordInitiationLesson(player,'lesson-retreat-entrance'),false);
  assert.ok(trainingArmorDefense(player).wearing > trainingArmorDefense(player).without);
  assert.equal(applyEquipment(hero,'armor',null),true);
  assert.equal(recordInitiationLesson(player,'lesson-armor-defense'),false);
  assert.equal(applyEquipment(hero,'armor',item.id),true);
  assert.equal(recordInitiationLesson(player,'lesson-armor-defense'),true);
  assert.equal(chapterOneView(player).step,'lesson-retreat-entrance');
  assert.equal(recordInitiationLesson(player,'lesson-retreat-entrance'),true);
  assert.equal(chapterOneView(player).step,'lesson-retreat-practice');

  assert.equal(startCultivationStone(player),true);
  assert.equal(startCultivationStone(player),false);
  assert.equal(practiceCultivation(player,2,true),true);
  assert.ok(Math.abs(player.cultivation.progress-.4001)<1e-12);
  const {player:restored}=restorePlayer(snapshotPlayer(player));
  assert.deepEqual(restored.cultivation,player.cultivation);
  assert.equal(restored.currency.linhThach,2);
  assert.equal(practiceCultivation(player,10,true),true);
  assert.equal(chapterOneView(player).step,'lesson-retreat-practice');
  assert.equal(advanceFromPractice(hero,false),false);
  assert.equal(advanceFromPractice(hero,true),true);
  assert.equal(chapterOneView(player,{journal:true}).stages.find(stage=>stage.id==='lesson-retreat-practice').done,true);
  assert.equal(player.tier.level,1);
  assert.equal(player.cultivation.progress,0);
  assert.equal(chapterOneView(player).step,'sect-drill');
});

test('Báo Hộ pháp mở tu luyện đúng tầng và nhiệm vụ kế tiếp đợi tiến tầng', () => {
  const {player,hud,hero,journey,goTo}=sectFixture(1);
  let dialogue;
  hud.openQuestDialogue=next=>{ dialogue=next; };
  goTo('warden');
  journey.interact();
  hero.x+=80;
  dialogue.onConfirm();
  assert.equal(player.currency.linhThach,0);
  goTo('warden');
  journey.interact();
  dialogue.onConfirm();
  assert.equal(player.currency.linhThach,2);
  assert.equal(player.cultivation.progress,0);
  assert.equal(chapterOneView(player).step,'cultivate-tier');
  assert.equal(canCultivateTier(player),true);
  assert.equal(recordChapterOne(player,'bridge').changed,false);
  player.cultivation.progress=1;
  assert.equal(advanceFromPractice(hero),true);
  assert.equal(chapterOneView(player).step,'snow-patrol');
  assert.equal(canCultivateTier(player),true);
});

test('Nhận thử luyện lưu riêng với trả nhiệm vụ và vẫn cần đủ ba cọc mới nhận Linh thạch', () => {
  const {player,hud,training,journey,goTo,saves}=sectFixture(1,{flags:['drill']});
  let dialog;
  hud.openQuestDialogue=next=>{ dialog=next; };
  goTo('trainer');
  assert.equal(journey.questMarker('trainer'),'!');
  journey.interact();
  assert.equal(dialog.kind,'offer');
  assert.deepEqual(chapterOneView(player).acceptedWork,[]);
  dialog.onConfirm();
  assert.deepEqual(chapterOneView(player).acceptedWork,['sword-drill']);
  assert.equal(player.currency.linhThach,0);
  assert.equal(saves(),1);
  assert.equal(journey.questMarker('trainer'),undefined);
  assert.equal(journey.chapterDestination('sword-drill').npcId,undefined);
  assert.equal(journey.openChapterDialogue('sword-drill'),false);

  strikeTrainingTarget(training[0],{x:1,y:0});
  journey.interact();
  assert.equal(dialog.kind,'talk');
  assert.match(dialog.text,/1\/3/);
  for(const post of training.slice(1)) strikeTrainingTarget(post,{x:1,y:0});
  assert.equal(journey.questMarker('trainer'),'?');
  assert.equal(journey.chapterDestination('sword-drill').npcId,'trainer');
  journey.interact();
  assert.equal(dialog.kind,'turn-in');
  assert.equal(player.currency.linhThach,0);
  dialog.onConfirm();
  assert.equal(player.currency.linhThach,7);
  assert.equal(player.cultivation.progress,0);
  assert.deepEqual(chapterOneView(player).acceptedWork,[]);
  assert.ok(!chapterOneView(player).availableWork.includes('sword-drill'));
  assert.equal(journey.questMarker('trainer'),undefined);
  assert.equal(saves(),2);
});

test('Dẫn đường mở đúng nhiệm vụ được chọn kể cả khi NPC có nhiệm vụ khác để trả', () => {
  const {player,hud,journey,goTo,saves}=sectFixture(1);
  let dialog;
  hud.openQuestDialogue=next=>{ dialog=next; return true; };
  const destination=journey.chapterDestination('watch-errand');
  assert.equal(destination.npcId,'warden');
  assert.equal(journey.openChapterDialogue('watch-errand'),false);
  goTo('warden');
  assert.equal(journey.questMarker('warden'),'?');
  journey.interact();
  assert.equal(dialog.title,'Gõ cọc theo hồi chuông');

  assert.equal(journey.openChapterDialogue('watch-errand'),true);
  assert.equal(dialog.title,'Thở bên trận đá');
  assert.equal(dialog.kind,'offer');
  assert.deepEqual(chapterOneView(player).acceptedWork,[]);
  assert.equal(saves(),0);
  dialog.onConfirm();

  assert.equal(journey.openChapterDialogue('sect-drill'),true);
  assert.equal(dialog.title,'Gõ cọc theo hồi chuông');
  assert.equal(player.currency.linhThach,0);
  dialog.onConfirm();
  assert.equal(journey.openChapterDialogue('sect-drill'),false);
  assert.equal(journey.openChapterDialogue('watch-errand'),true);
  assert.equal(dialog.kind,'turn-in');
});

test('Mỗi tầng Luyện Khí cho vận công nhưng kiểm tra nhiệm vụ trước khi tiến cảnh', () => {
  const {player, hero}=sectFixture(1);
  const mandatory = ['drill','bridge','wolf','ice','compare','camp','report','breath','tablet','stability','pill'];
  for (const [index,event] of mandatory.entries()) {
    assert.equal(player.tier,cultivationTiers[index]);
    assert.equal(canCultivateTier(player),true);
    player.cultivation.progress=1; // A retained full bar alone cannot skip the tier task.
    assert.equal(advanceFromPractice(hero),false);
    if (event==='wolf') {
      assert.equal(recordChapterOne(player,event).changed,false);
      assert.equal(recordInitiationLesson(player,'lesson-target'),true);
    }
    assert.equal(recordChapterOne(player,event).changed,true);
    assert.equal(canCultivateTier(player),true);
    assert.equal(advanceFromPractice(hero),true);
    assert.equal(player.cultivation.progress,0);
  }
  assert.equal(player.tier.realmId,'truc-co');
  assert.equal(player.cultivation.breakthroughCount,1);
  assert.equal(player.cultivation.breakthroughPills,0);
  assert.equal(canCultivateTier(player),false);
});

test('Luyện Khí tầng 1 cần hai viên Hạ phẩm trong đúng mười giây vận công', () => {
  assert.deepEqual(cultivationTiers.slice(0,-1).map(tier=>tier.cultivationQi),
    [200,400,800,2000,4000,8000,20000,40000,80000,160000,200000]);
  const {player,hero}=sectFixture(1,{flags:['drill','lesson-retreat-entrance','lesson-retreat-practice']});
  player.currency.linhThach=2;
  assert.equal(startCultivationStone(player),true);
  assert.equal(practiceCultivation(player,5,true),true);
  assert.equal(player.cultivation.progress,.5);
  assert.equal(player.cultivation.initiation.stoneTime,0);
  assert.equal(startCultivationStone(player),true);
  assert.equal(practiceCultivation(player,5,true),true);
  assert.equal(player.cultivation.progress,1);
  assert.equal(player.currency.linhThach,0);
  assert.equal(advanceFromPractice(hero),true);
  assert.equal(player.tier.level,2);
  assert.equal(player.cultivation.progress,0);

  const {player:late}=sectFixture(9,{flags:['tablet']});
  assert.equal(practiceCultivation(late,10,true),true);
  assert.equal(late.cultivation.progress,100/80000);
  const restored = restorePlayer(snapshotPlayer(late)).player;
  assert.equal(restored.cultivation.progress,late.cultivation.progress);
});
