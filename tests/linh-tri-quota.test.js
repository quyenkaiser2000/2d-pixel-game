import assert from 'node:assert/strict';
import test from 'node:test';
import {applyPlayAction, protectCultivation} from '../scripts/play-session.mjs';
import {restorePlayer, snapshotPlayer} from '../src/characters/player-save.js';
import {poolLeft, poolQuota, practiceSpan} from '../src/characters/offline-retreat.js';
import {poolSummary} from '../src/ui/phase-two.js';
import {poolTimeText} from '../src/ui/awakening.js';

const hour = 3_600_000, morning = Date.UTC(2026, 11, 20, 2), midnight = Date.UTC(2026, 11, 20, 17);
const water = {map:'tieu-vu', x:640, y:450}, shore = {map:'tong-mon', x:1700, y:2020};
const save = (tier, initiation = {}) => ({tier, location:water, spiritRoots:{awakened:true, rootIds:['kim', 'hoa'], primaryId:'kim'},
  cultivation:{progress:0, initiation:{learned:true, practiced:true, element:tier.startsWith('truc-co') ? 'dao-co' : 'kim', ...initiation}}});
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} ≈ ${expected}`);

function session(progress) {
  let state;
  const play = (action, now, details = {}) => {
    const result = applyPlayAction(state, {progress}, {action, now, tab:'tab', hash:'hash', details:{live:water, ...details}});
    assert.equal(result.status, 200, action);
    state = result.state;
    progress = result.progress ? JSON.parse(JSON.stringify(result.progress)) : progress;
    return result.view;
  };
  play.saved = () => progress;
  // Máy chủ tự kiểm tra mỗi 20 giây, kết quả của nhịp này không tới màn hình.
  play.sit = (from, ms) => { for (let at = from + 20_000; at <= from + ms; at += 20_000) play('pulse', at); return from + ms; };
  return play;
}

test('Ngồi 5 giờ liền chỉ tính 3 giờ, báo một lần từ bao nhiêu lên bao nhiêu', () => {
  const play = session(save('truc-co-7'));
  play('claim', morning);
  assert.equal(play('start', morning).poolRemaining, poolQuota);
  near(play('sync', play.sit(morning, 2 * hour)).progress, .5);
  assert.equal(play('sync', morning + 2 * hour + 1000).poolRemaining, hour - 1000);
  const end = play.sit(morning + 2 * hour, 3 * hour);
  const view = play('sync', end);
  assert.deepEqual([view.active, view.progress, view.poolRemaining, view.poolDone], [false, .75, 0, {element:'dao-co', from:0, to:.75}]);
  assert.equal(play('sync', end + 1000).poolDone, undefined);
  const again = play('start', end + 2000);
  assert.deepEqual([again.active, again.poolClosed, again.reason], [false, true, 'Hôm nay đã tu đủ 3 giờ trong Linh Trì. 0 giờ đặt lại.']);
  // Ngoài Linh Trì không giới hạn.
  const field = play('start', end + 3000, {live:shore});
  assert.deepEqual([field.active, field.inPool], [true, false]);
});

test('Tu vi và dung hợp hành dùng chung 3 giờ', () => {
  const play = session(save('truc-co-4', {daoCo:{patterns:[], fusion:{id:'hoa', stage:1}}, rootProgress:{'dao-co':0, hoa:0}}));
  play('claim', morning);
  play('start', morning);
  let now = play.sit(morning, hour);
  near(play('stop', now).roots['dao-co'], 1 / 3);
  play('select-root', now, {element:'hoa'});
  play('start', now);
  now = play.sit(now, 3 * hour);
  const view = play('sync', now);
  near(view.roots.hoa, 2 / 5);
  assert.deepEqual([view.active, view.poolRemaining, view.poolDone.element], [false, 0, 'hoa']);
});

test('Hết 3 giờ rồi thoát lúc đứng trong nước vẫn có 60 phút offline, đứng trên bờ thì không', () => {
  for (const [place, ms] of [[water, hour], [shore, undefined]]) {
    const play = session(save('truc-co-7'));
    play('claim', morning);
    play('start', morning);
    const end = play.sit(morning, 3 * hour);
    play('stop', end);
    play('release', end + 60_000, {live:place});
    const back = play('claim', end + 5 * hour);
    assert.equal(back.offlineMs, ms);
    near(back.progress, ms ? 1 : .75);
    assert.equal(back.poolRemaining, 0);
  }
});

test('Đặt lại lúc 0 giờ Việt Nam, ngồi vắt qua nửa đêm tính cho cả hai ngày', () => {
  const {player} = restorePlayer(save('truc-co-vien-man'));
  const from = midnight - 2 * hour;
  assert.equal(practiceSpan(player, from, midnight + hour, true).ms, 3 * hour);
  assert.equal(poolLeft(player, midnight - 1), poolQuota);
  assert.equal(poolLeft(player, midnight + hour), 2 * hour);
  // Đã hết quỹ hôm trước thì phần sau 0 giờ vẫn tính.
  player.cultivation.progress = 0;
  player.journeys.realm.pool = {day:Math.floor((from + 7 * hour) / (24 * hour)), used:poolQuota};
  assert.equal(practiceSpan(player, from, midnight + hour, true).ms, hour);
});

test('Đầy thanh giữa chừng chỉ trừ thời gian thực ngồi, Linh Thạch tăng tốc thì trừ ít hơn', () => {
  const {player} = restorePlayer(save('luyen-khi-1'));
  assert.equal(practiceSpan(player, morning, morning + 2 * hour, true).ms, 600_000);
  assert.equal(player.cultivation.progress, 1);
  const {player:fast} = restorePlayer(save('luyen-khi-1', {stoneTime:3600}));
  assert.equal(practiceSpan(fast, morning, morning + 2 * hour, true).ms, 400_000);
  assert.equal(poolLeft(fast, morning + 2 * hour), poolQuota - 400_000);
});

test('Trình duyệt tự lưu không khai lại được số giờ đã dùng', () => {
  const play = session(save('truc-co-7'));
  play('claim', morning);
  play('start', morning);
  play('stop', play.sit(morning, 2 * hour));
  const saved = play.saved(), forged = structuredClone(saved);
  delete forged.journeys.realm.pool;
  const kept = protectCultivation(saved, forged);
  assert.equal(kept.journeys.realm.pool.used, 2 * hour);
  const {player, location} = restorePlayer(kept);
  assert.equal(snapshotPlayer(player, location).journeys.realm.pool.used, 2 * hour);
});

test('Lời báo hết giờ và số giờ còn lại nói đủ con số', () => {
  const {player} = restorePlayer(save('truc-co-4'));
  const view = poolSummary(player, {element:'dao-co', from:.2, to:.95}, hour);
  assert.deepEqual([view.title, view.gain], ['Hết 3 giờ tu luyện hôm nay', '+75% tu vi']);
  assert.deepEqual(view.rows, [['Đã tu trong Linh Trì hôm nay', '3 giờ'], ['Trúc Cơ tầng 4', '20% → 95%']]);
  assert.equal(view.reason, 'Còn 1 giờ tu offline: cứ đứng trong nước Linh Trì rồi thoát game là được tính.');
  assert.equal(poolSummary(player, {element:'hoa', from:0, to:.4}, 0).gain, '+40% dung hợp');
  assert.equal(poolTimeText(2 * hour + 15 * 60_000), 'Hôm nay còn 2 giờ 15 phút / 3 giờ tu trong Linh Trì');
  assert.equal(poolTimeText(0), 'Hôm nay đã tu đủ 3 giờ trong Linh Trì · 0 giờ đặt lại');
});
