import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createAccountApi } from '../scripts/accounts.mjs';
import { createPlayer } from '../src/characters/player.js';
import { forgeRecipes } from '../src/characters/equipment.js';
import { addCraftMaterials, craftEquipmentBatch, forgeBoosters, previewForge } from '../src/characters/equipment-crafting.js';

const blueprint = forgeRecipes.find(recipe => recipe.id === 'hoang-tung-moc-weapon');   // cần 2 Nanh Tuyết Lang
const succeed = () => 0;
const fail = () => .999;

function playerWith(materials) {
  const player = createPlayer();
  addCraftMaterials(player.equipment, materials);
  return player;
}

test('Đã có hết phẩm thường: tỷ lệ hiển thị là tỷ lệ ra món mới, không phải tỷ lệ lò', () => {
  const player = playerWith({fang:10});
  player.equipment.inventory.push(...blueprint.outcomes.slice(0, 2).map(item => item.id));
  const odds = previewForge(player, blueprint);
  assert.equal(odds.chance, 90);
  assert.equal(odds.missingChance, 95);
  assert.equal(odds.effectiveChance, 4.5);
  assert.equal(previewForge(playerWith({fang:10}), blueprint).effectiveChance, 90);
});

test('Số lần tối đa theo nguyên liệu và theo vật phẩm trợ rèn', () => {
  const player = playerWith({fang:9});
  assert.equal(previewForge(player, blueprint).maxBatch, 4);
  assert.equal(previewForge(playerWith({fang:1}), blueprint).maxBatch, 0);
  assert.equal(previewForge(playerWith({fang:400}), blueprint).maxBatch, 99);
  const booster = forgeBoosters.find(entry => entry.gradeId === blueprint.nativeGradeId);
  addCraftMaterials(player.equipment, {[booster.id]:2});
  assert.equal(previewForge(player, blueprint, {useBooster:true}).maxBatch, 2);
});

test('Chế nhiều lần dừng khi đã đủ cả ba phẩm', () => {
  const player = playerWith({fang:20});
  const qualities = [0, 0, .99];                // Hạ, Trung rồi Thượng (chỉ ra khi số ngẫu nhiên rơi vào 5% cuối)
  const result = craftEquipmentBatch(player, blueprint.id, {count:8, roll:succeed, qualityRoll:() => qualities.shift() ?? 0});
  assert.equal(result.status, 'batch');
  assert.equal(result.attempts, 3);
  assert.equal(result.succeeded, 3);
  assert.equal(result.stopped, 'owned');
  assert.deepEqual(result.consumed, {fang:6});
  assert.equal(player.equipment.materials.fang, 14);
  assert.equal(new Set(result.items.map(item => item.id)).size, 3);
  assert.ok(result.items.every(item => player.equipment.inventory.includes(item.id)));
  assert.equal(craftEquipmentBatch(player, blueprint.id, {count:3, roll:succeed}), null);
});

test('Chế nhiều lần cộng dồn nguyên liệu hỏng và dừng đúng số lần yêu cầu', () => {
  const player = playerWith({fang:10});
  const result = craftEquipmentBatch(player, blueprint.id, {count:4, roll:fail});
  assert.equal(result.attempts, 4);
  assert.equal(result.failed, 4);
  assert.equal(result.stopped, 'done');
  assert.deepEqual(result.consumed, {fang:4});          // mỗi lần hỏng mất một nửa (1 Nanh)
  assert.equal(player.equipment.materials.fang, 6);
});

test('Chế nhiều lần dừng khi hết nguyên liệu', () => {
  const player = playerWith({fang:4});
  const result = craftEquipmentBatch(player, blueprint.id, {count:10, roll:succeed, qualityRoll:() => 0});
  assert.equal(result.attempts, 2);
  assert.equal(result.stopped, 'materials');
});

test('Máy chủ chế nhiều lần, kiểm tra số lần và báo phẩm Thượng cho mọi người', async t => {
  const folder = await mkdtemp(join(tmpdir(), 'luyen-kiem-batch-'));
  const api = await createAccountApi(join(folder, 'game.sqlite'), undefined, {databaseUrl:null});
  const announced = [];
  api.onUpperGradeCrafted = (username, item) => announced.push([username, item]);
  const server = createServer((req, res) => api(req, res, req.url));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    api.close();
    await rm(folder, {recursive:true, force:true});
  });
  const {port} = server.address();
  let cookie;
  const call = (path, method, body) => fetch(`http://127.0.0.1:${port}/api/${path}`, {
    method, headers:{'Content-Type':'application/json', ...(cookie && {Cookie:cookie})}, body:body && JSON.stringify(body)
  });
  const registered = await call('register', 'POST', {username:'che_nhieu', password:'test-password-123'});
  cookie = registered.headers.get('set-cookie').split(';')[0];
  assert.equal((await call('progress', 'PUT', {revision:0, progress:{equipment:{materials:{fang:12}}}})).status, 200);

  const request = {revision:1, recipeId:blueprint.id, mode:'forge'};
  for (const count of [0, 100, 1.5, '3']) {
    assert.equal((await call('forge', 'POST', {...request, count})).status, 400, `count ${count}`);
  }
  const rolls = [0, 0, 0, 0, 0, .99];     // 3 lần thành công; phẩm cuối là Thượng
  t.mock.method(Math, 'random', () => rolls.shift() ?? 0);
  const response = await call('forge', 'POST', {...request, count:3});
  assert.equal(response.status, 200);
  const {result, equipment, revision} = await response.json();
  assert.equal(result.status, 'batch');
  assert.equal(result.attempts, 3);
  assert.equal(result.items.length, 3);
  assert.equal(equipment.materials.fang, 6);
  assert.ok(result.items.every(item => equipment.inventory.includes(item.id)));
  assert.equal(announced.length, result.items.filter(item => item.gradeId === 'thuong').length);
  assert.equal((await call('forge', 'POST', {...request, revision:1, count:3})).status, 409);
  assert.ok(revision > 1);
});
