import {Rng, TAU, WHITE, hex, ramp} from './painter.js';
import {drawSwordSprite} from '../sword-sprite.js';

export const JADE = ramp(['#06161c', '#0b2f36', '#105552', '#17806f', '#2fb08f', '#74dcb6', '#c8fff0', '#ffffff']);
export const GOLD = ramp(['#2a1206', '#5a2a0c', '#9a5414', '#d88c24', '#f6c24a', '#ffe9a0', '#fffbe6']);
export const DUST = ramp(['#2c3440', '#56606c', '#8c96a0', '#c4ccd2']);
export const WARN = ramp(['#4a0c10', '#a01c1c', '#ff4a3a', '#ffb09a']);
const HILT = hex('#3a2a2a');

// ---------- mảnh hình dùng lại

// Kiếm sprite pixel art (sword-sprite.js) tại gốc và hướng đang đặt trên bộ vẽ (p.place); dùng cho Ngự Kiếm,
// Kiếm Vực. k cùng thang với sword() bên dưới (1 ≈ 28 điểm ảnh), tipCut bỏ phần mũi cho kiếm cắm xuống đất.
export function spriteSword(p, {glow = 1, a = 1, ghost = false, k = 1.3, tipCut = 0} = {}) {
  const angle = Math.atan2(p.sn, p.cs * p.fx);
  drawSwordSprite(p, p.tx, p.ty, angle, {scale:k * .6, a, ghost:ghost ? JADE[6] : 0, tipCut:tipCut / (k * .6), glow});
}

// Mũi kiếm về +x. k phóng to cả thanh, bladeLength chỉ kéo dài lưỡi từ chắn tay.
export function sword(p, {glow = 1, a = 1, ghost = false, k = 1.3, tipCut = 0, bladeLength = 1} = {}) {
  const tip = (19.5 * bladeLength - 6) * k - tipCut;
  const shoulder = Math.min((15 * bladeLength - 6) * k, tip);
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
