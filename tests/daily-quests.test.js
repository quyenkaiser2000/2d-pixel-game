import assert from 'node:assert/strict';
import {test} from 'node:test';
import {DatabaseSync} from 'node:sqlite';
import {createPlayer} from '../src/characters/player.js';
import {snapshotPlayer} from '../src/characters/player-save.js';
import {cultivationTiers, foundationTier, mortalTier} from '../src/characters/cultivation-tiers.js';
import {boardPoints, boardProgress, checkinReward, createDailyBoard, dailyBand, dailyDay, dailySlots, dailyUnlocked,
  milestoneRewards, nextReset, rerollQuest} from '../src/quests/daily-quests.js';
import {huntSpecies} from '../src/maps/regional-hunts.js';
import {applyDaily, dailyView, recordDaily, recordPlayDaily, sqliteDailySchema} from '../scripts/daily-store.mjs';
import {putLoot, sqliteLootSchema} from '../scripts/loot-store.mjs';
import {runSqlite} from '../scripts/party-dungeons.mjs';

const tier = level => cultivationTiers.find(entry => entry.realmId === 'luyen-khi' && entry.level === level);
const day = Date.parse('2026-12-15T05:00:00Z');

function hero(level = 1) {
  const player = createPlayer(tier(level));
  player.cultivation.initiation.learned = true;
  return player;
}

test('bậc Nhật Vụ theo cảnh giới và mở từ Luyện Khí', () => {
  assert.equal(dailyBand(createPlayer(mortalTier)), 0);
  assert.equal(dailyBand(hero(1)), 1);
  assert.equal(dailyBand(hero(5)), 2);
  assert.equal(dailyBand(hero(8)), 3);
  assert.equal(dailyBand(createPlayer(foundationTier)), 3);
  assert.equal(dailyUnlocked(createPlayer(mortalTier)), false);
  assert.equal(dailyUnlocked(hero(1)), true);
});

test('ngày đổi lúc 00:00 giờ Việt Nam', () => {
  assert.equal(dailyDay(Date.parse('2026-12-15T16:59:59Z')), '2026-12-15');
  assert.equal(dailyDay(Date.parse('2026-12-15T17:00:00Z')), '2026-12-16');
  assert.equal(nextReset(day), Date.parse('2026-12-15T17:00:00Z'));
});

test('bảng có đủ 7 ô, tổng 100 Cống hiến, hai việc săn ở hai vùng khác nhau', () => {
  for (const level of [1, 4, 7]) for (let account = 1; account <= 40; account++) {
    const board = createDailyBoard(hero(level), {accountId:account, day:'2026-12-15'});
    assert.deepEqual(board.quests.map(quest => quest.slot), dailySlots.map(slot => slot.id));
    const patrol = board.quests.find(quest => quest.slot === 'tuan-tra');
    const far = board.quests.find(quest => quest.slot === 'vung-xa');
    assert.notEqual(patrol.map, far.map);
    for (const quest of [patrol, far]) assert.equal(huntSpecies.get(quest.targets[0]).elite, false);
    const full = board.quests.map(quest => quest.goal);
    assert.equal(boardPoints(board, full), 100);
  }
});

test('cùng tài khoản và ngày ra cùng bảng; không lặp việc hôm qua ở cùng ô khi còn lựa chọn', () => {
  const player = hero(2);
  const first = createDailyBoard(player, {accountId:7, day:'2026-12-14'});
  assert.deepEqual(createDailyBoard(player, {accountId:7, day:'2026-12-14'}), first);
  for (let account = 1; account <= 30; account++) {
    const yesterday = createDailyBoard(player, {accountId:account, day:'2026-12-14'});
    const today = createDailyBoard(player, {accountId:account, day:'2026-12-15', yesterday});
    for (const slot of ['thu-hai', 'tuan-tra', 'thu-thach']) {
      const before = yesterday.quests.find(quest => quest.slot === slot).key;
      assert.notEqual(today.quests.find(quest => quest.slot === slot).key, before, slot);
    }
    if (yesterday.quests[2].turnIn) assert.equal(today.quests[2].turnIn, undefined);
  }
});

test('mốc thưởng và điểm danh tháng', () => {
  const stones = band => [20, 40, 60, 80, 100].reduce((sum, mark) =>
    sum + milestoneRewards(band, mark).find(gift => gift.id === 'linh-thach').count, 0);
  assert.deepEqual([1, 2, 3].map(stones), [37, 62, 106]);
  assert.ok(checkinReward(28).some(gift => gift.id === 'cuc-linh-tuy'));
  assert.ok(checkinReward(7).some(gift => gift.id === 'alchemy:core'));
  assert.deepEqual(checkinReward(30), [{id:'linh-thach', name:'Linh Thạch', count:5}]);
});

test('đổi việc chỉ khi chưa có tiến độ, tối đa 3 lần', () => {
  const player = hero(1);
  let board = createDailyBoard(player, {accountId:3, day:'2026-12-15'});
  const progress = board.quests.map(() => 0);
  assert.match(rerollQuest(board, 'tinh-tu', player, progress, 3).error, /chưa có việc khác/);
  progress[1] = 1;
  assert.match(rerollQuest(board, 'thu-hai', player, progress, 3).error, /đã có tiến độ/);
  const costs = [];
  for (let index = 0; index < 3; index++) {
    const result = rerollQuest(board, 'tuan-tra', player, board.quests.map(() => 0), 3);
    costs.push(result.cost);
    assert.notEqual(result.board.quests[3].key, board.quests[3].key);
    assert.notEqual(result.board.quests[3].map, result.board.quests[4].map);
    board = result.board;
  }
  assert.deepEqual(costs, [0, 5, 10]);
  assert.match(rerollQuest(board, 'tuan-tra', player, board.quests.map(() => 0), 3).error, /hết lượt/);
});

function database(player) {
  const db = new DatabaseSync(':memory:');
  db.exec('create table accounts (id integer primary key, username text) strict; insert into accounts values (1,\'a\');');
  db.exec(sqliteLootSchema);
  db.exec(sqliteDailySchema);
  const saved = {revision:1, progress:snapshotPlayer(player, {map:'tong-mon', x:1, y:1})};
  return {db, saved, run:operation => runSqlite(db, operation)};
}

test('máy chủ tính tiến độ từ sự kiện đã xác nhận và phát thưởng theo mốc', () => {
  const player = hero(1);
  const {run, saved} = database(player);
  let {view} = run(dailyView(1, saved, day));
  assert.equal(view.points, 0);
  const patrol = view.quests.find(quest => quest.slot === 'tuan-tra');
  // Hạ quái: phần thưởng máy chủ ghi mới tính, cùng sự kiện ghi hai lần chỉ tính một.
  for (let index = 0; index < patrol.goal; index++) run(putLoot(1, 'hunt:' + index, patrol.targets[0], day + index));
  run(putLoot(1, 'hunt:0', patrol.targets[0], day));
  run(recordPlayDaily(1, 'stop', {practiced:600, view:{}}, {}, day));
  ({view} = run(dailyView(1, saved, day)));
  assert.equal(view.quests.find(quest => quest.slot === 'tuan-tra').done, true);
  assert.equal(view.quests.find(quest => quest.slot === 'tinh-tu').done, true);
  assert.equal(view.points, 25);
  assert.equal(view.milestones[0].ready, true);
  assert.match(run(applyDaily(1, saved, {action:'claim', id:'40', revision:1}, day)).message, /Chưa đủ/);
  assert.match(run(applyDaily(1, saved, {action:'claim', id:'20', revision:0}, day)).message, /đã thay đổi/);
  const claimed = run(applyDaily(1, saved, {action:'claim', id:'20', revision:1}, day));
  assert.equal(claimed.status, 200);
  assert.equal(claimed.progress.currency.linhThach, player.currency.linhThach + 4);
  assert.equal(claimed.progress.cultivation.initiation.alchemy.materials.herb, player.cultivation.initiation.alchemy.materials.herb + 2);
  assert.match(run(applyDaily(1, saved, {action:'claim', id:'20', revision:1}, day)).message, /đã nhận/);
});

test('điểm danh mỗi ngày một lần, đếm dồn trong tháng', () => {
  const {run, saved} = database(hero(3));
  const first = run(applyDaily(1, saved, {action:'checkin', revision:1}, day));
  assert.equal(first.status, 200);
  assert.equal(first.view.checkin.count, 1);
  assert.equal(first.view.checkin.done, true);
  assert.match(run(applyDaily(1, saved, {action:'checkin', revision:1}, day)).message, /đã điểm danh/);
  const next = run(applyDaily(1, saved, {action:'checkin', revision:1}, day + 86_400_000 * 3));
  assert.equal(next.view.checkin.count, 2);
  const newMonth = run(applyDaily(1, saved, {action:'checkin', revision:1}, Date.parse('2027-01-01T01:00:00Z')));
  assert.equal(newMonth.view.checkin.count, 1);
});

test('mốc quên nhận chuyển vào Thưởng chờ nhận sau 00:00', () => {
  const player = hero(1);
  const {run, saved, db} = database(player);
  const {view} = run(dailyView(1, saved, day));
  const practice = view.quests.find(quest => quest.slot === 'tinh-tu');
  run(recordDaily(1, 'practice:x', {kind:'practice', amount:practice.goal}, day));
  const herbQuest = view.quests.find(quest => quest.slot === 'thu-hai');
  for (let index = 0; index < 3; index++) {
    run(recordDaily(1, 'h' + index, herbQuest.kind === 'herb' ? {kind:'herb'} : {kind:'harvest', target:herbQuest.targets[0]}, day));
  }
  run(dailyView(1, saved, day + 86_400_000));
  const [receipt] = db.prepare("select source,gifts from loot_receipts where event_id='daily:2026-12-15'").all();
  assert.equal(receipt.source, 'daily-quest');
  assert.deepEqual(JSON.parse(receipt.gifts).map(gift => gift.id), ['linh-thach', 'alchemy:herb']);
});

test('nộp vật phẩm trừ đúng nguyên liệu và hoàn thành việc', () => {
  const player = hero(1);
  player.equipment.materials.hide = 5;
  player.equipment.materials.frost = 5;
  // Tìm một tài khoản có việc nộp ở ô Lò đan.
  let account = 1;
  while (!createDailyBoard(player, {accountId:account, day:'2026-12-15'}).quests[2].turnIn) account++;
  const db = new DatabaseSync(':memory:');
  db.exec(`create table accounts (id integer primary key, username text) strict; insert into accounts values (${account},'a');`);
  db.exec(sqliteLootSchema);
  db.exec(sqliteDailySchema);
  const saved = {revision:1, progress:snapshotPlayer(player, {map:'tong-mon', x:1, y:1})};
  const result = runSqlite(db, applyDaily(account, saved, {action:'turn-in', id:'lo', revision:1}, day));
  assert.equal(result.status, 200);
  const quest = result.view.quests[2];
  assert.equal(quest.done, true);
  assert.equal(result.progress.equipment.materials[quest.items[0].id], 5 - quest.items[0].count);
  assert.equal(result.view.points, 15);
});

test('chưa vào Luyện Khí thì chưa mở Nhật Vụ', () => {
  const {run, saved} = database(createPlayer(mortalTier));
  assert.equal(run(dailyView(1, saved, day)).status, 403);
});

test('boardProgress không vượt mục tiêu', () => {
  const board = createDailyBoard(hero(1), {accountId:1, day:'2026-12-15'});
  const practice = board.quests[0];
  const progress = boardProgress(board, [{kind:'practice', amount:practice.goal * 5}]);
  assert.equal(progress[0], practice.goal);
});

let PGlite;
try { ({PGlite} = await import('@electric-sql/pglite')); } catch {}

test('Nhật Vụ chạy được trên Postgres (Supabase)', {skip:!PGlite && 'pglite chưa cài'}, async t => {
  const {readdir, readFile} = await import('node:fs/promises');
  const {runPostgres} = await import('../scripts/party-dungeons.mjs');
  const pg = new PGlite();
  t.after(() => pg.close());
  await pg.exec('create role anon; create role authenticated;');
  const migrations = new URL('../supabase/migrations/', import.meta.url);
  for (const file of (await readdir(migrations)).filter(file => file.endsWith('.sql')).sort()) {
    await pg.exec(await readFile(new URL(file, migrations), 'utf8'));
  }
  const {rows:[account]} = await pg.query(`insert into game.accounts (username, salt, password_hash) values ('d','s','h') returning id`);
  const id = Number(account.id);
  const run = operation => pg.transaction(tx => runPostgres(async (text, params) => (await tx.query(text, params)).rows, operation));
  const player = hero(1);
  const saved = {revision:1, progress:snapshotPlayer(player, {map:'tong-mon', x:1, y:1})};
  const {view} = await run(dailyView(id, saved, day));
  const patrol = view.quests.find(quest => quest.slot === 'tuan-tra');
  for (let index = 0; index < patrol.goal; index++) await run(putLoot(id, 'pg-hunt:' + index, patrol.targets[0], day));
  await run(recordPlayDaily(id, 'stop', {practiced:900, view:{}}, {}, day));
  const claimed = await run(applyDaily(id, saved, {action:'claim', id:'20', revision:1}, day));
  assert.equal(claimed.status, 200);
  assert.equal(claimed.view.points, 25);
  assert.equal((await run(applyDaily(id, saved, {action:'checkin', revision:1}, day))).view.checkin.count, 1);
  const rerolled = await run(applyDaily(id, saved, {action:'reroll', id:'thu-thach', revision:1}, day));
  assert.equal(rerolled.status, 200, rerolled.message);
  await run(dailyView(id, saved, day + 86_400_000));
  const {rows:[board]} = await pg.query('select settled from game.daily_boards where account_id=$1 and day=$2', [id, '2026-12-15']);
  assert.equal(board.settled, 1);
});
