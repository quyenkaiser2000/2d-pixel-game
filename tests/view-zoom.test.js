import assert from 'node:assert/strict';
import test from 'node:test';
import {combinedZoom, createViewZoom, viewZoomCeiling, viewZoomFloor} from '../src/engine/view-zoom.js';

const frame = 1 / 60;
function run(update, input, seconds) {
  let zoom;
  for (let t = 0; t < seconds; t += frame) zoom = update({...input, dt: frame});
  return zoom;
}

test('Wheel and mount cannot stack the view past the floor', () => {
  // A wide hall framing, riding, with the wheel fully out.
  assert.equal(combinedZoom(.6, .82, .72), viewZoomFloor);
  // Open ground keeps the whole wheel range.
  assert.ok(Math.abs(combinedZoom(1, 1, .72) - .72) < 1e-9);
  assert.ok(combinedZoom(1, 1, 1.55) <= viewZoomCeiling);
});

test('A map framing below the floor is held at the floor', () => {
  assert.equal(combinedZoom(.31, .82, .72), viewZoomFloor);
  assert.equal(combinedZoom(.31, 1, 1.5), viewZoomFloor);
  const update = createViewZoom();
  assert.equal(update({scene: .31, user: .72}), viewZoomFloor);
});

test('The zoom that fills the screen still wins', () => {
  assert.equal(combinedZoom(.6, 1, .72, .8), .8);
  const update = createViewZoom();
  assert.equal(update({scene: .6, user: .72, fit: .8}), .8);
});

test('The combined zoom is eased once toward its target', () => {
  const update = createViewZoom();
  assert.equal(update({scene: 1}), 1);
  const first = update({scene: 1, mount: .82, dt: frame});
  assert.ok(first < 1 && first > .82);
  assert.ok(Math.abs(run(update, {scene: 1, mount: .82}, 3) - .82) < 1e-3);
  assert.equal(update({scene: 1, mount: 1, reduced: true}), 1);
});

test('Zooming out follows at once, zooming back in waits for the hero to leave', () => {
  const update = createViewZoom();
  update({scene: 1});
  run(update, {scene: .8}, 2);
  // A brief step back out of the zone does not pump the zoom.
  const brief = run(update, {scene: 1}, .2);
  assert.ok(Math.abs(brief - .8) < 1e-3);
  run(update, {scene: .8}, .1);
  // Staying out does zoom back in.
  assert.ok(run(update, {scene: 1}, 3) > .99);
});
