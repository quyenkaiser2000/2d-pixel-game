/* Hiệu ứng Kiếm Khí Hộ Thể, vẽ bằng bộ vẽ pixel (viết lại theo pixelfx, MIT, xem pixel-fx/painter.js).
   Đang hộ thể: sáu luồng kiếm khí mảnh xoay quanh người ở hai tầng cao thấp, vòng ấn mờ dưới chân.
   Đỡ được: kiếm khí dồn về phía đòn đến thành tấm khiên hình quạt, chớp sáng, tia lửa kim loại, rồi vỡ thành mảnh. */
import {Painter, Rng, TAU, WHITE, createCompositor, createFrame, ease, seg} from './pixel-fx/painter.js';
import {GOLD, JADE, shards, sparks} from './flying-sword-fx.js';
import {drawSwordSprite} from './sword-sprite.js';
import {swordGuardEffect} from '../skills/sword-guard.js';

const breakLife = .55;

function drawOrbit(p, project, who, time) {
  const left = who.until - time, rise = seg(swordGuardEffect.duration - left, 0, .25);
  const fade = Math.min(1, left / .4) * rise;
  if (fade <= 0) return;
  const [gx, gy] = project(who.x, who.y);
  p.ellipseRing(gx, gy, 18, 7, 1.2, JADE[5], .45 * fade);
  p.glowEllipse(gx, gy, 18, 7, 4, JADE[4], .2 * fade);
  for (let i = 0; i < swordGuardEffect.blades; i++) {
    const high = i % 2 === 0, a = time * (high ? 3.2 : -2.6) + (i / swordGuardEffect.blades) * TAU;
    const z = high ? 30 : 14, r = high ? 15 : 19;
    const [x, y] = project(who.x + Math.cos(a) * r, who.y + Math.sin(a) * r * .45, z);
    // Lưỡi kiếm khí nằm tiếp tuyến với vòng xoay, mờ hơn khi ở phía sau người.
    const behind = Math.sin(a) < 0;
    drawSwordSprite(p, x, y, a + (high ? Math.PI / 2 : -Math.PI / 2), {scale:.42, ghost:JADE[6], a:fade * (behind ? .45 : .95), glow:.5 * fade});
  }
}

function drawBreak(p, project, burst, time, reduced) {
  const age = time - burst.at;
  if (age < 0 || age > breakLife) return;
  const [x, y] = project(burst.x, burst.y, 20);
  const aim = burst.aim;
  // tấm khiên quạt bung ra phía đòn đến
  const u = seg(age, 0, .18), k = 1 - seg(age, .15, .4);
  if (k > 0) {
    const r = 14 + 10 * ease.outCubic(u);
    p.arc(x, y, r, 4 * k + 1, aim - 1, aim + 1, (s, v) => (v > .5 ? WHITE : s < .2 || s > .8 ? JADE[5] : JADE[6]), k);
    p.arc(x, y, r - 5, 1.5, aim - .8, aim + .8, GOLD[5], k);
    p.glow(x + Math.cos(aim) * r, y + Math.sin(aim) * r, 18, JADE[6], .7 * k);
  }
  sparks(p, burst.seed, reduced ? 8 : 18, x + Math.cos(aim) * 14, y + Math.sin(aim) * 14, age, {aim, spread:1.2, speed:[120, 300], colors:GOLD});
  shards(p, burst.seed + 3, reduced ? 6 : 14, x, y, y + 20, age, JADE, 1.2);
  const pop = Math.exp(-age / .05);
  p.glow(x, y, 34, JADE[5], .6 * pop);
  p.glow(x, y, 10, WHITE, .9 * pop);
}

export function createSwordGuardFx(reducedEffects = {}) {
  const blit = createCompositor();
  const bursts = [];
  let frame, painter, seed = 1;

  function addBreak(x, y, aim, time) {
    bursts.push({x, y, aim, at:time, seed:seed++});
    if (bursts.length > 8) bursts.shift();
  }

  function draw(ctx, project, layer, guards, time) {
    for (let i = bursts.length - 1; i >= 0; i--) if (time - bursts[i].at > breakLife) bursts.splice(i, 1);
    if (layer !== 'front' || (!guards.length && !bursts.length)) return;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const item of [...guards, ...bursts]) {
      const [px, py] = project(item.x, item.y);
      x0 = Math.min(x0, px - 60); x1 = Math.max(x1, px + 60); y0 = Math.min(y0, py - 80); y1 = Math.max(y1, py + 40);
    }
    x0 = Math.floor(x0); y0 = Math.floor(y0);
    const w = Math.min(640, Math.ceil(x1) - x0), h = Math.min(640, Math.ceil(y1) - y0);
    if (!(w > 0 && h > 0)) return;
    if (!frame || frame.w !== w || frame.h !== h) { frame = createFrame(w, h, x0, y0); painter = new Painter(frame); }
    frame.ox = x0; frame.oy = y0; frame.color.fill(0); frame.light.fill(0);
    const p = painter.reset(), reduced = Boolean(reducedEffects.matches);
    for (const who of guards) drawOrbit(p, project, who, time);
    for (const burst of bursts) drawBreak(p, project, burst, time, reduced);
    blit(ctx, frame, reduced ? .6 : 1);
  }

  return {draw, addBreak};
}
