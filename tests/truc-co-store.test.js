import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, readdir, readFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openAccountStore} from '../scripts/account-store.mjs';
import {openPostgresAccountStore} from '../scripts/pg-account-store.mjs';
import {restorePlayer, snapshotPlayer} from '../src/characters/player-save.js';

let PGlite;
try { ({PGlite} = await import('@electric-sql/pglite')); } catch {}

// Đi hết một vòng qua kho thật: khắc văn, dung hợp, tự lưu từ trình duyệt, vận công, Tâm Ma, tiến tầng.
async function roundTrip(store, t) {
  let now = Date.UTC(2026, 11, 20, 3);
  t.mock.method(Date, 'now', () => now);
  const hash = 'a'.repeat(64), tab = 'b'.repeat(36);
  const account = await store.openSession('dao_co', {salt:'s', passwordHash:'h'}, hash, now + 30 * 86_400_000);
  const read = async () => (await store.publicAccount(account)).progress;
  const practiceOf = progress => progress.journeys['tu-luyen'];
  const pool = {map:'tieu-vu', x:400, y:400};
  const play = async (action, details = {}) => {
    const result = await store.play(hash, tab, action, undefined, {live:pool, ...details});
    assert.equal(result.status, 200, action);
    return result;
  };
  assert.equal((await store.save(hash, 0, {tier:'truc-co-3', location:pool, skills:{learned:['kiem-khi'], slots:['kiem-khi']},
    spiritRoots:{awakened:true, rootIds:['kim', 'moc'], primaryId:'kim'},
    cultivation:{progress:1, initiation:{learned:true, practiced:true, element:'dao-co', rootFragments:4, rootProgress:{'dao-co':1},
      daoCo:{patterns:['cong']}, alchemy:{pills:{'binh-hoa':6, 'ngung-nguyen-so':5}}}}}, undefined, {trusted:true})).status, 200);
  await play('claim');
  assert.equal((await play('carve-pattern', {pattern:'linh'})).view.changed, true);
  assert.equal((await play('fuse-root', {element:'thuy'})).view.changed, false);
  const fused = await play('fuse-root', {element:'hoa'});
  assert.equal(fused.view.changed, true);
  assert.equal(fused.view.element, 'hoa');
  assert.equal(fused.view.barSeconds, 4 * 3600);
  assert.equal(fused.view.rootFragments, 0);

  // Trình duyệt tự lưu không xóa được hành đang dung hợp, cũng không tự khai Đạo Văn hay thanh đầy.
  const before = await read();
  assert.deepEqual(before.spiritRoots.rootIds, ['kim', 'moc', 'hoa']);
  assert.deepEqual(practiceOf(before).daoCo, {patterns:['cong', 'linh'], fusion:{id:'hoa', stage:0}});
  const claim = structuredClone(before);
  claim.cultivation.initiation = {learned:true, element:'dao-co', daoCo:{patterns:['thu', 'thu', 'thu'], heart:11}, rootProgress:{'dao-co':1, hoa:1}};
  const saved = await store.save(hash, fused.revision, claim, tab);
  assert.equal(saved.status, 200);
  assert.deepEqual(practiceOf(await read()), practiceOf(before));

  assert.equal((await play('start')).view.active, true);
  // Trình duyệt báo còn mở mỗi 40 giây. Dung hợp cần 4 giờ: 3 giờ online thì hết quỹ ngày, giờ cuối tu offline.
  let view;
  for (let i = 0; i < 3 * 90; i++) {
    now += 40_000;
    ({view} = await play('sync'));
  }
  assert.deepEqual([view.active, view.poolRemaining, view.poolDone], [false, 0, {element:'hoa', from:0, to:.75}]);
  assert.equal(practiceOf(await read()).rootProgress.hoa, .75);
  assert.equal((await play('start')).view.poolClosed, true);
  now += 2 * 3_600_000;
  const done = await play('claim');
  assert.equal(done.view.offlineMs, 3_600_000);
  assert.equal(done.view.fused, 'hoa');
  assert.equal(done.view.active, false);
  assert.equal(done.view.daoCo.fusion, undefined);
  assert.deepEqual(done.view.roots, {'dao-co':1});

  // Cửa ải tầng 4: phải thắng Tâm Ma rồi mới lên được.
  assert.equal((await play('advance')).view.changed, false);
  assert.equal((await store.tower(account.id, {type:'heart', rank:7})).ok, false);
  const won = await store.tower(account.id, {type:'heart-win', rank:4});
  assert.equal(won.daoCo.heart, 4);
  t.mock.method(Math, 'random', () => 0);
  const up = await play('advance');
  assert.equal(up.view.outcome, 'advanced');
  assert.equal(up.view.tier, 'truc-co-4');
  const last = practiceOf(await read());
  assert.deepEqual(last.daoCo, {patterns:['cong', 'linh'], heart:4});
  // Bước qua kỳ mới tốn 3 viên.
  assert.equal(last.alchemy.pills['ngung-nguyen-so'], 2);
}

// Tinh Thổ từ boss Sa Mạc: chỉ người đã Trúc Cơ có, mỗi ngày hai lần.
async function earthCores(store, t) {
  const now = Date.UTC(2026, 11, 20, 3), ids = [];
  for (const [index, tier] of ['luyen-khi-9', 'truc-co-vien-man'].entries()) {
    const hash = String(index).repeat(64);
    const account = await store.openSession('tho_tinh_' + index, {salt:'s', passwordHash:'h'}, hash, Date.now() + 86_400_000);
    assert.equal((await store.save(hash, 0, {tier, location:{map:'tieu-vu', x:400, y:400}}, undefined, {trusted:true})).status, 200);
    ids.push(account.id);
  }
  const reward = async n => (await store.rewardHuntDefeat('hau-tho-thach-quan', 'da-' + n, ids, now + n)).map(result => result.gifts);
  t.mock.method(Math, 'random', () => 0);
  const cores = gifts => gifts.filter(gift => gift.id === 'alchemy:tinh-tho').map(gift => gift.count);
  const [early, late] = await reward(1);
  assert.ok(early.some(gift => gift.id === 'sa-giap-hach'));
  assert.deepEqual([cores(early), cores(late)], [[], [3]]);
  const scrolls = gifts => gifts.filter(gift => gift.id === 'tan-quyen-tho-cuong').map(gift => gift.count);
  assert.deepEqual([scrolls(early), scrolls(late)], [[], [1]]);
  Math.random.mock.mockImplementation(() => .9);
  // Quay trượt hết đồ hiếm vẫn còn phần thường và vẫn tính một lượt trong ngày.
  assert.deepEqual((await reward(2)).map(gifts => gifts.map(gift => gift.id)), Array(2).fill(['xich-sa-thach', 'linh-thach']));
  assert.deepEqual(await reward(3), [null, null]);
  t.mock.restoreAll();
}

// Tham ngộ bằng Tàn Quyển: máy chủ trừ đúng 4 mảnh, và trình duyệt không tự khai thêm mảnh hay chiêu được.
async function scrollStudy(store) {
  const hash = 'c'.repeat(64), tab = 'd'.repeat(36), id = 'kiem-cuong-bat-hoai';
  const account = await store.openSession('tan_quyen', {salt:'s', passwordHash:'h'}, hash, Date.now() + 86_400_000);
  const progress = restorePlayer({tier:'truc-co-vien-man', currency:{linhThach:9000}, spiritRoots:{awakened:true, rootIds:['tho'], primaryId:'tho'}}).player;
  progress.equipment.materials['tan-quyen-tho-cuong'] = 3;
  assert.equal((await store.save(hash, 0, snapshotPlayer(progress), undefined, {trusted:true})).status, 200);
  assert.equal((await store.play(hash, tab, 'claim')).status, 200);
  const read = async () => store.publicAccount(account);
  const study = async () => store.loot(hash, tab, {action:'comprehend', id, revision:(await read()).revision});
  assert.equal((await study()).status, 409);
  const saved = await read(), claim = structuredClone(saved.progress);
  claim.equipment.materials['tan-quyen-tho-cuong'] = 40;
  claim.skills.learned.push(id);
  await store.save(hash, saved.revision, claim, tab);
  let now = await read();
  assert.equal(now.progress.equipment.materials['tan-quyen-tho-cuong'], 3);
  assert.equal(now.progress.skills.learned.includes(id), false);
  now.progress.equipment.materials['tan-quyen-tho-cuong'] = 6;
  assert.equal((await store.save(hash, now.revision, now.progress, tab, {trusted:true})).status, 200);
  for (let tries = 0; tries < 40; tries++) {
    const {status, result} = await study();
    assert.equal(status, 200);
    now = await read();
    if (result.comprehension.success) break;
    assert.equal(now.progress.equipment.materials['tan-quyen-tho-cuong'], 6);
  }
  assert.equal(now.progress.equipment.materials['tan-quyen-tho-cuong'], 2);
  assert.equal(now.progress.skills.learned.includes(id), true);
}

test('SQLite: dung hợp, Đạo Văn, Tâm Ma và tiến tầng được lưu đủ', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dao-co-'));
  const store = await openAccountStore(join(dir, 'game.sqlite'));
  t.after(async () => { store.close(); await rm(dir, {recursive:true, force:true}); });
  await roundTrip(store, t);
  t.mock.restoreAll();
  await earthCores(store, t);
  await scrollStudy(store);
});

test('Postgres: dung hợp, Đạo Văn, Tâm Ma và tiến tầng giống SQLite', {skip:!PGlite && 'pglite chưa cài'}, async t => {
  const pg = new PGlite();
  t.after(() => pg.close());
  await pg.exec('create role anon; create role authenticated;');
  const migrations = new URL('../supabase/migrations/', import.meta.url);
  for (const file of (await readdir(migrations)).filter(name => name.endsWith('.sql')).sort()) {
    await pg.exec(await readFile(new URL(file, migrations), 'utf8'));
  }
  const query = db => async (sql, params) => (await db.query(sql, params)).rows;
  const store = openPostgresAccountStore({query:query(pg), transaction:fn => pg.transaction(tx => fn(query(tx)))});
  await roundTrip(store, t);
  t.mock.restoreAll();
  await earthCores(store, t);
  await scrollStudy(store);
});
