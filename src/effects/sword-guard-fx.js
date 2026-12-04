/* Hiệu ứng Kiếm Khí Hộ Thể. Vẽ bằng bộ vẽ pixel và hệ hạt viết lại theo pixelfx (MIT, xem pixel-fx/painter.js,
   pixel-fx/sim.js); vòm chắn khi đỡ đòn làm theo "Shield block" của pixelfx (https://github.com/patch-gg/pixelfx,
   src/fx/impacts/shield-block.js; lưới trên vòm, gợn sóng, viền sáng và tia lửa phỏng theo Sprite Fusion
   https://www.spritefusion.com/pixel-art-vfx/shield), mở rộng thành vòm tròn bao quanh người.

   Đang hộ thể: sáu thanh kiếm xoay quanh người ở hai tầng, mỗi thanh kéo vệt cung theo đường bay, vòng ấn dưới chân.
   Đỡ được một chiêu: vòm kiếm khí lưới kim cương hiện ra quanh người, chớp trắng, gợn sóng chạy từ chỗ trúng,
   tia lửa văng ra, sáu thanh kiếm vỡ thành mảnh, rồi vòm tắt dần từng ô, hạt sáng bay lên. */
import {Painter, Rng, TAU, WHITE, clamp, createCompositor, createFrame, rand, seg, smooth} from './pixel-fx/painter.js';
import {B, Bits, Lights, P, Particles, band, sparkle} from './pixel-fx/sim.js';
import {star} from './pixel-fx/melee.js';
import {GOLD, JADE} from './pixel-fx/sword-art.js';
import {drawSwordSprite} from './sword-sprite.js';
import {swordGuardEffect} from '../skills/sword-guard.js';

const C = JADE, SPARK = [GOLD[6], GOLD[5], GOLD[4], GOLD[3]];
const RX = 19, RY = 36, GRID = 3.2, GONE = .45, breakLife = 1.1;

// ---------- đang hộ thể (gốc ở chân người)

function bladeAt(i, time) {
  const high = i % 2 === 0, a = time * (high ? 3.2 : -2.6) + (i / swordGuardEffect.blades) * TAU;
  const r = high ? 15 : 19, z = high ? 30 : 14;
  return {a, high, x:Math.cos(a) * r, y:Math.sin(a) * r * .42 - z, r, z, behind:Math.sin(a) < 0};
}

function drawOrbit(p, who, time, part) {
  const left = who.until - time, rise = seg(swordGuardEffect.duration - left, 0, .25), fade = Math.min(1, left / .4) * rise;
  if (fade <= 0) return;
  if (part === 'back') band(p, 0, 0, 18, .42, 1.5, .8 * fade, [C[1], C[3], C[4], C[5]], g => Math.sin(g) < 0);
  else band(p, 0, 0, 18, .42, 1.5, .8 * fade, [C[1], C[3], C[4], C[5]], g => Math.sin(g) >= 0);
  for (let i = 0; i < swordGuardEffect.blades; i++) {
    const b = bladeAt(i, time);
    if ((part === 'back') !== b.behind) continue;
    const dir = b.high ? 1 : -1, k = fade * (b.behind ? .6 : 1);
    // vệt cung phía sau thanh kiếm, nguội dần
    for (let u = 0; u < .9; u += .03) {
      const a = b.a - dir * u, x = Math.cos(a) * b.r, y = Math.sin(a) * b.r * .42 - b.z;
      p.dot(x, y, u < .2 ? C[6] : u < .5 ? C[5] : C[4], k * (1 - u / .9));
    }
    const ang = Math.atan2(Math.cos(b.a) * .42 * dir, -Math.sin(b.a) * dir);
    drawSwordSprite(p, p.tx + b.x, p.ty + b.y, ang, {scale:.42, a:k, glow:.25 * k});
    if (!b.behind && Math.sin(time * 9 + i * 2.1) > .97) sparkle(p, b.x, b.y, 3, C[6], C[4], .3);
  }
}

// ---------- đỡ đòn: vòm chắn

function createBurst(x, y, aim, at, seed) {
  const R = new Rng(seed);
  const hit = {lon:clamp(Math.cos(aim), -.95, .95) * 1.2, lat:.55};
  const hx = RX * Math.cos(hit.lat) * Math.sin(hit.lon), hy = -RY * Math.sin(hit.lat);
  const burst = {x, y, at, t:0, R, hit, hx, hy, ps:new Particles({rng:R, ground:() => 0, sparks:SPARK}), bits:new Bits({ground:() => 0}), lights:new Lights()};
  burst.lights.add(hx, hy, 40, GOLD[5], .55, .2);
  burst.lights.add(hx, hy, 12, WHITE, .6, .06);
  const out = Math.atan2(hy + RY * .3, hx);
  for (let i = 0; i < 16; i++) {
    const a = out + R.range(-1.2, 1.2), v = R.range(130, 300);
    burst.ps.spawn(P.SPARK, hx, hy, Math.cos(a) * v, Math.sin(a) * v - 30, R.range(.15, .42), WHITE, 1, i > 11 ? R.range(.01, .04) : 0);
  }
  // sáu thanh kiếm vỡ thành mảnh văng ra
  for (let i = 0; i < 18; i++) {
    const a = R.range(0, TAU), sp = R.range(60, 170);
    burst.bits.add({kind:B.SHARD, x:Math.cos(a) * 14, y:-R.range(10, 32), vx:Math.cos(a) * sp, vy:-R.range(40, 160), g:1, drag:.7, bounce:.25,
      life:R.range(.6, 1), a:R.range(0, TAU), va:R.range(-20, 20), s:R.range(3, 5), c:R.pick([C[5], C[6], C[4]])});
  }
  burst.spikes = Array.from({length:8}, (_, i) => ({a:out + (i / 8) * TAU, len:i % 2 ? 4 : 7, w:1.6}));
  return burst;
}

function stepBurst(burst, dt) {
  burst.t += dt;
  const {R, t} = burst;
  if (t > GONE && t < GONE + .38 && R.chance(.5)) {
    const lon = R.range(-Math.PI / 2, Math.PI / 2), lat = R.range(.05, 1.4);
    burst.ps.spawn(P.STAR, RX * Math.cos(lat) * Math.sin(lon), -RY * Math.sin(lat), R.range(-10, 10), -R.range(10, 40), R.range(.2, .36), R.chance(.5) ? C[6] : C[5], R.range(.6, 1.4));
  }
  burst.ps.update(dt);
  burst.bits.update(dt);
  burst.lights.update(dt);
}

// Vòm: mặt trước (back = false) hoặc mặt sau nhìn xuyên qua (back = true). Lưới kim cương, viền sáng, gợn sóng từ chỗ trúng.
function dome(p, burst, back) {
  const t = burst.t, fade = 1 - smooth(GONE + .35, GONE + .55, t), {hit} = burst;
  if (fade <= 0) return;
  for (let y = -RY - 1; y < 0; y++) for (let x = -RX - 1; x <= RX + 1; x++) {
    const u = (x + .5) / RX, v = -(y + .5) / RY, q = u * u + v * v;
    if (q > 1 || v < 0) continue;
    const z = Math.sqrt(1 - q) * (back ? -1 : 1), lon = Math.atan2(u, z), lat = Math.asin(clamp(v));
    const a = (lon + lat) * GRID, b = (lon - lat) * GRID, fa = a - Math.floor(a), fb = b - Math.floor(b);
    const cell = rand(Math.floor(a), Math.floor(b), 31), line = Math.min(fa, 1 - fa, fb, 1 - fb) < .13;
    const gone = GONE + cell * .35;
    if (t > gone) continue;
    const d = Math.acos(clamp(Math.cos(lat) * Math.cos(hit.lat) * Math.cos(lon - hit.lon) + Math.sin(lat) * Math.sin(hit.lat), -1, 1));
    let wave = 0;
    for (const [t0, k0] of [[0, 1], [.12, .55]]) {
      const k = t - t0, front = k * 3.6;
      if (k < 0 || k > .55) continue;
      if (Math.abs(d - front) < .2) wave = Math.max(wave, k0 * (1 - k / .55));
      else if (d < front) wave = Math.max(wave, .3 * k0 * (1 - k / .55));
    }
    const rim = 1 - Math.abs(z), flash = t < .05, blink = t > gone - .06;
    if (back) { if (line) p.dot(x, y, C[3], .5 * fade); continue; }
    if (q > .9) p.dot(x, y, flash || wave > .5 ? WHITE : C[6], fade);
    else if (line) p.dot(x, y, flash || blink || wave > .5 ? WHITE : wave > .2 ? C[6] : rim > .7 ? C[5] : rim > .35 ? C[4] : C[3], fade);
    else p.blend(x, y, flash || wave > .35 ? C[6] : C[2], fade * Math.min(.85, (flash ? .35 : .08 + .22 * rim * rim) + wave * .6));
    if (((x * 7 + y * 3) & 15) === 0) p.light(x, y, C[4], .12 + .45 * wave);
  }
}

function drawBurst(p, burst, part) {
  if (part === 'back') { dome(p, burst, true); return; }
  const t = burst.t;
  dome(p, burst, false);
  const fade = 1 - smooth(GONE + .3, GONE + .55, t);
  if (fade > 0) band(p, 0, 0, RX, .42, 1.2, fade, [C[2], C[4], C[5], C[6]], g => Math.sin(g) >= 0);
  if (t < .03) star(p, burst.hx, burst.hy, burst.spikes, 1, 1, WHITE, SPARK[1], SPARK[0], SPARK[3]);
  else if (t < .06) star(p, burst.hx, burst.hy, burst.spikes, 1.25, .55, SPARK[0], SPARK[1], SPARK[2], SPARK[3]);
  for (const b of burst.bits.list) {
    const a = Math.min(1, b.life / .4), ca = Math.cos(b.a), sa = Math.sin(b.a);
    for (let d = -b.s / 2; d <= b.s / 2; d += .5) p.dot(b.x + ca * d, b.y + sa * d, d > b.s / 2 - .8 ? WHITE : b.c, a);
  }
  burst.ps.draw(p);
  p.glow(0, -RY * .45, RY * .9, C[4], .16 * (1 - smooth(GONE, GONE + .55, t)) + .3 * Math.exp(-t / .08));
  burst.lights.draw(p);
}

export function createSwordGuardFx(reducedEffects = {}) {
  const blit = createCompositor();
  const bursts = [];
  let frame, painter, seed = 1;

  function addBreak(x, y, aim, time) {
    bursts.push(createBurst(x, y, aim, time, 7919 * seed++));
    if (bursts.length > 8) bursts.shift();
  }

  function draw(ctx, project, layer, guards, time) {
    if (layer === 'back') {
      for (const burst of bursts) { let gap = Math.max(0, time - burst.at) - burst.t; for (let i = 0; gap > 1e-6 && i < 60; i++) { const s = Math.min(1 / 60, gap); stepBurst(burst, s); gap -= s; } }
    }
    for (let i = bursts.length - 1; i >= 0; i--) if (time - bursts[i].at > breakLife) bursts.splice(i, 1);
    if (!guards.length && !bursts.length) return;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const item of [...guards, ...bursts]) {
      const [px, py] = project(item.x, item.y);
      x0 = Math.min(x0, px - 70); x1 = Math.max(x1, px + 70); y0 = Math.min(y0, py - 90); y1 = Math.max(y1, py + 40);
    }
    x0 = Math.floor(x0); y0 = Math.floor(y0);
    const w = Math.min(640, Math.ceil(x1) - x0), h = Math.min(640, Math.ceil(y1) - y0);
    if (!(w > 0 && h > 0)) return;
    if (!frame || frame.w !== w || frame.h !== h) { frame = createFrame(w, h, x0, y0); painter = new Painter(frame); }
    frame.ox = x0; frame.oy = y0; frame.color.fill(0); frame.light.fill(0);
    const p = painter.reset(), reduced = Boolean(reducedEffects.matches);
    for (const who of guards) { const [gx, gy] = project(who.x, who.y); p.place(gx, gy); drawOrbit(p, who, time, layer); }
    for (const burst of bursts) if (time >= burst.at) { const [gx, gy] = project(burst.x, burst.y); p.place(gx, gy); drawBurst(p, burst, layer); }
    p.place(0, 0);
    blit(ctx, frame, reduced ? .55 : .85);
  }

  return {draw, addBreak};
}
