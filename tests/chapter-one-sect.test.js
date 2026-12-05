import {awakeningDuration} from '../src/maps/tong-mon/awakening-art.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import {cultivationTiers} from '../src/characters/cultivation-tiers.js';
import {advanceFromPractice, selectCultivationElement, startCultivationStone} from '../src/characters/intro-cultivation.js';
import {restorePlayer, snapshotPlayer} from '../src/characters/player-save.js';
import {createPlayer} from '../src/characters/player.js';
import {createTrainingTargets, strikeTrainingTarget} from '../src/npcs/training-target.js';
import {chapterOneKey, chapterOneView, restoreChapterOne} from '../src/quests/chapter-one.js';
import {createJourney, getJourneyState} from '../src/maps/tong-mon/activities.js';
import {guides, quietSeat, runeLocations, spiritStone, trainingLocations} from '../src/maps/tong-mon/layout.js';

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
    const {x,y}=[...guides, spiritStone, quietSeat].find(guide=>guide.id===id);
    Object.assign(hero,{x,y});
    journey.update(0);
    assert.equal(hud.interactButton.hidden,false);
  }
  return {hero, player, hud, training, journey, goTo, saves:()=>saves};
}

test('Lễ ở Đá Thử Linh, khẩu quyết và vận công lưu độc lập với tiến độ truyện cũ', () => {
  const {hero, player, hud, journey, goTo}=sectFixture(1,undefined,false);
  let dialogue;
  const results=[];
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
  assert.equal(chapterOneView(player).step,'sect-drill');
  assert.equal(player.journeys['tong-mon'].sealed,true);

  goTo('escort');
  journey.interact();
  const confirm=dialogue.onConfirm;
  confirm();
  confirm();
  assert.equal(player.currency.linhThach,3);
  assert.equal(selectCultivationElement(player,'invalid'),false);
  assert.equal(selectCultivationElement(player,roots.rootIds[0]),true);
  assert.equal(player.cultivation.progress,0);
  hero.meditating=true;
  journey.update(1);
  assert.equal(player.cultivation.progress,0);
  goTo(quietSeat.id);
  journey.update(1);
  assert.equal(player.cultivation.progress,1/45);
  assert.equal(startCultivationStone(player),true);
  assert.equal(startCultivationStone(player),false);
  journey.update(2);
  assert.ok(Math.abs(player.cultivation.progress-5/45)<1e-12);
  const {player:restored}=restorePlayer(snapshotPlayer(player));
  assert.deepEqual(restored.cultivation,player.cultivation);
  assert.equal(restored.currency.linhThach,2);
  journey.update(45);
  assert.equal(advanceFromPractice(hero),true);
  assert.equal(player.tier.level,2);
  assert.equal(player.cultivation.progress,0);
  assert.equal(chapterOneView(player).step,'sect-drill');
});

test('Báo Hộ pháp và nhận đầu mối dùng phần thưởng vật tư, không yêu cầu tầng tu vi', () => {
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
  assert.equal(player.currency.linhThach,9);
  assert.equal(player.cultivation.progress,0);
  assert.equal(chapterOneView(player).step,'snow-patrol');

  player.journeys[chapterOneKey].flags.push('bridge','wolf','ice','compare','camp','report');
  goTo('warden');
  journey.interact();
  dialogue.onConfirm();
  assert.equal(chapterOneView(player).step,'sect-tablet');
  goTo('librarian');
  journey.interact();
  dialogue.onConfirm();
  assert.equal(chapterOneView(player).step,'complete');
  assert.equal(player.tier.level,1);
  assert.equal(player.cultivation.progress,0);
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
