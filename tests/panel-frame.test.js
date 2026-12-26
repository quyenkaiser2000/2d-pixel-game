import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const read=path=>readFile(new URL('../'+path,import.meta.url),'utf8');
const large=['feature-dialog','item-workspace','dungeons-dialog','world-boss-dialog','market-dialog','ranking-dialog',
  'alchemist-dialog','tide-dialog','daily-dialog','checkin-dialog','tower-dialog'];

test('Khuôn chuẩn và cỡ khung nạp sau cùng nên không trang nào tự vẽ khung riêng',async()=>{
  const sheets=[...(await read('index.html')).matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map(([,href])=>href);
  assert.deepEqual(sheets.slice(-2),['./src/ui/panel-standard.css','./src/ui/panel-frame.css']);
});

test('Mọi bảng lớn cùng một bề ngang và một chiều cao, bảng nhỏ cũng có chiều cao cố định',async()=>{
  const css=await read('src/ui/panel-frame.css');
  const [,wide]=css.match(/:is\(([^{]+)\) \{ width: var\(--khung-rong\) !important \}/);
  const [,tall]=css.match(/:is\(([^{]+)\) \{\s*height: var\(--khung-cao\) !important;/);
  for (const id of large) for (const list of [wide,tall]) assert.match(list,new RegExp('#'+id+'\\b'),id);
  for (const id of ['settings-dialog','quiet-seat-dialog']) assert.match(tall,new RegExp('#'+id+'\\b'),id);
  assert.match(css,/\.dao-picker \{ height: /);
});

test('Khung, nền, tiêu đề và nút X theo một khuôn, mọi bảng đều có nút X trong thanh tiêu đề',async()=>{
  const css=await read('src/ui/panel-standard.css'), html=await read('index.html');
  for (const rule of ['border-image: var(--frame) 48 78 48 78 / 18px 30px / 0 stretch !important','background: var(--bang-nen) !important',
    'border-bottom: 1px solid #8b7554 !important','width: 44px !important','margin: 0 0 0 auto !important']) assert.ok(css.includes(rule),rule);
  // Ô ví của Rèn đồ luôn nằm trong tiêu đề chung, không được kéo nút X của các trang khác vào sát chữ.
  assert.ok(!/:is\([^)]*\.enhancement-wallet[^)]*\):not\(\[hidden\]\) ~/.test(css));
  for (const [,id,body] of html.matchAll(/<dialog id="([a-z-]+)" class="hud-dialog[^"]*"[^>]*>([\s\S]*?)<\/header>/g)) {
    if (id==='character-creation-dialog') continue;
    assert.match(body,/class="hud-dialog-heading"[\s\S]*hud-dialog-close/,id);
  }
});
