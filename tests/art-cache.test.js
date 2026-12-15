import assert from 'node:assert/strict';
import test from 'node:test';

// A canvas stand-in that records the calls the cache makes.
function stubContext(transform) {
  let m = transform.slice();
  const stack = [];
  const ctx = {
    calls: [], globalAlpha: 1, globalCompositeOperation: 'source-over', imageSmoothingEnabled: true,
    getTransform: () => ({a: m[0], b: m[1], c: m[2], d: m[3], e: m[4], f: m[5]}),
    setTransform(...v) { m = v; },
    translate(x, y) { m = [m[0], m[1], m[2], m[3], m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; },
    save() { stack.push([m, ctx.globalCompositeOperation, ctx.globalAlpha]); },
    restore() { [m, ctx.globalCompositeOperation, ctx.globalAlpha] = stack.pop(); },
    clearRect() {},
    drawImage(image, ...r) { const [x, y] = r.length > 4 ? r.slice(4) : r; ctx.calls.push({image, x, y, blend: ctx.globalCompositeOperation, alpha: ctx.globalAlpha}); }
  };
  return ctx;
}
globalThis.document ??= {createElement: () => {
  const c = {width: 0, height: 0};
  c.getContext = () => c.ctx ??= stubContext([1, 0, 0, 1, 0, 0]);
  return c;
}};

const {createArtCache, artFrame, artTime} = await import('../src/engine/art-cache.js');

test('The copy is painted once per key and drawn on the device pixel grid', () => {
  const cache = createArtCache({left: -10, top: -20, width: 20, height: 30});
  const ctx = stubContext([3, 0, 0, 3, 100, 50]);
  ctx.translate(7.25, 4.5);
  let painted = 0, paintScale;
  const paint = g => { painted++; paintScale = g.getTransform().a; };
  cache(ctx, 1, paint);
  cache(ctx, 1, paint);
  assert.equal(painted, 1);
  assert.equal(paintScale, 3);
  // The corner at (91.75, 3.5) lands on device pixel (91, 3), less the padding.
  assert.deepEqual([ctx.calls[0].x, ctx.calls[0].y], [89, 1]);
  cache(ctx, 2, paint);
  assert.equal(painted, 2);
});

test('A new zoom repaints, and additive art is added onto the scene', () => {
  const cache = createArtCache({left: 0, top: 0, width: 10, height: 10, blend: 'lighter'});
  let painted = 0;
  const ctx = stubContext([2, 0, 0, 2, 0, 0]);
  ctx.globalAlpha = .5;
  cache(ctx, 0, () => painted++);
  cache(stubContext([2.5, 0, 0, 2.5, 0, 0]), 0, () => painted++);
  assert.equal(painted, 2);
  assert.equal(ctx.calls[0].blend, 'lighter');
  assert.equal(ctx.calls[0].alpha, .5);
  assert.equal(ctx.globalCompositeOperation, 'source-over');
});

test('Mirrored art is drawn directly', () => {
  const cache = createArtCache({left: 0, top: 0, width: 10, height: 10});
  const ctx = stubContext([-2, 0, 0, 2, 0, 0]);
  let target;
  cache(ctx, 0, g => { target = g; });
  assert.equal(target, ctx);
  assert.equal(ctx.calls.length, 0);
});

test('Animated art steps at a fixed rate', () => {
  assert.equal(artFrame(1.26), 25);
  assert.equal(artTime(artFrame(1.26)), 1.25);
  // A lane shifts when the piece redraws, never how fast it moves.
  assert.equal(artFrame(1.26, .5), 25);
  assert.equal(artFrame(1.28, .5), 26);
  assert.equal(artTime(26, .5), 1.275);
});
