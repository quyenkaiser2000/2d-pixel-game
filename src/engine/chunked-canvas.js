import {canvas} from './pixels.js';

// Chrome records the canvases a frame draws from, and once about 32 MB of
// canvas sources pile up in one frame it flushes the drawing mid-frame: the
// whole scene drawn so far is rasterized right there, on the main thread.
// A large static canvas counts in full each frame it is drawn, even when only
// a corner of it is on screen. Splitting it into pieces and drawing only the
// visible ones keeps a frame's sources near what the screen actually shows.
// Images (<img>) do not count toward that limit, and the browser may discard
// and re-decode them under memory pressure, so finished pieces become images.

// Split `source` into pieces of at most `size` pixels. Each piece keeps `pad`
// pixels of its neighbours, so smoothing at a piece's edge samples the same
// pixels as the whole canvas did.
export function chunkCanvas(source, size = 256, pad = 2) {
  const chunks = [];
  for (let y = 0; y < source.height; y += size) {
    for (let x = 0; x < source.width; x += size) {
      const w = Math.min(size, source.width - x), h = Math.min(size, source.height - y);
      const sx = Math.max(0, x - pad), sy = Math.max(0, y - pad);
      const ex = Math.min(source.width, x + w + pad), ey = Math.min(source.height, y + h + pad);
      const image = canvas(w + pad * 2, h + pad * 2);
      image.getContext('2d').drawImage(source, sx, sy, ex - sx, ey - sy, sx - x + pad, sy - y + pad, ex - sx, ey - sy);
      const chunk = {x, y, w, h, image};
      chunks.push(chunk);
      settleAsImage(chunk);
    }
  }
  return {width: source.width, height: source.height, pad, chunks};
}

// Swap a piece's canvas for a lossless image of it once the image is decoded.
// Until then the canvas is drawn, so nothing waits or flickers.
function settleAsImage(chunk) {
  const piece = chunk.image;
  if (typeof piece.toBlob !== 'function' || typeof Image === 'undefined' || typeof URL?.createObjectURL !== 'function') return;
  piece.toBlob(blob => {
    if (!blob) return;
    const url = URL.createObjectURL(blob), image = new Image();
    image.src = url;
    image.decode().then(() => {
      chunk.image = image;
      piece.width = piece.height = 0;
    }, () => URL.revokeObjectURL(url));
  }, 'image/png');
}

// Draw `chunked` over the world rectangle (left, top, width, height), like
// drawImage(source, left, top, width, height), skipping pieces outside `view`
// (world units: x, y, w, h). Piece edges are rounded to screen pixels, so
// neighbouring pieces meet exactly instead of each antialiasing a shared edge.
export function drawChunked(ctx, chunked, left, top, width, height, view) {
  const unitX = width / chunked.width, unitY = height / chunked.height;
  const m = ctx.getTransform();
  const axisAligned = Math.abs(m.b) < 1e-9 && Math.abs(m.c) < 1e-9;
  ctx.save();
  if (axisAligned) ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (const {x, y, w, h, image} of chunked.chunks) {
    const x0 = left + x * unitX, y0 = top + y * unitY, x1 = x0 + w * unitX, y1 = y0 + h * unitY;
    if (x1 <= view.x || y1 <= view.y || x0 >= view.x + view.w || y0 >= view.y + view.h) continue;
    if (!axisAligned) {
      ctx.drawImage(image, chunked.pad, chunked.pad, w, h, x0, y0, x1 - x0, y1 - y0);
      continue;
    }
    const l = Math.round(m.a * x0 + m.e), t = Math.round(m.d * y0 + m.f);
    const r = Math.round(m.a * x1 + m.e), b = Math.round(m.d * y1 + m.f);
    if (r > l && b > t) ctx.drawImage(image, chunked.pad, chunked.pad, w, h, l, t, r - l, b - t);
  }
  ctx.restore();
}
