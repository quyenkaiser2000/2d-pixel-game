import assert from 'node:assert/strict';
import {mkdtemp, readdir, readFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {openAccountStore, readSkills} from '../scripts/account-store.mjs';
import {openPostgresAccountStore} from '../scripts/pg-account-store.mjs';
import {creditSwordHit} from '../scripts/sword-ledger.mjs';
import {spiritStone, trainingLocations} from '../src/maps/tong-mon/layout.js';
import {trainingDay} from '../src/skills/sword-archive.js';

let PGlite;
try { ({PGlite} = await import('@electric-sql/pglite')); } catch {}

const slots = ['kiem-khi',null,null,null,null,null,null,null];
const active = {learned:['kiem-khi'], slots};
const sword = {
  mastery:{'kiem-khi':12}, training:{day:trainingDay(), points:12},
  learned:['dan-khi-quy-kiem'], passives:['dan-khi-quy-kiem',null,null],
  preset:0, presets:[null,{slots, passives:[null,null,null]},null]
};

async function roundTrip(store) {
  const hash = 'a'.repeat(64), tab = 'b'.repeat(36);
  const account = await store.openSession('kiem_pho', {salt:'s',passwordHash:'h'}, hash, Date.now() + 60_000);
  const read = async () => (await store.publicAccount(account)).progress;
  const [x,y] = trainingLocations[0];
  const progress = {tier:'truc-co-1', skills:active, location:{map:'tong-mon',x,y:y+24},
    journeys:{'tong-mon':{shownStone:true}}};
  assert.equal((await store.save(hash, 0, progress, undefined, {trusted:true})).status, 200);
  assert.deepEqual((await read()).skills, active);

  const skills = {...active, sword};
  assert.equal((await store.save(hash, 1, {...progress, skills})).status, 200);
  const saved = await read();
  assert.deepEqual(saved.skills, skills);
  assert.equal(saved.journeys['kiem-pho'], undefined);

  // Biên nhận online chỉ dùng để xác thực, không phải trường cần lưu trong Kiếm Phổ.
  const {proof, points} = creditSwordHit({accountId:account.id, sword:saved.skills.sword}, 'kiem-khi', {}, {targetKey:'wolf'});
  assert.ok(proof && points > 0);
  const earned = {...active, sword:{...sword, mastery:{'kiem-khi':12 + points}, confirmed:{'kiem-khi':points}}};
  const request = {...saved, skills:{...earned, proofs:{'kiem-khi':proof}}};
  assert.equal((await store.save(hash, 2, request)).status, 200);
  assert.deepEqual((await read()).skills, earned);

  // Chỉ ID từ phiên đăng nhập được dùng khi xác thực điểm. Điểm tập hợp lệ vẫn được giữ.
  const otherHash = 'c'.repeat(64);
  const other = await store.openSession('kiem_khac', {salt:'s',passwordHash:'h'}, otherHash, Date.now() + 60_000);
  assert.equal((await store.save(otherHash, 0, {...request, accountId:account.id})).status, 200);
  assert.deepEqual((await store.publicAccount(other)).progress.skills, skills);

  // Thao tác máy chủ ghi lại toàn bộ nhân vật. Bản lưu cũ không được xóa Kiếm Phổ.
  assert.equal((await store.play(hash, tab, 'claim')).status, 200);
  const awakened = await store.play(hash, tab, 'awaken-root', undefined, {
    element:'kim', live:{map:'tong-mon',x:spiritStone.x,y:spiritStone.y}
  });
  assert.equal(awakened.view.changed, true);
  assert.deepEqual((await read()).skills, earned);
  assert.equal((await store.save(hash, 3, progress, tab)).status, 409);
  assert.equal((await store.save(hash, awakened.revision, progress, tab)).status, 200);
  const after = await read();
  assert.deepEqual(after.skills, earned);
  assert.deepEqual(after.spiritRoots.rootIds, ['kim']);
}

test('SQLite giữ Kiếm Phổ khi cập nhật tu luyện và lưu từ trình duyệt cũ', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'sword-store-'));
  const store = await openAccountStore(join(dir, 'game.sqlite'));
  t.after(async () => { store.close(); await rm(dir, {recursive:true, force:true}); });
  await roundTrip(store);
});

test('Postgres lưu Kiếm Phổ giống SQLite', {skip:!PGlite && 'pglite chưa cài'}, async t => {
  const pg = new PGlite();
  t.after(() => pg.close());
  await pg.exec('create role anon; create role authenticated;');
  const migrations = new URL('../supabase/migrations/', import.meta.url);
  for (const file of (await readdir(migrations)).filter(name => name.endsWith('.sql')).sort()) {
    await pg.exec(await readFile(new URL(file, migrations), 'utf8'));
  }
  const query = db => async (sql, params) => (await db.query(sql, params)).rows;
  await roundTrip(openPostgresAccountStore({
    query:query(pg), transaction:fn => pg.transaction(tx => fn(query(tx)))
  }));
});

test('Kiếm Phổ hỏng không ngăn tải các chiêu chủ động đã học', () => {
  for (const objective of ['{', '[]', 'null', '5']) {
    assert.deepEqual(readSkills([{skill:'kiem-khi',slot:1}], [{map:'kiem-pho', objective}]), active);
  }
});
