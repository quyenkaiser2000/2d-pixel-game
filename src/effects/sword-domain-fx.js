/* Hiệu ứng Kiếm Vực, vẽ bằng bộ vẽ pixel (viết lại theo pixelfx, MIT, xem pixel-fx/painter.js).
   Nhịp: kiếm vút lên trên đầu rồi cong chúi xuống cắm đất -> đất nứt, kiếm trận bát quái lan ra (vành phù văn
   đỏ vàng, 8 thanh kiếm nằm hướng vào tâm) -> kiếm khí chém loạn xạ khắp vùng 3 giây (vệt chém trắng, kiếm khí bay
   ngang dọc, tia lửa) -> kiếm khí dồn về tâm, thanh kiếm nổ tung, kiếm trận vỡ vụn. */
import {Painter, Rng, TAU, WHITE, createCompositor, createFrame, ease, ramp, seg} from './pixel-fx/painter.js';
import {DUST, GOLD, JADE, WARN, dust, shards, sparks, spikesFor, star, sword} from './flying-sword-fx.js';
import {swordDomainEffect, swordDomainFlight, swordDomainTiming} from '../skills/sword-domain.js';

const BLADE = ramp(['#3a0c10', '#7a1a14', '#c4361c', '#f2702a', '#ffb24a', '#ffe7a0']);
const maxSide = 640;

// ---------- kiếm bay và cắm đất

function drawThrow(p, project, cast) {
  const {landed} = swordDomainTiming;
  if (cast.t >= landed) return;
  const now = swordDomainFlight(cast, cast.t);
  const prev = swordDomainFlight(cast, Math.max(0, cast.t - .05));
  const [x, y] = project(now.x, now.y, now.z);
  const [px, py] = project(prev.x, prev.y, prev.z);
  const angle = Math.hypot(x - px, y - py) > .5 ? Math.atan2(y - py, x - px) : -Math.PI / 2;
  // vệt kiếm khí theo đường bay
  for (let i = 1; i <= 8; i++) {
    const a = swordDomainFlight(cast, Math.max(0, cast.t - i * .018)), b = swordDomainFlight(cast, Math.max(0, cast.t - (i - 1) * .018));
    const [ax, ay] = project(a.x, a.y, a.z), [bx, by] = project(b.x, b.y, b.z);
    const u = i / 8;
    p.beam(ax, ay, bx, by, 6 * (1 - u) + 1, (s, v) => (v < .3 && u < .3 ? WHITE : u < .5 ? JADE[6] : JADE[4]), 1 - u * .85);
  }
  p.glowLine(px, py, x, y, 10, JADE[5], .6);
  p.place(x, y, false, angle);
  sword(p, {k:1.7, glow:1.2});
  p.place(0, 0);
  // vòng báo trên đất ở điểm sắp cắm
  const [gx, gy] = project(cast.point.x, cast.point.y);
  const u = cast.t / landed, r = 18 - 8 * u;
  p.ellipseRing(gx, gy, r, r * .45, 2, u > .6 ? WARN[3] : WARN[2], .6 + .4 * u);
}

function drawLand(p, project, cast, event) {
  const age = cast.t - event.t;
  if (age < 0 || age > .5) return;
  const [x, y] = project(event.x, event.y, 0);
  const rng = new Rng(event.seed);
  const spikes = spikesFor(rng, 10, 9, 15);
  const keys = [[0, 1.1, [GOLD[5], WHITE, WHITE, WHITE]], [.035, 1.3, [GOLD[2], GOLD[4], GOLD[5], WHITE]], [.07, 1, [JADE[2], JADE[4], JADE[5], WHITE]], [.1]];
  for (let i = 0; i < keys.length - 1; i++) if (age >= keys[i][0] && age < keys[i + 1][0]) star(p, x, y - 6, spikes, keys[i][1], keys[i][2], .55);
  sparks(p, event.seed, 18, x, y - 4, age, {speed:[100, 260], colors:GOLD});
  dust(p, event.seed + 3, 10, x, y, age, 18, .5);
  const pop = Math.exp(-age / .05);
  p.glow(x, y - 4, 34, GOLD[5], .6 * pop);
  p.glow(x, y - 4, 10, WHITE, .8 * pop);
}

// Thanh kiếm cắm ở tâm kiếm trận, rung khi cắm, rung mạnh dần lúc sắp nổ.
function drawCenterSword(p, project, cast) {
  const {landed, explosion} = swordDomainTiming;
  if (cast.t < landed || cast.t > explosion + .02) return;
  const [x, y] = project(cast.point.x, cast.point.y);
  const age = cast.t - landed, charge = seg(cast.t, explosion - .5, explosion);
  const quiver = (age < .15 ? Math.sin(age * 80) * .1 * (1 - age / .15) : 0) + Math.sin(cast.t * 70) * .05 * charge;
  p.glow(x, y - 16, 16 + 14 * charge, JADE[5], .35 + .5 * charge);
  p.place(x, y - 6, false, Math.PI / 2 + .06 + quiver);
  sword(p, {k:1.7, tipCut:10, glow:1 + charge});
  p.place(0, 0);
}

// ---------- kiếm trận bát quái trên đất

function drawFormation(p, project, cast) {
  const {landed, explosion} = swordDomainTiming;
  if (cast.t < landed) return;
  const age = cast.t - landed;
  const fade = 1 - seg(cast.t, explosion, explosion + .25);
  if (fade <= 0) return;
  const [x, y] = project(cast.point.x, cast.point.y);
  const R = swordDomainEffect.radius * ease.outBack(seg(age, 0, swordDomainEffect.open + .05));
  const sq = .45, spin = cast.t * .6;
  const pulseIndex = Math.floor((cast.t - swordDomainTiming.firstPulse) / swordDomainEffect.pulse);
  const beat = cast.t > swordDomainTiming.firstPulse ? 1 - ((cast.t - swordDomainTiming.firstPulse) % swordDomainEffect.pulse) / swordDomainEffect.pulse : 0;
  const k = fade;

  // nền tối đỏ dưới vùng, mờ, để kiếm trận nổi lên
  p.glowEllipse(x, y, R * .7, R * .7 * sq, R * .45, BLADE[1], .25 * k);
  // vành ngoài: hai đường viền đỏ vàng, phù văn và vạch chia như la bàn
  p.ellipseRing(x, y, R, R * sq, 2.4, v => (v > .5 ? GOLD[5] : BLADE[3]), k);
  p.ellipseRing(x, y, R * .88, R * .88 * sq, 1.2, BLADE[4], k);
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * TAU + spin, c = Math.cos(a), s = Math.sin(a), long = i % 6 === 0;
    p.line(x + c * R * .88, y + s * R * .88 * sq, x + c * R * (long ? .76 : .82), y + s * R * (long ? .76 : .82) * sq, long ? GOLD[5] : BLADE[3], k);
  }
  for (let i = 0; i < 24; i++) {
    const a = -spin * 1.5 + (i / 24) * TAU;
    p.dot(x + Math.cos(a) * R * .94, y + Math.sin(a) * R * .94 * sq, i % 3 ? BLADE[5] : WHITE, k);
  }
  // 8 thanh kiếm nằm phẳng xếp bát quái, mũi hướng vào tâm, sáng lần lượt theo nhịp chém
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + spin * .5;
    const cx = x + Math.cos(a) * R * .55, cy = y + Math.sin(a) * R * .55 * sq;
    const tipX = x + Math.cos(a) * R * .3, tipY = y + Math.sin(a) * R * .3 * sq;
    const lit = (pulseIndex % 8 + 8) % 8 === i ? beat : 0;
    p.place(cx, cy, false, Math.atan2(tipY - cy, tipX - cx));
    sword(p, {k:.85, glow:.4 + lit, a:k});
    p.place(0, 0);
    // vạch quẻ (ba gạch) giữa các thanh
    const b = a + TAU / 16;
    for (let j = 0; j < 3; j++) {
      const r0 = R * (.66 + j * .06);
      const bx = x + Math.cos(b) * r0, by = y + Math.sin(b) * r0 * sq, tx = -Math.sin(b) * 3, ty = Math.cos(b) * 3 * sq;
      if ((i + j) % 2) p.line(bx - tx, by - ty, bx + tx, by + ty, GOLD[4], k);
      else { p.line(bx - tx, by - ty, bx - tx * .25, by - ty * .25, GOLD[4], k); p.line(bx + tx * .25, by + ty * .25, bx + tx, by + ty, GOLD[4], k); }
    }
  }
  // vòng ấn nhỏ quanh tâm
  p.ellipseRing(x, y, R * .26, R * .26 * sq, 1.4, GOLD[5], k);
  p.glowEllipse(x, y, R, R * sq, 7, BLADE[4], (.35 + .35 * beat) * k);
  p.glowEllipse(x, y, R * .26, R * .26 * sq, 5, GOLD[5], (.3 + .4 * beat) * k);
}

// ---------- kiếm khí chém loạn

// Mỗi nhịp sinh vài nhát chém ngẫu nhiên trong vùng (theo hạt giống nên mọi người trong map thấy giống nhau).
function drawSlashes(p, project, cast, reduced) {
  const {firstPulse, explosion} = swordDomainTiming;
  if (cast.t < firstPulse - .05 || cast.t > explosion) return;
  const [x, y] = project(cast.point.x, cast.point.y);
  const R = swordDomainEffect.radius, sq = .45;
  const life = .2, per = reduced ? 3 : 6;
  const first = Math.max(0, Math.floor((cast.t - life - firstPulse) / (swordDomainEffect.pulse / 2)));
  const last = Math.floor((cast.t - firstPulse) / (swordDomainEffect.pulse / 2));
  for (let n = first; n <= last; n++) {
    const born = firstPulse + n * swordDomainEffect.pulse / 2;
    if (born > explosion) break;
    const rng = new Rng(cast.id * 977 + n * 131 + 7);
    for (let j = 0; j < per; j++) {
      const delay = rng.range(0, .1), age = cast.t - born - delay;
      const a = rng.range(0, TAU), d = R * Math.sqrt(rng.next()) * .85, ang = rng.range(0, TAU), len = rng.range(16, 34);
      const kind = rng.next();
      if (age < 0 || age > life) continue;
      const u = age / life;
      const cx = x + Math.cos(a) * d, cy = y + Math.sin(a) * d * sq - rng.range(4, 18);
      if (kind < .55) {
        // vệt chém cong: cung trắng lóe rồi lắng đỏ vàng
        const r = len * .8, a0 = ang, span = 1.6 + rng.range(0, .8), grow = ease.outCubic(seg(u, 0, .35));
        p.arc(cx, cy, r, w => Math.sin(Math.PI * w) * 3.4 * (1 - u) + .4, a0, a0 + span * grow,
          (w, v) => (v > .55 && u < .4 ? WHITE : u < .5 ? BLADE[5] : BLADE[4]), 1 - u * u);
        p.glow(cx + Math.cos(a0 + span * grow) * r, cy + Math.sin(a0 + span * grow) * r, 6, BLADE[5], .4 * (1 - u));
      } else if (kind < .85) {
        // kiếm khí bay vút qua: vệt thẳng có đầu kiếm
        const dx = Math.cos(ang), dy = Math.sin(ang) * .6, head = -len + len * 2.2 * ease.outCubic(u);
        const hx = cx + dx * head, hy = cy + dy * head;
        p.beam(hx - dx * len * .9, hy - dy * len * .9, hx, hy, 2.6 * (1 - u) + .6, (w, v) => (v < .35 ? WHITE : JADE[6]), 1 - u);
        p.place(hx, hy, false, Math.atan2(dy, dx));
        sword(p, {k:.8, glow:.6, a:1 - u, ghost:true});
        p.place(0, 0);
      } else {
        // kiếm cắm xuống từ trên rồi bật lên
        const drop = 30 * (1 - ease.outCubic(seg(u, 0, .4)));
        p.place(cx, cy - drop, false, Math.PI / 2);
        sword(p, {k:.9, glow:.7, a:1 - u * u});
        p.place(0, 0);
        if (u > .35) sparks(p, n * 31 + j, 4, cx, cy + 8, age - .07, {speed:[60, 150], colors:BLADE});
      }
    }
  }
  // tia lửa lấm tấm khắp vùng
  const rng = new Rng(cast.id + 55);
  for (let i = 0; i < (reduced ? 8 : 18); i++) {
    const a = rng.range(0, TAU) + cast.t * rng.range(-2, 2), d = R * Math.sqrt(rng.next()), tw = .5 + .5 * Math.sin(cast.t * 21 + i * 2.3);
    const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * sq - rng.range(2, 22);
    p.dot(px, py, i % 2 ? BLADE[5] : WHITE, tw);
    p.light(px, py, BLADE[4], .35 * tw);
  }
}

// ---------- nổ

function drawExplosion(p, project, cast, event, layer, reduced) {
  const age = cast.t - event.t;
  if (age < 0 || age > 1.1) return;
  const [x, y] = project(event.x, event.y, 10);
  const [, groundY] = project(event.x, event.y, 0);
  const R = swordDomainEffect.radius, sq = .45;
  if (layer === 'back') {
    // sóng xung kích lan đúng mép vùng, kiếm trận vỡ thành mảnh, vết nứt hình sao
    const w = seg(age, 0, .35);
    if (w < 1) {
      const r = 8 + R * 1.15 * ease.outCubic(w);
      p.ellipseRing(x, groundY, r, r * sq, Math.max(1, 4.5 * (1 - w)), w < .2 ? WHITE : w < .5 ? GOLD[5] : BLADE[3], 1 - w);
      p.glowEllipse(x, groundY, r, r * sq, 8, BLADE[4], .5 * (1 - w));
    }
    const rng = new Rng(event.seed + 40), crackK = 1 - seg(age, .4, 1.1);
    for (let i = 0; i < (reduced ? 6 : 12); i++) {
      let a = (i / 12) * TAU + rng.range(-.2, .2), px = x, py = groundY;
      for (let s = 0; s < 5; s++) {
        a += rng.range(-.4, .4);
        const len = rng.range(5, 10) * ease.outCubic(seg(age, 0, .12)), nx = px + Math.cos(a) * len, ny = py + Math.sin(a) * len * sq;
        p.line(px, py, nx, ny, DUST[0], crackK);
        if (age < .35) p.line(px, py - 1, nx, ny - 1, BLADE[4], (1 - age / .35) * crackK);
        px = nx; py = ny;
      }
    }
    return;
  }
  // kiếm khí dồn về tâm trước khi nổ đã vẽ ở drawSlashes; đây là ngôi sao nổ, cột sáng, mảnh kiếm văng
  const rng = new Rng(event.seed);
  const spikes = spikesFor(rng, 14, 14, 24);
  const keys = [[0, 1, [GOLD[5], WHITE, WHITE, WHITE]], [.035, 1.35, [BLADE[2], BLADE[4], GOLD[5], WHITE]], [.07, 1.1, [BLADE[1], BLADE[3], BLADE[4], WHITE]], [.105, 1.2, [JADE[1], JADE[2], JADE[3], JADE[5]]], [.14]];
  for (let i = 0; i < keys.length - 1; i++) if (age >= keys[i][0] && age < keys[i + 1][0]) star(p, x, y, spikes, keys[i][1], keys[i][2]);
  for (let i = 0; i < (reduced ? 8 : 16); i++) {
    const a = rng.range(0, TAU), d = R * Math.sqrt(rng.next()), h = rng.range(26, 70), delay = rng.range(0, .08), life = rng.range(.3, .5);
    const local = age - delay;
    if (local < 0 || local > life) continue;
    const bx = x + Math.cos(a) * d, by = groundY + Math.sin(a) * d * sq, grow = ease.outCubic(seg(local, 0, .1)), fade = 1 - local / life;
    p.line(bx, by, bx, by - h * grow, v => (v > .7 ? WHITE : v > .35 ? GOLD[5] : BLADE[3]), v => fade * (1 - v * .8));
  }
  shards(p, event.seed + 4, reduced ? 6 : 16, x, y - 6, groundY, age, JADE, 1.4);
  sparks(p, event.seed + 1, reduced ? 14 : 36, x, y, age, {speed:[150, 420], life:[.25, .55], colors:GOLD});
  if (!reduced) dust(p, event.seed + 3, 14, x, groundY, age, R * .8, .8);
  const pop = Math.exp(-age / .07);
  p.glow(x, y, 90, GOLD[5], .4 * pop);
  p.glow(x, y, 44, BLADE[4], .5 * pop + .08 * (1 - seg(age, 0, .6)));
  p.glow(x, y, 14, WHITE, .85 * pop);
}

/** Sao choáng xoay quanh đầu nhân vật đang bị choáng. */
export function drawStunStars(p, x, y, t) {
  for (let i = 0; i < 3; i++) {
    const a = t * 6 + (i / 3) * TAU;
    const sx = x + Math.cos(a) * 9, sy = y + Math.sin(a) * 3;
    p.dot(sx, sy, GOLD[6]); p.dot(sx - 1, sy, GOLD[4]); p.dot(sx + 1, sy, GOLD[4]); p.dot(sx, sy - 1, GOLD[4]); p.dot(sx, sy + 1, GOLD[4]);
    p.light(sx, sy, GOLD[5], .6);
  }
}

export function createSwordDomainFx(reducedEffects = {}) {
  const blit = createCompositor();
  let frame, painter;

  function bounds(casts, stunned, project) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    const grow = (x, y, z, pad, up = pad) => {
      const [px, py] = project(x, y, z);
      x0 = Math.min(x0, px - pad); x1 = Math.max(x1, px + pad);
      y0 = Math.min(y0, py - up); y1 = Math.max(y1, py + pad);
    };
    for (const cast of casts) {
      if (cast.t < swordDomainTiming.landed) { grow(cast.x, cast.y, 100, 40, 60); }
      grow(cast.point.x, cast.point.y, 0, swordDomainEffect.radius + 60, swordDomainEffect.radius + 90);
    }
    for (const target of stunned) grow(target.x, target.y, 48, 16);
    x0 = Math.floor(x0); y0 = Math.floor(y0);
    return {x0, y0, w:Math.min(maxSide, Math.ceil(x1) - x0), h:Math.min(maxSide, Math.ceil(y1) - y0)};
  }

  function draw(ctx, project, layer, casts, stunned = [], time = 0) {
    if (!casts.length && !stunned.length) return;
    const reduced = Boolean(reducedEffects.matches);
    const region = bounds(casts, stunned, project);
    if (!(region.w > 0 && region.h > 0)) return;
    if (!frame || frame.w !== region.w || frame.h !== region.h) {
      frame = createFrame(region.w, region.h, region.x0, region.y0);
      painter = new Painter(frame);
    }
    frame.ox = region.x0; frame.oy = region.y0;
    frame.color.fill(0); frame.light.fill(0);
    const p = painter.reset();
    for (const cast of casts) {
      if (layer === 'back') {
        drawFormation(p, project, cast);
        for (const event of cast.events) if (event.type === 'explosion') drawExplosion(p, project, cast, event, 'back', reduced);
        continue;
      }
      drawThrow(p, project, cast);
      drawCenterSword(p, project, cast);
      drawSlashes(p, project, cast, reduced);
      for (const event of cast.events) {
        if (event.type === 'land') drawLand(p, project, cast, event);
        else if (event.type === 'explosion') drawExplosion(p, project, cast, event, 'front', reduced);
      }
    }
    if (layer === 'front') for (const target of stunned) {
      const [x, y] = project(target.x, target.y, 46);
      drawStunStars(p, x, y, time);
    }
    blit(ctx, frame, reduced ? .6 : 1);
  }

  return {draw};
}
