import {clamp, ellipse, polygon} from '../engine/pixels.js';
import {drawStunMark} from '../effects/stun-mark.js';

/* Yêu thú trong các cảnh đánh theo đợt. Mỗi loài một hình tĩnh quay sang phải, dáng nhảy, co mình, lao và gục đều do code.
   wide: bề ngang trên cảnh. float: độ lơ lửng. gait: cách di chuyển. */
const looks = {
  'thuy-tuc-oa':{wide:62, gait:'hop'}, 'vu-lan-ngu':{wide:68, gait:'swim', float:7}, 'thanh-dang-trung':{wide:62, gait:'crawl'}, 'trung-chua':{wide:118, gait:'crawl'},
  'han-linh':{wide:52, gait:'swim', float:12}, 'bang-linh':{wide:46, gait:'swim', float:16}, 'han-linh-tuong':{wide:112, gait:'swim', float:8}
};
const heightOf = (image, wide) => wide * image.height / image.width;
export const beastLift = kind => looks[kind].wide * .8 + (looks[kind].float ?? 0);

function sprite(g, image, wide, {flip, sx = 1, sy = 1, tilt = 0, flash = 0}) {
  const tall = heightOf(image, wide);
  g.save();
  g.scale(flip ? -1 : 1, 1);
  g.rotate(tilt);
  g.scale(sx, sy);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  const paint = () => g.drawImage(image, -wide / 2, -tall, wide, tall);
  paint();
  if (flash > 0) {
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha *= flash;
    paint();
  }
  g.restore();
}

export function drawBeast(g, images, enemy, state, time, still) {
  const {kind, x, y, facing, moving, hurt, born, lift = 0} = enemy, {wide, gait, float = 0} = looks[kind];
  const rise = clamp((state.elapsed - born) / .32, .05, 1), clock = still ? 0 : time + x * .01;
  const cast = state.attacks.find(a => a.owner === enemy.id && !a.resolved && !a.cancelled);
  let up = float + (float ? Math.sin(clock * 3) * 2.5 : 0) + lift, sx = 1, sy = 1, tilt = 0;
  if (cast) {
    const t = clamp(cast.age / cast.windup, 0, 1);
    // Co mình lấy đà rồi bung ra: nhìn thân là biết sắp đánh.
    if (cast.skill === 'leap' && t > .48) { sx = .92; sy = 1.1; }
    else if (cast.age > cast.windup) { sx = 1.14; sy = .9; }
    else { sx = 1 + t * .12; sy = 1 - t * .16; tilt = -t * .12; }
    if (!still && t > .55 && t < 1) up += Math.sin(cast.age * 60) * .8;
  } else if (moving && !still) {
    if (gait === 'hop') { const hop = Math.abs(Math.sin(clock * 7)); up += hop * 9; sy = .94 + hop * .1; }
    else if (gait === 'crawl') { sx = 1 + Math.sin(clock * 9) * .05; sy = 1 - Math.sin(clock * 9) * .05; }
    else tilt = Math.sin(clock * 8) * .06;
  } else if (!still) sy = 1 + Math.sin(clock * 3.2) * .018;
  g.save();
  g.translate(Math.round(x), Math.round(y));
  g.globalAlpha *= .4;
  ellipse(g, '#0b2430', 0, 1, wide * .36 * (1 - clamp(up / 160, 0, .5)), wide * .11);
  g.globalAlpha /= .4;
  g.translate(0, -up);
  g.globalAlpha *= clamp(rise * 1.4, 0, 1);
  sprite(g, images[kind], wide, {flip:facing < 0, sx, sy:sy * rise, tilt, flash:still ? 0 : clamp(hurt * 3.6, 0, .55)});
  g.restore();
  if (enemy.stun > 0) drawStunMark(g, x, y - beastLift(kind) - 12, time * 1000, enemy.boss ? 26 : 16);
}

// Con vừa gục: xẹp xuống, mờ dần và tan thành đốm.
export function drawFallen(g, images, {kind, x, y, facing}, age, color, still) {
  const t = clamp(age / .55, 0, 1), {wide, float = 0} = looks[kind];
  if (t >= 1) return;
  g.save();
  g.translate(x, y - float * (1 - t));
  g.globalAlpha = 1 - t;
  sprite(g, images[kind], wide, {flip:facing < 0, sx:1 + t * .25, sy:1 - t * .7});
  g.restore();
  if (still) return;
  g.save();
  g.globalAlpha = 1 - t;
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4, r = 10 + t * (26 + i % 4 * 9);
    ellipse(g, color, x + Math.cos(a) * r, y - 12 + Math.sin(a) * r * .5 - t * 22, 2.2 - t, 2.2 - t);
  }
  g.restore();
}

// Đạn bay dọc đường đã báo sau khi chiêu phóng ra.
export function drawShot(g, a, color, still) {
  const age = a.age - a.windup;
  if (a.skill !== 'spit' || age < 0 || age > .24) return;
  const t = clamp(age / .16, 0, 1), dx = a.tx - a.x, dy = a.ty - a.y, angle = Math.atan2(dy, dx);
  g.save();
  g.globalAlpha = 1 - clamp((age - .14) / .1, 0, 1);
  for (let i = still ? 0 : 6; i >= 0; i--) {
    const u = Math.max(0, t - i * .05), px = a.x + dx * u, py = a.y + dy * u - 14;
    const size = (9 - i) * (i ? .8 : 1.25), at = (r, w) => [px + Math.cos(angle) * r - Math.sin(angle) * w, py + Math.sin(angle) * r + Math.cos(angle) * w];
    polygon(g, i ? color : '#ffffff', [at(size * 1.6, 0), at(0, size * .6), at(-size, 0), at(0, -size * .6)]);
  }
  g.restore();
}
