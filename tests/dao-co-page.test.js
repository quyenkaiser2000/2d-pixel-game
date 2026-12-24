import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');

test('Đạo Cơ có trang và nút Menu riêng, không còn nằm dưới bảng Linh căn',()=>{
  const html=read('index.html');
  // Nút ẩn sẵn trong HTML, main.js chỉ hiện từ Trúc Cơ.
  assert.match(html,/<button[^>]*id="dao-co-button"[^>]*data-hud-page="dao-co"[^>]*hidden>/);
  assert.match(html,/<section data-hud-panel="dao-co"[^>]*hidden>/);
  assert.match(html,/data-root-page="dao-co"/);
  assert.match(read('src/main.js'),/daoCoButton\.hidden = !inFoundation\(player\)/);
  const roots=read('src/ui/spirit-roots-panel.js');
  assert.doesNotMatch(roots,/data-dao-co|bindDaoCoPanel|fuseRoot|carvePattern/);
});

test('Icon nút Đạo Cơ cùng cỡ với các nút Menu khác',()=>{
  const size=path=>{ const png=readFileSync(new URL('../assets/ui/'+path,import.meta.url)); return [png.readUInt32BE(16),png.readUInt32BE(20)]; };
  assert.deepEqual(size('dao-co-shortcut.png'),size('spirit-roots-shortcut.png'));
});
