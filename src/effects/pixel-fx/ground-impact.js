/*
 * Một cú va chạm xuống đất: sao nổ trắng rồi nguội, sàn cháy rồi thành muội, sóng xung kích hai nửa (nửa xa vẽ sau
 * nhân vật, nửa gần vẽ trước), cột sáng, tia lửa nảy trên sàn, sạn và đá văng rồi lăn, bụi lăn hai phía, tàn lửa bay lên.
 * Làm theo "Ground slam" và "Heavy cleave" của pixelfx (https://github.com/patch-gg/pixelfx,
 * src/fx/impacts/ground-slam.js, src/fx/melee/heavy-cleave.js), MIT, xem painter.js; sạn, bụi, đá phỏng theo
 * Sprite Fusion (https://www.spritefusion.com/pixel-art-vfx/explosion).
 *
 * Mỗi cú có gốc riêng (vẽ sau p.place(x, y) của nó), sàn ở y = 0 như các hiệu ứng của pixelfx.
 */
import {Rng, TAU, WHITE, clamp, ease, rand, seg, smooth} from './painter.js';
import {B, Bits, Lights, P, PF, Particles, band} from './sim.js';
import {rock, star, stone} from './melee.js';

const STONE = stone('#5a5468');

export class GroundImpact {
  /**
   * seed, at (thời điểm nổ), x, y (gốc, so với gốc của người vẽ), size (1 là cú lớn), hot: thang màu nóng tối->sáng
   * (7 bậc), shards: {colors, count} mảnh văng thêm (mảnh kiếm), pillars: số cột sáng.
   */
  constructor({seed, at, x, y, size = 1, hot, shards, pillars, stone:st = STONE}) {
    const R = this.R = new Rng(seed);
    Object.assign(this, {at, x, y, size, H:hot, st, shardSpec:shards, fired:false, age:0});
    this.ps = new Particles({rng:R, ground:() => 0, sparks:[WHITE, hot[5], hot[4], hot[3]]});
    this.bits = new Bits({ground:() => 0});
    this.lights = new Lights();
    const count = Math.round(5 + 4 * size);
    this.spikes = Array.from({length:count}, (_, i) => {
      const a = (i / count) * TAU + R.range(-.18, .18), flat = Math.abs(Math.cos(a));
      return {a, len:(3 + 6 * size) + flat * 14 * size + R.range(0, 3), w:1.2 + .6 * size};
    });
    this.pillars = Array.from({length:pillars ?? Math.round(1 + 3 * size)}, () =>
      ({dx:R.range(-7, 7) * size, dy:R.range(-3, 3) * size, h:R.range(26, 52) * (.6 + .9 * size), life:R.range(.3, .5)}));
  }

  fire(reduced) {
    this.fired = true;
    const {R, ps, bits, lights, size, H, st} = this, m = (reduced ? .4 : 1) * (.3 + .7 * size);
    lights.add(0, -4, 12 + 18 * size, WHITE, .3 + .3 * size, .1);
    lights.add(0, -10, 24 + 46 * size, H[4], .2 + .2 * size, .4 + .4 * size);
    for (let i = 0; i < 28 * m; i++) {
      const a = -Math.PI / 2 + R.range(-1.35, 1.35), sp = R.range(120, 200 + 180 * size);
      ps.spawn(P.SPARK, R.range(-2, 2), -1, Math.cos(a) * sp, Math.sin(a) * sp - 40, R.range(.15, .5));
    }
    for (let i = 0; i < 18 * m; i++) {
      const s = i % 2 ? -1 : 1;
      ps.spawn(P.SMOKE, s * R.range(0, 8) * size, -R.range(2, 6), s * R.range(40, 60 + 70 * size), -R.range(2, 12), R.range(.8, 1.3), st.dust,
        R.range(3, 5) + 3 * size, R.range(0, .07), size > .7 ? PF.BIG : 0);
    }
    for (let i = 0; i < 40 * m; i++) {
      const a = -Math.PI / 2 + R.range(-.9, .9), sp = R.range(60, 130 + 100 * size);
      ps.spawn(P.GRIT, R.range(-3, 3), -1, Math.cos(a) * sp, Math.sin(a) * sp, R.range(.9, 1.4), R.pick([st.light, st.body, st.body, st.shade]), R.chance(.35) ? 2 : 1);
    }
    const chunks = size > .7 ? 5 : R.chance(size) ? 1 : 0;
    for (let i = 0; i < Math.round(chunks * (reduced ? .4 : 1)); i++) {
      bits.add({kind:B.CHUNK, x:R.range(-3, 3), y:-2, vx:R.range(-90, 90), vy:-R.range(110, 160 + 100 * size), g:1, drag:.4, bounce:.3,
        life:R.range(1, 1.4), a:R.range(0, TAU), va:R.range(-14, 14), s:R.int(1, 2)});
    }
    if (this.shardSpec) for (let i = 0; i < this.shardSpec.count * (reduced ? .4 : 1); i++) {
      const a = -Math.PI / 2 + R.range(-1.3, 1.3), sp = R.range(80, 240);
      bits.add({kind:B.SHARD, x:R.range(-4, 4), y:-6, vx:Math.cos(a) * sp, vy:Math.sin(a) * sp - 60, g:1, drag:.6, bounce:.25,
        life:R.range(.8, 1.3), a:R.range(0, TAU), va:R.range(-20, 20), s:R.range(3, 6), c:R.pick(this.shardSpec.colors)});
    }
    for (let i = 0; i < 14 * m; i++) ps.spawn(P.EMBER, R.range(-8, 8) * size, -R.range(1, 6), R.range(-50, 50), -R.range(30, 110), R.range(.6, 1.3), H[4], R.range(1, 2));
  }

  update(dt, reduced) {
    if (!this.fired) return;
    this.age += dt;
    const {ps, bits, R, st} = this;
    bits.update(dt);
    for (const b of bits.list) if (b.rest && !b.dusted) {        // đá rơi xuống thì bốc bụi
      b.dusted = true;
      if (b.kind === B.CHUNK) for (let i = 0; i < 2; i++) ps.spawn(P.DUST, b.x + R.range(-1.5, 1.5), -.5, R.sign() * R.range(8, 30), -R.range(2, 12), R.range(.3, .6), st.dust, R.range(1.3, 2.4));
    }
    ps.update(dt);
    this.lights.update(dt);
    void reduced;
  }

  shock(p, near) {
    const k = this.age / (.25 + .25 * this.size);
    if (k < 1) band(p, 0, 0, (4 + 4 * this.size) + (14 + 40 * this.size) * ease.outCubic(k), .42, Math.max(1, 3 * (1 - k)), 1.15 - k,
      [this.st.body, this.st.light, this.H[4], this.H[6]], g => (Math.sin(g) >= 0) === near);
  }

  /** Phía sau nhân vật: sàn cháy rồi nguội thành muội, nửa xa vòng xung kích, khói bụi. */
  drawBack(p) {
    if (!this.fired) return;
    const q = this.age, rx = Math.round(4 + 7 * this.size), ry = 2 + 2 * this.size, fade = 1 - smooth(.9, 1.4, q), {H, st} = this;
    for (let y = -Math.ceil(ry); y <= ry; y++) for (let x = -rx; x <= rx; x++) {
      const d = Math.hypot((x + .5) / rx, (y + .5) / ry);
      if (d > 1) continue;
      const T = Math.pow(clamp(1 - q / .8), 1.4) * (1.2 - d) - rand(x, y, 3) * .3;
      if (T > .08) p.dot(x, y, H[clamp(Math.round(T * 7), 1, 6)], fade);
      else p.dot(x, y, d < .5 ? st.dark : st.shade, (d < .9 - rand(x, y, 9) * .3 ? 1 : 1 - d) * fade * .8);
    }
    this.shock(p, false);
    this.ps.draw(p, 'back');
  }

  /** Phía trước: cột sáng, sao nổ, nửa gần vòng xung kích, đá, mảnh, tia lửa, ánh sáng. */
  drawFront(p) {
    if (!this.fired) return;
    const q = this.age, {H, size} = this;
    this.shock(p, true);
    for (const c of this.pillars) {
      if (q > c.life) continue;
      const g = ease.outCubic(seg(q, 0, .07)), f = 1 - q / c.life, h = c.h * g, w = size > .7 ? 2 : 1;
      for (let o = -w; o <= w; o++) {
        const edge = Math.abs(o) === w;
        p.line(c.dx + o, c.dy, c.dx + o, c.dy - h, v => (edge ? H[3] : v > .75 ? WHITE : v > .4 ? H[5] : H[4]), v => f * (1.1 - v * .9));
      }
      p.glowLine(c.dx, c.dy, c.dx, c.dy - h, 5, H[4], .2 * f);
    }
    if (q < .035) star(p, 0, -1, this.spikes, 1, 1, WHITE, H[5], H[6], H[3]);
    else if (q < .075) star(p, 0, -1, this.spikes, 1.25, .55, H[6], H[5], H[5], H[2]);
    if (q < .2) {
      const pop = Math.exp(-q / .05);
      p.glow(0, -6, 12 + 18 * size, H[5], .55 * pop);
      p.glow(0, -2, 5 + 5 * size, WHITE, .55 * pop);
    }
    for (const b of this.bits.list) if (b.kind === B.CHUNK) rock(p, b, this.st);
    for (const b of this.bits.list) if (b.kind === B.SHARD) {
      const a = Math.min(1, b.life / .4), ca = Math.cos(b.a), sa = Math.sin(b.a);
      for (let d = -b.s / 2; d <= b.s / 2; d += .5) p.dot(b.x + ca * d, b.y + sa * d, d > b.s / 2 - .8 ? WHITE : b.c, a);
      p.dot(b.x - ca * b.s / 2 + sa, b.y - sa * b.s / 2 - ca, b.c, a * .8);
    }
    this.ps.draw(p, 'front');
    this.lights.draw(p);
  }

  done() { return this.fired && this.age > 1.5 && !this.ps.count && !this.bits.count; }
}
