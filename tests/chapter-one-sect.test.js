import assert from 'node:assert/strict';
import test from 'node:test';
import {cultivationTiers} from '../src/characters/cultivation-tiers.js';
import {createPlayer} from '../src/characters/player.js';
import {createTrainingTargets, strikeTrainingTarget} from '../src/npcs/training-target.js';
import {chapterOneKey, chapterOneView, restoreChapterOne} from '../src/quests/chapter-one.js';
import {createJourney, getJourneyState} from '../src/maps/tong-mon/activities.js';
import {guides, runeLocations, trainingLocations} from '../src/maps/tong-mon/layout.js';

function sectFixture(tier, chapter, awakened=true) {
  const player=createPlayer(cultivationTiers[tier-1]);
  if(awakened) player.awakenSpiritRoots(()=>0);
  const hero={player, x:0, y:0, hp:100, qi:60, stamina:100};
  const state=getJourneyState(player);
  Object.assign(state,{drilled:true,elder:true,library:true,trialReady:true,warden:true,sealed:true});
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
    const {x,y}=guides.find(guide=>guide.id===id);
    Object.assign(hero,{x,y});
    journey.update(0);
    assert.equal(hud.interactButton.hidden,false);
  }
  return {hero, player, hud, training, journey, goTo, saves:()=>saves};
}

test('Tông Môn nối ấn môn với bài thực hành ở sân kiếm và vận công lên tầng 2', () => {
  const {player, hud, training, journey, goTo, saves}=sectFixture(1);
  goTo('warden');
  assert.equal(journey.activeGuide(),'warden');
  assert.equal(hud.interactLabel.textContent,'Trình lại ba trụ');
  journey.interact();
  assert.equal(chapterOneView(player).essence,9);
  assert.match(hud.journeyObjective.textContent,/Gom linh khí/);

  goTo('trainer');
  journey.interact();
  assert.equal(journey.activeGuide(),'trainer');
  assert.match(hud.journeyObjective.textContent,/Gom linh khí/);
  assert.match(journey.chapterWorkProgress('sword-drill'),/0\/3/);
  strikeTrainingTarget(training[0],{x:1,y:0});
  strikeTrainingTarget(training[0],{x:1,y:0});
  journey.interact();
  assert.equal(chapterOneView(player).essence,9);
  assert.match(journey.chapterWorkProgress('sword-drill'),/1\/3/);
  for(const post of training.slice(1)) strikeTrainingTarget(post,{x:1,y:0});
  journey.interact();
  assert.equal(chapterOneView(player).essence,16);

  for(const id of ['escort','elder','librarian','warden']) {
    goTo(id);
    journey.interact();
  }
  assert.equal(chapterOneView(player).canCultivate,true);
  assert.equal(hud.interactLabel.textContent,'Vận công lên tầng 2');
  journey.interact();
  assert.equal(player.tier.level,2);
  assert.equal(chapterOneView(player).step,'snow-patrol');
  assert.match(hud.journeyObjective.textContent,/Rừng Tuyết/);
  assert.equal(saves(),7);
});

test('Bài điều tức chỉ ghi nhận sau ba giây ngồi thiền liên tục gần Hộ pháp', () => {
  const flags=['drill','bridge','wolf','ice','compare','camp','report'];
  const {hero, player, hud, journey, goTo, saves}=sectFixture(3,{flags,essence:78});
  goTo('warden');
  journey.interact();
  assert.match(hud.journeyObjective.textContent,/ngồi thiền đủ 3 giây/);
  hero.meditating=true;
  journey.update(1.5);
  hero.x+=80;
  journey.update(1.6);
  goTo('warden');
  journey.update(1.5);
  assert.equal(chapterOneView(player).step,'sect-breath');
  journey.update(1.5);
  assert.equal(chapterOneView(player).step,'cultivate-4');
  assert.equal(chapterOneView(player).essence,84);
  assert.equal(saves(),1);
  journey.interact();
  goTo('librarian');
  journey.interact();
  assert.equal(player.tier.level,4);
  assert.equal(chapterOneView(player).step,'complete');
  assert.equal(saves(),3);
});

test('Hồ sơ đã qua ấn môn vẫn giữ nhập môn và được thức tỉnh ở Sơn Môn', () => {
  const {player, hud, journey, goTo}=sectFixture(1,undefined,false);
  goTo('escort');
  assert.equal(hud.interactLabel.textContent,'Chạm Đá Thử Linh');
  journey.interact();
  const rolled=player.spiritRoots;
  assert.equal(rolled.awakened,true);
  assert.equal(chapterOneView(player).step,'sect-drill');
  journey.interact();
  assert.strictEqual(player.spiritRoots,rolled);
  assert.equal(player.journeys['tong-mon'].sealed,true);
});

test('Hội thoại Đá Thử Linh và trả nhiệm vụ chính chỉ ghi nhận khi người chơi xác nhận', () => {
  const {player,hero,hud,journey,goTo,saves}=sectFixture(1,undefined,false);
  let dialog;
  hud.openQuestDialogue=next=>{ dialog=next; };
  goTo('escort');
  assert.equal(journey.questMarker('escort'),'!');
  assert.equal(journey.questMarker('warden'),undefined);
  journey.interact();
  assert.equal(dialog.kind,'offer');
  assert.equal(dialog.speaker,'Đệ tử dẫn đường');
  assert.equal(player.spiritRoots.awakened,false);
  dialog.onConfirm();
  assert.equal(chapterOneView(player).step,'sect-drill');
  assert.equal(journey.questMarker('warden'),'?');

  goTo('warden');
  journey.interact();
  assert.equal(dialog.kind,'turn-in');
  assert.equal(dialog.title,'Gõ cọc theo hồi chuông');
  assert.equal(chapterOneView(player).essence,0);
  hero.x+=80;
  dialog.onConfirm();
  assert.equal(chapterOneView(player).essence,0);
  goTo('warden');
  journey.interact();
  dialog.onConfirm();
  assert.equal(chapterOneView(player).essence,9);
  assert.equal(saves(),1);
});

test('Nhận thử luyện lưu riêng với trả nhiệm vụ và vẫn cần đủ ba cọc mới nhận linh khí', () => {
  const {player,hud,training,journey,goTo,saves}=sectFixture(1,{flags:['drill'],essence:9});
  let dialog;
  hud.openQuestDialogue=next=>{ dialog=next; };
  goTo('trainer');
  assert.equal(journey.questMarker('trainer'),'!');
  journey.interact();
  assert.equal(dialog.kind,'offer');
  assert.deepEqual(chapterOneView(player).acceptedWork,[]);
  dialog.onConfirm();
  assert.deepEqual(chapterOneView(player).acceptedWork,['sword-drill']);
  assert.equal(chapterOneView(player).essence,9);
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
  assert.equal(chapterOneView(player).essence,9);
  dialog.onConfirm();
  assert.equal(chapterOneView(player).essence,16);
  assert.deepEqual(chapterOneView(player).acceptedWork,[]);
  assert.ok(!chapterOneView(player).availableWork.includes('sword-drill'));
  assert.equal(journey.questMarker('trainer'),undefined);
  assert.equal(saves(),2);
});

test('Ngồi thiền đủ nhịp mở hội thoại trả bài thay vì tự cộng linh khí', () => {
  const flags=['drill','bridge','wolf','ice','compare','camp','report'];
  const {hero,player,hud,journey,goTo,saves}=sectFixture(3,{flags,essence:78});
  let dialog;
  hud.openQuestDialogue=next=>{ dialog=next; };
  goTo('warden');
  journey.interact();
  assert.equal(dialog.kind,'offer');
  hero.meditating=true;
  journey.update(3);
  assert.equal(chapterOneView(player).essence,78);
  dialog.onConfirm();
  journey.update(3);
  assert.equal(hud.interactLabel.textContent,'Báo kết quả điều tức');
  assert.equal(journey.questMarker('warden'),'?');
  assert.equal(chapterOneView(player).essence,78);
  journey.interact();
  assert.equal(dialog.kind,'turn-in');
  assert.equal(chapterOneView(player).step,'sect-breath');
  dialog.onConfirm();
  assert.equal(chapterOneView(player).step,'cultivate-4');
  assert.equal(chapterOneView(player).essence,84);
  assert.equal(saves(),1);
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
  assert.equal(chapterOneView(player).essence,0);
  dialog.onConfirm();
  assert.equal(journey.openChapterDialogue('sect-drill'),false);
  assert.equal(journey.openChapterDialogue('watch-errand'),true);
  assert.equal(dialog.kind,'turn-in');
});
