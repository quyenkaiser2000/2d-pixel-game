import assert from 'node:assert/strict';
import test from 'node:test';
import {swordsmanFiles} from '../src/characters/atlas.js';
import {mountArtFiles, mountBaseFiles, mountFiles, craneMounts} from '../src/characters/mounts.js';
import {deerMountIds} from '../src/characters/deer.js';
import {kunMountIds} from '../src/characters/kun.js';
import {mountArtKeys} from '../src/characters/mount-art.js';
import {maps} from '../src/maps/index.js';
import {cacheControl, compressible, preferredEncoding} from '../scripts/static-cache.mjs';

test('Maps no longer load every large mount sheet up front', () => {
  for (const key of Object.keys(mountArtFiles)) assert.ok(!(key in swordsmanFiles), key);
  for (const key of Object.keys(mountBaseFiles)) assert.equal(swordsmanFiles[key], mountBaseFiles[key]);
  assert.deepEqual(Object.keys(mountFiles).sort(), [...Object.keys(mountArtFiles), ...Object.keys(mountBaseFiles)].sort());
});

test('Each crane, deer and Côn names the sheets it needs', () => {
  for (const mount of craneMounts) {
    const {required} = mountArtKeys(mount.id);
    assert.equal(required.length, 1);
    assert.ok(mountArtFiles[required[0]], mount.id);
  }
  for (const id of deerMountIds) assert.ok(mountArtFiles[mountArtKeys(id).required[0]], id);
  assert.ok(mountArtKeys('tien-loc').optional.includes('tienDeerDown'));
  assert.deepEqual(mountArtKeys(kunMountIds[4]).required, ['conSwim']);
  assert.deepEqual(mountArtKeys(kunMountIds[0]).required, []);
  for (const {required, optional} of [...craneMounts.map(m => m.id), ...deerMountIds].map(mountArtKeys)) {
    for (const key of [...required, ...optional]) assert.ok(mountArtFiles[key], key);
  }
});

test('Võ Quán Khê Trúc still brings the wild deer and crane sheets', () => {
  const {assets} = maps.get('khe-truc');
  assert.equal(assets.sonDeer, mountArtFiles.sonDeer);
  assert.equal(assets.craneBody, mountArtFiles.craneBody);
});

test('Images are kept for a day; code and the page are checked every time', () => {
  assert.equal(cacheControl('/assets/mounts/crane-body.webp'), 'public, max-age=86400');
  assert.equal(cacheControl('/assets/fonts/game.woff2'), 'public, max-age=86400');
  assert.equal(cacheControl('/assets/game.webmanifest'), 'no-cache');
  assert.equal(cacheControl('/src/main.js'), 'no-cache');
  assert.equal(cacheControl('/index.html'), 'no-cache');
});

test('Text files are compressed with the best encoding the browser accepts', () => {
  assert.ok(compressible('text/javascript; charset=utf-8'));
  assert.ok(compressible('application/manifest+json; charset=utf-8'));
  assert.ok(!compressible('image/webp'));
  assert.equal(preferredEncoding('gzip, deflate, br, zstd'), 'br');
  assert.equal(preferredEncoding('gzip, deflate'), 'gzip');
  assert.equal(preferredEncoding('br;q=0, gzip'), 'gzip');
  assert.equal(preferredEncoding('identity'), undefined);
  assert.equal(preferredEncoding(undefined), undefined);
});

test('Costume and talisman sheets load only for the looks in use', async () => {
  const {costumeArtFiles} = await import('../src/characters/atlas.js');
  const {costumeArtKeys, ownCostumeFiles} = await import('../src/characters/costume-art.js');
  for (const key of Object.keys(costumeArtFiles)) assert.ok(!(key in swordsmanFiles), key);
  assert.deepEqual(costumeArtKeys({appearance:'male', skin:'default'}), ['cloudWalk','cloudFight','cloudAction','cloudMagic','cloudRide','cloudFlight','cloudLotusSeat']);
  assert.deepEqual(costumeArtKeys({appearance:'male', skin:'lam-phong'}), ['azureMotion', 'azureAttack', 'azureIdle','azureMove','azureExtra','azureReaction','azureRide','azureFlight','azureLotusSeat']);
  assert.deepEqual(costumeArtKeys({appearance:'female', skin:'default'}), ['jadeWalk','jadeFight','jadeAction','jadeMagic','jadeRide','jadeFlight','jadeLotusSeat']);
  assert.deepEqual(costumeArtKeys({appearance:'female', skin:'nguyet-hoa'}), ['moonWalk','moonFight','moonAction','moonMagic','moonRide','moonFlight','moonLotusSeat']);
  assert.deepEqual(costumeArtKeys({appearance:'female', skin:'truc-anh'}), ['heroineBamboo', 'heroineBambooAttack', 'heroineBambooIdle','heroineBambooMove','heroineBambooExtra','heroineBambooReaction','heroineBambooRide','heroineBambooFlight','heroineBambooLotusSeat']);
  assert.deepEqual(Object.keys(ownCostumeFiles({appearance:'female', skin:'truc-anh'}, 'talisman')),
    ['heroineBamboo', 'heroineBambooAttack', 'heroineBambooIdle','heroineBambooMove','heroineBambooExtra','heroineBambooReaction','heroineBambooRide','heroineBambooFlight','heroineBambooLotusSeat', 'talisman']);
  for (const url of Object.values(ownCostumeFiles({appearance:'female'}, 'talisman'))) assert.ok(url);
});

test('Thể tu sheet loads only for a player on that path', async () => {
  const {costumeArtFiles} = await import('../src/characters/atlas.js');
  const {bodyArtReady, ownCostumeFiles} = await import('../src/characters/costume-art.js');
  assert.ok(costumeArtFiles.body);
  assert.ok(!('body' in swordsmanFiles));
  assert.ok(!('body' in ownCostumeFiles({appearance:'male', skin:'default'}, 'sword')));
  assert.equal(ownCostumeFiles({appearance:'male', skin:'default'}, 'body').body, costumeArtFiles.body);
  assert.equal(bodyArtReady({body:{}}), true);
});

test('Rừng Tuyết brings its stored minimap picture', () => {
  assert.match(maps.get('rung-tuyet').assets.snowOverview, /rung-tuyet\/overview\.webp/);
});
