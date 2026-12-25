import assert from 'node:assert/strict';
import test from 'node:test';
import {cultivationTiers, mortalTier} from '../src/characters/cultivation-tiers.js';
import {applyPlayerTier, createPlayer} from '../src/characters/player.js';
import {restorePlayer, snapshotPlayer} from '../src/characters/player-save.js';
import {guardProgress} from '../scripts/progress-guard.mjs';
import {
  chapterOneKey, chapterOneView, featureUnlocked, guidedProfile, lockedFeatures, mainPath,
  recordChapterOne, recordFeatureControl, restoreChapterOne
} from '../src/quests/chapter-one.js';

function guidedPlayer(level, flags = [], work = []) {
  const player = createPlayer(cultivationTiers[level - 1]);
  player.awakenSpiritRoots(() => 0);
  player.cultivation.initiation.learned = true;
  player.cultivation.initiation.practiced = true;
  player.journeys = {'tong-mon':{sealed:true}, [chapterOneKey]:restoreChapterOne({flags:['guided-start', ...flags], work})};
  return player;
}

// Bấm đúng nút của bước "mở bảng": mô phỏng phần tử DOM có closest().
const pressing = selector => ({closest:wanted => wanted === selector ? {} : null});

function setLevel(player, level) {
  applyPlayerTier({player, hp:1, qi:1, stamina:1}, cultivationTiers[level - 1]);
}

test('Hồ sơ Phàm Nhân mới được đánh dấu mở dần tính năng, hồ sơ cũ đã lên tầng thì không', () => {
  const fresh = restorePlayer(undefined).player;
  assert.equal(fresh.tier, mortalTier);
  assert.equal(guidedProfile(fresh), true);
  assert.equal(guidedProfile(restorePlayer(snapshotPlayer(fresh)).player), true);
  for (const feature of lockedFeatures) assert.equal(featureUnlocked(fresh, feature), false, feature);

  const veteran = restorePlayer({tier:'luyen-khi-3', journeys:{[chapterOneKey]:{flags:['drill']}}}).player;
  assert.equal(guidedProfile(veteran), false);
  for (const feature of lockedFeatures) assert.equal(featureUnlocked(veteran, feature), true, feature);
});

test('Chính tuyến tùy chọn, các tính năng mở độc lập theo tầng', () => {
  const player = guidedPlayer(1);
  assert.equal(chapterOneView(player).step, 'sect-drill');
  assert.equal(featureUnlocked(player, 'skills'), true);
  assert.ok(chapterOneView(player).availableWork.includes('gate-errand'));

  assert.equal(recordChapterOne(player, 'bridge').changed, false);      // sai thứ tự không được tính
  assert.equal(recordChapterOne(player, 'drill').changed, true);
  assert.equal(recordChapterOne(player, 'drill').changed, false);       // chỉ thưởng một lần
  assert.equal(player.currency.linhThach, 2);

  const skills = chapterOneView(player);
  assert.equal(skills.step, 'guide-skills');
  assert.equal(skills.page, 'skills');
  assert.equal(featureUnlocked(player, 'skills'), true);
  assert.equal(featureUnlocked(player, 'errands'), true);
  assert.equal(recordFeatureControl(player, pressing('#achievements-button')).changed, false);
  assert.equal(recordFeatureControl(player, pressing(skills.control)).changed, true);

  assert.equal(chapterOneView(player).step, 'guide-errand');
  assert.equal(featureUnlocked(player, 'errands'), true);
  assert.ok(chapterOneView(player).availableWork.includes('gate-errand'));
  assert.equal(recordChapterOne(player, 'gate-errand').changed, true);
  assert.equal(chapterOneView(player).step, 'guide-collection');
  assert.equal(recordFeatureControl(player, pressing('#achievements-button')).changed, true);
  assert.equal(featureUnlocked(player, 'appearance'), true);

  // Rừng Tuyết đến trước bài tu luyện để người chơi săn được Yêu đan luyện đan tiến tầng.
  assert.equal(chapterOneView(player).step, 'snow-patrol');
  assert.equal(featureUnlocked(player, 'hunts'), true);
  assert.equal(recordChapterOne(player, 'bridge').changed, true);
  assert.equal(chapterOneView(player).step, 'guide-hunts');
  assert.equal(featureUnlocked(player, 'hunts'), true);
  assert.equal(recordFeatureControl(player, pressing('[data-item-open="hunts"]')).changed, true);
  assert.equal(recordChapterOne(player, 'ice').changed, true);
  assert.equal(chapterOneView(player).step, 'cultivate-2');
  assert.equal(recordChapterOne(player, 'compare').changed, false);
  setLevel(player, 2);
  assert.equal(chapterOneView(player).step, 'sect-compare');
  assert.equal(featureUnlocked(player, 'enhancement'), true);
  assert.equal(featureUnlocked(player, 'tower'), false);
});

test('Bài tu luyện chỉ rõ đan cần dùng và nguyên liệu còn thiếu khi Tu vi đã đầy', () => {
  const flags = ['drill','guide-skills','guide-collection','bridge','guide-hunts','ice'];
  const player = guidedPlayer(1, flags, ['gate-errand/1']);
  let view = chapterOneView(player);
  assert.equal(view.step, 'cultivate-2');
  assert.match(view.objective, /vận công/);
  assert.match(view.objective, /Luyện Khí Đan · Sơ kỳ/);
  assert.equal(view.control, '#open-cultivation-hud');

  const {initiation} = player.cultivation;
  initiation.rootProgress = Object.fromEntries(player.spiritRoots.rootIds.map(id => [id, 1]));
  player.cultivation.progress = 1;
  view = chapterOneView(player);
  assert.match(view.objective, /Còn thiếu nguyên liệu/);
  const need = 2;          // tầng 2: hai viên cho Linh căn đang lên tầng, căn nào cũng như nhau
  assert.match(view.objective, new RegExp(`cần ${need} viên`));
  // Sơ kỳ: 3 Linh thảo, 1 Yêu đan và 1 Tuyết Liên Tử mỗi lò.
  assert.match(view.objective, new RegExp(`Linh thảo 0/${need * 3}`));
  assert.match(view.objective, new RegExp(`Yêu đan Tuyết Lang 0/${need}: kết liễu Tuyết Lang`));
  assert.match(view.objective, new RegExp(`Tuyết Liên Tử 0/${need}: săn Bạch Vĩ Thử`));
  assert.match(view.objective, /tỷ lệ thành 78%/);
  assert.equal(view.page, 'alchemy');

  initiation.alchemy.materials.herb = need * 3;
  initiation.alchemy.materials.core = need;
  initiation.alchemy.materials['tuyet-lien'] = need;
  assert.match(chapterOneView(player).objective, new RegExp(`luyện thêm ${need} viên`));
  initiation.alchemy.pills['so-ky'] = need;
  view = chapterOneView(player);
  assert.match(view.objective, /bấm Lên tầng/);
  assert.equal(view.control, '#open-cultivation-hud');
});

test('Lên tầng trước hay làm truyện trước đều mở đúng bước', () => {
  const flags = mainPath.slice(0, mainPath.findIndex(step => step.step === 'guide-tower'))
    .filter(step => !step.complete).map(step => step.event);
  const ahead = guidedPlayer(4, flags, ['gate-errand/1']);
  assert.equal(chapterOneView(ahead).step, 'guide-tower');
  assert.equal(featureUnlocked(ahead, 'tower'), true);
  assert.equal(recordFeatureControl(ahead, pressing('#tower-button')).changed, true);
  assert.equal(chapterOneView(ahead).step, 'snow-camp');
  assert.equal(featureUnlocked(ahead, 'tower'), true);
  assert.equal(featureUnlocked(ahead, 'mounts'), true);

  const done = guidedPlayer(4, mainPath.filter(step => !step.complete).map(step => step.event), ['gate-errand/1']);
  assert.equal(chapterOneView(done).step, 'cultivate-5');      // Hồi II cần lên tầng mới đi tiếp
  assert.ok(featureUnlocked(done,'mounts'));
  assert.ok(!featureUnlocked(done,'dungeons'));
  assert.ok(!featureUnlocked(done,'world-boss'));
  setLevel(done, 6);
  assert.equal(chapterOneView(done).step, 'complete');
  const journal = chapterOneView(done, {journal:true});
  assert.ok(journal.stages.filter(stage => mainPath.some(step => step.step === stage.id)).every(stage => stage.done));
});

test('Máy chủ chỉ nhận bước chính tuyến hiện tại và không cho tự khai hồ sơ cũ', () => {
  const start = snapshotPlayer(guidedPlayer(1));
  const skipped = guardProgress(start, {...start, currency:{linhThach:999},
    journeys:{...start.journeys, [chapterOneKey]:{flags:['guided-start', 'bridge', 'report']}}});
  const after = restorePlayer(skipped.progress).player;
  assert.ok(!after.journeys[chapterOneKey].flags.includes('bridge'));
  assert.equal(after.currency.linhThach, 0);

  const drilled = guardProgress(start, {...start, currency:{linhThach:999},
    journeys:{...start.journeys, [chapterOneKey]:{flags:['guided-start', 'drill', 'guide-skills']}}});
  const progressed = restorePlayer(drilled.progress).player;
  assert.deepEqual(progressed.journeys[chapterOneKey].flags, ['guided-start', 'drill', 'guide-skills']);
  assert.equal(progressed.currency.linhThach, 5);

  // Bỏ cờ hướng dẫn trong bản gửi lên không làm hồ sơ thành hồ sơ cũ.
  const stripped = guardProgress(start, {...start, journeys:{...start.journeys, [chapterOneKey]:{flags:[]}}});
  assert.equal(guidedProfile(restorePlayer(stripped.progress).player), true);
});
