import assert from 'node:assert/strict';
import test from 'node:test';
import {existsSync} from 'node:fs';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'vite';
import {bundledBuildId} from '../scripts/build-id.mjs';
import {cacheControl} from '../scripts/static-cache.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
// Gói trong bộ nhớ, không ghi đè dist/ đang dùng.
const {output} = await build({root, configFile: join(root, 'vite.config.js'), logLevel: 'error', build: {write: false}});
const text = file => String(file.code ?? file.source);
const files = new Map(output.filter(file => !file.fileName.endsWith('.map')).map(file => [file.fileName, text(file)]));
const page = files.get('index.html');

test('Trang đã gói chỉ còn một file CSS và một script, mọi file nó gọi đều có', () => {
  assert.equal(page.match(/<link rel="stylesheet"/g).length, 1);
  assert.equal(page.match(/<script/g).length, 1);
  assert.ok(!page.includes('./src/'));
  assert.ok(page.includes('<!-- ACCOUNT_SERVER -->'), 'máy chủ cần chỗ này để bật tài khoản');
  const called = [...page.matchAll(/(?:href|src)="\.\/(build\/[^"]+)"/g)].map(match => match[1]);
  assert.ok(called.length > 2);
  for (const name of called) assert.ok(files.has(name), name);
});

test('Bản đã gói không chép ảnh, và ảnh nó gọi đều có trong assets', () => {
  assert.deepEqual([...files.keys()].filter(name => !/^(index\.html|build\/[\w.-]+\.(js|css))$/.test(name)), []);
  let found = 0;
  for (const [name, code] of files) {
    if (name === 'index.html') continue;
    assert.ok(!code.includes('game-assets.invalid'), name);
    // Bỏ qua đường dẫn ghép lúc chạy (có ${...} hoặc chỉ là tên thư mục).
    for (const [, path] of code.matchAll(/["'`(]\.\.\/assets\/([\w./-]+\.(?:png|webp|mp3|woff2))(?=[?"'`)])/g)) {
      found++;
      assert.ok(existsSync(join(root, 'assets', path)), `${name}: ${path}`);
    }
  }
  assert.ok(found > 300, `chỉ thấy ${found} đường dẫn`);
});

test('CSS giữ nguyên nội dung, thứ tự và điều kiện màn hình của index.html', async () => {
  const plain = code => code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@import[^;]*;/g, '')
    .replace(/url\([^)]*\)/g, 'url').replace(/[\s;]+/g, '');
  const raw = [...files].find(([name]) => name.endsWith('.css'))[1];
  assert.ok(!raw.includes('@import'));
  const css = plain(raw);
  const source = await readFile(join(root, 'index.html'), 'utf8');
  const links = [...source.matchAll(/<link rel="stylesheet" href="([^"]+)"(?: media="([^"]+)")?>/g)];
  assert.ok(links.length > 40);
  let end = 0;
  for (const [, href, media] of links) {
    const body = plain(await readFile(join(root, href), 'utf8'));
    const at = css.indexOf(body, end);
    assert.ok(at >= end, href);
    if (media) assert.ok(css.slice(end, at).endsWith(plain(`@media ${media}{`)), `${href}: thiếu ${media}`);
    end = at + body.length;
  }
});

test('File đã gói được giữ lâu dài, và mã bản đổi khi trang đổi', async () => {
  assert.match(cacheControl('/build/main-abc.js'), /immutable/);
  assert.equal(cacheControl('/index.html'), 'no-cache');
  assert.equal(cacheControl('/src/main.js'), 'no-cache');
  const folder = await mkdtemp(join(tmpdir(), 'bundle-'));
  try {
    const file = join(folder, 'index.html');
    await writeFile(file, 'a');
    const first = await bundledBuildId(file);
    assert.equal(await bundledBuildId(file), first);
    await writeFile(file, 'b');
    assert.notEqual(await bundledBuildId(file), first);
  } finally {
    await rm(folder, {recursive: true, force: true});
  }
});
