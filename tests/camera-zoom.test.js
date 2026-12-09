import assert from 'node:assert/strict';
import test from 'node:test';
import {createCameraZoom} from '../src/engine/camera-zoom.js';

test('Camera zoom follows wheel direction and normalizes wheel units', () => {
  const pixelWheel = createCameraZoom();
  const lineWheel = createCameraZoom();
  const pageWheel = createCameraZoom();
  pixelWheel.zoomBy(-96);
  lineWheel.zoomBy(-3, 1);
  pageWheel.zoomBy(1, 2);

  assert.equal(pixelWheel.update(0), 1);
  assert.equal(pixelWheel.update(0, true), lineWheel.update(0, true));
  assert.ok(pixelWheel.update(0) > 1);
  assert.ok(pageWheel.update(0, true) < 1);
});

test('Camera zoom approaches and holds its limits and snaps in reduced-motion mode', () => {
  const zoom = createCameraZoom();
  for (let i = 0; i < 20; i++) zoom.zoomBy(-110);
  assert.equal(zoom.zoomBy(-110), false);
  const moving = zoom.update(1 / 60);
  assert.ok(moving > 1 && moving < 1.55);
  assert.equal(zoom.update(1), 1.55);

  for (let i = 0; i < 20; i++) zoom.zoomBy(110);
  assert.equal(zoom.update(0), 1.55);
  assert.equal(zoom.update(0, true), .72);
  assert.equal(zoom.zoomBy(110), false);
});
