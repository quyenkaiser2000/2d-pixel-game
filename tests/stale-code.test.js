import assert from 'node:assert/strict';
import test from 'node:test';
import {isStaleCodeError, staleCodeMessage} from '../src/ui/stale-code.js';
import {field, fieldNode} from '../src/maps/tong-mon/terrain-field.js';

test('Module cũ còn trong trang sau khi cập nhật được nhận ra ở mọi trình duyệt', () => {
  const messages = [
    "The requested module '../tong-mon/terrain-field.js' does not provide an export named 'fieldNode'",
    'import not found: fieldNode',
    'ambiguous indirect export: fieldNode',
    "Importing binding name 'fieldNode' is not found."
  ];
  for (const message of messages) assert.ok(isStaleCodeError(new SyntaxError(message)), message);
  assert.equal(isStaleCodeError(new TypeError('Failed to fetch dynamically imported module: x.js')), false);
  assert.equal(isStaleCodeError(new Error('Máy chủ đang bận')), false);
  assert.equal(isStaleCodeError(undefined), false);
  assert.match(staleCodeMessage('Vạn Mộc'), /Tải lại trang để vào Vạn Mộc/);
});

test('terrain-field.js cung cấp fieldNode cho vách hẻm Vạn Mộc', async () => {
  assert.equal(typeof fieldNode, 'function');
  assert.equal(fieldNode(3, 4, 7), fieldNode(3, 4, 7));
  assert.equal(field(3, 4, 7), fieldNode(3, 4, 7));
});
