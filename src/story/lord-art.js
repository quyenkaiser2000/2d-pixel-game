import {ellipse} from '../engine/pixels.js';

// Triều Tịch Xà Quân, bầy rắn con và Hàn Nguyệt Trấn Linh. Vẽ bằng scripts/bake-encounter-lords.py, mọi hình quay sang trái.
const sheets = {
  'xa-quan':{cell:[416, 368], foot:[224, 340], density:1.72, idle:[0, 1, 2, 3], pace:3.4, shadow:62, lift:142,
    ready:{coil:4, lunge:4, jet:4, tide:6}, strike:{coil:8, lunge:5, jet:6, tide:6}, stunned:7},
  'thuy-am-xa':{cell:[128, 96], foot:[68, 86], density:1.9, idle:[0, 1, 2, 3], pace:6, shadow:17, lift:46, ready:{}, strike:{bite:4}, stunned:0},
  'tran-linh':{cell:[416, 424], foot:[212, 402], density:2.05, idle:[0, 0, 1, 1], walk:[2, 3, 4, 5], pace:3, shadow:44, lift:156,
    ready:{fist:6, shard:8, halo:8, frost:8, charge:6}, strike:{fist:7, shard:8, halo:8, frost:8, charge:9}, stunned:10, calm:11}
};
export const lordLift = kind => sheets[kind].lift;

// frame ép sẵn khung hình, sink là phần thân đã chìm xuống nước (0–1).
export function drawLord(g, art, enemy, time, still, {frame, sink = 0, alpha = 1, shadow = '#0b1c2a88'} = {}) {
  const spec = sheets[enemy.kind], sheet = art[enemy.kind];
  if (!sheet) return;
  const [wide, tall] = spec.cell, [fx, fy] = spec.foot, k = 1 / spec.density;
  const beat = still ? 0 : Math.floor(time * spec.pace * (enemy.moving && spec.walk ? 2 : 1)) % 4;
  const index = frame ?? (enemy.stun > 0 || enemy.changing > 0 && spec.stunned === 10 ? spec.stunned
    : enemy.skill ? (enemy.windup >= .97 ? spec.strike : spec.ready)[enemy.skill] ?? spec.idle[beat]
      : (enemy.moving && spec.walk || spec.idle)[beat]);
  ellipse(g, shadow, enemy.x, enemy.y, spec.shadow, spec.shadow * .3);
  g.save();
  g.globalAlpha *= alpha;
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.translate(enemy.x, enemy.y);
  if (enemy.facing > 0) g.scale(-1, 1);
  if (enemy.hurt > 0) g.filter = 'brightness(1.5)';
  const cut = tall * (1 - sink);
  g.drawImage(sheet, index * wide, 0, wide, cut, -fx * k, (-fy + tall * sink) * k, wide * k, cut * k);
  g.restore();
}
