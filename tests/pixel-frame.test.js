import test from 'node:test';
import assert from 'node:assert/strict';
import {Painter, clearFrame, createCompositor, createFrame, resizeFrame, rgb} from '../src/effects/pixel-fx/painter.js';

const red = rgb(255, 0, 0);

test('A frame clears only what was painted and keeps its memory when it shrinks', () => {
  const frame = createFrame(40, 30), p = new Painter(frame);
  p.put(5, 7, red);
  p.add(20, 9, red, .5);
  assert.deepEqual([frame.cx0, frame.cy0, frame.cx1, frame.cy1], [5, 7, 5, 7]);
  assert.deepEqual([frame.lx0, frame.ly0, frame.lx1, frame.ly1], [20, 9, 20, 9]);
  const buffer = frame.color.buffer;
  resizeFrame(frame, 20, 50);
  assert.equal(frame.color.buffer, buffer);
  assert.equal(frame.color.length, 1000);
  assert.ok(frame.color.every(v => v === 0) && frame.light.every(v => v === 0));
  p.reset().put(19, 49, red);
  clearFrame(frame);
  assert.equal(frame.color[49 * 20 + 19], 0);
  resizeFrame(frame, 60, 60);
  assert.equal(frame.color.length, 3600);
});

test('Only the painted rectangle is uploaded and drawn, at the same place', () => {
  const puts = [], draws = [];
  const offscreen = {putImageData:(...args) => puts.push(args.slice(1))};
  globalThis.ImageData ??= class { constructor(data, w, h) { this.data = data; this.width = w; this.height = h; } };
  globalThis.OffscreenCanvas = class { constructor(w, h) { this.width = w; this.height = h; } getContext() { return offscreen; } };
  const ctx = {save() {}, restore() {}, drawImage:(...args) => draws.push(args.slice(1))};
  const frame = createFrame(100, 80, 300, 200), p = new Painter(frame);
  p.put(310, 215, red);
  p.put(330, 220, red);
  createCompositor()(ctx, frame);
  assert.deepEqual(puts, [[0, 0, 10, 15, 21, 6]]);
  assert.deepEqual(draws, [[10, 15, 21, 6, 310, 215, 21, 6]]);
  delete globalThis.OffscreenCanvas;
});
