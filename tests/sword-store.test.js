import assert from 'node:assert/strict';
import {mkdtemp, readdir, readFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {openAccountStore, readSkills} from '../scripts/account-store.mjs';
import {openPostgresAccountStore} from '../scripts/pg-account-store.mjs';
import {guardProgress} from '../scripts/progress-guard.mjs';
import {creditSwordHit} from '../scripts/sword-ledger.mjs';
import {spiritStone, trainingLocations} from '../src/maps/tong-mon/layout.js';
import {trainingDay} from '../src/skills/sword-archive.js';

let PGlite;
try { ({PGlite} = await import('@electric-sql/pglite')); } catch {}

const slots = ['kiem-khi',null,null,null,null,null,null,null];
const active = {learned:['kiem-khi'], slots};
const sword = {
  mastery:{'kiem-khi':12}, training:{day:trainingDay(), points:12},
  learned:['dan-khi-quy-kiem'], passives:['dan-khi-quy-kiem',null,null,null],
  preset:0, presets:[null,{slots, passives:[null,null,null,null]},null]
};

// Máy chủ chưa xác nhận Trúc Cơ thì chỉ giữ ba ô tâm pháp, dù trình duyệt khai bốn.
const threeSlots = saved => {
  const copy = structuredClone(saved);
  for (const layout of [copy.sword, ...copy.sword.presets]) layout?.passives.splice(3);
  return copy;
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
  assert.deepEqual((await store.publicAccount(other)).progress.skills, threeSlots(skills));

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

  // Từ 15 điểm, thêm 15 lần trúng để chạm 60 và chọn Biến thức trong cùng một lần lưu.
  const actor = {accountId:account.id, sword:after.skills.sword};
  const edited = structuredClone(after);
  const archive = edited.skills.sword;
  for (let i=0; i<15; i++) {
    const event = creditSwordHit(actor, 'kiem-khi', {}, {targetKey:'wolf'});
    archive.mastery['kiem-khi'] += event.points;
    archive.confirmed['kiem-khi'] += event.points;
    edited.skills.proofs = {'kiem-khi':event.proof};
  }
  edited.skills.formsVersion = 1;
  archive.forms = {'kiem-khi':'focus'};
  archive.presets[1].forms = {'kiem-khi':'flow'};
  const updated = await store.save(hash, awakened.revision+1, edited, tab);
  assert.equal(updated.status, 200);
  assert.deepEqual((await read()).skills, {...active,sword:archive});

  // Đổi bộ trên trình duyệt cũ giữ lựa chọn theo số bộ, không theo vị trí lưu.
  const legacy = await read();
  delete legacy.skills.sword.forms;
  legacy.skills.sword.preset = 1;
  legacy.skills.sword.presets = [{slots,passives:archive.passives},null,null];
  legacy.skills.sword.passives = [null,null,null,null];
  const switched = await store.save(hash, updated.revision, legacy, tab);
  assert.equal(switched.status, 200);
  const changed = (await read()).skills.sword;
  assert.deepEqual(changed.forms, {'kiem-khi':'flow'});
  assert.deepEqual(changed.presets[0].forms, {'kiem-khi':'focus'});

  // Cùng nội dung ô, trình duyệt có hỗ trợ Biến thức cho phép về Gốc ở cả hai bộ.
  legacy.skills.formsVersion = 1;
  assert.equal((await store.save(hash, switched.revision, legacy, tab)).status, 200);
  assert.deepEqual((await read()).skills.sword, legacy.skills.sword);

  // Kiếm Đạo đi cùng Kiếm Phổ khi đăng nhập lại. Cờ phiên bản chỉ gửi một chiều.
  const daoHash = 'd'.repeat(64);
  const daoAccount = await store.openSession('kiem_dao', {salt:'s',passwordHash:'h'}, daoHash, Date.now() + 60_000);
  await store.save(daoHash, 0, progress, undefined, {trusted:true});
  const builds = {...active, sword:{...sword, dao:'khi',
    presets:[null, {...sword.presets[1], dao:'cuong'}, null]}};
  const claim = {...progress, skills:{...builds, daoVersion:1}};
  const chosen = await store.save(daoHash, 1, claim);
  assert.equal(chosen.status, 200);
  assert.deepEqual((await store.publicAccount(daoAccount)).progress.skills, builds);
  claim.skills.sword = {...builds.sword, dao:'anh'};
  const locked = await store.save(daoHash, chosen.revision, claim, undefined, {swordLocked:true});
  assert.deepEqual(locked.corrected.skills, builds);
  assert.deepEqual((await store.publicAccount(daoAccount)).progress.skills, builds);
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

test('Máy chủ loại Biến thức khi thiếu điểm xác nhận dù trình duyệt tự khai đủ mốc', () => {
  const saved = {skills:{...active, sword}};
  const claim = structuredClone(saved);
  claim.skills.formsVersion = 1;
  claim.skills.sword.mastery['kiem-khi'] = 60;
  claim.skills.sword.forms = {'kiem-khi':'focus'};
  claim.skills.sword.presets[1].forms = {'kiem-khi':'flow'};
  const {progress, notes} = guardProgress(saved, claim, 7);
  assert.ok(notes.includes('thong-thao:kiem-khi'));
  assert.deepEqual(progress.skills, threeSlots(saved.skills));
});
