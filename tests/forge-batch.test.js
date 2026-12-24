import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createAccountApi } from '../scripts/accounts.mjs';
import {seedLegacyAccounts} from './helpers/seed.js';
import { createPlayer } from '../src/characters/player.js';
import { forgeRecipes, getEquipmentItem } from '../src/characters/equipment.js';
import { addCraftMaterials, craftEquipmentBatch, forgeBoosters, previewForge } from '../src/characters/equipment-crafting.js';

const blueprint = forgeRecipes.find(recipe => recipe.id === 'hoang-tung-moc-weapon');   // cần 2 Nanh Tuyết Lang
const succeed = () => 0;
const fail = () => .999;

function playerWith(materials) {
  const player = createPlayer();
  addCraftMaterials(player.equipment, materials);
  return player;
}

test('Số lần tối đa theo nguyên liệu, vật phẩm trợ rèn và ô trống trong túi', () => {
  const player = playerWith({fang:9});
  assert.equal(previewForge(player, blueprint).maxBatch, 4);
  assert.equal(previewForge(playerWith({fang:1}), blueprint).maxBatch, 0);
  assert.equal(previewForge(playerWith({fang:400}), blueprint).maxBatch, 50);   // túi 50 ô còn trống hết
  const booster = forgeBoosters.find(entry => entry.gradeId === blueprint.nativeGradeId);
  addCraftMaterials(player.equipment, {[booster.id]:2});
  assert.equal(previewForge(player, blueprint, {useBooster:true}).maxBatch, 2);
  player.equipment.inventory = Array.from({length:47}, (_, index) => `x#${index}`);
  addCraftMaterials(player.equipment, {fang:100});
  assert.equal(previewForge(player, blueprint).maxBatch, 3);
});

test('Chế nhiều lần ra nhiều bản cùng phẩm, mỗi bản một mã riêng', () => {
  const player = playerWith({fang:20});
  const result = craftEquipmentBatch(player, blueprint.id, {count:8, roll:succeed, qualityRoll:() => 0});
  assert.equal(result.status, 'batch');
  assert.equal(result.attempts, 8);
  assert.equal(result.succeeded, 8);
  assert.equal(result.stopped, 'done');
  assert.deepEqual(result.consumed, {fang:16});
  assert.equal(player.equipment.materials.fang, 4);
  assert.equal(new Set(result.items.map(item => item.id)).size, 8);
  assert.ok(result.items.every(item => item.gradeId === 'ha' && player.equipment.inventory.includes(item.id)));
});

test('Mã bản từ #10 trở đi vẫn là món hợp lệ', () => {
  const player = playerWith({fang:60});
  const result = craftEquipmentBatch(player, blueprint.id, {count:30, roll:succeed, qualityRoll:() => 0});
  assert.equal(result.succeeded, 30);
  assert.ok(result.items.every(item => item?.gradeId === 'ha'));
  assert.equal(getEquipmentItem(`${blueprint.outcomes[0].id}#30`)?.baseId, blueprint.outcomes[0].id);
  assert.equal(getEquipmentItem(`${blueprint.outcomes[0].id}#1`), undefined);
  assert.equal(getEquipmentItem(`${blueprint.outcomes[0].id}#x`), undefined);
});

test('Chế nhiều lần dừng khi túi đầy', () => {
  const player = playerWith({fang:40});
  player.equipment.inventory = Array.from({length:47}, (_, index) => `x#${index}`);
  const result = craftEquipmentBatch(player, blueprint.id, {count:10, roll:succeed, qualityRoll:() => 0});
  assert.equal(result.attempts, 3);
  assert.equal(result.stopped, 'bag');
  assert.equal(player.equipment.inventory.length, 50);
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
  const seeded = await seedLegacyAccounts(folder, [{username:'che_nhieu', progress:{equipment:{materials:{fang:12}}}}]);
  const api = await createAccountApi(join(folder, 'game.sqlite'), seeded.file, {databaseUrl:null});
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
  const cookie = seeded.cookies.che_nhieu;
  const call = (path, method, body) => fetch(`http://127.0.0.1:${port}/api/${path}`, {
    method, headers:{'Content-Type':'application/json', ...(cookie && {Cookie:cookie})}, body:body && JSON.stringify(body)
  });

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

test('Tuyết Vĩ Mao chỉ tăng tỷ lệ khi chọn, Băng Tàm Ti chỉ tiêu hao khi hỏng', () => {
  const player = playerWith({fang:6,'tuyet-vi-mao':2,'bang-tam-ti':1});
  const options = {useFur:true,useSilk:true};
  const view = previewForge(player,blueprint,options);
  assert.equal(view.chance,95);
  assert.equal(view.maxBatch,2);
  assert.deepEqual(view.protectedCosts,{fang:2});
  assert.deepEqual(view.failureCosts,{'bang-tam-ti':1});
  assert.equal(previewForge(player,blueprint).chance,90);
  const crafted = craftEquipmentBatch(player,blueprint.id,{...options,roll:()=>.94});
  assert.equal(crafted.succeeded,1);
  assert.deepEqual(crafted.consumed,{fang:2,'tuyet-vi-mao':1});
  const failed = craftEquipmentBatch(player,blueprint.id,{...options,roll:fail});
  assert.deepEqual(failed.consumed,{'bang-tam-ti':1,'tuyet-vi-mao':1});
  assert.equal(player.equipment.materials.fang,4);
  assert.equal(craftEquipmentBatch(player,blueprint.id,options),null);
});

test('Chế hàng loạt dừng khi hết Băng Tàm Ti, không tự bỏ bảo vệ', () => {
  const player = playerWith({fang:6,'bang-tam-ti':1});
  const result = craftEquipmentBatch(player,blueprint.id,{useSilk:true,count:3,roll:fail});
  assert.equal(result.stopped,'booster');
  assert.equal(result.attempts,1);
  assert.equal(player.equipment.materials.fang,6);
  assert.equal(player.equipment.materials['bang-tam-ti'],0);
});

test('Máy chủ trừ Tinh trong kho Đan Phòng khi rèn Hỗn Nguyên và gửi lại số còn', async t => {
  const folder = await mkdtemp(join(tmpdir(), 'luyen-kiem-huyen-'));
  const cores = {'tinh-kim':2, 'tinh-moc':2, 'tinh-thuy':2, 'tinh-hoa':2, 'tinh-tho':2};
  const seeded = await seedLegacyAccounts(folder, [{username:'ren_huyen', progress:{tier:'truc-co-7',
    spiritRoots:{awakened:true, rootIds:['kim'], primaryId:'kim'},
    equipment:{materials:{'loi-van-thiet':6, 'tang-kiem-thiet':6}},
    cultivation:{initiation:{learned:true, practiced:true, element:'dao-co', rootProgress:{'dao-co':1}, alchemy:{materials:cores}}}}}]);
  const api = await createAccountApi(join(folder, 'game.sqlite'), seeded.file, {databaseUrl:null});
  const server = createServer((req, res) => api(req, res, req.url));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    api.close();
    await rm(folder, {recursive:true, force:true});
  });
  const forge = async (revision, roll) => {
    const mock = t.mock.method(Math, 'random', () => roll);
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/forge`, {method:'POST',
      headers:{'Content-Type':'application/json', Cookie:seeded.cookies.ren_huyen},
      body:JSON.stringify({revision, recipeId:'huyen-hon-nguyen-weapon', mode:'forge'})});
    mock.mock.restore();
    assert.equal(response.status, 200);
    return response.json();
  };
  const first = await forge(1, 0);
  assert.equal(first.result.item.setId, 'hon-nguyen');
  for (const id of Object.keys(cores)) assert.equal(first.medicine[id], 1, id);
  const second = await forge(first.revision, .999);
  assert.equal(second.result.status, 'failure');
  for (const id of Object.keys(cores)) assert.equal(second.medicine[id], 1, id);
  assert.equal(second.equipment.materials['loi-van-thiet'], 1);
});
