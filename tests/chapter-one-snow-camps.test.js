import assert from 'node:assert/strict';
import test from 'node:test';
import {cultivationTiers} from '../src/characters/cultivation-tiers.js';
import {createPlayer} from '../src/characters/player.js';
import {restorePlayer, snapshotPlayer} from '../src/characters/player-save.js';
import {createSnowStory} from '../src/maps/snow-story.js';
import {chapterCamps} from '../src/maps/snow-camp-layout.js';
import {chapterCampProgress, chapterOneKey, chapterOneView, recordChapterOne, restoreChapterOne} from '../src/quests/chapter-one.js';

function snowPlayer(level, flags, work=[]) {
  const player = createPlayer(cultivationTiers[level - 1]);
  player.awakenSpiritRoots(() => 0);
  player.cultivation.initiation.learned=true;
  player.cultivation.initiation.practiced=true;
  player.journeys = {'tong-mon':{sealed:true}, [chapterOneKey]:restoreChapterOne({flags, work})};
  return player;
}

function snowFixture(player) {
  const hero = {player, x:0, y:0};
  const world = {snowLocation:() => 'Rừng Tuyết', chapterCamps};
  const hud = Object.fromEntries(['journey','journeyZone','journeyObjective','journeySpeech','interactButton','interactLabel']
    .map(id => [id,{textContent:'',hidden:true}]));
  let saves = 0;
  hud.onChapterProgress = () => { saves++; };
  const story = createSnowStory(world, hero, hud, {}, () => true);
  function enter(point) {
    Object.assign(hero, point);
    story.update(0);
  }
  return {hud, story, enter, saves:() => saves};
}

test('Mốc tuần giao ngay sau các bài ở Tông Môn và chỉ thưởng một lần', () => {
  const ready = {flags:['drill','guide-skills','guide-collection'], work:['gate-errand/1']};
  const early = snowPlayer(1, ['drill'], ready.work);
  assert.equal(snowFixture(early).story.chapterDestination('snow-patrol'), undefined);

  const player = snowPlayer(1, ready.flags, ready.work);
  const {story, enter} = snowFixture(player);
  assert.equal(chapterOneView(player).step, 'snow-patrol');
  const mark = story.chapterDestination('snow-patrol');
  assert.deepEqual(mark, {x:293, y:292, radius:14});
  enter(mark);
  story.interact();
  assert.equal(player.currency.linhThach, 5);
  assert.equal(chapterOneView(player).step, 'guide-hunts');
  story.interact();
  assert.equal(player.currency.linhThach, 5);
});

test('Dấu chân dưới băng tính Tuyết Đinh Trùng và chỉ thưởng một lần trong Chương 1', () => {
  const player = snowPlayer(3, ['drill','bridge','lesson-target']);
  const {story, enter} = snowFixture(player);
  assert.equal(chapterOneView(player).step, 'guide-skills');
  const {x,y}=chapterCamps['tuyet-dinh-trung'];
  assert.deepEqual(story.chapterDestination('snow-tracks'), {x,y,radius:22});
  // Beating the same species at Mỏ Hàn Tinh must not complete the lake patrol.
  for (const id of ['4','5','6']) assert.equal(story.defeatCampCreature('tuyet-dinh-trung', id), false);
  assert.match(story.chapterWorkProgress('snow-tracks'), /0\/3/);
  assert.equal(story.defeatCampCreature('tuyet-dinh-trung', '1'), true);
  assert.equal(story.defeatCampCreature('tuyet-dinh-trung', 1), false);
  assert.equal(recordChapterOne(player, 'snow-tracks').changed, false);
  const restored = restorePlayer(snapshotPlayer(player)).player;
  assert.equal(chapterCampProgress(restored, 'snow-tracks').count, 1);
  for (const spawn of ['2','3']) assert.equal(story.defeatCampCreature('tuyet-dinh-trung', spawn), true);
  const mark = story.chapterDestination('snow-tracks');
  assert.deepEqual(mark, {x:702,y:189,radius:14});
  enter(mark);
  story.interact();
  assert.equal(chapterOneView(player).step, 'guide-skills');
  assert.equal(player.currency.linhThach, 10);
  assert.equal(story.chapterDestination('snow-tracks'), undefined);

  const legacy = snowPlayer(3, ['drill','bridge','wolf','ice','compare'], ['snow-tracks/2']);
  assert.equal(chapterOneView(legacy).availableWork.includes('snow-tracks'), false);
  assert.equal(chapterOneView(legacy, {journal:true}).completedWork.find(work => work.id === 'snow-tracks')?.level, 2);
});

test('Hồ sơ đã qua trạm giữ mục hoàn thành trong lịch sử và không phải làm lại', () => {
  const player = snowPlayer(7, ['drill','bridge','wolf','ice','compare','camp']);
  const {story} = snowFixture(player);
  assert.equal(story.chapterDestination('snow-camp'), undefined);
  const journal=chapterOneView(player,{journal:true});
  assert.equal(journal.step, 'guide-skills');
  assert.equal(journal.stages.find(stage => stage.id==='snow-camp').done,true);
});
