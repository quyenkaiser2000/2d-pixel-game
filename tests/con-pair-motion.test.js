import assert from 'node:assert/strict';
import {test} from 'node:test';
import {conSwimFrames, createConMotion} from '../src/characters/con-pair-motion.js';
import {conMount} from '../src/characters/mounts.js';
import {createMountZoom, mountZoomTarget} from '../src/maps/mount-camera.js';

test('Côn finishes its stroke before switching to the hover cycle', () => {
  const frame = createConMotion();
  const swim = [], release = [], hover = [];
  for (let i = 0; i < 8; i++) swim.push(frame(i/30, true, false));
  for (let i = 8; i <= 32; i++) release.push(frame(i/30, false, false));
  for (let i = 33; i <= 80; i++) hover.push(frame(i/30, false, false));

  assert.ok(release[0] >= swim.at(-1) && release[0] < conSwimFrames);
  assert.equal(release.find(value => value >= conSwimFrames), conSwimFrames);
  assert.ok(hover.every(value => value >= conSwimFrames));
  assert.ok(new Set(hover).size > 1);
  assert.equal(frame(3, true, true), conSwimFrames);
  assert.ok(frame(3.03, true, false) < conSwimFrames);
});

test('The camera eases toward each zoom when mounting and dismounting', () => {
  const hero = {};
  const zoom = createMountZoom(hero);
  assert.equal(zoom(0), 1);
  hero.mounted = conMount.id;
  const outward = zoom(.05);
  assert.ok(outward < 1 && outward > mountZoomTarget(hero));
  const mounted = zoom(1);
  assert.ok(Math.abs(mounted - mountZoomTarget(hero)) < .001);
  hero.mounted = undefined;
  const returning = zoom(.05);
  assert.ok(returning > mounted && returning < 1);
  assert.ok(Math.abs(zoom(1) - 1) < .001);
});
