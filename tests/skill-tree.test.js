import assert from 'node:assert/strict';
import {test} from 'node:test';
import {cultivationPaths, foundationTree, skillTreeColumns, skillTreeFor, skillTreeNodes, swordTree} from '../src/skills/skill-tree.js';
import {swordDesigns} from '../src/skills/sword-designs.js';
import {getSkillCatalog} from '../src/skills/skill-catalog.js';
import {swordManualProfile, swordPassives} from '../src/skills/sword-study.js';
import {getSkillGrade} from '../src/skills/skill-grades.js';

const catalog = getSkillCatalog('kiem-tu');

test('Cây Kiếm Tu chứa đủ mọi chiêu đang có và 7 võ kỹ đã thiết kế, không trùng nút', () => {
  const nodes = skillTreeNodes('kiem-tu');
  const ids = nodes.map(node => node.id);
  assert.equal(new Set(ids).size, ids.length);
  const live = nodes.filter(node => node.status === 'live').map(node => node.id);
  const sword = [...catalog.filter(skill => skill.path !== 'can-co'), ...swordPassives].map(skill => skill.id);
  assert.deepEqual(new Set(live), new Set(sword));
  const designed = nodes.filter(node => node.status === 'designed');
  assert.equal(designed.length, 7);
  assert.deepEqual(new Set(designed.map(node => node.id)), new Set(swordDesigns.map(item => item.id)));
  assert.ok(nodes.filter(node => node.status === 'planned').length >= 20);
  assert.equal(swordTree.length, 7);
});

test('Cột là phẩm giai; Tiên và Thần giai gấp lại, chưa có chiêu', () => {
  assert.deepEqual(skillTreeColumns.map(column => column.id), ['hoang', 'huyen', 'dia', 'thien', 'tien', 'than']);
  assert.deepEqual(skillTreeColumns.filter(column => !column.open).map(column => column.id), ['tien', 'than']);
  const nodes = [...skillTreeNodes('kiem-tu'), ...skillTreeNodes('can-co')];
  for (const node of nodes) {
    assert.ok(getSkillGrade(node.column), node.id);
    assert.equal(node.column, node.rank.grade, node.id);
    assert.ok(skillTreeColumns.find(column => column.id === node.column).open, node.id);
  }
  // Mỗi giai đều có chiêu dễ và chiêu khó: không có chuyện một cảnh giới một giai.
  const gates = grade => nodes.filter(node => node.column === grade).map(node => node.gate);
  assert.ok(Math.min(...gates('huyen')) <= 4, 'Luyện Khí sơ kỳ đã có bộ Huyền giai để thử');
  assert.ok(Math.max(...gates('hoang')) >= 5);
});

test('Chiêu đang có lấy phẩm từ bí kíp thật', () => {
  for (const node of skillTreeNodes('kiem-tu').filter(node => node.status === 'live')) {
    assert.equal(node.profile, swordManualProfile(node.id), node.id);
  }
});

test('Cây Căn Cơ chứa đủ 8 kỹ năng đã làm, phần còn lại để sau', () => {
  const nodes = skillTreeNodes('can-co');
  const live = nodes.filter(node => node.status === 'live' && node.id !== 'ngu-hanh-quy-nguyen').map(node => node.id);
  assert.deepEqual(new Set(live), new Set(catalog.filter(skill => skill.path === 'can-co').map(skill => skill.id)));
  assert.equal(foundationTree.length, 5);
  assert.equal(nodes.filter(node => node.status === 'planned').length, 7);
});

test('Đường nối chỉ trỏ tới nút cùng cây và chiêu tiền đề không cao phẩm hơn chiêu sau', () => {
  for (const path of ['kiem-tu', 'can-co']) {
    const nodes = new Map(skillTreeNodes(path).map(node => [node.id, node]));
    for (const node of nodes.values()) for (const id of node.requires) {
      assert.ok(nodes.has(id), `${node.id} cần ${id}`);
      assert.ok(nodes.get(id).order <= node.order, `${id} phải trước ${node.id}`);
    }
  }
});

test('Thể Tu, Phù Tu khóa; năm võ kỹ Trúc Cơ chơi được và chỉ thử từ Trúc Cơ', () => {
  assert.deepEqual(cultivationPaths.filter(path => !path.open).map(path => path.id), ['the-tu', 'phu-tu']);
  assert.deepEqual(skillTreeFor('the-tu'), []);
  const nodes = new Map(skillTreeNodes('kiem-tu').map(node => [node.id, node]));
  for (const id of ['kiem-quang-phan-hoa', 'ban-menh-phi-kiem', 'chu-thien-kiem-tran', 'kiem-cuong-bat-hoai', 'nhat-kiem-khai-thien']) {
    assert.equal(nodes.get(id).status, 'live', id);
    assert.ok(nodes.get(id).gate > 10, id);
  }
});

test('Mỗi võ kỹ thiết kế có mô tả, biến số và nguồn; chiêu ẩn có gợi ý', () => {
  for (const item of swordDesigns) {
    assert.ok(item.description && item.twist && item.source, item.id);
    assert.ok(item.profile.gate <= item.profile.mark && item.profile.mark <= item.profile.full, item.id);
    if (item.hidden) assert.ok(item.hint, item.id);
  }
  assert.deepEqual(new Set(swordDesigns.map(item => item.branch)), new Set(['kiem-thuat', 'kiem-tran', 'trong-kiem', 'ky-ngo']));
});
