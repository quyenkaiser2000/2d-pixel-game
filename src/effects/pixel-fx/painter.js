/*
 * Bộ vẽ hiệu ứng pixel: hai bộ đệm, `color` (điểm ảnh đặc, mờ dần bằng dither Bayer, không trộn)
 * và `light` (ánh sáng cộng dồn, ghép lên trên). Viết lại theo pixelfx:
 *   https://github.com/patch-gg/pixelfx (src/core/painter.js, src/core/color.js, src/core/fx.js)
 *
 * MIT License
 * Copyright (c) 2026 Patch
 * Copyright (c) 2026 Hugo Duprez
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy of this software and
 * associated documentation files (the "Software"), to deal in the Software without restriction, including
 * without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the
 * following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all copies or substantial
 * portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT
 * LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO
 * EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER
 * IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR
 * THE USE OR OTHER DEALINGS IN THE SOFTWARE.
 */

export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const seg = (t, t0, t1) => clamp((t - t0) / (t1 - t0));
export const smooth = (e0, e1, x) => { const t = seg(x, e0, e1); return t * t * (3 - 2 * t); };
export const bump = (t, t0, t1) => (t <= t0 || t >= t1 ? 0 : Math.sin(Math.PI * seg(t, t0, t1)));
export const ease = {
  linear:t => t,
  inQuad:t => t * t,
  outQuad:t => 1 - (1 - t) * (1 - t),
  inCubic:t => t ** 3,
  outCubic:t => 1 - (1 - t) ** 3,
  inOutCubic:t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  inQuart:t => t ** 4,
  outQuart:t => 1 - (1 - t) ** 4,
  inExpo:t => (t <= 0 ? 0 : Math.pow(2, 10 * t - 10)),
  outExpo:t => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  outSine:t => Math.sin((t * Math.PI) / 2),
  outBack:(t, k = 1.70158) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 + (k + 1) * Math.pow(t - 1, 3) + k * Math.pow(t - 1, 2))
};

// Màu là số 32 bit xếp như byte của ImageData (R, G, B, A trong bộ nhớ).
export const rgb = (r, g, b) => ((255 << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255)) >>> 0;
export function hex(h) {
  if (typeof h === 'number') return h;
  const v = parseInt(h.replace('#', '').slice(0, 6), 16);
  return rgb((v >> 16) & 255, (v >> 8) & 255, v & 255);
}
export const ramp = list => list.map(hex);
export const scale = (c, k) => rgb(Math.min(255, (c & 255) * k), Math.min(255, ((c >>> 8) & 255) * k), Math.min(255, ((c >>> 16) & 255) * k));
export const WHITE = rgb(255, 255, 255);
export function mix(a, b, t) {
  const ch = s => Math.round(((a >>> s) & 255) + (((b >>> s) & 255) - ((a >>> s) & 255)) * t);
  return rgb(ch(0), ch(8), ch(16));
}
/** Kéo dãn hoặc lấy mẫu một thang màu cho đủ n bậc (pixelfx fit). */
export function fit(list, n) {
  const r = list.map(hex);
  if (r.length === n) return r;
  return Array.from({length:n}, (_, i) => r[Math.round((i / (n - 1)) * (r.length - 1))]);
}

// Số ngẫu nhiên có hạt giống: cùng hạt thì cùng hình, để hiệu ứng lặp lại giống hệt.
export class Rng {
  constructor(seed = 1) { this.s = (seed >>> 0) || 1; }
  next() {                                   // mulberry32, như pixelfx (src/core/math.js)
    let t = (this.s = (this.s + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(a, b) { return a + (b - a) * this.next(); }
  int(a, b) { return Math.floor(this.range(a, b + 1)); }
  chance(p) { return this.next() < p; }
  sign() { return this.next() < .5 ? -1 : 1; }
  pick(list) { return list[Math.floor(this.next() * list.length)]; }
}

/** Băm số nguyên 32 bit, và số ngẫu nhiên cố định [0, 1) từ các số nguyên (pixelfx src/core/math.js). */
export function hash(...ns) {
  let h = 0x9e3779b9;
  for (const n of ns) {
    h = Math.imul(h ^ (n | 0), 0x85ebca6b);
    h ^= h >>> 13;
    h = Math.imul(h, 0xc2b2ae35);
    h ^= h >>> 16;
  }
  return h >>> 0;
}
export const rand = (...ns) => hash(...ns) / 4294967296;
export const rng = (...ns) => new Rng(hash(...ns));

// Ngưỡng dither Bayer 4x4: một điểm ở độ đậm a chỉ được vẽ khi a vượt ngưỡng của ô.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
const OUT = {c:0, a:1, l:0, k:0};
const call = (v, ...args) => (typeof v === 'function' ? v(...args) : v);

// Each frame remembers the rectangle that holds paint in each layer, so it can
// be cleared and shown without touching the empty pixels around the effect.
const emptyBounds = frame => {
  frame.cx0 = frame.lx0 = Infinity; frame.cy0 = frame.ly0 = Infinity;
  frame.cx1 = frame.lx1 = -1; frame.cy1 = frame.ly1 = -1;
  return frame;
};

export function createFrame(w, h, ox = 0, oy = 0) {
  return emptyBounds({w, h, ox, oy, color:new Uint32Array(w * h), light:new Uint32Array(w * h)});
}

/** Xóa phần đã vẽ của khung. Mọi điểm ngoài hai hình chữ nhật đã ghi vẫn là 0. */
export function clearFrame(frame) {
  const {w} = frame;
  if (frame.cy1 >= 0) frame.color.fill(0, frame.cy0 * w, (frame.cy1 + 1) * w);
  if (frame.ly1 >= 0) frame.light.fill(0, frame.ly0 * w, (frame.ly1 + 1) * w);
  return emptyBounds(frame);
}

/** Đổi cỡ khung mà giữ vùng nhớ cũ khi còn đủ chỗ, để không cấp phát mỗi khung hình. */
export function resizeFrame(frame, w, h) {
  if (frame.w === w && frame.h === h) return frame;
  clearFrame(frame);
  const size = w * h;
  if (size > frame.color.buffer.byteLength / 4) {
    const room = Math.max(size, Math.ceil(frame.color.buffer.byteLength / 4 * 1.25));
    frame.color = new Uint32Array(new ArrayBuffer(room * 4), 0, size);
    frame.light = new Uint32Array(new ArrayBuffer(room * 4), 0, size);
  } else {
    frame.color = new Uint32Array(frame.color.buffer, 0, size);
    frame.light = new Uint32Array(frame.light.buffer, 0, size);
  }
  frame.w = w;
  frame.h = h;
  return frame;
}

export function canvasViewport(ctx, tile = 32) {
  const transform = ctx.getTransform?.();
  if (!transform || !ctx.canvas || transform.a<=0 || transform.d<=0 || transform.b || transform.c) return;
  return {
    left:Math.floor(-transform.e/transform.a/tile)*tile, top:Math.floor(-transform.f/transform.d/tile)*tile,
    right:Math.ceil((ctx.canvas.width-transform.e)/transform.a/tile)*tile,
    bottom:Math.ceil((ctx.canvas.height-transform.f)/transform.d/tile)*tile
  };
}

// The viewport is optional when callers supply a rotated or test canvas.
// Account for overhead effects separately from their ground footprint.
export function outsideViewport(view,x,y,pad,above=pad,below=pad) {
  return view && (x+pad<view.left || y+below<view.top || x-pad>view.right || y-above>view.bottom);
}

export class Painter {
  constructor(frame) {
    this.frame = frame;
    this.reset();
  }

  reset() {
    const f = this.frame;
    this.w = f.w; this.h = f.h; this.ox = f.ox | 0; this.oy = f.oy | 0; this.C = f.color; this.L = f.light;
    this.tx = 0; this.ty = 0; this.fx = 1; this.cs = 1; this.sn = 0;
    this.fade = 1; this.lightK = 1;
    return this;
  }

  /** Đặt gốc của hình tại (x, y), lật nếu flip, xoay angle (radian). */
  place(x, y, flip = false, angle = 0) {
    this.tx = x; this.ty = y; this.fx = flip ? -1 : 1; this.cs = Math.cos(angle); this.sn = Math.sin(angle);
    return this;
  }

  toX(x, y) { return this.tx + x * this.fx * this.cs - y * this.sn; }
  toY(x, y) { return this.ty + x * this.fx * this.sn + y * this.cs; }
  fromX(sx, sy) { const dx = sx - this.tx, dy = sy - this.ty; return (dx * this.cs + dy * this.sn) * this.fx; }
  fromY(sx, sy) { const dx = sx - this.tx, dy = sy - this.ty; return -dx * this.sn + dy * this.cs; }
  cellX(x, y) { return Math.floor(this.toX(Math.floor(x) + .5, Math.floor(y) + .5)); }
  cellY(x, y) { return Math.floor(this.toY(Math.floor(x) + .5, Math.floor(y) + .5)); }

  put(sx, sy, c, a = 1) {
    if (!c) return;
    a *= this.fade;
    if (a < 1 && a <= BAYER[((sy & 3) << 2) | (sx & 3)]) return;
    const x = sx - this.ox, y = sy - this.oy;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.C[y * this.w + x] = c;
    this.paintedColor(x, y);
  }
  paintedColor(x, y) {
    const f = this.frame;
    if (x < f.cx0) f.cx0 = x;
    if (x > f.cx1) f.cx1 = x;
    if (y < f.cy0) f.cy0 = y;
    if (y > f.cy1) f.cy1 = y;
  }
  add(sx, sy, c, k = 1) {
    k *= this.fade * this.lightK;
    if (k <= .004) return;
    const x = sx - this.ox, y = sy - this.oy;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = y * this.w + x, d = this.L[i];
    const r = Math.min(255, (d & 255) + (c & 255) * k) | 0;
    const g = Math.min(255, ((d >>> 8) & 255) + ((c >>> 8) & 255) * k) | 0;
    const b = Math.min(255, ((d >>> 16) & 255) + ((c >>> 16) & 255) * k) | 0;
    this.L[i] = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
    const f = this.frame;
    if (x < f.lx0) f.lx0 = x;
    if (x > f.lx1) f.lx1 = x;
    if (y < f.ly0) f.ly0 = y;
    if (y > f.ly1) f.ly1 = y;
  }

  /** Phủ màu trong mờ lên điểm đang có (khói, bụi, hơi): giữ alpha của kết quả. */
  blendPx(sx, sy, c, a) {
    a *= this.fade;
    if (!c || a <= .004) return;
    const x = sx - this.ox, y = sy - this.oy;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = y * this.w + x, d = this.C[i], da = (d >>> 24) / 255, oa = a + da * (1 - a), k = a / oa;
    const ch = s => ((((c >>> s) & 255) * k + ((d >>> s) & 255) * (1 - k)) & 255);
    this.C[i] = ((((oa * 255) & 255) << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)) >>> 0;
    this.paintedColor(x, y);
  }
  blend(x, y, c, a) { this.blendPx(this.cellX(x, y), this.cellY(x, y), c, a); }
  disc(cx, cy, r, c, a) {
    if (r < .5) return this.blend(cx, cy, call(c, 0, 0), call(a, 0, 0));
    this.each(cx - r, cy - r, cx + r, cy + r, (x, y, sx, sy) => {
      const dx = x - cx, dy = y - cy, d2 = dx * dx + dy * dy;
      if (d2 > r * r) return;
      const d = Math.sqrt(d2) / r, ang = Math.atan2(dy, dx);
      this.blendPx(sx, sy, call(c, d, ang), call(a, d, ang));
    });
  }
  ellipse(cx, cy, rx, ry, c, a = 1) {
    if (rx <= 0 || ry <= 0) return;
    this.shade(cx - rx, cy - ry, cx + rx, cy + ry, (x, y, o) => {
      const dx = (x - cx) / rx, dy = (y - cy) / ry, d2 = dx * dx + dy * dy;
      if (d2 > 1) return;
      const d = Math.sqrt(d2), ang = Math.atan2(dy, dx);
      o.c = call(c, d, ang);
      o.a = call(a, d, ang);
    });
  }
  ring(cx, cy, r, w, c, a = 1) {
    const r0 = Math.max(0, r - w);
    this.shade(cx - r, cy - r, cx + r, cy + r, (x, y, o) => {
      const dx = x - cx, dy = y - cy, d2 = dx * dx + dy * dy;
      if (d2 > r * r || d2 < r0 * r0) return;
      const v = w > 0 ? (Math.sqrt(d2) - r0) / (r - r0 || 1) : 1, ang = Math.atan2(dy, dx);
      o.c = call(c, v, ang);
      o.a = call(a, v, ang);
    });
  }

  px(x, y, c) { this.put(this.cellX(x, y), this.cellY(x, y), c, 1); }
  dot(x, y, c, a = 1) { if (a > 0) this.put(this.cellX(x, y), this.cellY(x, y), c, a); }
  light(x, y, c, k = 1) { this.add(this.cellX(x, y), this.cellY(x, y), c, k); }

  each(x0, y0, x1, y1, fn) {
    let ax = Infinity, bx = -Infinity, ay = Infinity, by = -Infinity;
    for (let k = 0; k < 4; k++) {
      const x = k & 1 ? x1 : x0, y = k & 2 ? y1 : y0, sx = this.toX(x, y), sy = this.toY(x, y);
      if (sx < ax) ax = sx; if (sx > bx) bx = sx; if (sy < ay) ay = sy; if (sy > by) by = sy;
    }
    const sx0 = Math.max(Math.floor(ax), this.ox), sx1 = Math.min(Math.ceil(bx), this.ox + this.w - 1);
    const sy0 = Math.max(Math.floor(ay), this.oy), sy1 = Math.min(Math.ceil(by), this.oy + this.h - 1);
    for (let sy = sy0; sy <= sy1; sy++)
      for (let sx = sx0; sx <= sx1; sx++) {
        const cx = sx + .5, cy = sy + .5;
        fn(this.fromX(cx, cy), this.fromY(cx, cy), sx, sy);
      }
  }

  shade(x0, y0, x1, y1, fn) {
    const o = OUT;
    this.each(x0, y0, x1, y1, (lx, ly, sx, sy) => {
      o.c = 0; o.a = 1; o.l = 0; o.k = 0;
      const c = fn(lx, ly, o) || o.c;
      if (c) this.put(sx, sy, c, o.a);
      if (o.k > 0) this.add(sx, sy, o.l || c, o.k);
    });
  }

  line(x0, y0, x1, y1, c, a = 1) {
    let sx = this.cellX(x0, y0), sy = this.cellY(x0, y0);
    const ex = this.cellX(x1, y1), ey = this.cellY(x1, y1);
    const dx = Math.abs(ex - sx), dy = -Math.abs(ey - sy), stepx = sx < ex ? 1 : -1, stepy = sy < ey ? 1 : -1;
    const n = Math.max(dx, -dy) || 1, fc = typeof c === 'function', fa = typeof a === 'function';
    let err = dx + dy, i = 0;
    for (;;) {
      const u = i++ / n;
      this.put(sx, sy, fc ? c(u) : c, fa ? a(u) : a);
      if (sx === ex && sy === ey) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; sx += stepx; }
      if (e2 <= dx) { err += dx; sy += stepy; }
    }
  }
  /** Đoạn dày đầu tròn. c, a có thể là hàm của (u dọc 0..1, v ngang 0 giữa..1 mép). */
  beam(x0, y0, x1, y1, width, c, a = 1) {
    const r = width / 2, dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy || 1e-9;
    this.shade(Math.min(x0, x1) - r, Math.min(y0, y1) - r, Math.max(x0, x1) + r, Math.max(y0, y1) + r, (x, y, o) => {
      const u = clamp(((x - x0) * dx + (y - y0) * dy) / L2), px = x0 + dx * u - x, py = y0 + dy * u - y;
      const d2 = px * px + py * py;
      if (d2 > r * r) return;
      const v = Math.sqrt(d2) / r;
      o.c = call(c, u, v);
      o.a = call(a, u, v);
    });
  }
  circle(cx, cy, r, c, a = 1) {
    if (r < .6) return this.dot(cx, cy, call(c, 0, 0), call(a, 0, 0));
    this.shade(cx - r, cy - r, cx + r, cy + r, (x, y, o) => {
      const dx = x - cx, dy = y - cy, d2 = dx * dx + dy * dy;
      if (d2 > r * r) return;
      o.c = call(c, Math.sqrt(d2) / r, Math.atan2(dy, dx));
      o.a = call(a, Math.sqrt(d2) / r, Math.atan2(dy, dx));
    });
  }
  /** Vành elip (mặt đất nhìn nghiêng): bán kính rx, ry, dày w. c, a là hàm của (v trong..ngoài, góc). */
  ellipseRing(cx, cy, rx, ry, w, c, a = 1) {
    if (rx <= 0 || ry <= 0) return;
    const inner = Math.max(0, 1 - w / rx);
    this.shade(cx - rx, cy - ry, cx + rx, cy + ry, (x, y, o) => {
      const dx = (x - cx) / rx, dy = (y - cy) / ry, d = Math.sqrt(dx * dx + dy * dy);
      if (d > 1 || d < inner) return;
      const v = inner < 1 ? (d - inner) / (1 - inner) : 1, ang = Math.atan2(dy, dx);
      o.c = call(c, v, ang);
      o.a = call(a, v, ang);
    });
  }
  /** Dải cung từ góc a0 đến a1, bán kính r - w đến r: hình nhát chém. */
  arc(cx, cy, r, w, a0, a1, c, a = 1) {
    const span = a1 - a0, wf = typeof w === 'function';
    this.shade(cx - r, cy - r, cx + r, cy + r, (x, y, o) => {
      const dx = x - cx, dy = y - cy, d = Math.sqrt(dx * dx + dy * dy);
      if (d > r) return;
      let ang = Math.atan2(dy, dx) - a0;
      ang -= Math.floor(ang / TAU) * TAU;
      if (ang > span) return;
      const u = ang / span, ww = wf ? w(u) : w;
      if (ww <= 0 || d < r - ww) return;
      const v = (d - (r - ww)) / ww;
      o.c = call(c, u, v);
      o.a = call(a, u, v);
    });
  }
  // Tô theo từng hàng ngang: chỉ chạm các điểm nằm trong hình, không dò cả khung bao.
  poly(pts, c, a = 1) {
    const n = pts.length, X = new Float64Array(n), Y = new Float64Array(n);
    let y0 = Infinity, y1 = -Infinity;
    for (let i = 0; i < n; i++) {
      X[i] = this.toX(pts[i][0], pts[i][1]);
      Y[i] = this.toY(pts[i][0], pts[i][1]);
      if (Y[i] < y0) y0 = Y[i];
      if (Y[i] > y1) y1 = Y[i];
    }
    const fc = typeof c === 'function', fa = typeof a === 'function', cuts = [];
    const top = Math.max(Math.floor(y0), this.oy), bottom = Math.min(Math.ceil(y1), this.oy + this.h - 1);
    for (let sy = top; sy <= bottom; sy++) {
      const y = sy + .5;
      cuts.length = 0;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        if (Y[i] > y !== Y[j] > y) cuts.push((X[j] - X[i]) * (y - Y[i]) / (Y[j] - Y[i]) + X[i]);
      }
      if (cuts.length > 2) cuts.sort((p, q) => p - q);
      else if (cuts.length === 2 && cuts[0] > cuts[1]) cuts.reverse();
      for (let k = 0; k + 1 < cuts.length; k += 2) {
        const from = Math.max(Math.ceil(cuts[k] - .5), this.ox), to = Math.min(Math.ceil(cuts[k + 1] - .5) - 1, this.ox + this.w - 1);
        for (let sx = from; sx <= to; sx++) {
          if (!fc && !fa) { this.put(sx, sy, c, a); continue; }
          const lx = this.fromX(sx + .5, y), ly = this.fromY(sx + .5, y);
          this.put(sx, sy, fc ? c(lx, ly) : c, fa ? a(lx, ly) : a);
        }
      }
    }
  }

  // ---- ánh sáng
  glow(x, y, r, c, k = .5) {
    if (r < 1 || k <= .004) return;
    const cx = this.toX(x, y), cy = this.toY(x, y);
    const x0 = Math.max(Math.floor(cx-r),this.ox), x1 = Math.min(Math.ceil(cx+r),this.ox+this.w-1);
    const y0 = Math.max(Math.floor(cy-r),this.oy), y1 = Math.min(Math.ceil(cy+r),this.oy+this.h-1);
    for (let sy = y0; sy <= y1; sy++) {
      const dy = (sy + .5 - cy) / r;
      for (let sx = x0; sx <= x1; sx++) {
        const dx = (sx + .5 - cx) / r, d = dx * dx + dy * dy;
        if (d >= 1) continue;
        const f = 1 - Math.sqrt(d);
        this.add(sx, sy, c, f * f * k);
      }
    }
  }
  glowLine(x0, y0, x1, y1, r, c, k = .5) {
    if (r < 1 || k <= .004) return;
    const ax = this.toX(x0, y0), ay = this.toY(x0, y0), bx = this.toX(x1, y1), by = this.toY(x1, y1);
    const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1e-9;
    const X0 = Math.max(Math.floor(Math.min(ax,bx)-r),this.ox), X1 = Math.min(Math.ceil(Math.max(ax,bx)+r),this.ox+this.w-1);
    const Y0 = Math.max(Math.floor(Math.min(ay,by)-r),this.oy), Y1 = Math.min(Math.ceil(Math.max(ay,by)+r),this.oy+this.h-1);
    for (let sy = Y0; sy <= Y1; sy++)
      for (let sx = X0; sx <= X1; sx++) {
        const px = sx + .5, py = sy + .5, u = clamp(((px - ax) * dx + (py - ay) * dy) / L2);
        const ex = ax + dx * u - px, ey = ay + dy * u - py, d = Math.sqrt(ex * ex + ey * ey) / r;
        if (d >= 1) continue;
        const f = 1 - d;
        this.add(sx, sy, c, f * f * k);
      }
  }
  /** Ánh sáng ôm theo vòng elip bán kính rx, ry (sóng xung kích trên mặt đất), loang ra r. */
  glowEllipse(x, y, rx, ry, r, c, k = .5) {
    if (r < 1 || k <= .004 || rx <= 0 || ry <= 0) return;
    const cx = this.toX(x, y), cy = this.toY(x, y), E = rx + r, F = ry + r;
    for (let sy = Math.floor(cy - F); sy <= Math.ceil(cy + F); sy++)
      for (let sx = Math.floor(cx - E); sx <= Math.ceil(cx + E); sx++) {
        const ux = (sx + .5 - cx) / rx, uy = (sy + .5 - cy) / ry, rho = Math.hypot(ux, uy);
        const d = Math.abs(rho - 1) * rx / r;
        if (d >= 1) continue;
        const f = 1 - d;
        this.add(sx, sy, c, f * f * k);
      }
  }
}

export function writeLightLayer(out, light, lightStrength = 1) {
  // Ánh sáng trên nền trong suốt: alpha là kênh sáng nhất, màu chia lại theo alpha, để "lighter" cộng đúng.
  let lit = false;
  for (let i = 0; i < light.length; i++) {
    const l = light[i];
    if (!l) { out[i] = 0; continue; }
    const r = Math.min(255, (l & 255) * lightStrength), g = Math.min(255, ((l >>> 8) & 255) * lightStrength);
    const b = Math.min(255, ((l >>> 16) & 255) * lightStrength), a = Math.max(r, g, b);
    if (a < 1) { out[i] = 0; continue; }
    const f = 255 / a;
    out[i] = ((a << 24) | ((b * f) << 16) | ((g * f) << 8) | (r * f)) >>> 0;
    lit = true;
  }
  return lit;
}

// Như writeLightLayer, nhưng chỉ trong hình chữ nhật đã có ánh sáng.
function writeLightRect(out, light, w, x0, y0, x1, y1, lightStrength) {
  let lit = false;
  for (let y = y0; y <= y1; y++) {
    for (let i = y * w + x0, end = y * w + x1; i <= end; i++) {
      const l = light[i];
      if (!l) { out[i] = 0; continue; }
      const r = Math.min(255, (l & 255) * lightStrength), g = Math.min(255, ((l >>> 8) & 255) * lightStrength);
      const b = Math.min(255, ((l >>> 16) & 255) * lightStrength), a = Math.max(r, g, b);
      if (a < 1) { out[i] = 0; continue; }
      const f = 255 / a;
      out[i] = ((a << 24) | ((b * f) << 16) | ((g * f) << 8) | (r * f)) >>> 0;
      lit = true;
    }
  }
  return lit;
}

/* Ghép hai bộ đệm lên canvas của bản đồ: màu vẽ thường, ánh sáng vẽ cộng ("lighter").
   Mỗi điểm của bộ đệm là một đơn vị thế giới, nên hiệu ứng giữ đúng độ thô pixel của game.
   Chỉ phần đã vẽ được tải lên và ghép; phần còn lại trong suốt nên kết quả y hệt. */
export function createCompositor() {
  let colorCanvas, lightCanvas, colorCtx, lightCtx;
  let colorSource, colorImage, lightStore, lightImage, lightPixels;

  function ensure(w, h) {
    if (!colorCanvas) {
      colorCanvas = new OffscreenCanvas(w, h);
      lightCanvas = new OffscreenCanvas(w, h);
      colorCtx = colorCanvas.getContext('2d');
      lightCtx = lightCanvas.getContext('2d');
    }
    if (colorCanvas.width < w || colorCanvas.height < h) {
      colorCanvas.width = lightCanvas.width = Math.max(w, colorCanvas.width);
      colorCanvas.height = lightCanvas.height = Math.max(h, colorCanvas.height);
    }
  }

  // The colour layer already has ImageData's byte order, so it is shown in place.
  function colorOf(frame) {
    const {w, h, color} = frame;
    if (colorSource !== color || colorImage.width !== w || colorImage.height !== h) {
      colorSource = color;
      colorImage = new ImageData(new Uint8ClampedArray(color.buffer, color.byteOffset, w * h * 4), w, h);
    }
    return colorImage;
  }

  function lightOf(w, h) {
    if (!lightImage || lightImage.width !== w || lightImage.height !== h) {
      if (!lightStore || lightStore.byteLength < w * h * 4) lightStore = new ArrayBuffer(w * h * 4);
      lightImage = new ImageData(new Uint8ClampedArray(lightStore, 0, w * h * 4), w, h);
      lightPixels = new Uint32Array(lightStore, 0, w * h);
    }
    return lightImage;
  }

  return function blit(ctx, frame, lightStrength = 1) {
    const {w, h, ox, oy, light} = frame;
    if (w < 1 || h < 1 || typeof OffscreenCanvas === 'undefined') return;
    const painted = frame.cy1 >= frame.cy0, glowing = frame.ly1 >= frame.ly0;
    if (!painted && !glowing) return;
    ensure(w, h);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    if (painted) {
      const x = frame.cx0, y = frame.cy0, cw = frame.cx1 - x + 1, ch = frame.cy1 - y + 1;
      colorCtx.putImageData(colorOf(frame), 0, 0, x, y, cw, ch);
      ctx.drawImage(colorCanvas, x, y, cw, ch, ox + x, oy + y, cw, ch);
    }
    if (glowing) {
      const image = lightOf(w, h);
      const x = frame.lx0, y = frame.ly0, lw = frame.lx1 - x + 1, lh = frame.ly1 - y + 1;
      if (writeLightRect(lightPixels, light, w, x, y, frame.lx1, frame.ly1, lightStrength)) {
        lightCtx.putImageData(image, 0, 0, x, y, lw, lh);
        ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(lightCanvas, x, y, lw, lh, ox + x, oy + y, lw, lh);
      }
    }
    ctx.restore();
  };
}
