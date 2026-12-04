/* Hiệu ứng Kiếm Vực. Vẽ bằng bộ vẽ pixel và hệ hạt viết lại theo pixelfx (MIT, xem pixel-fx/painter.js,
   pixel-fx/sim.js, pixel-fx/melee.js); các nhát chém dùng công thức vệt lưỡi liềm của pixelfx (phỏng theo Sprite Fusion),
   cú cắm đất và vụ nổ dùng pixel-fx/ground-impact.js (theo "Ground slam").

   Nhịp: kiếm vút lên trên đầu rồi cong chúi xuống cắm đất (vòng báo đỏ trên đất) -> đất nứt, kiếm trận bát quái lan ra
   trên nền tối (vành phù văn đỏ vàng, 8 thanh kiếm nằm hướng vào tâm, tia sáng bốc lên từ vành) -> kiếm khí chém loạn
   khắp vùng 3 giây (vệt lưỡi liềm trắng nguội sang ngọc, có nhát chéo chữ X, tóe lửa ở cuối nhát) -> ánh sáng dồn về
   thanh kiếm ở tâm, kiếm nổ tung, sóng xung kích, mảnh kiếm và đá văng. */
import {Painter, Rng, TAU, WHITE, createCompositor, createFrame, ease, fit, seg} from './pixel-fx/painter.js';
import {P, Particles, band, sparkle} from './pixel-fx/sim.js';
import {slash, slashEnd, swing} from './pixel-fx/melee.js';
import {GroundImpact} from './pixel-fx/ground-impact.js';
import {GOLD, JADE, WARN, spriteSword as sword} from './pixel-fx/sword-art.js';
import {swordDomainEffect, swordDomainFlight, swordDomainTiming} from '../skills/sword-domain.js';

// Thang đỏ vàng tối -> sáng (theo bảng màu "Crit hit" của pixelfx) cho kiếm trận và kiếm khí.
const RED = fit(['#2a0510', '#5c0a1c', '#a3142a', '#e0302c', '#ff7a2a', '#ffc23d', '#fff09a', '#ffffff'], 8);
const BASE = RED[0];
const sq = .45, maxSide = 640;

// ---------- trạng thái mỗi lần thi triển

function createState(cast) {
  const R = new Rng(cast.id * 6151 + 29), {landed, firstPulse, explosion} = swordDomainTiming, {radius, pulse} = swordDomainEffect;
  // Kiếm khí: mỗi nửa nhịp vài nhát lưỡi liềm ở chỗ ngẫu nhiên trong vùng, đôi khi thành cặp chéo chữ X.
  const slashes = [];
  for (let born = firstPulse - .05; born < explosion - .05; born += pulse / 2) {
    for (let j = 0; j < 4; j++) {
      const a = R.range(0, TAU), d = radius * .8 * Math.sqrt(R.next()), r = R.range(13, 24);
      const base = {cx:Math.cos(a) * d, cy:Math.sin(a) * d * sq - R.range(6, 18), R:r, sy:R.range(.45, 1), rot:R.range(-.7, .7),
        a0:R.range(0, TAU), dir:R.sign(), span:R.range(2.2, 3.3), W:R.range(5, 9), t0:born + R.range(0, .12),
        sweep:.07, hold:.04, trail:.16, ramp:JADE, hot:R.chance(.35) ? 1 : 0, lens:R.chance(.5)};
      slashes.push(swing(base));
      if (R.chance(.3)) slashes.push(swing({...base, rot:base.rot + Math.PI / 2, dir:-base.dir, t0:base.t0 + .05, hot:0}));
    }
  }
  for (const s of slashes) { const e = slashEnd(s); s.ex = e.x; s.ey = e.y; s.sparked = false; }
  return {
    t:0, R, slashes,
    ps:new Particles({rng:R, ground:() => Infinity, sparks:[WHITE, JADE[6], JADE[5], JADE[4]]}),
    land:new GroundImpact({seed:R.int(1, 1e9), at:landed, x:0, y:0, size:.45, hot:GOLD, pillars:1}),
    blast:new GroundImpact({seed:R.int(1, 1e9), at:explosion, x:0, y:0, size:1.2, hot:GOLD, pillars:6, shards:{colors:[JADE[5], JADE[6], JADE[4]], count:16}})
  };
}

function step(cast, state, dt, reduced) {
  state.t += dt;
  const t = state.t, R = state.R, {landed, explosion} = swordDomainTiming, radius = swordDomainEffect.radius;
  const open = t > landed && t < explosion;
  // tia sáng bốc lên từ vành kiếm trận
  if (open && R.chance(reduced ? .25 : .7)) {
    const a = R.range(0, TAU), r = radius * R.range(.86, 1);
    state.ps.spawn(P.STREAK, Math.cos(a) * r, Math.sin(a) * r * sq, 0, -R.range(25, 60), R.range(.25, .45), R.chance(.6) ? RED[5] : GOLD[5]);
  }
  // sắp nổ: ánh sáng dồn về thanh kiếm ở tâm
  if (t > explosion - .55 && t < explosion && R.chance(reduced ? .4 : .9)) {
    const a = R.range(0, TAU), D = R.range(radius * .5, radius), T = R.range(.16, .24), v = (D * 3) / (Math.exp(3 * T) - 1);
    state.ps.spawn(P.STREAK, Math.cos(a) * D, Math.sin(a) * D * sq - 14, -Math.cos(a) * v, -Math.sin(a) * v * sq, T, R.chance(.5) ? WHITE : RED[5]);
  }
  // cuối mỗi nhát chém tóe lửa
  for (const s of state.slashes) if (!s.sparked && t >= s.t0 + s.sweep) {
    s.sparked = true;
    if (reduced && R.chance(.5)) continue;
    for (let i = 0; i < 4; i++) {
      const a = R.range(0, TAU), sp = R.range(60, 160);
      state.ps.spawn(P.MOTE, s.ex, s.ey, Math.cos(a) * sp, Math.sin(a) * sp, R.range(.15, .3), R.pick([JADE[6], JADE[5], WHITE]), .6);
    }
  }
  for (const impact of [state.land, state.blast]) {
    if (!impact.fired && t >= impact.at) impact.fire(reduced);
    impact.update(dt);
  }
  state.ps.update(dt);
}

// ---------- kiếm bay và vòng báo

function drawThrow(p, project, cast) {
  const {landed} = swordDomainTiming;
  if (cast.t >= landed) return;
  const at = time => { const f = swordDomainFlight(cast, Math.max(0, time)); return project(f.x, f.y, f.z); };
  const [x, y] = at(cast.t), [px, py] = at(cast.t - .03), [qx, qy] = at(cast.t - .08);
  const angle = Math.hypot(x - px, y - py) > .5 ? Math.atan2(y - py, x - px) : -Math.PI / 2;
  p.line(qx, qy, px, py, JADE[4], .55);
  p.line(px, py, x, y, JADE[6], .95);
  p.glowLine(px, py, x, y, 8, JADE[5], .35);
  p.place(x, y, false, angle);
  sword(p, {k:1.7, glow:.6});
  p.place(0, 0);
  const [gx, gy] = project(cast.point.x, cast.point.y), u = cast.t / landed, r = 20 - 9 * u;
  band(p, gx, gy, r, sq, 2, .6 + .4 * u, [WARN[0], WARN[1], WARN[2], WARN[3]]);
}

// Thanh kiếm cắm ở tâm, rung khi cắm, rung mạnh dần lúc sắp nổ.
function drawCenterSword(p, cast, x, y) {
  const {landed, explosion} = swordDomainTiming;
  if (cast.t < landed || cast.t > explosion + .02) return;
  const age = cast.t - landed, charge = seg(cast.t, explosion - .55, explosion);
  const quiver = (age < .15 ? Math.sin(age * 80) * .1 * (1 - age / .15) : 0) + Math.sin(cast.t * 70) * .06 * charge;
  p.place(x, y - 6, false, Math.PI / 2 + .06 + quiver);
  sword(p, {k:1.7, tipCut:10, glow:.4 + charge});
  p.place(0, 0);
  if (charge > 0) sparkle(p, x, y - 28, 2 + 7 * charge * (1 + .2 * Math.sin(cast.t * 60)), WHITE, RED[5], .3 + .4 * charge);
}

// ---------- kiếm trận bát quái trên đất (gốc ở tâm)

function drawFormation(p, cast) {
  const {landed, firstPulse, explosion} = swordDomainTiming, {radius, pulse, open} = swordDomainEffect;
  if (cast.t < landed) return;
  const fade = 1 - seg(cast.t, explosion, explosion + .12);
  if (fade <= 0) return;
  const R = radius * ease.outBack(seg(cast.t - landed, 0, open + .05)), spin = cast.t * .6, k = fade;
  const beat = cast.t > firstPulse ? 1 - ((cast.t - firstPulse) % pulse) / pulse : 0;
  const pulseIndex = Math.floor((cast.t - firstPulse) / pulse);
  // nền tối đỏ trong mờ dưới cả vùng: kiếm trận nổi lên trên mọi loại sàn
  p.each(-R, -R * sq, R, R * sq, (x, y, sx, sy) => {
    const d = Math.hypot(x / R, y / (R * sq));
    if (d <= 1) p.blendPx(sx, sy, BASE, k * (.42 - .18 * d));
  });
  // vành ngoài nhiều lớp, phù văn chạy vòng, vạch chia như la bàn
  band(p, 0, 0, R, sq, 3, k, [RED[1], RED[3], RED[5], RED[6]]);
  band(p, 0, 0, R * .87, sq, 1.5, k, [RED[1], RED[2], RED[4], RED[5]]);
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * TAU + spin, c = Math.cos(a), s = Math.sin(a), long = i % 6 === 0, r1 = R * (long ? .74 : .81);
    p.line(c * R * .87, s * R * .87 * sq + 1, c * r1, s * r1 * sq + 1, RED[0], k);
    p.line(c * R * .87, s * R * .87 * sq, c * r1, s * r1 * sq, long ? GOLD[5] : RED[4], k);
  }
  for (let i = 0; i < 24; i++) {
    const a = -spin * 1.5 + (i / 24) * TAU, x = Math.cos(a) * R * .935, y = Math.sin(a) * R * .935 * sq;
    p.dot(x, y + 1, RED[0], k);
    p.dot(x, y, i % 3 ? RED[6] : WHITE, k);
  }
  // 8 thanh kiếm nằm phẳng xếp bát quái, mũi hướng vào tâm, sáng lần lượt theo nhịp chém
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + spin * .5, cx = Math.cos(a) * R * .55, cy = Math.sin(a) * R * .55 * sq;
    const tipX = Math.cos(a) * R * .3, tipY = Math.sin(a) * R * .3 * sq, lit = (pulseIndex % 8 + 8) % 8 === i ? beat : 0;
    const ox = p.tx, oy = p.ty;
    p.place(ox + cx, oy + cy, false, Math.atan2(tipY - cy, tipX - cx));
    sword(p, {k:.85, glow:.2 + lit, a:k});
    p.place(ox, oy);
    const b = a + TAU / 16;                                   // vạch quẻ ba gạch giữa các thanh
    for (let j = 0; j < 3; j++) {
      const r0 = R * (.64 + j * .065), bx = Math.cos(b) * r0, by = Math.sin(b) * r0 * sq, tx = -Math.sin(b) * 3.4, ty = Math.cos(b) * 3.4 * sq;
      const pieces = (i + j) % 2 ? [[-1, 1]] : [[-1, -.25], [.25, 1]];
      for (const [u0, u1] of pieces) {
        p.line(bx + tx * u0, by + ty * u0 + 1, bx + tx * u1, by + ty * u1 + 1, RED[0], k);
        p.line(bx + tx * u0, by + ty * u0, bx + tx * u1, by + ty * u1, GOLD[4], k);
      }
    }
  }
  band(p, 0, 0, R * .27, sq, 1.5, k, [RED[2], RED[4], GOLD[5], GOLD[6]]);
  p.glowEllipse(0, 0, R, R * sq, 6, RED[4], (.18 + .2 * beat) * k);
}

// ---------- nổ: kiếm trận vỡ, sao nổ, cột sáng (GroundImpact), thêm mảnh vành văng ra

function drawShatter(p, cast) {
  const age = cast.t - swordDomainTiming.explosion;
  if (age < 0 || age > .45) return;
  const R = swordDomainEffect.radius, rng = new Rng(cast.id * 31 + 7), k = 1 - age / .45;
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU + rng.range(-.1, .1), r = R * (1 + age * rng.range(1.2, 2.2)), arc = rng.range(.12, .22);
    for (let u = -arc; u <= arc; u += .02) p.dot(Math.cos(a + u) * r, Math.sin(a + u) * r * sq - age * 30, Math.abs(u) < arc * .4 ? RED[6] : RED[4], k);
  }
}

/** Sao choáng xoay quanh đầu nhân vật đang bị choáng. */
export function drawStunStars(p, x, y, t) {
  for (let i = 0; i < 3; i++) {
    const a = t * 6 + (i / 3) * TAU, sx = x + Math.cos(a) * 9, sy = y + Math.sin(a) * 3, front = Math.sin(a) > 0;
    p.dot(sx, sy + 1, RED[0], .8);
    sparkle(p, sx, sy, front ? 2.4 : 1.6, GOLD[5], GOLD[3], .35);
  }
}

export function createSwordDomainFx(reducedEffects = {}) {
  const blit = createCompositor();
  const states = new WeakMap();
  let frame, painter;

  function stateOf(cast, reduced) {
    let state = states.get(cast);
    if (!state) states.set(cast, state = createState(cast));
    let gap = cast.t - state.t;
    for (let i = 0; gap > 1e-6 && i < 300; i++) {
      const dt = Math.min(1 / 60, gap);
      step(cast, state, dt, reduced);
      gap -= dt;
    }
    return state;
  }

  function bounds(casts, stunned, project) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    const grow = (x, y, z, pad, up = pad) => {
      const [px, py] = project(x, y, z);
      x0 = Math.min(x0, px - pad); x1 = Math.max(x1, px + pad);
      y0 = Math.min(y0, py - up); y1 = Math.max(y1, py + pad);
    };
    for (const cast of casts) {
      if (cast.t < swordDomainTiming.landed) grow(cast.x, cast.y, 100, 40, 60);
      grow(cast.point.x, cast.point.y, 0, swordDomainEffect.radius + 70, swordDomainEffect.radius + 110);
    }
    for (const target of stunned) grow(target.x, target.y, 48, 16);
    x0 = Math.floor(x0); y0 = Math.floor(y0);
    return {x0, y0, w:Math.min(maxSide, Math.ceil(x1) - x0), h:Math.min(maxSide, Math.ceil(y1) - y0)};
  }

  function draw(ctx, project, layer, casts, stunned = [], time = 0) {
    if (!casts.length && !stunned.length) return;
    const reduced = Boolean(reducedEffects.matches), region = bounds(casts, stunned, project);
    if (!(region.w > 0 && region.h > 0)) return;
    if (!frame || frame.w !== region.w || frame.h !== region.h) { frame = createFrame(region.w, region.h, region.x0, region.y0); painter = new Painter(frame); }
    frame.ox = region.x0; frame.oy = region.y0; frame.color.fill(0); frame.light.fill(0);
    const p = painter.reset();
    for (const cast of casts) {
      const state = stateOf(cast, reduced), [x, y] = project(cast.point.x, cast.point.y);
      if (layer === 'back') {
        p.place(x, y);
        drawFormation(p, cast);
        state.land.drawBack(p);
        state.blast.drawBack(p);
        p.place(0, 0);
        continue;
      }
      p.place(0, 0);
      drawThrow(p, project, cast);
      drawCenterSword(p, cast, x, y);
      p.place(x, y);
      for (const s of state.slashes) if (cast.t >= s.t0 && cast.t < s.t0 + s.sweep + s.hold + s.trail + .25) slash(p, s, cast.t);
      drawShatter(p, cast);
      state.land.drawFront(p);
      state.blast.drawFront(p);
      state.ps.draw(p);
      p.place(0, 0);
    }
    if (layer === 'front') for (const target of stunned) {
      const [sx, sy] = project(target.x, target.y, 46);
      drawStunStars(p, sx, sy, time);
    }
    blit(ctx, frame, reduced ? .55 : .8);
  }

  return {draw};
}

