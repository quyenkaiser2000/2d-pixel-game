import assert from 'node:assert/strict';
import {mkdtemp, rm} from 'node:fs/promises';
import {createServer} from 'node:http';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {createAccountApi} from '../scripts/accounts.mjs';
import {guardProgress} from '../scripts/progress-guard.mjs';
import {previewDecompose} from '../src/characters/equipment-crafting.js';
import {restorePlayer, snapshotPlayer} from '../src/characters/player-save.js';
import {seedLegacyAccounts} from './helpers/seed.js';
import {chapterOneView} from '../src/quests/chapter-one.js';
import {initiationLessonIds} from '../src/quests/initiation-lessons.js';

const sword = 'hoang-tung-moc-trung-weapon';
const owned = extra => ({equipment:{inventory:[sword], materials:{'linh-thiet':20, frost:2}, enhancements:{}, equipped:{}}, currency:{linhThach:500}, ...extra});
const saved = progress => snapshotPlayer(restorePlayer(progress).player);

test('Trình duyệt không tự thêm Linh thạch, nguyên liệu, trang bị hay cấp cường hóa', () => {
  const before = saved(owned());
  const {progress, notes} = guardProgress(before, {
    ...before,
    currency:{linhThach:1e12},
    equipment:{...before.equipment, inventory:[sword, 'hoang-tung-moc-cuc-weapon', 'khong-co-that'],
      materials:{...before.equipment.materials, fang:999, 'linh-thiet':999}, enhancements:{[sword]:9000}},
    skills:{learned:['kiem-khi','kim-phong-tram'], slots:[]}
  });
  const player = restorePlayer(progress).player;
  assert.equal(player.currency.linhThach, 500);
  assert.deepEqual(player.equipment.inventory, [sword]);
  assert.equal(player.equipment.materials.fang ?? 0, 0);
  assert.equal(player.equipment.materials['linh-thiet'], 20);
  assert.equal(player.equipment.enhancements[sword] ?? 0, 0);
  assert.ok(notes.length >= 3, notes.join('|'));
});

test('Tiêu tiền, cường hóa có trả phí, mua ô túi và phân giải đồ đều được giữ lại', () => {
  const before = saved(owned());
  // Cường hóa 0→2 tốn 10+16=26... tính theo công thức: bậc 0 là 10 Linh thạch và 1 Linh Thiết, bậc 1 là 16 và 2.
  const enhanced = guardProgress(before, {...before, currency:{linhThach:474},
    equipment:{...before.equipment, materials:{...before.equipment.materials, 'linh-thiet':17}, enhancements:{[sword]:2}}});
  assert.deepEqual(enhanced.notes, []);
  assert.equal(restorePlayer(enhanced.progress).player.equipment.enhancements[sword], 2);

  const cheap = guardProgress(before, {...before, currency:{linhThach:495},
    equipment:{...before.equipment, enhancements:{[sword]:5}}});
  assert.ok((restorePlayer(cheap.progress).player.equipment.enhancements[sword] ?? 0) < 5);

  const bag = guardProgress(before, {...before, currency:{linhThach:450},
    equipment:{...before.equipment, materials:{...before.equipment.materials, 'bag-extra':5}}});
  assert.equal(restorePlayer(bag.progress).player.equipment.bagExtra, 5);
  const freeBag = guardProgress(before, {...before, equipment:{...before.equipment,
    materials:{...before.equipment.materials, 'bag-extra':150}}});
  assert.equal(restorePlayer(freeBag.progress).player.equipment.bagExtra, 0);

  const refunds = previewDecompose(restorePlayer(before).player, sword).refunds;
  const [material, amount] = Object.entries(refunds)[0];
  const decomposed = guardProgress(before, {...before, equipment:{inventory:[], equipped:{}, enhancements:{},
    materials:{...before.equipment.materials, [material]:(before.equipment.materials[material] ?? 0) + amount}}});
  assert.deepEqual(decomposed.notes, []);
  assert.equal(restorePlayer(decomposed.progress).player.equipment.materials[material], (before.equipment.materials[material] ?? 0) + amount);
});

test('Đồ và nguyên liệu nhập môn chỉ phát một lần, đúng bước nhận', () => {
  const greedy = {currency:{linhThach:5000}, equipment:{inventory:[sword, 'hoang-ha-weapon'], materials:{hide:500, 'tung-moc-chi-tuy':50, fang:50}}};
  const fresh = restorePlayer(guardProgress(undefined, greedy).progress).player;
  assert.equal(fresh.currency.linhThach, 0);
  assert.deepEqual(fresh.equipment.inventory, []);
  assert.equal(fresh.equipment.materials.hide ?? 0, 0);

  const flags = initiationLessonIds.slice(0, initiationLessonIds.indexOf('lesson-smith-supplies'));
  const atSmith = saved({tier:'pham-nhan', spiritRoots:{awakened:true, rootIds:['kim']},
    cultivation:{initiation:{learned:true, element:'kim'}}, journeys:{'chuong-1':{flags, work:[]}},
    equipment:{inventory:['hoang-ha-weapon'], equipped:{weapon:'hoang-ha-weapon'}}});
  assert.equal(chapterOneView(restorePlayer(atSmith).player).step, 'lesson-smith-supplies');
  const given = guardProgress(atSmith, {...atSmith, equipment:{...atSmith.equipment, materials:{hide:500, 'tung-moc-chi-tuy':50}},
    journeys:{'chuong-1':{flags:[...flags, 'lesson-smith-supplies'], work:[]}}});
  const supplied = restorePlayer(given.progress).player;
  assert.equal(supplied.equipment.materials.hide, 8);
  assert.equal(supplied.equipment.materials['tung-moc-chi-tuy'], 2);
  assert.ok(supplied.journeys['chuong-1'].flags.includes('lesson-smith-supplies'));
  // Đã qua bước nhận: tiêu hết rồi khai lại số cũ thì không được nạp lại.
  const used = snapshotPlayer(supplied); used.equipment.materials = {hide:0, 'tung-moc-chi-tuy':0};
  const refill = guardProgress(used, {...used, equipment:{...used.equipment, materials:{hide:8, 'tung-moc-chi-tuy':2}}});
  assert.equal(restorePlayer(refill.progress).player.equipment.materials.hide ?? 0, 0);
});

test('Nhiệm vụ chương 1 chỉ tiến theo đúng thứ tự, không tự khai việc đã xong', () => {
  const start = saved({tier:'pham-nhan', spiritRoots:{awakened:true, rootIds:['kim']}, cultivation:{initiation:{learned:true, element:'kim'}}});
  const skipped = guardProgress(start, {...start, journeys:{'chuong-1':{flags:[...initiationLessonIds, 'wolf', 'lesson-craft'], work:['gate-errand/1']}}});
  const chapter = restorePlayer(skipped.progress).player.journeys['chuong-1'];
  assert.ok(!chapter.flags.includes('lesson-wear-forged'));
  assert.ok(!chapter.flags.includes('wolf'));
  assert.deepEqual(chapter.work, []);
  assert.ok(skipped.notes.some(note => note.startsWith('nhiem-vu:')));

  const active = saved({tier:'luyen-khi-1', spiritRoots:{awakened:true, rootIds:['kim']}, cultivation:{initiation:{learned:true, element:'kim'}},
    currency:{linhThach:10}});
  const claimed = guardProgress(active, {...active, currency:{linhThach:999}, journeys:{'chuong-1':{flags:[], work:['gate-errand/1']}}});
  assert.equal(restorePlayer(claimed.progress).player.currency.linhThach, 10);       // chưa nhận việc ở lần lưu trước
  const accepted = guardProgress(active, {...active, journeys:{'chuong-1':{flags:[], work:['accepted/gate-errand/1']}}}).progress;
  const done = guardProgress(accepted, {...accepted, currency:{linhThach:999}, journeys:{'chuong-1':{flags:[], work:['gate-errand/1']}}});
  assert.equal(restorePlayer(done.progress).player.currency.linhThach, 17);
});

test('Gửi bản lưu không kèm tab vẫn không đổi được cảnh giới, linh căn hay tài sản', async t => {
  const folder = await mkdtemp(join(tmpdir(), 'luyen-kiem-guard-'));
  const start = owned({tier:'pham-nhan', spiritRoots:{awakened:true, rootIds:['kim']}});
  const seeded = await seedLegacyAccounts(folder, [{username:'thu_nghiem', progress:start, revision:1}]);
  const api = await createAccountApi(join(folder, 'game.sqlite'), seeded.file, {databaseUrl:null});
  const server = createServer((req, res) => api(req, res, req.url));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => { await new Promise(resolve => server.close(resolve)); api.close(); await rm(folder, {recursive:true, force:true}); });
  const base = `http://127.0.0.1:${server.address().port}/api/`;
  const headers = {Cookie:seeded.cookies.thu_nghiem, 'Content-Type':'application/json'};
  const hack = {...saved(start), tier:'luyen-khi-9', spiritRoots:{awakened:true, rootIds:['kim','moc','thuy','hoa','tho']},
    currency:{linhThach:1e9}, cultivation:{progress:1, breakthroughCount:9, breakthroughPills:99}};
  const response = await fetch(base + 'progress', {method:'PUT', headers, body:JSON.stringify({revision:1, progress:hack})});
  assert.equal(response.status, 200);
  const {account} = await (await fetch(base + 'account', {headers})).json();
  assert.equal(account.progress.tier, 'pham-nhan');
  assert.deepEqual(account.progress.spiritRoots.rootIds, ['kim']);
  assert.equal(account.progress.currency.linhThach, 500);
  assert.equal(account.progress.cultivation.breakthroughPills, 0);
});

test('Giới hạn đăng nhập tính theo IP thật phía sau proxy', async t => {
  const folder = await mkdtemp(join(tmpdir(), 'luyen-kiem-rate-'));
  const api = await createAccountApi(join(folder, 'game.sqlite'), undefined, {databaseUrl:null});
  const server = createServer((req, res) => api(req, res, req.url));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => { await new Promise(resolve => server.close(resolve)); api.close(); await rm(folder, {recursive:true, force:true}); });
  const login = ip => fetch(`http://127.0.0.1:${server.address().port}/api/login`, {
    method:'POST', headers:{'Content-Type':'application/json', 'X-Forwarded-For':`9.9.9.9, ${ip}`},
    body:JSON.stringify({username:'khong_co', password:'sai-mat-khau-1'})
  }).then(response => response.status);
  let last;
  for (let attempt = 0; attempt < 21; attempt++) last = await login('1.1.1.1');
  assert.equal(last, 429);
  assert.equal(await login('2.2.2.2'), 401);
});

test('Vị trí lưu lấy từ máy chủ, trình duyệt không tự khai được', async t => {
  const folder = await mkdtemp(join(tmpdir(), 'luyen-kiem-location-'));
  const start = owned({location:{map:'tong-mon', x:1700, y:1095}});
  const seeded = await seedLegacyAccounts(folder, [{username:'vi_tri', progress:start, revision:1}]);
  const api = await createAccountApi(join(folder, 'game.sqlite'), seeded.file, {databaseUrl:null});
  const server = createServer((req, res) => api(req, res, req.url));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => { await new Promise(resolve => server.close(resolve)); api.close(); await rm(folder, {recursive:true, force:true}); });
  const base = `http://127.0.0.1:${server.address().port}/api/`;
  const headers = {Cookie:seeded.cookies.vi_tri, 'Content-Type':'application/json'};
  const put = (revision, location) => fetch(base + 'progress', {method:'PUT', headers,
    body:JSON.stringify({revision, progress:{...saved(start), location}})});
  const where = async () => (await (await fetch(base + 'account', {headers})).json()).account.progress.location;
  assert.equal((await put(1, {map:'tieu-vu', x:640, y:450})).status, 200);
  assert.deepEqual(await where(), {map:'tong-mon', x:1700, y:1095});        // không có kết nối trực tiếp: giữ vị trí cũ
  api.livePosition = () => ({map:'rung-tuyet', x:300, y:420});
  assert.equal((await put(2, {map:'tieu-vu', x:640, y:450})).status, 200);
  assert.deepEqual(await where(), {map:'rung-tuyet', x:300, y:420});
});
