import assert from 'node:assert/strict';
import {test} from 'node:test';
import {skillTreeFor, skillTreeNodes} from '../src/skills/skill-tree.js';
import {visibleTreeNodes} from '../src/ui/skill-tree-panel.js';
import {ancestors, treeRows} from '../src/ui/skill-tree-layout.js';

test('Cây chính chỉ gồm chiêu thật và không lẫn kỹ năng xem trước', () => {
  const shown = ['active', 'passive', 'foundation'].flatMap(section => [...visibleTreeNodes(section).keys()]);
  const expected = ['kiem-tu','can-co'].flatMap(skillTreeNodes).filter(n => n.status === 'live').map(n => n.id);
  assert.deepEqual(shown.sort(), expected.sort());
});

test('Lọc nhánh vẫn giữ điều kiện học chéo nhánh', () => {
  const nodes = visibleTreeNodes('ngu-kiem');
  assert.deepEqual([...ancestors(nodes, 'van-kiem-quy-tong')], ['ngu-kiem-phi-hong', 'tang-phong-bo']);
  assert.ok(!nodes.has('kiem-vuc'));
  assert.ok(!visibleTreeNodes('foundation').has('kim-quang-pha'));
});

for (const compact of [false,true]) {
  test('Mỗi chiêu có đúng một vị trí, đường nối không xuyên qua chiêu khác ' + (compact ? 'trên điện thoại' : 'trên máy tính'), () => {
    const branches = skillTreeFor('kiem-tu').filter(b => b.id !== 'tam-phap').map(b => b.id);
    for (const section of ['active','passive','foundation', 'dao-khi', 'dao-anh', 'dao-cuong', ...branches]) {
      const nodes = visibleTreeNodes(section);
      const rows = treeRows(nodes, section, compact);
      assert.deepEqual(rows.flat().filter(Boolean).sort(), [...nodes.keys()].sort(), section);
      assert.ok(rows.every(row => row.length <= (compact ? 3 : 5)));
      for (const {id, requires} of nodes.values()) {
        const row = rows.findIndex(items => items.includes(id));
        for (const parent of requires) {
          if (!nodes.has(parent)) continue;
          const from = rows.findIndex(items => items.includes(parent));
          if (from === row) assert.equal(Math.abs(rows[row].indexOf(id) - rows[row].indexOf(parent)), 1, id);
          else assert.equal(row, from + 1, id);
        }
      }
    }
  });
}
