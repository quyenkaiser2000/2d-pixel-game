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

test('Mốc tuần yêu cầu ba Hàn Nha Thử riêng biệt, giữ tiến độ khi tải lại rồi mới nhận linh khí', () => {
  const player = snowPlayer(2, ['drill']);
  const {hud, story, enter, saves} = snowFixture(player);
  assert.deepEqual(story.chapterDestination('snow-patrol'), {x:345,y:265,radius:22});
  enter({x:293,y:292});
  assert.match(hud.journeyObjective.textContent, /Hàn Nha Thử.*0\/3/);
  story.interact();
  assert.equal(recordChapterOne(player, 'bridge').changed, false);
  assert.equal(story.defeatCampCreature('han-nha-thu', 1), true);
  assert.equal(story.defeatCampCreature('han-nha-thu', '1'), false);
  assert.equal(story.defeatCampCreature('han-nha-thu', 'invalid'), false);
  assert.equal(story.defeatCampCreature('suong-bi-tru', 1), false);
  assert.equal(chapterOneView(player).essence, 0);
  assert.equal(saves(), 1);

  const restored = restorePlayer(snapshotPlayer(player)).player;
  const second = snowFixture(restored);
  assert.equal(chapterCampProgress(restored, 'bridge').count, 1);
  second.story.defeatCampCreature('han-nha-thu', 2);
  second.story.defeatCampCreature('han-nha-thu', 3);
  const mark = second.story.chapterDestination('snow-patrol');
  assert.deepEqual(mark, {x:293,y:292,radius:14});
  second.enter(mark);
  assert.equal(second.hud.interactLabel.textContent, 'Giữ mốc tuần');
  second.story.interact();
  assert.equal(chapterOneView(restored).step, 'snow-wolf');
  assert.equal(chapterOneView(restored).essence, 5);
  assert.equal(second.story.defeatCampCreature('han-nha-thu', 1), false);
  assert.equal(second.saves(), 3);
});

test('Dấu chân dưới băng tính Tuyết Đinh Trùng và chỉ thưởng một lần trong Chương 1', () => {
  const player = snowPlayer(2, ['drill','bridge']);
  const {story, enter} = snowFixture(player);
  assert.equal(chapterOneView(player).step, 'snow-wolf');
  assert.deepEqual(story.chapterDestination('snow-tracks'), {x:668,y:174,radius:22});
  assert.match(story.chapterWorkProgress('snow-tracks'), /0\/3/);
  for (const spawn of ['1','2','3']) assert.equal(story.defeatCampCreature('tuyet-dinh-trung', spawn), true);
  const mark = story.chapterDestination('snow-tracks');
  assert.deepEqual(mark, {x:702,y:189,radius:14});
  enter(mark);
  story.interact();
  assert.equal(chapterOneView(player).step, 'snow-wolf');
  assert.equal(chapterOneView(player).essence, 8);
  assert.equal(story.chapterDestination('snow-tracks'), undefined);

  const legacy = snowPlayer(3, ['drill','bridge','wolf','ice','compare'], ['snow-tracks/2']);
  assert.equal(chapterOneView(legacy).availableWork.includes('snow-tracks'), false);
  assert.equal(chapterOneView(legacy, {journal:true}).completedWork.find(work => work.id === 'snow-tracks')?.level, 2);
});

test('Trạm tuần mở sau khi hạ Sương Bì Trư và giữ nguyên save đã qua trạm', () => {
  const flags = ['drill','bridge','wolf','ice','compare'];
  const player = snowPlayer(3, flags);
  const {story, enter} = snowFixture(player);
  assert.equal(chapterOneView(player).step, 'snow-camp');
  assert.deepEqual(story.chapterDestination('snow-camp'), {x:1171,y:388,radius:22});
  assert.equal(story.defeatCampCreature('suong-bi-tru','1'), true);
  assert.equal(recordChapterOne(player, 'camp').changed, false);
  assert.match(chapterOneView(player, {journal:true}).stages.find(stage => stage.current).objective, /Sương Bì Trư.*1\/3/);
  story.defeatCampCreature('suong-bi-tru','2');
  story.defeatCampCreature('suong-bi-tru','3');
  const mark = story.chapterDestination('snow-camp');
  assert.deepEqual(mark, {x:1207,y:374,radius:14});
  enter(mark);
  story.interact();
  assert.equal(chapterOneView(player).step, 'sect-report');
  assert.equal(chapterOneView(player).essence, 7);
  assert.equal(chapterOneView(snowPlayer(3, [...flags,'camp'])).step, 'sect-report');
});
