/* Hiệu ứng Thiên Kiếm Trảm. Vẽ bằng bộ vẽ pixel và hệ hạt viết lại theo pixelfx (MIT, xem pixel-fx/painter.js,
   pixel-fx/sim.js, pixel-fx/melee.js); nhát bổ và va chạm làm theo công thức "Heavy cleave" và "Ground slam" của
   pixelfx (https://github.com/patch-gg/pixelfx, src/fx/melee/heavy-cleave.js, src/fx/impacts/ground-slam.js).

   Thứ tự: 46 thanh kiếm bay xoáy về (mỗi thanh kéo vệt sáng), khớp từ mũi lên chuôi thành cự kiếm trên đầu;
   cự kiếm tụ lực, ngả ra sau rồi bổ xuống, để lại vệt lưỡi liềm nguội dần từ trắng sang ngọc;
   chạm đất: sao nổ trắng, sàn nóng chảy, sóng xung kích, đá và sạn văng, bụi lăn hai phía;
   dải đất nổ nối tiếp từ gần ra xa (cột sáng, tia lửa, rãnh nứt cháy rồi nguội);
   cuối cùng cự kiếm tách lại thành 46 thanh, vút lên rồi lượn về xoáy quanh người thi triển và tan thành hạt sáng. */
import {Painter, Rng, TAU, WHITE, canvasViewport, outsideViewport, clamp, createCompositor, createFrame, ease, hex, seg, smooth, clearFrame, resizeFrame} from './pixel-fx/painter.js';
import {P, Particles, band, sparkle} from './pixel-fx/sim.js';
import {GroundImpact} from './pixel-fx/ground-impact.js';
import {GOLD, JADE, WARN} from './pixel-fx/sword-art.js';
import {drawSwordSprite} from './sword-sprite.js';
import {heavenBladeEffect, heavenBladeTiming} from '../skills/heaven-blade.js';

const L = 88, pivotZ = 32, smallScale = .42, n = JADE.length;
// Cỡ kiếm của chiêu: kiếm thường, và các bậc nhỏ dần lúc kiếm bay về.
export const heavenBladeSwordScales = [smallScale, .35, .3, .25];
const thetaEnd = Math.acos(-pivotZ / L);
const maxSide = 720;
const ST = {dark:hex('#25222b')};
const flyBack = {start:.1, travel:.62, orbit:.22};

// Gốc màn hình của lần thi triển đang vẽ: kiếm (sprite) cần toạ độ màn hình tuyệt đối.
const origin = {x:0, y:0};
const sword = (p, x, y, angle, opts) => drawSwordSprite(p, origin.x + x, origin.y + y, angle, opts);

// 46 vị trí trên cự kiếm theo (s dọc từ chuôi tới mũi, w ngang), góc thanh so với trục, và thứ tự khớp (mũi trước).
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

const arrival = index => .08 + (slots[index].order / (slots.length - 1)) * (heavenBladeEffect.gather - .14);

function thetaAt(t) {
  const {gather, raised, strike} = heavenBladeTiming;
  if (t < gather) return 0;
  if (t < raised) return -.32 * ease.outCubic(seg(t, gather, raised));
  if (t < strike) return -.32 + (thetaEnd + .32) * ease.inQuad(seg(t, raised, strike));
  return thetaEnd;
}

// ---------- hình học, trong hệ toạ độ màn hình lấy gốc là chân người thi triển

const groundAt = (aim, s, w = 0, z = 0) => [aim.x * s - aim.y * w, aim.y * s + aim.x * w - z];

/** Cự kiếm ở góc θ (0 dựng đứng, dương là bổ về phía trước): gốc, mũi, trục trên màn hình. */
function bladeFrame(aim, theta) {
  const P0 = groundAt(aim, -4, 0, pivotZ);
  P0[1] -= 2;
  const T = [P0[0] + aim.x * Math.sin(theta) * L, P0[1] + aim.y * Math.sin(theta) * L - Math.cos(theta) * L];
  let ax = T[0] - P0[0], ay = T[1] - P0[1];
  const len = Math.hypot(ax, ay) || 1;
  ax /= len; ay /= len;
  const k = len / L;
  return {P:P0, angle:Math.atan2(ay, ax), at:(s, w = 0) => [P0[0] + ax * s * k - ay * w, P0[1] + ay * s * k + ax * w]};
}

function createState(cast) {
  const {aim} = cast, {length, halfWidth} = heavenBladeEffect, {strike, ripple} = heavenBladeTiming;
  const R = new Rng(cast.id * 7919 + 17);
  const contact = Math.max(10, L * Math.sin(thetaEnd) - 4);
  const [cx, cy] = groundAt(aim, contact);
  const impacts = [new GroundImpact({seed:R.int(1, 1e9), at:strike, x:cx, y:cy, size:1, hot:GOLD})];
  for (let k = 0; k < 7; k++) {
    const s = 18 + k * 24, [x, y] = groundAt(aim, s, R.range(-halfWidth * .5, halfWidth * .5));
    impacts.push(new GroundImpact({seed:R.int(1, 1e9), at:strike + (s / length) * ripple, x, y, size:.5, hot:GOLD}));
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
      const h = heat * (1 - (A.s / length) * .45) - cool, col = h > .72 ? WHITE : h > .08 ? GOLD[clamp(Math.round(h * 6.5), 1, 6)] : ST.dark;
      p.line(x0 + 1, y0 + 1, x1 + 1, y1 + 1, ST.dark, fade);
      p.line(x0, y0, x1, y1, col, fade);
      if (h > .25 && i % 4 === 0) p.glow(x1, y1, 6, GOLD[4], .18 * h * fade);
    }
  };
  path(state.crack, reach);
  for (const f of state.forks) if (f.at < reach) path(f.pts, f.at + (reach - f.at) * .3, .15);
}

function drawGiant(p, cast, state) {
  const {gather, raised, strike} = heavenBladeTiming, t = cast.t;
  if (t > strike + flyBack.start + .06) return;
  const F = bladeFrame(cast.aim, thetaAt(t));
  const formed = seg(t, gather - .12, gather + .02), charge = seg(t, gather, raised);
  if (formed > 0) {
    // viền tối bao ngoài để cự kiếm nổi trên nền sáng, rồi thân ngọc hai mặt vát, gờ trắng, viền vàng, chắn kiếm
    const L0 = F.at(20, -8.5), R0 = F.at(20, 8.5), L1 = F.at(L - 12, -6.5), R1 = F.at(L - 12, 6.5), tip = F.at(L + 2, 0);
    p.poly([L0, L1, tip, R1, R0], JADE[0], .85 * formed);
    const l0 = F.at(20, -6.5), r0 = F.at(20, 6.5), l1 = F.at(L - 13, -5), r1 = F.at(L - 13, 5), tp = F.at(L, 0), c0 = F.at(20, 0);
    p.poly([l0, l1, tp, c0], JADE[5], formed);
    p.poly([c0, tp, r1, r0], JADE[3], formed);
    p.line(c0[0], c0[1], tp[0], tp[1], WHITE, formed);
    for (const [a, b] of [[l0, l1], [l1, tp]]) p.line(a[0], a[1], b[0], b[1], JADE[6], formed);
    for (const [a, b] of [[r0, r1], [r1, tp]]) p.line(a[0], a[1], b[0], b[1], GOLD[4], formed);
    const g0 = F.at(16, -16), g1 = F.at(16, 16);
    p.beam(g0[0], g0[1], g1[0], g1[1], 5, JADE[0], .9 * formed);
    p.beam(g0[0], g0[1], g1[0], g1[1], 3, GOLD[4], formed);
    p.line(g0[0], g0[1], g1[0], g1[1], GOLD[6], formed);
  }
  // 46 thanh kiếm nhỏ: bay xoáy về rồi khớp vào vị trí
  slots.forEach((slot, index) => {
    const arrive = arrival(index), start = arrive - .32;
    if (t < start) return;
    const [sx, sy] = F.at(slot.s, slot.w), angle = F.angle + slot.rot;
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
    sword(p, sx, sy, angle, {scale:smallScale, glow:0});
    const snap = t - arrive;
    if (snap < .07) sparkle(p, sx, sy, 4 * (1 - snap / .07) + 1, JADE[6], JADE[4], .3);
  });
  if (formed > 0 && t < strike) {
    // tụ lực: ánh sáng dồn về lưỡi, sao lấp lánh ở mũi
    const tip = F.at(L, 0), base = F.at(20, 0);
    p.glowLine(base[0], base[1], tip[0], tip[1], 12, JADE[5], .22 * formed * (.4 + .6 * charge));
    sparkle(p, tip[0], tip[1], 2 + 6 * charge * (1 + .15 * Math.sin(t * 60)), JADE[6], JADE[4], .25 + .3 * charge);
  }
}

// Vệt lưỡi liềm của nhát bổ (công thức vệt chém của pixelfx): các dải giữa những vị trí lưỡi vừa qua,
// mép ngoài trắng, vào trong và về sau nguội dần sang ngọc tối; đuôi đuổi theo đầu rồi tắt.
function drawSmear(p, cast) {
  const {raised, strike} = heavenBladeTiming, t = cast.t;
  if (t < raised || t > strike + .34) return;
  const gone = smooth(strike + .04, strike + .3, t), W0 = 20 * (1 - .6 * gone);
  const head = Math.min(t, strike), tail = raised + (head - raised) * Math.max(gone, t < strike ? 0 : 0);
  if (head - tail < .005) return;
  const steps = 20, bands = 4;
  let prev;
  for (let i = 0; i <= steps; i++) {
    const v = i / steps, F = bladeFrame(cast.aim, thetaAt(tail + (head - tail) * v));
    const w = W0 * Math.pow(Math.sin(Math.PI * Math.pow(v, 2.2)), .6);
    if (prev && prev.w + w > .8) {
      const age = (1 - v) * .5 + Math.max(0, t - strike) * 3.5;
      for (let b = 0; b < bands; b++) {
        const q0 = b / bands, q1 = (b + 1) / bands;
        const ci = b === 0 && age < .3 ? 0 : Math.round(q0 * (n - 1) * .62 + age * 4 - v * .8 + 1.2);
        p.poly([prev.F.at(L - prev.w * q0), F.at(L - w * q0), F.at(L - w * q1), prev.F.at(L - prev.w * q1)],
          JADE[n - 1 - clamp(ci, 0, n - 1)], Math.min(1, v / .3) * (1.15 - gone));
      }
    }
    prev = {F, w};
  }
  // chấm vết nơi mũi kiếm vừa quét qua, và quầng sáng đi theo mép
  const th = .8 * (1 - clamp((t - strike) / .4));
  if (th > 0) for (let time = raised; time <= head; time += .004) {
    const tip = bladeFrame(cast.aim, thetaAt(time)).at(L - .5);
    p.dot(tip[0], tip[1], JADE[3], th * (.4 + .6 * seg(time, raised, strike)));
  }
  if (t < strike + .05) {
    const edge = bladeFrame(cast.aim, thetaAt(head)).at(L - 6);
    p.glow(edge[0], edge[1], 30, JADE[5], .35);
  }
}

// Cự kiếm tách ra: từng thanh vút lên, lượn về quanh người, xoáy một vòng rồi tan thành hạt sáng.
function drawReturn(p, cast, state) {
  const t = cast.t - heavenBladeTiming.strike;
  if (t < flyBack.start) return;
  const F = bladeFrame(cast.aim, thetaEnd), {travel, orbit} = flyBack;
  const pathAt = (r, slot, u) => {
    const [sx, sy] = F.at(slot.s, slot.w), ex = Math.cos(r.phase) * 13, ey = -18 + Math.sin(r.phase) * 5;
    const c1 = [sx + r.side * .6, sy - r.up], c2 = [ex + r.side, ey - r.up * .8], a = 1 - u, b = u;
    return [a * a * a * sx + 3 * a * a * b * c1[0] + 3 * a * b * b * c2[0] + b * b * b * ex,
      a * a * a * sy + 3 * a * a * b * c1[1] + 3 * a * b * b * c2[1] + b * b * b * ey];
  };
  slots.forEach((slot, index) => {
    const r = state.returns[index], local = t - r.delay;
    if (local < 0) {
      const [sx, sy] = F.at(slot.s, slot.w);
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

// ---------- mô phỏng

function step(cast, state, dt, reduced) {
  state.t += dt;
  const t = state.t, {gather, strike} = heavenBladeTiming, R = state.R;
  // ánh sáng dồn về cự kiếm lúc tụ lực (như vệt nhiệt dồn về lưỡi rìu của Heavy cleave)
  if (t > gather - .1 && t < strike && R.chance(reduced ? .25 : .6)) {
    const F = bladeFrame(cast.aim, thetaAt(t)), [gx, gy] = F.at(R.range(30, L), 0);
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
      grow(cast.x, cast.y, pivotZ + L, 50);
      grow(ex, ey, 0, 80);
      grow(ex, ey, 100, 40);
    }
    x0 = Math.max(Math.floor(x0),view?.left ?? -Infinity);
    y0 = Math.max(Math.floor(y0),view?.top ?? -Infinity);
    x1 = Math.min(x1,view?.right ?? Infinity);
    y1 = Math.min(y1,view?.bottom ?? Infinity);
    return {x0, y0, w:Math.min(maxSide, Math.ceil(x1) - x0), h:Math.min(maxSide, Math.ceil(y1) - y0)};
  }

  function draw(ctx, project, layer, casts) {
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
      drawSmear(p, cast);
      for (const impact of state.impacts) { p.place(ox + impact.x, oy + impact.y); impact.drawFront(p); }
      p.place(ox, oy);
      drawGiant(p, cast, state);
      drawReturn(p, cast, state);
      state.ps.draw(p);
    }
    p.place(0, 0);
    blit(ctx, frame, reduced ? .55 : .8);
  }

  return {draw};
}
