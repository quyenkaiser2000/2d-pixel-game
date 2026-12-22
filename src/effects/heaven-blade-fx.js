/* Hiệu ứng Thiên Kiếm Trảm. Vẽ bằng bộ vẽ pixel và hệ hạt viết lại theo pixelfx (MIT, xem pixel-fx/painter.js,
   pixel-fx/sim.js, pixel-fx/melee.js); nhát bổ và va chạm làm theo công thức "Heavy cleave" và "Ground slam" của
   pixelfx (https://github.com/patch-gg/pixelfx, src/fx/melee/heavy-cleave.js, src/fx/impacts/ground-slam.js).

   Thứ tự: 46 thanh kiếm bay xoáy về (mỗi thanh kéo vệt sáng), khớp từ mũi lên chuôi thành cự kiếm trên đầu;
   cự kiếm tụ lực, ngả ra sau rồi bổ xuống, để lại vệt lưỡi liềm nguội dần từ trắng sang ngọc;
   chạm đất: sao nổ trắng, sàn nóng chảy, sóng xung kích, đá và sạn văng, bụi lăn hai phía;
   dải đất nổ nối tiếp từ gần ra xa (cột sáng, tia lửa, rãnh nứt cháy rồi nguội);
   cuối cùng cự kiếm tách lại thành 46 thanh, vút lên rồi lượn về xoáy quanh người thi triển và tan thành hạt sáng. */
import {Painter, Rng, TAU, WHITE, canvasViewport, outsideViewport, clamp, createCompositor, createFrame, ease, hex, mix, rand, seg, smooth, clearFrame, resizeFrame} from './pixel-fx/painter.js';
import {P, Particles, band, sparkle} from './pixel-fx/sim.js';
import {GroundImpact} from './pixel-fx/ground-impact.js';
import {GOLD, JADE, WARN} from './pixel-fx/sword-art.js';
import {bake} from './pixel-fx/bake.js';
import {drawSwordSprite} from './sword-sprite.js';
import {heavenBladeEffect, heavenBladeTiming} from '../skills/heaven-blade.js';

// Kiếm nhỏ khớp thành cự kiếm dài slotLength, rồi lúc lấy đà cự kiếm vươn tới giantLength, gần trọn dải chém.
const slotLength = 88, giantLength = 145, pivotZ = 32, smallScale = .42, n = JADE.length;
// Cỡ kiếm của chiêu: kiếm thường, và các bậc nhỏ dần lúc kiếm bay về.
export const heavenBladeSwordScales = [smallScale, .35, .3, .25];
const thetaEnd = Math.acos(-pivotZ / giantLength);
const maxSide = 720;
const ST = {dark:hex('#25222b')};
const QI = JADE.slice(0, 7);
const flyBack = {start:.1, travel:.62, orbit:.22};

// Gốc màn hình của lần thi triển đang vẽ: kiếm (sprite) cần toạ độ màn hình tuyệt đối.
const origin = {x:0, y:0};
const sword = (p, x, y, angle, opts) => drawSwordSprite(p, origin.x + x, origin.y + y, angle, opts);

// 46 vị trí trên cự kiếm theo (s dọc từ chuôi tới mũi, w ngang), góc thanh so với trục, và thứ tự khớp (mũi trước).
const slots = (() => {
  const list = [];
  for (let row = 0; row < 17; row++) {                       // lưỡi: 34 thanh, hai cột, vuốt nhọn về mũi
    const s = slotLength - 10 - row * 3.5, narrow = row < 3;
    list.push({s, w:narrow ? -1.5 : -4, rot:0, order:row * 2});
    list.push({s:s - 2, w:narrow ? 1.5 : 4, rot:0, order:row * 2 + 1});
  }
  for (let i = 0; i < 8; i++) list.push({s:16, w:(i - 3.5) * 3.2, rot:Math.PI / 2, order:34 + i}); // chắn kiếm: 8 thanh nằm ngang
  for (let i = 0; i < 4; i++) list.push({s:11 - i * 3, w:i % 2 ? 1.5 : -1.5, rot:Math.PI, order:42 + i}); // chuôi: 4 thanh bó lại
  return list;
})();

const arrival = index => .08 + (slots[index].order / (slots.length - 1)) * (heavenBladeEffect.gather - .14);

function thetaAt(t) {
  const {gather, raised, strike} = heavenBladeTiming;
  if (t < gather) return 0;
  if (t < raised) return -.32 * ease.outCubic(seg(t, gather, raised));
  if (t < strike) return -.32 + (thetaEnd + .32) * ease.inQuad(seg(t, raised, strike));
  return thetaEnd;
}

function lengthAt(t) {
  const {gather, raised} = heavenBladeTiming;
  return slotLength + (giantLength - slotLength) * ease.outCubic(seg(t, gather, raised - .03));
}

// ---------- hình học, trong hệ toạ độ màn hình lấy gốc là chân người thi triển

const groundAt = (aim, s, w = 0, z = 0) => [aim.x * s - aim.y * w, aim.y * s + aim.x * w - z];

/** Cự kiếm ở góc θ (0 dựng đứng, dương là bổ về phía trước): gốc, mũi, trục trên màn hình. */
function bladeFrame(aim, theta, L = giantLength) {
  const P0 = groundAt(aim, -4, 0, pivotZ);
  P0[1] -= 2;
  const T = [P0[0] + aim.x * Math.sin(theta) * L, P0[1] + aim.y * Math.sin(theta) * L - Math.cos(theta) * L];
  let ax = T[0] - P0[0], ay = T[1] - P0[1];
  const len = Math.hypot(ax, ay) || 1;
  ax /= len; ay /= len;
  const k = len / L;
  return {P:P0, angle:Math.atan2(ay, ax), stretch:k, slot:s => s * L / slotLength, at:(s, w = 0) => [P0[0] + ax * s * k - ay * w, P0[1] + ay * s * k + ax * w]};
}

function createState(cast) {
  const {aim} = cast, {length, halfWidth} = heavenBladeEffect, {strike, ripple} = heavenBladeTiming;
  const R = new Rng(cast.id * 7919 + 17);
  const contact = giantLength * Math.sin(thetaEnd) - 30;
  const [cx, cy] = groundAt(aim, contact);
  const impacts = [new GroundImpact({seed:R.int(1, 1e9), at:strike, x:cx, y:cy, size:.7, pillars:0, hot:QI})];
  for (let k = 0; k < 7; k++) {
    const s = 18 + k * 24, [x, y] = groundAt(aim, s, R.range(-halfWidth * .5, halfWidth * .5));
    impacts.push(new GroundImpact({seed:R.int(1, 1e9), at:strike + (s / length) * ripple, x, y, size:.3, pillars:0, hot:QI}));
  }
  // Rãnh nứt: một đường chính lượn dọc dải, vài nhánh tẽ ra hai bên.
  const crack = [];
  for (let i = 0; i <= 28; i++) crack.push({s:6 + (length - 6) * i / 28, w:i ? R.range(-3, 3) : 0});
  const forks = Array.from({length:7}, () => {
    const at = R.int(3, 26), side = R.sign(), pts = [crack[at]];
    let s = crack[at].s, w = crack[at].w;
    for (let j = R.int(2, 4); j > 0; j--) { s += R.range(2, 5); w += side * R.range(2, 4); pts.push({s, w}); }
    return {pts, at:crack[at].s};
  });
  // Đường bay về của từng thanh: thanh ở chuôi tách trước, mũi tách sau.
  const returns = slots.map((slot, index) => ({
    delay:flyBack.start + (slots.length - 1 - slot.order) * .011 + R.range(0, .04),
    up:R.range(40, 95), side:R.sign() * R.range(25, 85), phase:(index / slots.length) * TAU, spin:R.sign(), vanished:false
  }));
  const spawns = slots.map(() => {
    const a = R.range(0, TAU), r = R.range(80, 130), z = R.range(10, 100);
    return {pos:[Math.cos(a) * r, Math.sin(a) * r * .6 - z], swirl:R.range(-1, 1)};
  });
  return {t:0, R, impacts, crack, forks, returns, spawns,
    ps:new Particles({rng:R, ground:() => Infinity, sparks:[WHITE, JADE[6], JADE[5], JADE[4]]})};
}

// ---------- các mảnh vẽ

function drawLane(p, cast) {
  const {strike} = heavenBladeTiming, {aim} = cast, {length, halfWidth} = heavenBladeEffect;
  if (cast.t > strike + .05) return;
  const u = ease.outCubic(seg(cast.t, 0, strike * .7)), k = clamp(cast.t / .12) * (1 - seg(cast.t, strike, strike + .05));
  const reach = cast.pvp ? length : length * u, c = (s, w) => groundAt(aim, s, w);
  const start = Number.isFinite(cast.startAt) ? -6 : 0;
  const a = c(start, -halfWidth), b = c(reach, -halfWidth), cc = c(reach, halfWidth), d = c(start, halfWidth);
  const fill = cast.pvp ? .13+.13*seg(cast.t, strike-.18, strike) : .3;
  p.poly([a, b, cc, d], WARN[0], fill * k);
  p.poly([a, b, cc, d], WARN[1], (cast.pvp ? .11 : .14) * k);
  for (const [s0, s1] of [[a, b], [d, cc]]) { p.line(s0[0], s0[1] + 1, s1[0], s1[1] + 1, WARN[0], .8 * k); p.line(s0[0], s0[1], s1[0], s1[1], WARN[2], k); }
  p.line(b[0], b[1], cc[0], cc[1], WARN[3], k);
  if (cast.pvp && cast.t<strike) {
    const left = c(reach*seg(cast.t,0,strike),-halfWidth);
    const right = c(reach*seg(cast.t,0,strike),halfWidth);
    p.line(...left,...right,WHITE,k);
  }
  if (Number.isFinite(cast.startAt)) {
    const close = ease.inQuad(seg(cast.t, strike - .3, strike));
    for (const side of [-1, 1]) {
      const left = c(0, side * (halfWidth + 3));
      const right = c(reach, side * (halfWidth + 3));
      p.line(...left, ...right, ST.dark, (.45 + close * .4) * k);
      for (const s of [18, reach * .5, reach - 8]) {
        const outside = c(s, side * (halfWidth + 5 - close * 4));
        const inside = c(s + 4, side * (halfWidth - 4));
        p.line(...outside, ...inside, close > .55 ? WHITE : WARN[3], k);
      }
    }
  }
  const pulse = (cast.t * 2.2) % 1;
  for (let i = 0; i < 6; i++) {
    const s = ((i / 6 + pulse) % 1) * reach, f = Math.sin(Math.PI * s / Math.max(1, reach)) * k;
    const l = c(s, -halfWidth * .55), m = c(s + 6, 0), r = c(s, halfWidth * .55);
    p.line(l[0], l[1], m[0], m[1], WARN[3], f);
    p.line(r[0], r[1], m[0], m[1], WARN[3], f);
  }
}

function drawCrack(p, cast, state) {
  const {strike, ripple} = heavenBladeTiming, q = cast.t - strike;
  if (q < 0) return;
  const {aim} = cast, {length} = heavenBladeEffect;
  const reach = length * ease.outCubic(clamp(q / ripple)), heat = Math.pow(clamp(1 - q / 1.1), 1.2), fade = 1 - smooth(1.1, 1.5, q);
  if (fade <= 0) return;
  const path = (pts, limit, cool = 0) => {
    for (let i = 1; i < pts.length; i++) {
      const A = pts[i - 1], Bp = pts[i];
      if (A.s > limit) break;
      const [x0, y0] = groundAt(aim, A.s, A.w), [x1, y1] = groundAt(aim, Bp.s, Bp.w);
      const h = heat * (1 - (A.s / length) * .45) - cool, col = h > .72 ? WHITE : h > .08 ? JADE[clamp(Math.round(h * 6.5), 1, 6)] : ST.dark;
      const wide = cool ? 1.4 : 4.6 * (1 - A.s / length * .5);
      p.beam(x0, y0, x1, y1, wide + 2.4, ST.dark, fade);
      p.beam(x0, y0, x1, y1, wide, col, fade);
      if (h > .15 && i % 4 === 0) p.glow(x1, y1, 9, JADE[4], .5 * h * fade);
    }
  };
  path(state.crack, reach);
  for (const f of state.forks) if (f.at < reach) path(f.pts, f.at + (reach - f.at) * .3, .15);
}

function drawGather(p, cast, state) {
  const {gather, raised, strike} = heavenBladeTiming, t = cast.t;
  if (t >= strike) return;
  const F = bladeFrame(cast.aim, thetaAt(t), lengthAt(t)), L = lengthAt(t);
  const formed = seg(t, gather - .12, gather + .02), charge = seg(t, gather, raised);
  const merged = 1 - seg(t, gather + .02, gather + .14);
  // 46 thanh kiếm nhỏ: bay xoáy về rồi khớp vào vị trí
  if (merged > 0) slots.forEach((slot, index) => {
    const arrive = arrival(index), start = arrive - .32;
    if (t < start) return;
    const [sx, sy] = F.at(F.slot(slot.s), slot.w), angle = F.angle + slot.rot;
    if (t < arrive) {
      const {pos, swirl} = state.spawns[index];
      const at = time => {
        const e = ease.inCubic(seg(time, start, arrive)), turn = (1 - e) * 2.2 * swirl;
        const cx = F.P[0], cy = F.P[1] - 30, ox = pos[0] - cx, oy = pos[1] - cy;
        const rx = cx + ox * Math.cos(turn) - oy * Math.sin(turn), ry = cy + ox * Math.sin(turn) + oy * Math.cos(turn);
        return [rx + (sx - rx) * e, ry + (sy - ry) * e];
      };
      const [x, y] = at(t), [px, py] = at(t - .025), [qx, qy] = at(t - .06);
      p.line(qx, qy, px, py, JADE[4], .5);
      p.line(px, py, x, y, JADE[6], .9);
      sword(p, x, y, Math.atan2(y - py, x - px) || angle, {scale:smallScale, glow:.3});
      return;
    }
    sword(p, sx, sy, angle, {scale:smallScale, glow:0, a:merged});
    const snap = t - arrive;
    if (snap < .07) sparkle(p, sx, sy, 4 * (1 - snap / .07) + 1, JADE[6], JADE[4], .3);
  });
  if (formed > 0 && t < strike) {
    // tụ lực: ánh sáng dồn về lưỡi, sao lấp lánh ở mũi
    const tip = F.at(L, 0);
    sparkle(p, tip[0], tip[1], 2 + 6 * charge * (1 + .15 * Math.sin(t * 60)), JADE[6], JADE[4], .25 + .3 * charge);
  }
}

// Cự kiếm tách ra: từng thanh vút lên, lượn về quanh người, xoáy một vòng rồi tan thành hạt sáng.
function drawReturn(p, cast, state) {
  const t = cast.t - heavenBladeTiming.strike;
  if (t < flyBack.start) return;
  const F = bladeFrame(cast.aim, thetaEnd), {travel, orbit} = flyBack;
  const pathAt = (r, slot, u) => {
    const [sx, sy] = F.at(F.slot(slot.s), slot.w), ex = Math.cos(r.phase) * 13, ey = -18 + Math.sin(r.phase) * 5;
    const c1 = [sx + r.side * .6, sy - r.up], c2 = [ex + r.side, ey - r.up * .8], a = 1 - u, b = u;
    return [a * a * a * sx + 3 * a * a * b * c1[0] + 3 * a * b * b * c2[0] + b * b * b * ex,
      a * a * a * sy + 3 * a * a * b * c1[1] + 3 * a * b * b * c2[1] + b * b * b * ey];
  };
  slots.forEach((slot, index) => {
    const r = state.returns[index], local = t - r.delay;
    if (local < 0) {
      const [sx, sy] = F.at(F.slot(slot.s), slot.w);
      sword(p, sx, sy, F.angle + slot.rot, {scale:smallScale, glow:0});
      return;
    }
    if (local < travel) {
      const u = ease.inOutCubic(local / travel);
      const [x, y] = pathAt(r, slot, u), [px, py] = pathAt(r, slot, Math.max(0, u - .04)), [qx, qy] = pathAt(r, slot, Math.max(0, u - .1));
      p.line(qx, qy, px, py, JADE[4], .45);
      p.line(px, py, x, y, JADE[6], .85);
      sword(p, x, y, Math.atan2(y - py, x - px), {scale:smallScale, glow:.25});
      if (local < .04) sparkle(p, x, y, 3, JADE[6], JADE[4], .3);
      return;
    }
    const f = (local - travel) / orbit;
    if (f >= 1) return;
    const ph = r.phase + r.spin * f * 3.2, rad = 13 * (1 - f * .7);
    const x = Math.cos(ph) * rad, y = -18 + Math.sin(ph) * rad * .38;
    const dx = -Math.sin(ph) * r.spin, dy = Math.cos(ph) * .38 * r.spin;
    sword(p, x, y, Math.atan2(dy, dx), {scale:smallScale * (1 - f * .35), a:1 - f * .6, glow:.2});
    if (!r.vanished && f > .85) {
      r.vanished = true;
      const R = state.R;
      for (let i = 0; i < 3; i++) state.ps.spawn(P.MOTE, x, y, R.range(-25, 25), R.range(-50, -15), R.range(.3, .6), R.pick([JADE[6], JADE[5], WHITE]), .6);
      state.ps.spawn(P.STAR, x, y, 0, -8, .35, JADE[6], 2.2);
    }
  });
  const ring = seg(t, flyBack.start + .45, flyBack.start + .95);
  if (ring > 0 && ring < 1) {
    const k = Math.sin(Math.PI * ring);
    band(p, 0, -18, 15 - 6 * ring, .38, 1.5, k, [JADE[2], JADE[4], JADE[5], JADE[6]]);
    p.glow(0, -18, 18, JADE[5], .22 * k);
  }
}

// ---------- hình vẽ sẵn: cự kiếm

// Cự kiếm nằm dọc +x, gốc ở tay cầm như bladeFrame. Cùng kiểu với kiếm nhỏ: lưỡi ngọc, chắn vàng, tua đỏ.
function paintGiant(p) {
  const tip = giantLength + 3, end = tip - 30;
  // Nửa bề rộng lưỡi: phình nhẹ gần chắn, thon dần rồi vuốt nhọn.
  const half = x => x < 34 ? 8 + (x - 18) * .16 : x < end ? 10.5 - (x - 34) * .030 : (10.5 - (end - 34) * .030) * Math.pow((tip - x) / (tip - end), .72);
  p.glowLine(18, 0, tip - 4, 0, 22, JADE[4], .50);
  p.glow(tip - 4, 0, 26, JADE[5], .55);
  // Từng cột điểm ảnh một: viền tối, hai mặt vát, gân sáng và vân rèn chạy chéo.
  for (let x = 17; x <= tip; x++) {
    const h = Math.max(0, half(x)), top = Math.round(h);
    for (let y = -top - 1; y <= top + 1; y++) {
      const v = Math.abs(y) / Math.max(1, h), forge = Math.sin(x * .55 + y * 1.1) + Math.sin(x * .21 - y * .6);
      let c;
      if (Math.abs(y) > top) c = JADE[0];
      else if (v > .84) c = y < 0 ? WHITE : GOLD[4];
      else if (Math.abs(y) <= 1 && x < end + 8) c = y < 0 ? JADE[2] : JADE[1];
      else if (y < 0) c = v > .60 ? JADE[6] : forge > 1.15 ? JADE[6] : forge < -.9 ? JADE[4] : JADE[5];
      else c = v > .60 ? JADE[4] : forge > 1.15 ? JADE[4] : forge < -.9 ? JADE[2] : JADE[3];
      p.dot(x, y, c);
    }
  }
  p.line(end + 6, 0, tip, 0, WHITE);
  for (let i = 0; i < 7; i++) {
    const x = 32 + i * 12;
    p.poly([[x - 3, 0], [x, -2.6], [x + 3, 0], [x, 2.6]], GOLD[5]);
    p.glow(x, 0, 6, GOLD[4], .6);
  }
  // Vệt loang ánh sáng cắt chéo mặt lưỡi.
  for (const x of [48, 53, 92]) p.line(x, -half(x) + 2, x - 6, -2, WHITE);
  // Chắn kiếm hình đôi cánh, ngọc ở giữa.
  for (const side of [-1, 1]) {
    p.poly([[11, 0], [11, side * 9], [16, side * 17], [28, side * 25], [23, side * 15], [22, side * 7], [20, 0]], GOLD[1]);
    p.poly([[12, side * 1], [12.5, side * 8], [17, side * 15.5], [25, side * 22], [21, side * 13.5], [19.5, side * 6], [18.5, side * 1]], side < 0 ? GOLD[5] : GOLD[3]);
    p.line(13, side * 8, 25, side * 21.5, GOLD[6]);
  }
  p.circle(15.5, 0, 4.4, GOLD[2]);
  p.circle(15.5, 0, 3, JADE[6]);
  p.beam(-7, 0, 10, 0, 6.4, hex('#141826'));
  for (let x = -6; x < 10; x += 3) p.line(x, -2, x + 2, 2, hex('#b0444c'));
  p.circle(-9, 0, 4, GOLD[3]);
  p.circle(-9.5, -.6, 2, GOLD[5]);
  p.beam(-12, 1, -19, 6, 2.4, hex('#e04848'));
  p.beam(-12, 1, -18, 9, 1.6, hex('#8c2030'));
}

// Nhiễu mượt cho các sợi khí chạy theo nhát chém.
function grain(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = rand(xi, yi), b = rand(xi + 1, yi), c = rand(xi, yi + 1), d = rand(xi + 1, yi + 1);
  return a + (b - a) * sx + (c + (d - c) * sx - a - (b - a) * sx) * sy;
}
// Trắng gắt ở mép cắt rồi ngả ngọc dần, không chia bậc.
function qiColor(d) {
  return d < .16 ? mix(WHITE, JADE[6], d / .16) : d < .45 ? mix(JADE[6], JADE[5], (d - .16) / .29) : mix(JADE[5], JADE[4], Math.min(1, (d - .45) / .55));
}

/* Vệt chém và lưỡi khí vẽ trong mặt phẳng của nhát bổ (u về phía trước, v lên trời) bằng độ trong suốt thật,
   rồi nghiêng theo hướng chém lúc dán. Vệt có sẵn sáu độ dài để đuôi luôn thuôn. */
const smearSpans = [.35, .7, 1.05, 1.4, 1.75, 2.11], smearRadius = giantLength + 3;
function paintSmear(p, span) {
  const R = smearRadius;
  for (let y = -R - 2; y <= R; y++) for (let x = -R - 2; x <= 4; x++) {
    const r = Math.hypot(x + .5, y + .5);
    if (r > R + 1 || r < R - 66) continue;
    const v = 1 + Math.atan2(x + .5, -y - .5) / span;
    if (v <= 0 || v > 1.004) continue;
    const width = 4 + 58 * Math.pow(Math.sin(Math.PI * Math.pow(v, 1.7)), .8) * Math.min(1, span / 1.2), d = Math.max(0, R - r) / width;
    if (d >= 1) continue;
    const strand = grain(r * .42, v * span * 1.6), body = Math.pow(1 - d, 1.5) * (.58 + .72 * strand);
    const a = Math.min(1, Math.pow(v, .85) * Math.max(body, d < .10 ? 1 - d * 5 : 0)) * Math.min(1, R + 1 - r);
    p.blendPx(x, y, qiColor(d * (1.25 - .45 * strand)), a);
  }
}
function paintCrescent(p) {
  for (let y = -84; y <= 2; y++) for (let x = -96; x <= 26; x++) {
    const d1 = 45 - Math.hypot(x + 21, y + 38), d2 = Math.hypot(x + 43, y + 38) - 50, tall = Math.sin(Math.PI * clamp(-y / 80));
    let a = 0, d = 0;
    if (d1 > 0 && d2 > 0) { d = d1 / (d1 + d2); a = Math.pow(1 - d, .9) * Math.min(1, d1); }
    if (d1 > 0 || x < -21) {
      // Khí kéo dài phía sau lưỡi, thành sợi nằm ngang.
      const trail = Math.exp(Math.min(0, d2) / 26) * tall * Math.max(0, grain(y * .30, x * .035 + 9) - .30) * 1.1;
      if (trail > a && x < 20) { a = trail; d = .55; }
    }
    if (a > .02) p.blendPx(x, y, qiColor(d), a);
  }
}

const builders = {
  giant:() => bake(210, 70, 30, 35, paintGiant),
  smear:() => smearSpans.map(span => bake(smearRadius + 8, 2 * smearRadius + 4, smearRadius + 3, smearRadius + 3, p => paintSmear(p, span))),
  crescent:() => bake(126, 90, 98, 86, paintCrescent)
};
const art = {};
const build = name => (art[name] ??= builders[name]());
let warmed = false;
function warm() {
  if (warmed || typeof window === 'undefined') return;
  warmed = true;
  const later = globalThis.requestIdleCallback ?? (run => setTimeout(run, 400)), names = Object.keys(builders);
  const next = () => {
    if (typeof OffscreenCanvas === 'undefined' || !names.length) return;
    build(names.shift());
    later(next, {timeout:4000});
  };
  later(next, {timeout:4000});
}

function stampGiant(ctx, x, y, cast, time, alpha, light) {
  const sprite = build('giant'), F = bladeFrame(cast.aim, thetaAt(time), lengthAt(time));
  if (!sprite || alpha <= 0) return;
  const size = lengthAt(time) / giantLength;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(x + F.P[0], y + F.P[1]);
  ctx.rotate(F.angle);
  ctx.scale(size * F.stretch, size);
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.drawImage(sprite.color, -sprite.ox, -sprite.oy);
  if (sprite.light && light > 0) {
    ctx.globalAlpha = Math.min(1, light);
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(sprite.light, -sprite.ox, -sprite.oy);
  }
  ctx.restore();
}

function drawGiant(ctx, x, y, cast, reduced) {
  const {gather, raised, strike} = heavenBladeTiming, t = cast.t;
  const formed = seg(t, gather - .10, gather + .06), broken = seg(t, strike + flyBack.start, strike + flyBack.start + .16);
  if (formed <= 0 || broken >= 1) return;
  const charge = seg(t, gather, raised), hit = t > strike ? Math.exp(-(t - strike) / .12) : 0;
  stampGiant(ctx, x, y, cast, Math.min(t, strike), formed * (1 - broken), reduced ? 0 : formed * (1 - broken) * (.45 + .4 * charge + .5 * hit));
}

// Dán hình nằm trong mặt phẳng của nhát bổ. Chém dọc thì mặt phẳng gần như trùng hướng nhìn, giữ bề ngang tối thiểu.
function inPlane(ctx, sprite, x, y, aim, spin, scale, alpha, least = 0) {
  if (!sprite || alpha <= 0) return;
  const across = Math.max(least, Math.abs(aim.x)) * (aim.x < 0 ? -1 : 1);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.transform(across, aim.y, 0, 1, x, y);
  ctx.rotate(spin);
  ctx.scale(scale, scale);
  for (const [mode, a] of [['source-over', alpha], ['lighter', alpha * .45]]) {
    ctx.globalCompositeOperation = mode;
    ctx.globalAlpha = Math.min(1, a);
    ctx.drawImage(sprite.color, -sprite.ox, -sprite.oy);
  }
  ctx.restore();
}

function drawSmear(ctx, x, y, cast) {
  const {raised, strike} = heavenBladeTiming, t = cast.t;
  if (t <= raised || t > strike + .24) return;
  const head = thetaAt(Math.min(t, strike)), gone = seg(t, strike, strike + .24);
  // Sau khi chạm đất, đuôi vệt đuổi kịp mũi kiếm nên vệt ngắn lại rồi tắt.
  const swept = (head + .32) * (1 - .75 * ease.inQuad(gone));
  let index = smearSpans.findIndex(span => span >= swept);
  if (index < 0) index = smearSpans.length - 1;
  const F = bladeFrame(cast.aim, head);
  inPlane(ctx, art.smear[index], x + F.P[0], y + F.P[1], cast.aim, head, 1, (1 - gone * gone) * Math.min(1, swept / .2));
}

// Hình vẽ tay trong tuyet-ky.webp: vệt cắt, đất vỡ pha lê kèm tia sét, và chớp sáng.
const cutArt = [1, 950, 414, 148], crackArt = [418, 878, 418, 284], flareArt = [838, 831, 413, 391];
function stamp(ctx, atlas, [sx, sy, sw, sh], x, y, w, h, angle, alpha, light = false) {
  if (!atlas || alpha <= 0 || w < 1 || h < 1) return;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = Math.min(1, alpha);
  if (light) ctx.globalCompositeOperation = 'lighter';
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.drawImage(atlas, sx, sy, sw, sh, -w / 2, -h / 2, w, h);
  ctx.restore();
}

/* Kiếm khí xé đất: vệt cắt chạy hết dải, đất vỡ ba nhịp nối nhau từ gần ra xa, một lưỡi khí cong lao đi trước. */
function drawRend(ctx, x, y, cast, atlas, reduced) {
  const {strike, ripple} = heavenBladeTiming, {length} = heavenBladeEffect, {aim} = cast, q = cast.t - strike;
  if (q < 0 || q > .8) return;
  const angle = Math.atan2(aim.y, aim.x), front = length * ease.outQuad(seg(q, 0, ripple));
  const at = s => { const [gx, gy] = groundAt(aim, s); return [x + gx, y + gy]; };
  const beam = 1 - smooth(ripple * .7, ripple + .26, q);
  stamp(ctx, atlas, cutArt, ...at(front / 2 + 2), front * 1.12 + 14, 34 + 16 * Math.sin(Math.PI * seg(q, 0, ripple + .2)), angle, beam);
  if (!reduced) stamp(ctx, atlas, cutArt, ...at(front / 2 + 2), front * 1.12 + 14, 46, angle, beam * .6, true);
  for (const [s, size, flip] of [[34, .80, 0], [88, .95, Math.PI], [138, 1.08, 0]]) {
    const local = q - s / length * ripple * .86;
    if (local < 0) continue;
    const open = ease.outCubic(seg(local, 0, .13)), alpha = 1 - smooth(.15, .46, local), grow = size * (.5 + .5 * open + local * .35);
    stamp(ctx, atlas, crackArt, ...at(s), 112 * grow, 62 * grow * (.35 + .65 * open), angle + flip, alpha);
    if (!reduced) stamp(ctx, atlas, crackArt, ...at(s), 112 * grow, 62 * grow * open, angle + flip, alpha * .5 * (1 - seg(local, 0, .2)), true);
  }
  const [tx, ty] = at(giantLength - 14), pop = 1 - seg(q, 0, .20);
  if (pop > 0) stamp(ctx, atlas, flareArt, tx, ty - 6, 60 + 70 * seg(q, 0, .1), 56 + 64 * seg(q, 0, .1), 0, pop, true);
  const lead = 1 - smooth(ripple * .75, ripple + .10, q);
  if (lead > 0) inPlane(ctx, art.crescent, ...at(front), aim, 0, .62 + .34 * seg(q, 0, .12), lead * Math.min(1, q / .03), .42);
}

// ---------- mô phỏng

function step(cast, state, dt, reduced) {
  state.t += dt;
  const t = state.t, {gather, strike} = heavenBladeTiming, R = state.R;
  // ánh sáng dồn về cự kiếm lúc tụ lực (như vệt nhiệt dồn về lưỡi rìu của Heavy cleave)
  if (t > gather - .1 && t < strike && R.chance(reduced ? .25 : .6)) {
    const F = bladeFrame(cast.aim, thetaAt(t), lengthAt(t)), [gx, gy] = F.at(R.range(30, lengthAt(t)), 0);
    const a = R.range(0, TAU), D = R.range(14, 30), T = R.range(.14, .2), v = (D * 3) / (Math.exp(3 * T) - 1);
    state.ps.spawn(P.STREAK, gx + Math.cos(a) * D, gy + Math.sin(a) * D, -Math.cos(a) * v, -Math.sin(a) * v, T, R.chance(.5) ? JADE[6] : GOLD[5]);
  }
  for (const impact of state.impacts) {
    if (!impact.fired && t >= impact.at) impact.fire(reduced);
    impact.update(dt);
  }
  state.ps.update(dt);
}

export function createHeavenBladeFx(reducedEffects = {}) {
  const blit = createCompositor();
  const states = new WeakMap();
  let frame, painter;
  warm();

  function stateOf(cast, reduced) {
    let state = states.get(cast);
    if (!state) states.set(cast, state = createState(cast));
    let gap = cast.t - state.t;
    for (let i = 0; gap > 1e-6 && i < 240; i++) {
      const dt = Math.min(1 / 60, gap);
      step(cast, state, dt, reduced);
      gap -= dt;
    }
    return state;
  }

  function bounds(casts, project, view) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    const grow = (x, y, z, pad) => {
      const [px, py] = project(x, y, z);
      x0 = Math.min(x0, px - pad); x1 = Math.max(x1, px + pad); y0 = Math.min(y0, py - pad); y1 = Math.max(y1, py + pad);
    };
    for (const cast of casts) {
      const {length} = heavenBladeEffect, ex = cast.x + cast.aim.x * length, ey = cast.y + cast.aim.y * length;
      grow(cast.x, cast.y, 0, 160);
      grow(cast.x, cast.y, pivotZ + giantLength, 50);
      grow(ex, ey, 0, 80);
      grow(ex, ey, 100, 40);
    }
    x0 = Math.max(Math.floor(x0),view?.left ?? -Infinity);
    y0 = Math.max(Math.floor(y0),view?.top ?? -Infinity);
    x1 = Math.min(x1,view?.right ?? Infinity);
    y1 = Math.min(y1,view?.bottom ?? Infinity);
    return {x0, y0, w:Math.min(maxSide, Math.ceil(x1) - x0), h:Math.min(maxSide, Math.ceil(y1) - y0)};
  }

  function draw(ctx, project, layer, casts, atlas) {
    if (!casts.length) return;
    const view=canvasViewport(ctx);
    // A distant cast must not drag the 720px buffer away from the viewer.
    if (view) casts=casts.filter(cast=>{
      const [x,y]=project(cast.x,cast.y);
      return !outsideViewport(view,x,y,heavenBladeEffect.length+140);
    });
    if (!casts.length) return;
    const reduced = Boolean(reducedEffects.matches), region = bounds(casts, project, view);
    if (!(region.w > 0 && region.h > 0)) return;
    if (!frame) { frame = createFrame(region.w, region.h); painter = new Painter(frame); } else resizeFrame(frame, region.w, region.h);
    frame.ox = region.x0; frame.oy = region.y0; clearFrame(frame);
    const p = painter.reset();
    for (const cast of casts) {
      const state = stateOf(cast, reduced);
      const [ox, oy] = project(cast.x, cast.y);
      origin.x = ox; origin.y = oy;
      if (layer === 'back') {
        p.place(ox, oy);
        drawLane(p, cast);
        drawCrack(p, cast, state);
        for (const impact of state.impacts) { p.place(ox + impact.x, oy + impact.y); impact.drawBack(p); }
        continue;
      }
      p.place(ox, oy);
      for (const impact of state.impacts) { p.place(ox + impact.x, oy + impact.y); impact.drawFront(p); }
      p.place(ox, oy);
      drawGather(p, cast, state);
      drawReturn(p, cast, state);
      state.ps.draw(p);
    }
    p.place(0, 0);
    blit(ctx, frame, reduced ? .55 : .8);
    if (layer !== 'front' || typeof OffscreenCanvas === 'undefined') return;
    for (const name in builders) build(name);
    for (const cast of casts) {
      const [x, y] = project(cast.x, cast.y);
      drawSmear(ctx, x, y, cast);
      drawGiant(ctx, x, y, cast, reduced);
      drawRend(ctx, x, y, cast, atlas, reduced);
    }
  }

  return {draw};
}
