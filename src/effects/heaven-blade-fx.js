/* Hiệu ứng Thiên Kiếm Trảm, vẽ bằng bộ vẽ pixel (viết lại theo pixelfx, MIT, xem pixel-fx/painter.js).
   46 thanh kiếm bay xoáy về lắp thành cự kiếm trên đầu (từ mũi lên chuôi, mỗi thanh khớp vào thì lóe sáng),
   cự kiếm rực sáng ngả ra sau rồi bổ xuống dải đất phía trước, dải nổ nối tiếp từ gần ra xa với cột sáng,
   rãnh nứt cháy vàng, rồi cự kiếm vỡ tung thành 46 thanh văng ra cắm hai bên rãnh. */
import {Painter, Rng, TAU, WHITE, clamp, createCompositor, createFrame, ease, seg} from './pixel-fx/painter.js';
import {DUST, GOLD, JADE, WARN, dust, sparks, spikesFor, star} from './flying-sword-fx.js';
import {drawSwordSprite} from './sword-sprite.js';
import {heavenBladeEffect, heavenBladeTiming} from '../skills/heaven-blade.js';

const L = 88, pivotZ = 32, smallScale = .42;
const thetaEnd = Math.acos(-pivotZ / L);
const maxSide = 720;

// Seed nhỏ thì vài số đầu của xorshift lệch hẳn về một phía: trộn seed rồi bỏ vài số đầu.
function rngFor(seed) {
  const rng = new Rng(Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) ^ (seed >>> 13));
  for (let i = 0; i < 4; i++) rng.next();
  return rng;
}

// Vị trí 46 thanh trong cự kiếm, theo (s dọc từ chuôi tới mũi, w ngang), kèm góc của thanh so với trục cự kiếm.
const slots = (() => {
  const list = [];
  for (let row = 0; row < 17; row++) {                       // lưỡi: 34 thanh, hai cột, vuốt nhọn về mũi
    const s = L - 10 - row * 3.5, narrow = row < 3;
    list.push({s, w:narrow ? -1.5 : -4, rot:0, order:row * 2});
    list.push({s:s - 2, w:narrow ? 1.5 : 4, rot:0, order:row * 2 + 1});
  }
  for (let i = 0; i < 8; i++) list.push({s:16, w:(i - 3.5) * 3.2, rot:Math.PI / 2, order:34 + i}); // chắn kiếm: 8 thanh nằm ngang
  for (let i = 0; i < 4; i++) list.push({s:11 - i * 3, w:i % 2 ? 1.5 : -1.5, rot:Math.PI, order:42 + i}); // chuôi: 4 thanh bó lại
  return list;
})();

function thetaAt(t) {
  const {gather, raised, strike} = heavenBladeTiming;
  if (t < gather) return 0;
  if (t < raised) return -.32 * ease.outCubic(seg(t, gather, raised));
  if (t < strike) return -.32 + (thetaEnd + .32) * ease.inCubic(seg(t, raised, strike));
  return thetaEnd;
}

// Toạ độ thế giới (x, y, z) của điểm (s dọc, w ngang) trên cự kiếm ở góc θ. Chiều ngang trên màn hình lấy vuông góc với trục.
function bladeFrame(cast, project, theta) {
  const {aim} = cast;
  const px = cast.x - aim.x * 4, py = cast.y - aim.y * 4 - 2;
  const P = project(px, py, pivotZ);
  const tip = [px + aim.x * Math.sin(theta) * L, py + aim.y * Math.sin(theta) * L, pivotZ + Math.cos(theta) * L];
  const T = project(tip[0], tip[1], Math.max(-4, tip[2]));
  let ax = T[0] - P[0], ay = T[1] - P[1];
  const len = Math.hypot(ax, ay) || 1;
  ax /= len; ay /= len;
  const scale = len / L;                                     // trục bị nhìn nghiêng thì ngắn lại
  return {P, T, ax, ay, nx:-ay, ny:ax, scale, at:(s, w) => [P[0] + ax * s * scale + -ay * w, P[1] + ay * s * scale + ax * w]};
}

function spawnPoint(cast, project, slot, index) {
  const rng = rngFor(cast.id * 53 + index * 97 + 11);
  const a = rng.range(0, TAU), r = rng.range(80, 130), z = rng.range(10, 100);
  return {pos:project(cast.x + Math.cos(a) * r, cast.y + Math.sin(a) * r * .6, z), spin:rng.range(-1, 1)};
}

function arrival(index) {
  const order = slots[index].order;
  return .08 + (order / (slots.length - 1)) * (heavenBladeEffect.gather - .14);
}

// ---------- dải báo trên đất

function drawLane(p, project, cast) {
  const {strike} = heavenBladeTiming;
  if (cast.t > strike + .05) return;
  const {aim} = cast, {length, halfWidth} = heavenBladeEffect;
  const u = seg(cast.t, 0, strike * .8), k = clamp(cast.t / .12);
  const corner = (s, w) => project(cast.x + aim.x * s - aim.y * w, cast.y + aim.y * s + aim.x * w);
  const reach = length * ease.outCubic(u);
  const a = corner(0, -halfWidth), b = corner(reach, -halfWidth), c = corner(reach, halfWidth), d = corner(0, halfWidth);
  p.poly([a, b, c, d], WARN[1], .18 * k);
  for (const [s0, s1] of [[a, b], [d, c]]) p.line(s0[0], s0[1], s1[0], s1[1], WARN[2], .85 * k);
  p.line(b[0], b[1], c[0], c[1], WARN[3], k);
  // vạch mũi tên chạy dọc dải ra xa
  for (let i = 0; i < 5; i++) {
    const s = ((cast.t * 160 + i * 34) % reach);
    const l = corner(s, -halfWidth * .55), m = corner(s + 7, 0), r = corner(s, halfWidth * .55);
    p.line(l[0], l[1], m[0], m[1], WARN[3], .7 * k);
    p.line(r[0], r[1], m[0], m[1], WARN[3], .7 * k);
  }
  p.glowLine(corner(0, 0)[0], corner(0, 0)[1], corner(reach, 0)[0], corner(reach, 0)[1], halfWidth, WARN[2], .12 * k);
}

// ---------- cự kiếm

function drawGiant(p, project, cast) {
  const {gather, raised, strike} = heavenBladeTiming;
  const shatterAt = strike + .1;
  if (cast.t > shatterAt) return;
  const theta = thetaAt(cast.t), F = bladeFrame(cast, project, theta);
  const formed = seg(cast.t, gather - .1, gather + .05), charge = seg(cast.t, gather, raised);
  // Vệt quét khi bổ xuống: các vị trí trước đó của lưỡi, sáng trắng rồi ngọc.
  if (cast.t > raised) {
    for (let i = 1; i <= 6; i++) {
      const back = thetaAt(cast.t - i * .02), G = bladeFrame(cast, project, back), fade = 1 - i / 7;
      p.beam(G.at(24, 0)[0], G.at(24, 0)[1], G.T[0], G.T[1], 12 * fade + 2, (s, v) => (v < .35 ? WHITE : JADE[6]), .55 * fade);
    }
  }
  // Thân sáng của cự kiếm (khi đã lắp đủ): quầng sáng lớn, lõi trắng ngọc, viền vàng, tia sáng tỏa.
  if (formed > 0) {
    const base = F.at(20, 0), tip = F.T, glowK = formed * (.6 + .6 * charge);
    p.glowLine(base[0], base[1], tip[0], tip[1], 26, JADE[4], .45 * glowK);
    p.glowLine(base[0], base[1], tip[0], tip[1], 12, JADE[6], .55 * glowK);
    const left = F.at(20, -7), right = F.at(20, 7), tl = F.at(L - 12, -5), tr = F.at(L - 12, 5);
    p.poly([left, tl, tip, tr, right], (x, y) => JADE[5], .35 * formed);
    p.beam(base[0], base[1], tip[0], tip[1], 3, WHITE, .8 * formed);
    for (const [s0, s1] of [[left, tl], [right, tr], [tl, tip], [tr, tip]]) p.line(s0[0], s0[1], s1[0], s1[1], GOLD[5], formed);
    const g0 = F.at(16, -15), g1 = F.at(16, 15);
    p.glowLine(g0[0], g0[1], g1[0], g1[1], 6, GOLD[5], .5 * formed);
    // tia sáng tỏa từ thân khi tụ lực
    for (let i = 0; i < 10; i++) {
      const s = 24 + i * 5.8, side = i % 2 ? 1 : -1, flick = .5 + .5 * Math.sin(cast.t * 30 + i * 2.1);
      const [sx, sy] = F.at(s, side * 8), len = (10 + 14 * charge) * flick;
      p.line(sx, sy, sx + F.nx * side * len, sy + F.ny * side * len, i % 3 ? JADE[6] : GOLD[6], u => formed * flick * (1 - u));
    }
    p.glow(tip[0], tip[1], 16 + 10 * charge, WHITE, .5 * formed * (.5 + charge));
    p.glow(F.P[0], F.P[1], 22, GOLD[5], .4 * formed * charge);
  }
  // 46 thanh kiếm nhỏ: bay xoáy về rồi khớp vào vị trí trên cự kiếm.
  slots.forEach((slot, index) => {
    const arrive = arrival(index), start = arrive - .32;
    if (cast.t < start) return;
    const [sx, sy] = F.at(slot.s, slot.w);
    const angle = Math.atan2(F.ay, F.ax) + slot.rot;
    if (cast.t < arrive) {
      const {pos, spin} = spawnPoint(cast, project, slot, index);
      const e = ease.inCubic(seg(cast.t, start, arrive)), swirl = (1 - e) * 2.2 * spin;
      const cx = F.P[0], cy = F.P[1] - 40;
      const ox = pos[0] - cx, oy = pos[1] - cy;
      const rx = cx + ox * Math.cos(swirl) - oy * Math.sin(swirl), ry = cy + ox * Math.sin(swirl) + oy * Math.cos(swirl);
      const x = rx + (sx - rx) * e, y = ry + (sy - ry) * e;
      const prevE = ease.inCubic(seg(cast.t - .03, start, arrive));
      const px = rx + (sx - rx) * prevE, py = ry + (sy - ry) * prevE;
      p.beam(px, py, x, y, 2, JADE[6], .8);
      drawSwordSprite(p, x, y, Math.atan2(y - py, x - px) || angle, {scale:smallScale, glow:.7});
      return;
    }
    drawSwordSprite(p, sx, sy, angle, {scale:smallScale, glow:.25});
    const snap = cast.t - arrive;
    if (snap < .08) p.glow(sx, sy, 10, WHITE, .8 * (1 - snap / .08));
  });
}

// ---------- chém trúng: dải nổ, rãnh nứt, kiếm vỡ

function drawStrike(p, project, cast, reduced) {
  const {strike, ripple} = heavenBladeTiming;
  const age = cast.t - strike;
  if (age < 0) return;
  const {aim} = cast, {length, halfWidth} = heavenBladeEffect;
  const at = (s, w = 0, z = 0) => project(cast.x + aim.x * s - aim.y * w, cast.y + aim.y * s + aim.x * w, z);
  // rãnh nứt cháy vàng dọc dải
  const grow = clamp(age / ripple), fade = 1 - seg(age, .7, 1.25);
  if (fade > 0) {
    const rng = rngFor(cast.id * 7 + 3);
    let prev = at(4);
    for (let i = 1; i <= 24; i++) {
      const s = 4 + (length - 4) * i / 24;
      if (s > length * grow + 4) break;
      const next = at(s, rng.range(-3, 3));
      p.beam(prev[0], prev[1], next[0], next[1], 3, DUST[0], fade);
      p.line(prev[0], prev[1] - 1, next[0], next[1] - 1, age < .5 ? GOLD[5] : GOLD[3], fade);
      prev = next;
    }
    const a0 = at(4), a1 = at(length * grow);
    p.glowLine(a0[0], a0[1], a1[0], a1[1], 8, GOLD[4], .45 * fade * (1 - seg(age, 0, .6)));
  }
  // dải nổ nối tiếp từ gần ra xa
  const blasts = 7;
  for (let k = 0; k < blasts; k++) {
    const local = age - (k / blasts) * ripple;
    if (local < 0 || local > .9) continue;
    const s = (k + .5) / blasts * length, [x, y] = at(s, 0, 8), [, gy] = at(s);
    const seed = cast.id * 131 + k * 17 + 5, rng = rngFor(seed);
    const spikes = spikesFor(rng, 9, 9, 15);
    const keys = [[0, 1.1, [GOLD[5], WHITE, WHITE, WHITE]], [.035, 1.25, [GOLD[2], GOLD[4], GOLD[5], WHITE]], [.07, .95, [JADE[2], JADE[4], JADE[5], WHITE]], [.1]];
    for (let i = 0; i < keys.length - 1; i++) if (local >= keys[i][0] && local < keys[i + 1][0]) star(p, x, y, spikes, keys[i][1], keys[i][2], .6);
    for (let j = 0; j < (reduced ? 2 : 4); j++) {
      const w = rng.range(-halfWidth, halfWidth), h = rng.range(30, 80), life = rng.range(.3, .5);
      if (local > life) continue;
      const [bx, by] = at(s + rng.range(-8, 8), w), g = ease.outCubic(seg(local, 0, .08)), f = 1 - local / life;
      p.line(bx, by, bx, by - h * g, v => (v > .7 ? WHITE : v > .35 ? GOLD[5] : GOLD[3]), v => f * (1 - v * .8));
    }
    sparks(p, seed, reduced ? 5 : 12, x, y, local, {speed:[110, 300], colors:GOLD});
    if (!reduced) dust(p, seed + 1, 5, x, gy, local, halfWidth, .6);
    const pop = Math.exp(-local / .06);
    p.glow(x, y, 30, GOLD[5], .55 * pop);
    p.glow(x, y, 9, WHITE, .8 * pop);
  }
  // cự kiếm vỡ: 46 thanh văng ra rồi cắm hai bên rãnh, mờ dần
  const shatter = age - .1;
  if (shatter >= 0) {
    const F = bladeFrame(cast, project, thetaEnd);
    slots.forEach((slot, index) => {
      const rng = rngFor(cast.id * 211 + index * 13);
      const [sx, sy] = F.at(slot.s, slot.w);
      const land = at(rng.range(10, length), (rng.chance(.5) ? 1 : -1) * rng.range(halfWidth + 2, halfWidth + 22));
      const fly = clamp(shatter / .35), e = ease.outCubic(fly), arc = Math.sin(Math.PI * fly) * 40;
      const x = sx + (land[0] - sx) * e, y = sy + (land[1] - 6 - sy) * e - arc;
      const life = 1 - seg(shatter, .55, 1.05);
      if (life <= 0) return;
      const spin = fly < 1 ? shatter * rng.range(10, 18) : Math.PI / 2 + rng.range(-.25, .25);
      drawSwordSprite(p, x, y, spin, {scale:smallScale, a:life, glow:.3 * life, tipCut:fly < 1 ? 0 : 10});
    });
  }
  const flash = Math.exp(-age / .05);
  const [fx, fy] = at(length * .3, 0, 10);
  p.glow(fx, fy, 110, WHITE, .35 * flash);
}

export function createHeavenBladeFx(reducedEffects = {}) {
  const blit = createCompositor();
  let frame, painter;

  function bounds(casts, project) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    const grow = (x, y, z, pad) => {
      const [px, py] = project(x, y, z);
      x0 = Math.min(x0, px - pad); x1 = Math.max(x1, px + pad); y0 = Math.min(y0, py - pad); y1 = Math.max(y1, py + pad);
    };
    for (const cast of casts) {
      grow(cast.x, cast.y, 0, 150);
      grow(cast.x, cast.y, pivotZ + L, 40);
      grow(cast.x + cast.aim.x * heavenBladeEffect.length, cast.y + cast.aim.y * heavenBladeEffect.length, 0, 70);
      grow(cast.x + cast.aim.x * heavenBladeEffect.length, cast.y + cast.aim.y * heavenBladeEffect.length, 90, 40);
    }
    x0 = Math.floor(x0); y0 = Math.floor(y0);
    return {x0, y0, w:Math.min(maxSide, Math.ceil(x1) - x0), h:Math.min(maxSide, Math.ceil(y1) - y0)};
  }

  function draw(ctx, project, layer, casts) {
    if (!casts.length) return;
    const reduced = Boolean(reducedEffects.matches), region = bounds(casts, project);
    if (!(region.w > 0 && region.h > 0)) return;
    if (!frame || frame.w !== region.w || frame.h !== region.h) { frame = createFrame(region.w, region.h, region.x0, region.y0); painter = new Painter(frame); }
    frame.ox = region.x0; frame.oy = region.y0; frame.color.fill(0); frame.light.fill(0);
    const p = painter.reset();
    for (const cast of casts) {
      if (layer === 'back') { drawLane(p, project, cast); continue; }
      drawGiant(p, project, cast);
      drawStrike(p, project, cast, reduced);
    }
    blit(ctx, frame, reduced ? .6 : 1);
  }

  return {draw};
}
