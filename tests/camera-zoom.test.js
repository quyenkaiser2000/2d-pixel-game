import assert from 'node:assert/strict';
import test from 'node:test';
import {createCameraZoom} from '../src/engine/camera-zoom.js';

test('Camera zoom follows wheel direction and normalizes wheel units', () => {
  const pixelWheel = createCameraZoom();
  const lineWheel = createCameraZoom();
  const pageWheel = createCameraZoom();
  assert.equal(pixelWheel.target(), 1);
  pixelWheel.zoomBy(-96);
  lineWheel.zoomBy(-3, 1);
  pageWheel.zoomBy(1, 2);

  assert.equal(pixelWheel.target(), lineWheel.target());
  assert.ok(pixelWheel.target() > 1);
  assert.ok(pageWheel.target() < 1);
});

test('Camera zoom holds its limits without easing on its own', () => {
  const zoom = createCameraZoom();
  for (let i = 0; i < 20; i++) zoom.zoomBy(-110);
  assert.equal(zoom.zoomBy(-110), false);
  assert.equal(zoom.target(), 1.55);

  for (let i = 0; i < 20; i++) zoom.zoomBy(110);
  assert.equal(zoom.target(), .72);
  assert.equal(zoom.zoomBy(110), false);
});
