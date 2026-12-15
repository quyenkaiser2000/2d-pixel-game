import {canvas} from './pixels.js';

// Some scenery is drawn from thousands of small strokes every frame. This keeps
// the result in an offscreen canvas at the screen's own pixel density and the
// same sub-pixel phase, so drawing the copy lands on exactly the pixels the
// strokes would have covered. Source-over drawing is associative, so a copy
// drawn at full opacity matches drawing the strokes straight onto the scene.
// Art that mixes plain and additive drawing does not belong here. Art that is
// additive throughout can use `blend: 'lighter'`: additive light sums the same
// way in the copy as on the scene, and the copy is added on top.

// Animated art is redrawn this many times a second. Its slow turns and swings
// look the same at this rate, and the copy is reused between redraws.
export const artFrameRate = 20;

export function artFrame(time, rate = artFrameRate) {
  return Math.floor(time * rate);
}

export function artTime(frame, rate = artFrameRate) {
  return frame / rate;
}

// `bounds` is the art's extent in its local units, around the origin the
// caller has translated to. `draw(ctx, key)` reuses the copy while `key` and the
// pixel grid are unchanged, and otherwise calls `paint(g)` with `g` set up like
// `ctx` and cleared.
const copiedState = ['imageSmoothingEnabled', 'imageSmoothingQuality', 'lineJoin', 'lineCap', 'miterLimit',
  'font', 'textAlign', 'textBaseline', 'direction', 'letterSpacing'];

// `detail` below 1 keeps the copy at that fraction of the screen's density and
// stretches it smoothly when drawn: only for soft art (glows, haze) whose
// edges carry no pixel detail, where it cuts the pixels painted per redraw.
export function createArtCache({left, top, width, height, blend = 'source-over', detail = 1}) {
  let image, key, scale, phaseX, phaseY, used;
  const pad = 2;
  function draw(ctx, nextKey, paint) {
    const m = ctx.getTransform();
    const s = Math.hypot(m.a, m.b);
    // Rotated or mirrored art cannot share the copy; draw it directly.
    if (!(s > 0) || Math.abs(m.b) > 1e-6 || Math.abs(m.c) > 1e-6 || m.a < 0 || Math.abs(m.d - m.a) > 1e-6) {
      ctx.save();
      paint(ctx);
      ctx.restore();
      return;
    }
    const x = m.a * left + m.e, y = m.d * top + m.f;
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = Math.round((x - ix) * 64) / 64, fy = Math.round((y - iy) * 64) / 64;
    const rs = s * detail;
    const w = Math.ceil(width * rs + fx * detail) + pad * 2, h = Math.ceil(height * rs + fy * detail) + pad * 2;
    if (!image || key !== nextKey || scale !== s || phaseX !== fx || phaseY !== fy) {
      // While the view eases between zooms the copy changes size every frame.
      // Grow the canvas with some room to spare instead of resizing it each time.
      if (!image || image.width < w || image.height < h) {
        image ??= canvas(1, 1);
        image.width = Math.ceil(w * 1.1);
        image.height = Math.ceil(h * 1.1);
      }
      const g = image.getContext('2d');
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
      g.clearRect(0, 0, image.width, image.height);
      // Carry over the drawing state the art may rely on without setting it.
      for (const name of copiedState) if (ctx[name] !== undefined) g[name] = ctx[name];
      g.setTransform(rs, 0, 0, rs, pad + fx * detail - left * rs, pad + fy * detail - top * rs);
      g.save();
      paint(g);
      g.restore();
      key = nextKey;
      scale = s;
      used = [w, h];
      phaseX = fx;
      phaseY = fy;
    }
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = blend;
    const [uw, uh] = used;
    if (detail === 1) ctx.drawImage(image, 0, 0, uw, uh, ix - pad, iy - pad, uw, uh);
    else {
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(image, 0, 0, uw, uh, ix - pad / detail, iy - pad / detail, uw / detail, uh / detail);
    }
    ctx.restore();
  }
  // Move the cached extent (for art cached only where the view is) and keep the canvas.
  draw.setBounds = bounds => {
    ({left, top, width, height} = bounds);
    key = undefined;
  };
  return draw;
}

// Still scenery drawn from many strokes keeps one copy per object. `bounds`
// is read when the object is first drawn and again whenever `key` changes.
const stillCopies = new WeakMap();
export function drawStill(ctx, owner, bounds, paint, key = 0) {
  let copy = stillCopies.get(owner);
  if (!copy || copy.key !== key) {
    copy = {key, cache: createArtCache(typeof bounds === 'function' ? bounds() : bounds)};
    stillCopies.set(owner, copy);
  }
  copy.cache(ctx, key, paint);
}

// Text drawn before a web font arrives would keep the fallback face, so the
// copy is redrawn once the font is ready.
export function fontKey(font) {
  try {
    return globalThis.document?.fonts?.check?.(font) ? 1 : 0;
  } catch {
    return 0;
  }
}
