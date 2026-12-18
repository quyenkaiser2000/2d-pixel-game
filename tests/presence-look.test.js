import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mergePresenceLook, splitPresenceLook} from '../src/net/presence-look.js';

test('Gói gọn chỉ bỏ tên, ngoại hình và cảnh giới; khách ghép lại đúng như gói đầy đủ', () => {
  const full = {id:'a', n:'Linh Vũ', appearance:{appearance:'female'}, skin:'truc-anh', r:'Luyện Khí', cp:120, mh:300,
    achievement:{id:'song-long'}, h:280, x:10.5, y:20, d:2, f:0};
  const {look, lean} = splitPresenceLook(full);
  assert.deepEqual(JSON.parse(JSON.stringify(lean)), {ls:1, id:'a', h:280, x:10.5, y:20, d:2, f:0});
  assert.equal(look.n, 'Linh Vũ');
  const looks = new Map();
  const wire = value => JSON.parse(JSON.stringify(value));
  assert.deepEqual(mergePresenceLook(looks, wire(full)), wire(full));
  assert.deepEqual(mergePresenceLook(looks, wire({...lean, h:250})), wire({...full, h:250}));
});

test('Gói đầy đủ mới thay ngoại hình cũ, kể cả khi bỏ danh hiệu', () => {
  const looks = new Map();
  mergePresenceLook(looks, {id:'a', n:'A', r:'Luyện Khí', achievement:{id:'x'}, h:1});
  mergePresenceLook(looks, {id:'a', n:'A', r:'Trúc Cơ', h:1});
  assert.deepEqual(mergePresenceLook(looks, {ls:1, id:'a', h:2}), {id:'a', n:'A', r:'Trúc Cơ', h:2});
});
