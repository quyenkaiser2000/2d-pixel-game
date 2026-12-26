import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {recipesFor,stock} from '../src/ui/material-catalog.js';
import {describeItem} from '../src/ui/item-detail.js';
import {materialIconUrl} from '../src/ui/loot-icons.js';
import {pillRecipes} from '../src/characters/alchemy.js';
import {forgeRecipes} from '../src/characters/equipment.js';
import {sourcePicture} from '../src/ui/material-guide.js';

test('Tách Hàn Tinh Dược khỏi nguyên liệu rèn cả về kho, hình ảnh và công thức',()=>{
  const player={cultivation:{initiation:{alchemy:{materials:{frost:2}}}},equipment:{materials:{frost:7}}};
  assert.equal(stock(player,'alchemy:frost'),2);
  assert.equal(stock(player,'frost'),7);
  assert.notEqual(materialIconUrl('frost'),materialIconUrl('alchemy:frost'));
  const plan=recipesFor(player).find(r=>r.id==='truc-co');
  assert.equal(plan.costs['alchemy:frost'],3);
  assert.equal(plan.costs['alchemy:tru-dam'],2);
  assert.ok(!('frost' in plan.costs));
});

test('Có đủ công thức và ảnh nguyên liệu trong sổ',()=>{
  const rows=recipesFor();
  for(const item of [...forgeRecipes,...pillRecipes]) assert.ok(rows.some(row=>row.id===item.id),item.id);
  for(const key of new Set(rows.flatMap(row=>Object.keys(row.costs)))){
    assert.ok(existsSync(new URL(materialIconUrl(key))),key);
    if(key!=='frost') assert.notEqual(materialIconUrl(key),materialIconUrl('frost'),key);
  }
});

test('Nguồn có đích dẫn đường riêng cho săn ngoài bản đồ và bí cảnh',()=>{
  assert.deepEqual(describeItem('dung-hoa-tam').routes.map(r=>r.key),['dung-nham-hoa-tich','xich-diem','hoa-quy-ngan-nam']);
  assert.equal(describeItem('alchemy:tru-dam').routes[0].key,'han-son-tru');
});

test('Thức ăn linh thú gom ở Bãi Lau, Thú Linh Thạch chỉ dẫn tới năm bí cảnh',()=>{
  assert.deepEqual(describeItem('thuc-an-linh-thu').routes.filter(r=>r.site).map(r=>r.site),
    ['hac-bai-lau']);
  assert.deepEqual(describeItem('thu-linh-thach').routes.map(r=>r.key).sort(),['ice-boss','kiem-trung','thien-loi','van-moc','xich-diem']);
  assert.match(describeItem('trung-loc').routes[0].label,/· 5%/);
  assert.match(describeItem('trung-ho').sources[0],/2,5%/);
});

test('Mậu Thổ Tinh ghi đúng một tỷ lệ của boss Sa Mạc và có ảnh nguồn',t=>{
  const route=describeItem('alchemy:tinh-tho').routes.find(({key})=>key==='hau-tho-thach-quan');
  assert.match(route.label,/ 50% /);
  assert.doesNotMatch(route.label,/50\/65/);
  globalThis.Image=class{};
  t.after(()=>delete globalThis.Image);
  assert.ok(existsSync(new URL(sourcePicture(null,'hau-tho-thach-quan').src)));
});
