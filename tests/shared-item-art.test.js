import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {materialIconUrl} from '../src/ui/loot-icons.js';
import {swordVisuals} from '../src/characters/sword-visuals.js';

// These icons are also character art. The renderer uses pivots or crops
// measured on the original PNG canvas, including its transparent margins.
function checkCanvas(path, size) {
  const png = readFileSync(new URL('../assets/ui/' + path + '.png', import.meta.url));
  assert.equal(png.toString('ascii', 12, 16), 'IHDR', path);
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [size, size], path);
}

test('Equipped sword sprites keep the grip and tip coordinate space', () => {
  for (const id of Object.keys(swordVisuals)) checkCanvas('equipment/' + id, 64);
});

test('Hunt frames, jade fins and forge hammer keep their animation canvas', () => {
  for (const id of ['khung-tuyet-nha', 'khung-huyen-bang', 'khung-hai-trieu',
    'khung-vo-dai', 'vay-lam-ngoc', 'bua-ren-linh-hoa']) {
    checkCanvas('loot/' + id, 160);
  }
});

test('Crane materials use the same art as the mount panel', () => {
  for (const [id, path] of [
    ['hac-vuot-gio', 'mounts/vu.webp'], ['hac-tien-vu', 'mounts/vu.webp'],
    ['hac-van-thach', 'loot/trieu-ngoc.png'], ['hac-bi-kip-dan-phong', 'mounts/bi-kip.webp']
  ]) assert.ok(new URL(materialIconUrl(id)).pathname.endsWith('/' + path), id);
});
