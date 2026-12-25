import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const read=path=>readFile(new URL('../'+path,import.meta.url),'utf8');

test('Khung cố định nạp sau cùng nên không trang nào tự đổi cỡ khung',async()=>{
  const sheets=[...(await read('index.html')).matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map(([,href])=>href);
  assert.equal(sheets.at(-1),'./src/ui/panel-frame.css');
});

test('Mọi bảng co giãn theo nội dung đều có chiều cao cố định',async()=>{
  const css=await read('src/ui/panel-frame.css');
  const [,frames]=css.match(/\/\* 1\. Khung chung \*\/\s*([^{]+)\{\s*height: var\(--khung-cao\) !important;/);
  for (const id of ['feature-dialog','item-workspace','dungeons-dialog','settings-dialog','quiet-seat-dialog','world-boss-dialog'])
    assert.match(frames,new RegExp('#'+id+'\\b'),id);
  for (const id of ['checkin-dialog','daily-dialog']) assert.match(css,new RegExp('#'+id+'\\.hud-dialog \\{ height: \\d+dvh'),id);
  assert.match(css,/\.dao-picker \{ height: /);
});
