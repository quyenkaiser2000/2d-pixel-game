import assert from 'node:assert/strict';
import {mkdtemp, readdir, readFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {openAccountStore} from '../scripts/account-store.mjs';
import {openPostgresAccountStore} from '../scripts/pg-account-store.mjs';

let PGlite;
try { ({PGlite} = await import('@electric-sql/pglite')); } catch {}

const snow = {map:'rung-tuyet', x:640.5, y:480.25};
const respawn = {map:'tong-mon', x:1700, y:1095};

async function scenario(store, hash) {
  await store.openSession('nguoi_thu', {salt:'s', passwordHash:'h'}, hash, Date.now() + 60_000);
  assert.equal((await store.createCharacter(hash, {name:'Nguoi Thu', appearance:'male', skin:'default'})).status, 201);
  const account = await store.authenticated(hash);
  const before = await store.publicAccount(account);
  const progress = {tier:'pham-nhan', cultivation:{progress:0, breakthroughCount:0, breakthroughPills:0},
    currency:{linhThach:0}, equipment:{inventory:[], materials:{}, equipped:{}, enhancements:{}},
    skills:{learned:[], slots:Array(8).fill(null)}, spiritRoots:{awakened:false, rootIds:[]}, journeys:{}, location:snow};
  assert.equal((await store.save(hash, before.revision, progress)).status, 200);
  assert.deepEqual((await store.publicAccount(account)).progress.location, snow);
  await store.saveLocation(account.id, respawn);
  const after = await store.publicAccount(account);
  assert.deepEqual(after.progress.location, respawn);
  assert.equal(after.revision, before.revision + 1, 'ghi vị trí không đổi số phiên bản bản lưu');
  await store.saveLocation(99999, respawn);   // tài khoản không có nhân vật: bỏ qua, không lỗi
}

test('SQLite: máy chủ ghi vị trí hồi sinh vào nhân vật đã lưu', async t => {
  const folder = await mkdtemp(join(tmpdir(), 'luyen-kiem-'));
  let store;
  t.after(async () => {
    await store?.close();
    await rm(folder, {recursive:true, force:true});
  });
  store = await openAccountStore(join(folder, 'game.sqlite'), join(folder, 'accounts.json'));
  await scenario(store, 'a'.repeat(64));
});

test('Postgres: máy chủ ghi vị trí hồi sinh vào nhân vật đã lưu', {skip:!PGlite && 'pglite chưa cài'}, async t => {
  const pg = new PGlite();
  t.after(() => pg.close());
  await pg.exec('create role anon; create role authenticated;');
  const migrations = new URL('../supabase/migrations/', import.meta.url);
  for (const file of (await readdir(migrations)).filter(name => name.endsWith('.sql')).sort()) {
    await pg.exec(await readFile(new URL(file, migrations), 'utf8'));
  }
  let chain = Promise.resolve();
  const store = openPostgresAccountStore({
    query:async (text, params) => (await pg.query(text, params)).rows,
    transaction:fn => (chain = chain.then(() => pg.transaction(tx => fn(async (text, params) => (await tx.query(text, params)).rows)))),
    close:() => {}
  });
  await scenario(store, 'b'.repeat(64));
});
