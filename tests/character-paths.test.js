import test from 'node:test';
import assert from 'node:assert/strict';
import {createPlayer} from '../src/characters/player.js';
import {foundationTier} from '../src/characters/cultivation-tiers.js';
import {restoreCrane} from '../src/characters/crane.js';
import {characterPaths} from '../src/ui/character-sheet.js';

test('Hồ sơ mới chưa có lựa chọn', () => {
  assert.deepEqual(characterPaths(createPlayer()), {
    dao:'Chưa chọn', roots:'Chưa thức tỉnh', companion:'Chưa có', alchemy:'Đan Đồng'
  });
});

test('Hồ sơ hiển thị chuyên môn, kiếm đạo, căn chính và ưu tiên thú xuất chiến', () => {
  const p = createPlayer(foundationTier, {savedSpiritRoots:{
    awakened:true, rootIds:['kim','thuy'], primaryId:'thuy'
  }});
  p.skillBook.sword.setDao('anh');
  Object.assign(p.cultivation.initiation.alchemy.master, {grade:3, school:'sage'});
  const bird = restoreCrane({name:'Bạch Hạc'});
  const other = restoreCrane({id:'11111111-1111-1111-1111-111111111111', name:'Thanh Vân', deployed:true});
  p.journeys = {hac:{activeId:bird.id, slots:[bird,other]}};
  const paths = characterPaths(p);
  assert.match(paths.dao,/Kiếm Ảnh/);
  assert.match(paths.alchemy,/Tam phẩm Đan Sư · Đan Đạo Sư/);
  assert.equal(paths.roots,'Kim · Thủy (chính)');
  assert.match(paths.companion,/Thanh Vân .*Xuất chiến/);
  other.deployed = false;
  assert.match(characterPaths(p).companion,/Bạch Hạc .*Nghỉ/);
});
