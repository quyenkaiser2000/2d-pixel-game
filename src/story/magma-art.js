import {directionFromVector, directions} from '../characters/directions.js';
import {ellipse} from '../engine/pixels.js';

const rows = {2:0, '-4':1, '-1':2, '-3':3, '-2':4, 4:3, 1:2, 3:1};
// 0–3 bước chân, 4–7 hạ thân, nhổm, phun và gầm, 8–11 xoay mai, lật và ngủ.
const moves = {
  bite:[4, 1, 6, 4],
  stomp:[4, 1, 5, 4],
  magma:[4, 7, 6, 6],
  ember:[4, 5, 7, 7],
  heat:[4, 1, 7, 7],
  spin:[4, 4, 8, 8]
};

// Trạng thái riêng của khung nhìn. Giữ hướng đã ngắm suốt lúc vận chiêu và trúng đòn.
export function magmaPose() {
  let dir = 2, cast;
  return (enemy, hero, attacks, time, still, frame) => {
    const skill = enemy.skill || enemy.struck;
    if (!skill || cast !== skill) {
      const rays = attacks.filter(a => a.owner === enemy.id && a.skill === skill);
      const aim = skill === 'magma' ? rays[1] : skill === 'ember' || skill === 'spin' || skill === 'bite' ? rays[0] : null;
      if (!enemy.stun && !enemy.changing && frame == null) {
        dir = directionFromVector((aim?.tx ?? hero?.x ?? enemy.x) - enemy.x, (aim?.ty ?? hero?.y ?? enemy.y) - enemy.y) || dir;
      }
      cast = skill;
    }
    let pose = 4;
    if (frame === 13) pose = 11;
    else if (enemy.stun > 0 || frame === 12) pose = 10;
    else if (moves[skill]) {
      const t = enemy.skill ? enemy.windup : 1;
      pose = moves[skill][t < .28 ? 0 : t < .59 ? 1 : t < .97 ? 2 : 3];
      if (pose === 8 && !still) pose += Math.floor(time * 14) % 2;
    } else if (enemy.moving && !still) pose = Math.floor(time * 5.2) % 4;
    const key = pose >= 8 ? 'mai' : (pose >= 4 ? 'danh-' : 'di-') + rows[dir];
    const sprite = {key, col:pose % 4, flip:dir > 0 && dir !== 2};
    if (skill === 'bite' && !still && !enemy.stun && frame == null) {
      // Rút cổ, lao ra khép hàm đúng nhịp sát thương rồi trở về điểm đứng.
      const hit = attacks.find(a => a.owner === enemy.id && a.skill === skill && a.resolved);
      const push = hit ? 17 * Math.max(0, 1 - (hit.age - hit.windup) / .28)
        : -5 + 22 * Math.max(0, (enemy.windup - .65) / .35);
      sprite.dx = Math.round(directions[dir].x * push);
      sprite.dy = Math.round(directions[dir].y * push);
    }
    return sprite;
  };
}

export function createMagmaBody(g, art) {
  const select = magmaPose();
  return (enemy, hero, attacks, time, still, frame) => {
    const {key, col, flip, dx = 0, dy = 0} = select(enemy, hero, attacks, time, still, frame);
    g.save();
    ellipse(g, '#0b1c2a88', enemy.x, enemy.y, 88, 26);
    g.translate(enemy.x + dx, enemy.y + dy);
    if (flip) g.scale(-1, 1);
    if (enemy.hurt > 0) g.filter = 'brightness(1.5)';
    g.imageSmoothingEnabled = false;
    g.drawImage(art['hoa-quy-' + key], col * 560, 0, 560, 520, -140, -210, 280, 260);
    g.restore();
  };
}
