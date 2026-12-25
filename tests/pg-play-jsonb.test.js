import assert from 'node:assert/strict';
import {readdir, readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {openPostgresAccountStore} from '../scripts/pg-account-store.mjs';
import {restorePlayer, snapshotPlayer} from '../src/characters/player-save.js';
import {sceneAt} from '../src/story/scenes.js';

let PGlite;
try { ({PGlite} = await import('@electric-sql/pglite')); } catch {}

/* Thư viện `postgres` (bản chạy thật) mã hóa JSON thêm một lần cho tham số có kiểu jsonb, kể cả khi
   truyền vào một chuỗi JSON. PGlite không làm vậy, nên bộ chuyển đổi dưới đây mô phỏng đúng hành vi đó
   cho mọi `$n::jsonb` (còn `$n::text::jsonb` thì không bị mã hóa lại). */
const doubleEncodeJsonb = (text, params = []) => {
  const copy = [...params];
  for (const [, index] of text.matchAll(/\$(\d+)::jsonb/g)) copy[index - 1] = JSON.stringify(copy[index - 1]);
  return copy;
};

async function openStore() {
  const pg = new PGlite();
  await pg.exec('create role anon; create role authenticated;');
  const migrations = new URL('../supabase/migrations/', import.meta.url);
  for (const file of (await readdir(migrations)).filter(name => name.endsWith('.sql')).sort()) {
    await pg.exec(await readFile(new URL(file, migrations), 'utf8'));
  }
  let chain = Promise.resolve();
  const run = (execute, text, params) => execute(text, doubleEncodeJsonb(text, params));
  const adapter = {
    query:async (text, params) => (await run((t, p) => pg.query(t, p), text, params)).rows,
    transaction:fn => (chain = chain.then(() => pg.transaction(tx =>
      fn(async (text, params) => (await run((t, p) => tx.query(t, p), text, params)).rows)))),
    close:() => {}
  };
  return {pg, store:openPostgresAccountStore(adapter)};
}

const tabA = 'a'.repeat(36), tabB = 'b'.repeat(36);

test('Cơ duyên của ngày: rút lúc vào game, đọc lại đúng, thắng thì đóng nơi đó', {skip:!PGlite && 'pglite chưa cài'}, async t => {
  const {pg, store} = await openStore();
  t.after(() => pg.close());
  const hash = 'c'.repeat(64), now = Date.now(), account = await store.openSession('rut_co_duyen', {salt:'s', passwordHash:'h'}, hash, now + 60_000);
  const {player} = restorePlayer({tier:'luyen-khi-6', spiritRoots:{awakened:true, rootIds:['kim'], primaryId:'kim'},
    cultivation:{progress:0, initiation:{learned:true, practiced:true, element:'kim'}}, journeys:{'tong-mon':{sealed:true}}});
  assert.equal((await store.save(hash, 0, snapshotPlayer(player, {map:'tong-mon', x:2400, y:1500}), undefined, {trusted:true})).status, 200);
  const {view, revision} = await store.play(hash, tabA, 'claim'), read = async () => (await store.publicAccount(account)).progress.journeys['co-duyen'];
  assert.equal(view.encounters.places.length, 3);
  assert.equal(revision, 1);
  assert.deepEqual(await read(), view.encounters);
  const [place] = view.encounters.places, scene = sceneAt(player, place);
  const won = await store.tower(account.id, {type:'story-win', scene, runId:'mot', startedAt:now}, now);
  assert.ok(won.loot);
  assert.deepEqual((await read()).done, [place]);
  assert.equal((await store.tower(account.id, {type:'story', scene}, now)).closed, true);
});

test('Phiên vận công lưu thành object jsonb và không phình ra sau nhiều lần gọi', {skip:!PGlite && 'pglite chưa cài'}, async t => {
  const {pg, store} = await openStore();
  t.after(() => pg.close());
  const hash = 'f'.repeat(64);
  await store.openSession('khach_moi', {salt:'s', passwordHash:'h'}, hash, Date.now() + 60_000);

  assert.equal((await store.play(hash, tabA, 'claim')).status, 200);
  for (const action of ['sync', 'sync', 'pulse', 'sync', 'pulse']) {
    assert.equal((await store.play(hash, tabA, action)).status, 200, action);
  }
  const {rows:[row]} = await pg.query(
    `select jsonb_typeof(state) as kind, length(state::text) as chars, state->>'tab' as tab from game.play_sessions`);
  assert.deepEqual({kind:row.kind, tab:row.tab}, {kind:'object', tab:tabA});
  assert.ok(row.chars < 400, `state phình ra ${row.chars} ký tự`);

  // Tab khác phải bị chặn, rồi chiếm quyền được.
  assert.equal((await store.play(hash, tabB, 'sync')).status, 423);
  assert.equal((await store.play(hash, tabB, 'claim')).status, 423);
  assert.equal((await store.play(hash, tabB, 'takeover')).status, 200);
  assert.equal((await store.play(hash, tabA, 'sync')).status, 423);
});

test('Dòng phiên vận công cũ bị lưu sai (chuỗi, hoặc chuỗi khổng lồ) không làm hỏng máy chủ', {skip:!PGlite && 'pglite chưa cài'}, async t => {
  const {pg, store} = await openStore();
  t.after(() => pg.close());
  const hash = 'e'.repeat(64);
  await store.openSession('du_lieu_cu', {salt:'s', passwordHash:'h'}, hash, Date.now() + 60_000);
  const {rows:[{id}]} = await pg.query(`select id from game.accounts where username = 'du_lieu_cu'`);

  // Hình dạng dòng bị hỏng ngoài thực tế: chuỗi chứa object có khóa "0","1","2"... rất dài.
  const swollen = JSON.stringify(Object.fromEntries([...'{"hash":"x"}'.repeat(6000)].map((c, i) => [i, c])));
  await pg.query('insert into game.play_sessions values ($1, to_jsonb($2::text))', [id, swollen]);
  assert.equal((await store.play(hash, tabA, 'claim')).status, 200);
  const {rows:[fixed]} = await pg.query(`select jsonb_typeof(state) as kind, state->>'tab' as tab from game.play_sessions`);
  assert.deepEqual(fixed, {kind:'object', tab:tabA});

  // Chuỗi JSON hợp lệ của phiên đang hoạt động (kiểu lưu sai nhẹ) vẫn được hiểu đúng.
  await pg.query('update game.play_sessions set state = to_jsonb($1::text)',
    [JSON.stringify({hash, tab:tabB, seen:Date.now()})]);
  assert.equal((await store.play(hash, tabA, 'sync')).status, 423);
  assert.equal((await store.play(hash, tabB, 'sync')).status, 200);
});
