/* Hiệu ứng Ngự Kiếm Phi Hồng, vẽ từng điểm ảnh bằng bộ vẽ pixel (viết lại theo pixelfx, MIT, xem pixel-fx/painter.js).
   Cách dựng hình theo pixelfx: bộ đệm màu + bộ đệm ánh sáng cộng dồn, dither Bayer khi mờ dần,
   hạt tính theo công thức kín (cùng hạt giống thì cùng hình), nhát trúng có khung hình ngôi sao
   "đập vào - nảy - lắng - vỡ", vòng xung kích vỡ thành cung, chớp sáng chéo và tia lửa.

   Nhịp chiêu: kiếm luân 20 thanh kết sau lưng và quay nhanh dần -> từng thanh rời vòng, vút lên rồi cắm chúi xuống
   điểm đã chốt (có vòng báo đỏ trên đất) -> rừng kiếm cắm trên đất -> kiếm trận nổ: cột sáng vàng, sóng xung kích,
   vết nứt, kiếm cắm vỡ tung. */
import {Painter, Rng, TAU, WHITE, createCompositor, createFrame, ease, hex, ramp, seg} from './pixel-fx/painter.js';
import {flyingSwordEffect, flyingSwordTiming, ringRadius} from '../skills/flying-sword.js';

export const JADE = ramp(['#06161c', '#0b2f36', '#105552', '#17806f', '#2fb08f', '#74dcb6', '#c8fff0', '#ffffff']);
export const GOLD = ramp(['#2a1206', '#5a2a0c', '#9a5414', '#d88c24', '#f6c24a', '#ffe9a0', '#fffbe6']);
export const DUST = ramp(['#2c3440', '#56606c', '#8c96a0', '#c4ccd2']);
export const WARN = ramp(['#4a0c10', '#a01c1c', '#ff4a3a', '#ffb09a']);
const HILT = hex('#3a2a2a');
const impactLife = .36, explosionLife = 1.15, maxSide = 640;

// ---------- mảnh hình dùng lại

// Một thanh kiếm nằm dọc trục x (mũi về +x), gốc ở giữa lưỡi; k phóng to cả thanh.
export function sword(p, {glow = 1, a = 1, ghost = false, k = 1.3, tipCut = 0} = {}) {
  const tip = 13.5 * k - tipCut, shoulder = Math.min(9 * k, tip);
  if (glow > 0) {
    p.glowLine(-8 * k, 0, tip, 0, 6, JADE[5], .4 * glow);
    p.glow(tip, 0, 6, JADE[6], .45 * glow);
  }
  p.poly([[-6 * k, -1.8 * k], [shoulder, -1.8 * k], [tip, 0], [shoulder, 1.8 * k], [-6 * k, 1.8 * k]],
    (x, y) => (y < -.4 * k ? JADE[6] : y > .8 * k ? JADE[3] : ghost ? JADE[5] : JADE[4]), a);
  p.line(-5 * k, 0, tip - 2, 0, WHITE, a);
  if (ghost) return;
  p.poly([[-8.2 * k, -4 * k], [-6 * k, -4 * k], [-6 * k, 4 * k], [-8.2 * k, 4 * k]], (x, y) => (y < 0 ? GOLD[5] : GOLD[3]), a);
  p.beam(-13 * k, 0, -8.6 * k, 0, 2.4 * k, HILT, a);
  p.circle(-14 * k, 0, 1.3 * k, GOLD[4], a);
  p.light(-14 * k, 0, GOLD[5], .6 * glow);
}

// Ngôi sao gai nhọn: cols là [viền, thân, trong, lõi] (theo crit-hit của pixelfx).
export function star(p, x, y, spikes, size, cols, squash = .78) {
  for (const s of spikes) {
    const L = s.len * size, W = s.w * size * .9, c = Math.cos(s.a), n = Math.sin(s.a);
    const tip = [x + c * L, y + n * L * squash], left = [x - n * W, y + c * W * squash], right = [x + n * W, y - c * W * squash];
    p.poly([tip, left, right], cols[1]);
    p.line(x, y, tip[0], tip[1], cols[2]);
  }
  p.circle(x, y, 3.4 * size, cols[2]);
  p.circle(x, y, 1.9 * size, cols[3]);
}

export function spikesFor(rng, count, short, long) {
  return Array.from({length:count}, (_, i) => ({a:(i / count) * TAU + rng.range(-.18, .18), len:rng.range(short, long), w:rng.range(1.4, 2.4)}));
}

// Tia lửa bay theo công thức kín: đầu trắng, thân màu, đuôi tối, kèm ánh sáng.
export function sparks(p, seed, count, x, y, t, {speed = [90, 260], life = [.18, .4], gravity = 260, drag = 3, aim = -Math.PI / 2, spread = Math.PI, colors = JADE} = {}) {
  const rng = new Rng(seed), n = colors.length;
  for (let i = 0; i < count; i++) {
    const angle = aim + rng.range(-spread, spread), v = rng.range(...speed), L = rng.range(...life), delay = rng.range(0, .03);
    const age = t - delay;
    if (age < 0 || age > L) continue;
    const f = (1 - Math.exp(-drag * age)) / drag, slow = Math.exp(-drag * age);
    const px = x + Math.cos(angle) * v * f, py = y + Math.sin(angle) * v * f * .8 + .5 * gravity * age * age;
    const vx = Math.cos(angle) * v * slow, vy = Math.sin(angle) * v * slow * .8 + gravity * age;
    const k = 1 - age / L, sp = Math.hypot(vx, vy) || 1, len = Math.min(8, sp / 40);
    for (let d = len; d >= 0; d -= .5) {
      const col = d < 1 ? WHITE : d < len * .5 ? colors[n - 2] : colors[n - 4];
      p.dot(px - (vx / sp) * d, py - (vy / sp) * d, col, (d < len * .5 ? 1 : 1.2 - d / len) * Math.min(1, k * 1.6));
    }
    p.light(px, py, colors[n - 3], .5 * k);
  }
}

// Mảnh vỡ xoay rơi xuống, nảy nhẹ trên mặt đất.
export function shards(p, seed, count, x, y, groundY, t, colors, power = 1) {
  const rng = new Rng(seed), n = colors.length;
  for (let i = 0; i < count; i++) {
    const angle = rng.range(-Math.PI * .95, -Math.PI * .05), v = rng.range(60, 170) * power, L = rng.range(.4, .7);
    if (t > L) continue;
    const px = x + Math.cos(angle) * v * t;
    let py = y + Math.sin(angle) * v * t + 240 * t * t;
    if (py > groundY) py = groundY - (py - groundY) * .25;
    const k = 1 - t / L, spin = t * rng.range(14, 24);
    p.dot(px, py, rng.chance(.5) ? colors[n - 2] : colors[n - 3], Math.min(1, k * 1.8));
    p.dot(px + Math.round(Math.cos(spin)), py + Math.round(Math.sin(spin)), colors[n - 4], k);
  }
}

// Bụi đá tung lên rồi tan.
export function dust(p, seed, count, x, y, t, spread = 14, life = .5) {
  const rng = new Rng(seed);
  for (let i = 0; i < count; i++) {
    const a = rng.range(0, TAU), d = rng.range(2, spread), L = life * rng.range(.6, 1);
    if (t > L) continue;
    const u = t / L;
    p.circle(x + Math.cos(a) * d * (.4 + u), y + Math.sin(a) * d * .45 * (.4 + u) - 10 * u, 1.5 + 3 * u, DUST[1 + (i % 3)], (1 - u) * .8);
  }
}

// ---------- kiếm luân sau lưng

function ringStrength(t) {
  const end = flyingSwordTiming.busy;
  return Math.min(seg(t, 0, .22), 1 - seg(t, end, end + .3));
}

// Vòng tầm trên đất quanh người thi triển: thấy rõ kiếm với tới đâu.
function drawRange(p, project, cast) {
  const k = ringStrength(cast.t);
  if (k <= 0) return;
  const [x, y] = project(cast.x, cast.y);
  const r = flyingSwordEffect.range * ease.outCubic(seg(cast.t, 0, .3));
  for (let i = 0; i < 48; i++) {
    if (i % 2) continue;
    const a0 = (i / 48) * TAU + cast.t * .4, a1 = a0 + TAU / 48;
    p.line(x + Math.cos(a0) * r, y + Math.sin(a0) * r, x + Math.cos(a1) * r, y + Math.sin(a1) * r, JADE[5], .55 * k);
  }
  p.glowEllipse(x, y, r, r, 4, JADE[4], .12 * k);
}

function drawRing(p, project, cast) {
  const k = ringStrength(cast.t);
  if (k <= 0) return;
  const [cx, cy] = project(cast.x, cast.y - 3, 50);
  const grow = ease.outBack(seg(cast.t, 0, .3));
  const R = ringRadius * grow, t = cast.t;
  const collapse = seg(t, flyingSwordTiming.busy - .05, flyingSwordTiming.busy + .2);

  // Nền sáng và lõi vàng.
  p.glow(cx, cy, R * 1.35, JADE[4], .22 * k);
  p.glow(cx, cy, 14 + 8 * collapse, GOLD[6], (.38 + .5 * collapse) * k);
  p.circle(cx, cy, 3.5, GOLD[6], k);
  // Tia sáng tỏa từ tâm, quay ngược chiều vòng kiếm.
  for (let i = 0; i < 16; i++) {
    const a = -t * 1.3 + (i / 16) * TAU, flicker = .55 + .45 * Math.sin(t * 17 + i * 3.1);
    const r0 = R * .12, r1 = R * (i % 2 ? .95 : 1.25);
    p.line(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, i % 2 ? JADE[5] : GOLD[5], u => k * flicker * (1 - u));
    if (i % 2 === 0) p.glowLine(cx, cy, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, 3, GOLD[5], .18 * k * flicker);
  }
  // Pháp trận phù văn: vòng vàng, vòng ngọc, nan hoa, vạch chia độ, phù văn chạy quanh.
  p.arc(cx, cy, R * .64, 2.2, 0, TAU, (u, v) => (v > .5 ? GOLD[5] : GOLD[3]), k);
  p.arc(cx, cy, R * .5, 1.2, 0, TAU, JADE[5], k);
  p.arc(cx, cy, R * .3, 1.6, 0, TAU, GOLD[4], k);
  for (let i = 0; i < 24; i++) {
    const a = t * .8 + (i / 24) * TAU;
    p.line(cx + Math.cos(a) * R * .31, cy + Math.sin(a) * R * .31, cx + Math.cos(a) * R * .49, cy + Math.sin(a) * R * .49, i % 3 ? JADE[3] : JADE[5], k);
  }
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * TAU, r0 = R * .64, r1 = R * (i % 3 ? .69 : .74);
    p.line(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, GOLD[4], k);
  }
  for (let i = 0; i < 18; i++) {
    const a = -t * 2.2 + (i / 18) * TAU;
    p.dot(cx + Math.cos(a) * R * .57, cy + Math.sin(a) * R * .57, i % 2 ? GOLD[6] : JADE[6], k);
  }
  // Kiếm trên vòng: mũi chỉ ra ngoài như nan bánh xe, bay vào từ xa khi kết luân.
  for (const blade of cast.blades) {
    if (blade.state !== 'ring' || blade.appear <= 0) continue;
    const [sx, sy] = project(blade.x, blade.y, blade.z);
    const a = Math.atan2(sy - cy, sx - cx);
    const reach = 1 + .9 * (1 - ease.outCubic(blade.appear));
    const bx = cx + (sx - cx) * reach * grow, by = cy + (sy - cy) * reach * grow;
    if (blade.appear < 1) {
      const ox = cx + Math.cos(a) * R * 1.9, oy = cy + Math.sin(a) * R * 1.9;
      p.beam(ox, oy, bx, by, 2, JADE[6], (1 - blade.appear) * k);
    }
    p.place(bx, by, false, a);
    sword(p, {glow:.7 * k, a:k * Math.min(1, blade.appear * 2), k:1.15});
    p.place(0, 0);
  }
  // Vàng lấp lánh bay quanh vòng.
  const rng = new Rng(311 + cast.id);
  for (let i = 0; i < 14; i++) {
    const a = rng.range(0, TAU) + t * rng.range(1, 3), r = R * rng.range(.7, 1.3), tw = .5 + .5 * Math.sin(t * 13 + i);
    p.dot(cx + Math.cos(a) * r, cy + Math.sin(a) * r, GOLD[6], k * tw);
    p.light(cx + Math.cos(a) * r, cy + Math.sin(a) * r, GOLD[5], .4 * k * tw);
  }
  if (collapse > 0 && collapse < 1) p.glow(cx, cy, 30 * (1 - collapse) + 10, WHITE, .6 * (1 - collapse));
}

// ---------- phóng, bay, cắm

// Vòng báo đỏ trên đất: điểm sắp có kiếm cắm xuống, co lại khi kiếm sắp chạm.
function drawMark(p, project, event, t) {
  if (t < event.t || t > event.until + .04) return;
  const u = seg(t, event.t, event.until);
  const [x, y] = project(event.x, event.y);
  const r = 15 - 5 * u;
  p.ellipseRing(x, y, r, r * .45, 1.3, u > .7 ? WARN[3] : WARN[2], .5 + .5 * u);
  p.ellipseRing(x, y, r * .45, r * .2, 1, WARN[1], .6 * u);
  p.light(x, y, WARN[2], .25 * u);
}

// Báo sớm trong lúc kết kiếm luân: vòng đỏ nhấp nháy dưới chân mục tiêu, sáng dần khi sắp phóng.
function drawEarlyWarning(p, project, cast) {
  const {summon} = flyingSwordEffect;
  if (cast.t >= summon || !cast.aimPoint) return;
  const point = cast.aimPoint();
  const [x, y] = project(point.x, point.y);
  const u = seg(cast.t, 0, summon), blink = .75 + .25 * Math.sin(cast.t * 26);
  const r = 20 - 6 * u;
  p.ellipseRing(x, y, r, r * .45, 2.2, WARN[2], (.65 + .35 * u) * blink);
  p.glowEllipse(x, y, r, r * .45, 4, WARN[2], .3 * blink);
  p.ellipseRing(x, y, r * .5, r * .22, 1, WARN[1], .5 * u);
  for (const side of [-1, 1]) p.line(x + side * (r + 2), y, x + side * (r + 6), y, WARN[3], .6 * u);
  p.light(x, y, WARN[2], .2 * u * blink);
}

function drawLaunch(p, project, event, t) {
  const age = t - event.t;
  if (age < 0 || age > .14) return;
  const k = 1 - age / .14;
  const [x, y] = project(event.x, event.y, event.z);
  p.circle(x, y, 2 + 4 * (1 - k), k > .5 ? WHITE : JADE[6], k);
  p.glow(x, y, 12, JADE[6], .6 * k);
}

function drawFlying(p, project, blade) {
  if (blade.state !== 'fly') return;
  const [x, y] = project(blade.x, blade.y, blade.z);
  const prev = blade.trail[2] ?? blade.trail[1] ?? blade.from;
  const [px, py] = project(prev.x, prev.y, prev.z);
  const angle = Math.atan2(y - py, x - px);
  const pts = blade.trail.map(point => project(point.x, point.y, point.z));
  const n = pts.length - 1;
  if (n > 0) {
    for (const [index, strength] of [[3, .5], [6, .28]]) {
      if (index > n) continue;
      p.place(pts[index][0], pts[index][1], false, angle);
      sword(p, {glow:0, a:strength, ghost:true});
      p.place(0, 0);
    }
    for (let i = 0; i < n; i++) {
      const u = i / n, [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
      p.beam(x0, y0, x1, y1, 5.4 * (1 - u) + 1, (s, v) => (v < .3 && u < .35 ? WHITE : u < .45 ? JADE[6] : u < .75 ? JADE[5] : JADE[4]), 1 - u * .9);
    }
    p.glowLine(pts[0][0], pts[0][1], pts[n][0], pts[n][1], 9, JADE[5], .5);
  }
  p.place(x, y, false, angle);
  sword(p);
  p.place(0, 0);
}

// Kiếm đã cắm xuống đất: chuôi chếch lên, lưỡi ngập một phần, rung nhẹ rồi vỡ khi kiếm trận nổ.
function drawStuck(p, project, cast, blade) {
  if (blade.state !== 'stuck') return;
  if (cast.explosion && cast.t - cast.explosion.t > .02) return;
  const [x, y] = project(blade.x, blade.y);
  const incoming = blade.from.x < blade.to.x ? -1 : 1;
  const tilt = Math.PI / 2 + incoming * (.18 + (blade.index % 3) * .07);
  const age = cast.t - (blade.at + flyingSwordEffect.flight);
  const quiver = age < .12 ? Math.sin(age * 90) * .08 * (1 - age / .12) : 0;
  p.place(x + ((blade.index * 5) % 7) - 3, y - 4 + ((blade.index * 3) % 5) - 2, false, tilt + quiver);
  sword(p, {glow:.55, k:1.15, tipCut:7});
  p.place(0, 0);
}

function drawImpact(p, project, event, t, reduced) {
  const age = t - event.t;
  if (age < 0 || age > impactLife) return;
  const [x, y] = project(event.x, event.y, 0);
  const rng = new Rng(event.seed);
  const spikes = spikesFor(rng, 7, 7, 12);
  const keys = [[0, 1.1, [JADE[6], WHITE, WHITE, WHITE]], [.03, 1.25, [JADE[3], JADE[5], JADE[6], WHITE]], [.06, .9, [JADE[2], JADE[4], JADE[5], JADE[6]]], [.09]];
  for (let i = 0; i < keys.length - 1; i++) if (age >= keys[i][0] && age < keys[i + 1][0]) star(p, x, y - 4, spikes, keys[i][1], keys[i][2], .5);
  const u = seg(age, 0, .25);
  if (u < 1) p.ellipseRing(x, y, 5 + 15 * ease.outCubic(u), (5 + 15 * ease.outCubic(u)) * .42, Math.max(1, 2.2 * (1 - u)), u < .3 ? WHITE : JADE[5], 1 - u);
  sparks(p, event.seed, reduced ? 4 : 9, x, y - 3, age, {speed:[80, 220], spread:1.2});
  if (!reduced) dust(p, event.seed + 9, 4, x, y, age, 10, .4);
  const pop = Math.exp(-age / .045);
  p.glow(x, y - 4, 20, JADE[5], .5 * pop + .05);
  p.glow(x, y - 4, 7, WHITE, .7 * pop);
}

// ---------- kiếm trận nổ

function drawExplosionBack(p, project, event, t, reduced) {
  const age = t - event.t;
  if (age < 0 || age > explosionLife) return;
  const [x, y] = project(event.x, event.y, 0);
  const R = flyingSwordEffect.explosionRadius;
  const u = seg(age, 0, .45), k = 1 - seg(age, .5, explosionLife);
  // Ấn trận vàng nở trên đất, vạch nan sáng.
  const rx = R * .5 + R * 1.3 * ease.outCubic(u), ry = rx * .42;
  p.ellipseRing(x, y, rx, ry, 2.6, v => (v > .5 ? GOLD[5] : GOLD[3]), k);
  p.ellipseRing(x, y, rx * .7, ry * .7, 1.4, JADE[5], k * .9);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + .2, ca = Math.cos(a), sa = Math.sin(a);
    p.line(x + ca * rx * .35, y + sa * ry * .35, x + ca * rx * .7, y + sa * ry * .7, i % 2 ? GOLD[5] : JADE[6], k);
  }
  // Vết nứt tối tỏa ra trên mặt đất, viền sáng nóng lúc đầu.
  const rng = new Rng(event.seed + 40);
  const crackK = 1 - seg(age, .4, explosionLife);
  for (let i = 0; i < (reduced ? 6 : 10); i++) {
    let a = rng.range(0, TAU), px = x, py = y;
    const segments = 4 + Math.floor(rng.range(0, 3)), grow = ease.outCubic(seg(age, 0, .12));
    for (let s = 0; s < segments; s++) {
      a += rng.range(-.5, .5);
      const len = rng.range(5, 10) * grow, nx = px + Math.cos(a) * len, ny = py + Math.sin(a) * len * .45;
      p.line(px, py, nx, ny, DUST[0], crackK);
      if (age < .35) p.line(px, py - 1, nx, ny - 1, GOLD[4], (1 - age / .35) * crackK);
      px = nx; py = ny;
    }
  }
  // Sóng xung kích quét trên đất.
  const w = seg(age, 0, .4);
  if (w < 1) {
    const r = 10 + R * 2.2 * ease.outCubic(w);
    p.ellipseRing(x, y, r, r * .42, Math.max(1, 4 * (1 - w)), w < .2 ? WHITE : w < .5 ? GOLD[5] : GOLD[3], 1 - w);
    p.glowEllipse(x, y, r, r * .42, 8, GOLD[4], .5 * (1 - w));
  }
  p.glowEllipse(x, y, rx, ry, 9, GOLD[4], .45 * k);
}

function drawExplosionFront(p, project, cast, event, t, reduced) {
  const age = t - event.t;
  if (age < 0 || age > explosionLife) return;
  const [x, y] = project(event.x, event.y, 14);
  const [, groundY] = project(event.x, event.y, 0);
  const R = flyingSwordEffect.explosionRadius;
  const rng = new Rng(event.seed);

  // Cột sáng vàng dựng đứng trong vùng nổ (mọc nhanh rồi tan), như rừng kiếm quang.
  for (let i = 0; i < (reduced ? 10 : 22); i++) {
    const a = rng.range(0, TAU), d = R * Math.sqrt(rng.next()), h = rng.range(30, 95), delay = rng.range(0, .1), life = rng.range(.35, .6);
    const local = age - delay;
    if (local < 0 || local > life) continue;
    const grow = ease.outCubic(seg(local, 0, .1)), fade = 1 - local / life;
    const bx = x + Math.cos(a) * d, by = groundY + Math.sin(a) * d * .42;
    p.line(bx, by, bx, by - h * grow, v => (v > .7 ? WHITE : v > .35 ? GOLD[5] : GOLD[3]), v => fade * (1 - v * .8));
    p.glowLine(bx, by, bx, by - h * grow, 3, GOLD[5], .22 * fade);
  }
  // Ngôi sao lớn đập vào, nảy, lắng, vỡ.
  const spikes = spikesFor(rng, 14, 16, 26);
  spikes.slice().sort((a, b) => b.len - a.len).slice(0, 3).forEach(spike => { spike.len *= 1.4; });
  const keys = [[0, 1, [GOLD[5], WHITE, WHITE, WHITE]], [.035, 1.35, [GOLD[2], GOLD[4], GOLD[5], WHITE]],
    [.07, 1.08, [JADE[2], JADE[4], GOLD[5], WHITE]], [.105, 1.22, [JADE[1], JADE[2], JADE[3], JADE[5]]], [.14]];
  for (let i = 0; i < keys.length - 1; i++) if (age >= keys[i][0] && age < keys[i + 1][0]) star(p, x, y, spikes, keys[i][1], keys[i][2]);
  // Vòng xung kích phồng lên rồi vỡ thành các cung bay ra.
  const u = seg(age, .03, .45);
  if (u > 0 && u < 1) {
    const r = 12 + 52 * ease.outCubic(u), th = Math.max(1, 4.4 * (1 - u) ** 1.2), broken = seg(u, .15, .6);
    const col = u < .15 ? WHITE : u < .35 ? GOLD[5] : u < .6 ? GOLD[4] : JADE[4];
    for (let i = 0; i < 9; i++) {
      const a0 = (i / 9) * TAU + broken * .25, span = (TAU / 9) * (1 - broken * .55);
      p.arc(x, y, r + broken * 8, th, a0, a0 + span, col, u < .6 ? 1 : (1 - u) / .4);
    }
  }
  // Chớp sáng chéo nở ra khi ngôi sao sụp.
  const f = (age - .04) / .32;
  if (f > 0 && f < 1) {
    const L = 96 * (1 - f) ** 1.3;
    for (const [dx, dy, len] of [[1, 0, L], [0, 1, L * .5], [.7, .7, L * .2], [.7, -.7, L * .2]]) {
      for (const s of [-1, 1]) {
        for (let d = 1; d <= len; d++) {
          const q = d / len;
          p.dot(x + s * dx * d, y + s * dy * d, q < .35 ? WHITE : q < .7 ? GOLD[5] : GOLD[4], q < .7 ? 1 : (1 - f) * (1.6 - q));
        }
      }
    }
    p.glowLine(x - L, y, x + L, y, 7, GOLD[5], .6 * (1 - f));
  }
  // Kiếm cắm trên đất vỡ tung thành mảnh ngọc.
  for (const blade of cast.blades) {
    if (blade.state !== 'stuck') continue;
    const [bx, by] = project(blade.x, blade.y);
    shards(p, event.seed + blade.index * 7, reduced ? 2 : 4, bx, by - 8, by, age, JADE, .8);
  }
  sparks(p, event.seed + 1, reduced ? 16 : 44, x, y, age, {speed:[160, 460], life:[.25, .6], colors:GOLD});
  sparks(p, event.seed + 2, reduced ? 6 : 18, x, y, age, {speed:[60, 200], life:[.4, .8], gravity:-90, drag:2, colors:JADE});
  if (!reduced) dust(p, event.seed + 3, 16, x, groundY, age, R * .9, .9);
  shards(p, event.seed + 4, reduced ? 4 : 12, x, y, groundY, age, GOLD, 1.3);
  const pop = Math.exp(-age / .07);
  p.glow(x, y, 120, GOLD[5], .32 * pop);
  p.glow(x, y, 60, GOLD[4], .5 * pop + .1 * (1 - seg(age, 0, .7)));
  p.glow(x, y, 18, WHITE, .85 * pop);
}

/** Bộ vẽ cho mọi lần thi triển đang hiện trên màn (của mình và của người khác). */
export function createFlyingSwordFx(reducedEffects = {}) {
  const blit = createCompositor();
  let frame, painter;

  function bounds(casts, project) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    const grow = (x, y, z, pad, up = pad) => {
      const [px, py] = project(x, y, z);
      x0 = Math.min(x0, px - pad); x1 = Math.max(x1, px + pad);
      y0 = Math.min(y0, py - up); y1 = Math.max(y1, py + pad);
    };
    for (const cast of casts) {
      if (ringStrength(cast.t) > 0) { grow(cast.x, cast.y, 50, ringRadius * 2.1); grow(cast.x, cast.y, 0, flyingSwordEffect.range + 6); }
      for (const blade of cast.blades) if (blade.state !== 'ring') grow(blade.x, blade.y, blade.z, 30, 40);
      for (const event of cast.events) {
        if (event.type === 'explosion') grow(event.x, event.y, 0, 130, 150);
        else if (event.type === 'impact' || event.type === 'mark') grow(event.x, event.y, 0, 30, 40);
      }
    }
    x0 = Math.floor(x0); y0 = Math.floor(y0);
    return {x0, y0, w:Math.min(maxSide, Math.ceil(x1) - x0), h:Math.min(maxSide, Math.ceil(y1) - y0)};
  }

  function prepare(region) {
    if (!frame || frame.w !== region.w || frame.h !== region.h) {
      frame = createFrame(region.w, region.h, region.x0, region.y0);
      painter = new Painter(frame);
    }
    frame.ox = region.x0; frame.oy = region.y0;
    frame.color.fill(0);
    frame.light.fill(0);
    return painter.reset();
  }

  function draw(ctx, project, layer, casts) {
    if (!casts.length) return;
    const reduced = Boolean(reducedEffects.matches);
    const region = bounds(casts, project);
    if (!(region.w > 0 && region.h > 0)) return;
    const p = prepare(region);
    for (const cast of casts) {
      if (layer === 'back') {
        drawRange(p, project, cast);
        drawRing(p, project, cast);
        drawEarlyWarning(p, project, cast);
        for (const event of cast.events) {
          if (event.type === 'mark') drawMark(p, project, event, cast.t);
          else if (event.type === 'explosion') drawExplosionBack(p, project, event, cast.t, reduced);
        }
        continue;
      }
      for (const event of cast.events) if (event.type === 'launch') drawLaunch(p, project, event, cast.t);
      for (const blade of cast.blades) drawStuck(p, project, cast, blade);
      for (const event of cast.events) if (event.type === 'impact') drawImpact(p, project, event, cast.t, reduced);
      for (const blade of cast.blades) drawFlying(p, project, blade);
      for (const event of cast.events) if (event.type === 'explosion') drawExplosionFront(p, project, cast, event, cast.t, reduced);
    }
    blit(ctx, frame, reduced ? .6 : 1);
  }

  return {draw};
}

// Hạt giống cho từng nhát để tia lửa mỗi lần khác nhau nhưng vẽ lại vẫn y hệt.
export function seedEvents(cast) {
  for (const event of cast.events) event.seed ??= ((cast.id * 131 + (event.blade ?? 29) * 17 + Math.round(event.t * 1000)) >>> 0) || 1;
}
