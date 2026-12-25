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

test('Tu vi và Đạo Cơ không trộn vào nhau: thanh vận công gọi là Tu vi, trang Đạo Cơ không hiện tu vi',()=>{
  for (const path of ['src/ui/awakening.js','src/ui/advance.js','src/ui/phase-two.js','src/main.js','scripts/play-session.mjs'])
    assert.doesNotMatch(read(path).replace(/^\s*\/\/.*$/gm,''),/thanh Đạo Cơ[.'"`]|Tu vi (của )?Đạo Cơ|Đạo Cơ (còn|đã đầy)/,path);
  assert.doesNotMatch(read('src/ui/dao-co-panel.js'),/cultivationRootProgress|daoBarId/);
  assert.doesNotMatch(read('index.html'),/data-practice-dao/);
});

test('Thức tỉnh Ngũ Hành Hội Tụ ở Trúc Cơ thì chỉ số và lực chiến trên màn hình tính lại ngay',()=>{
  const main=read('src/main.js');
  // Chơi trực tuyến: trạng thái thức tỉnh nằm trong dấu vết quyết định có tính lại hay không.
  assert.match(main,/const layers=JSON\.stringify\(\[.*view\.spiritRoots\?\.convergenceAwakened.*\]\);/);
  // Chơi không tài khoản: tính lại ngay sau khi thức tỉnh.
  assert.match(main,/if \(!awakenConvergence\(player\)\) return false;\n.*\n\s*refreshPlayerStats\(liveHero\);\n\s*refreshHeroHud\(\);/);
});
