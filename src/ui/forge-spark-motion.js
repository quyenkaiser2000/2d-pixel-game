/*
 * PixelFX particle motion and spark trails, adapted to Canvas.
 * https://github.com/patch-gg/pixelfx/tree/5294518ce7c72e48b6100a744596e0acf57f2826/src/core
 * Source: particles.js (fly, flyV) and sim.js (P.SPARK).
 * PixelFX's spark rendering derives from Hugo Duprez's Sprite Fusion VFX (MIT).
 * https://www.spritefusion.com/pixel-art-vfx
 *
 * MIT License
 *
 * Copyright (c) 2026 Patch
 * Copyright (c) 2026 Hugo Duprez
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */

export function fly(x, y, vx, vy, t, g = 0, drag = 0) {
  if (drag <= 0) return [x + vx * t, y + vy * t + 0.5 * g * t * t];
  const f = (1 - Math.exp(-drag * t)) / drag, vt = g / drag;
  return [x + vx * f, y + vt * t + (vy - vt) * f];
}

export function flyV(vx, vy, t, g = 0, drag = 0) {
  if (drag <= 0) return [vx, vy + g * t];
  const e = Math.exp(-drag * t), vt = g / drag;
  return [vx * e, vt + (vy - vt) * e];
}

const sparkColors = ['#fff5c9', '#ffd276', '#ed883c', '#a6462a'];

function line(ctx, color, x1, y1, x2, y2) {
  ctx.strokeStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

export function drawSparkTrail(ctx, x, y, vx, vy, life, size) {
  const speed = Math.hypot(vx, vy) || 1;
  const head = life > .6 ? sparkColors[0] : life > .3 ? sparkColors[1] : sparkColors[2];
  const length = Math.min(22, 2.4 + speed * .022);
  const dx = vx / speed * length, dy = vy / speed * length;
  ctx.globalAlpha = life * .86;
  ctx.lineWidth = size;
  line(ctx, life > .5 ? sparkColors[2] : sparkColors[3],
    x - dx, y - dy, x - dx * .4, y - dy * .4);
  ctx.globalAlpha = life;
  line(ctx, head, x - dx * .45, y - dy * .45, x, y);
  if (size > 2) {
    ctx.globalAlpha = .28 * life;
    ctx.fillStyle = head;
    ctx.fillRect(x - size, y - size, size * 2, size * 2);
  }
  ctx.globalAlpha = 1;
}
