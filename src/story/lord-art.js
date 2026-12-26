import {enemyImage,enemyPose,enemyRect} from '../characters/enemy-motion.js';
import {ellipse} from '../engine/pixels.js';

// Các đại yêu trong cơ duyên. Vẽ bằng scripts/bake-encounter-lords.py và scripts/bake-foundation-lords.py, mọi hình quay sang trái.
const sheets = {
  'xa-quan':{cell:[416, 368], foot:[224, 340], density:1.72, idle:[0, 1, 2, 3], pace:3.4, shadow:62, lift:142,
    ready:{coil:4, lunge:4, jet:4, tide:6}, strike:{coil:8, lunge:5, jet:6, tide:6}, stunned:7},
  'thuy-am-xa':{cell:[128, 96], foot:[68, 86], density:1.9, idle:[0, 1, 2, 3], pace:6, shadow:17, lift:46, ready:{}, strike:{bite:4}, stunned:0},
  'tran-linh':{cell:[416, 424], foot:[212, 402], density:2.05, idle:[0, 0, 1, 1], walk:[2, 3, 4, 5], pace:3, shadow:44, lift:156,
    ready:{fist:6, shard:8, halo:8, frost:8, charge:6}, strike:{fist:7, shard:8, halo:8, frost:8, charge:9}, stunned:10, calm:11},
  'kiem-y':{cell:[464, 456], foot:[236, 436], density:2.6, idle:[0, 1, 2, 3], pace:3.2, shadow:26, lift:152,
    ready:{arc:4, qi:6, ride:8, rain:7, array:7, cross:7}, strike:{arc:5, qi:6, ride:8, rain:7, array:7, cross:7}, stunned:9, calm:10},
  'hoa-quy':{cell:[528, 440], foot:[286, 404], density:2.2, idle:[0, 0, 1, 1], walk:[2, 3, 4, 5], pace:2.6, shadow:88, lift:128,
    ready:{stomp:6, magma:8, ember:14, spin:10, heat:14}, strike:{stomp:7, magma:9, ember:14, spin:[10, 11], heat:14}, stunned:12, calm:13},
  'hac-giao':{cell:[544, 504], foot:[300, 462], density:2.45, idle:[0, 1, 2, 3], pace:3.4, shadow:74, lift:182,
    ready:{tail:8, maul:4, breath:4, whirl:9, orbs:9}, strike:{tail:5, maul:5, breath:6, whirl:9, orbs:9}, stunned:7}
};
export const lordLift = kind => sheets[kind].lift;

// frame ép sẵn khung hình, sink là phần thân đã chìm xuống nước (0–1). enemy.struck: chiêu vừa trúng đất, giữ dáng thêm một nhịp.
export function drawLord(g, art, enemy, time, still, {frame, sink = 0, alpha = 1, shadow = '#0b1c2a88'} = {}) {
  const spec = sheets[enemy.kind], sheet = art[enemy.kind];
  if (!sheet) return;
  const [wide, tall] = spec.cell, [fx, fy] = spec.foot, k = 1 / spec.density;
  const beat = still ? 0 : Math.floor(time * spec.pace * (enemy.moving && spec.walk ? 2 : 1)) % 4;
  const act = enemy.skill ? (enemy.windup >= .97 ? spec.strike : spec.ready)[enemy.skill] : spec.strike[enemy.struck];
  const pose = Array.isArray(act) ? act[still ? 0 : Math.floor(time * 14) % act.length] : act;
  const index = frame ?? (enemy.stun > 0 || enemy.changing > 0 && spec.stunned === 10 ? spec.stunned : pose ?? (enemy.moving && spec.walk || spec.idle)[beat]);
  g.save();
  g.globalAlpha *= alpha;
  ellipse(g, shadow, enemy.x, enemy.y, spec.shadow, spec.shadow * .3);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.translate(enemy.x, enemy.y);
  if (enemy.facing > 0) g.scale(-1, 1);
  if (enemy.hurt > 0) g.filter = 'brightness(1.5)';
  const motion=enemyImage(enemy.kind);
  if(motion){
    const skill=enemy.skill||enemy.struck;
    const pose=enemyPose(enemy.kind,time*1000,{
      skill:Object.keys(spec.strike).indexOf(skill),moving:enemy.moving,reduced:still,
      fallen:enemy.fallAge??(enemy.hp===0?230:undefined),
      stunned:enemy.stun>0,hit:enemy.hurt>0?0:undefined,
      windup:enemy.skill?enemy.windup:undefined,release:enemy.struck?enemy.strikeAge:undefined
    });
    // Three sea/ice sheets face right, unlike the original encounter sheets.
    if(['xa-quan','thuy-am-xa','tran-linh'].includes(enemy.kind))g.scale(-1,1);
    g.imageSmoothingEnabled=false;
    const size=spec.lift*(enemy.kind==='hac-giao'?1.54:1.24);
    const rect=enemyRect(motion,pose,size);
    rect[3]*=1-sink;
    rect[5]+=size*sink;
    rect[7]*=1-sink;
    g.drawImage(motion,...rect);
    g.restore();
    return;
  }
  const cut = tall * (1 - sink);
  g.drawImage(sheet, index * wide, 0, wide, cut, -fx * k, (-fy + tall * sink) * k, wide * k, cut * k);
  g.restore();
}
