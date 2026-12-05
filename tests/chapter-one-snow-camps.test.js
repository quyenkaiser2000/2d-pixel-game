import assert from 'node:assert/strict';
import test from 'node:test';
import {cultivationTiers} from '../src/characters/cultivation-tiers.js';
import {createPlayer} from '../src/characters/player.js';
import {restorePlayer, snapshotPlayer} from '../src/characters/player-save.js';
import {createSnowStory} from '../src/maps/snow-story.js';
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
  const world = {snowLocation:() => 'Rừng Tuyết', chapterCamps:{
    'han-nha-thu':{x:345,y:265}, 'tuyet-dinh-trung':{x:668,y:174}, 'suong-bi-tru':{x:1171,y:388}
  }};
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

test('Mốc tuần có thể khảo sát ở tầng 2 và trả phần thưởng Linh thạch', () => {
  const player = snowPlayer(2, ['drill']);
  const {hud, story, enter, saves} = snowFixture(player);
  const mark = story.chapterDestination('snow-patrol');
  assert.deepEqual(mark, {x:293,y:292,radius:14});
  enter(mark);
  assert.equal(hud.interactLabel.textContent, 'Giữ mốc tuần');
  story.interact();
  assert.equal(chapterOneView(player).step, 'cultivate-tier');
  assert.equal(player.currency.linhThach, 5);
  assert.equal(player.cultivation.progress, 0);
  assert.equal(saves(), 1);
});

test('Dấu chân dưới băng tính Tuyết Đinh Trùng và chỉ thưởng một lần trong Chương 1', () => {
  const player = snowPlayer(3, ['drill','bridge','lesson-target']);
  const {story, enter} = snowFixture(player);
  assert.equal(chapterOneView(player).step, 'snow-wolf');
  assert.deepEqual(story.chapterDestination('snow-tracks'), {x:668,y:174,radius:22});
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
  assert.equal(chapterOneView(player).step, 'snow-wolf');
  assert.equal(player.currency.linhThach, 10);
  assert.equal(story.chapterDestination('snow-tracks'), undefined);

  const legacy = snowPlayer(3, ['drill','bridge','wolf','ice','compare'], ['snow-tracks/2']);
  assert.equal(chapterOneView(legacy).availableWork.includes('snow-tracks'), false);
  assert.equal(chapterOneView(legacy, {journal:true}).completedWork.find(work => work.id === 'snow-tracks')?.level, 2);
});

test('Trạm tuần có thể khảo sát trực tiếp và giữ tiến độ hồ sơ đã qua trạm', () => {
  const flags = ['drill','bridge','wolf','ice','compare'];
  const player = snowPlayer(6, flags);
  const {story, enter} = snowFixture(player);
  assert.equal(chapterOneView(player).step, 'snow-camp');
  const mark = story.chapterDestination('snow-camp');
  assert.deepEqual(mark, {x:1207,y:374,radius:14});
  enter(mark);
  story.interact();
  assert.equal(chapterOneView(player).step, 'cultivate-tier');
  assert.equal(player.currency.linhThach, 7);
  assert.equal(chapterOneView(snowPlayer(7, [...flags,'camp'])).step, 'sect-report');
});
