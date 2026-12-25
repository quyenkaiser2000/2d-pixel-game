import {createTowerBattle} from '../tower/enemies.js';

// Gốc tùng bên suối trong Rừng Tuyết, nơi Mạc Tầm chôn hộp tuần tra. Máy chủ và trình duyệt dùng chung.
// Chỗ đứng trên bản đồ chung để vào cảnh.
export const patrolBox = Object.freeze({x:893, y:936});
export const patrolMound = Object.freeze({x:466, y:128});
export const wolfWorld = Object.freeze({mapWidth:960, mapHeight:640, title:'Gốc tùng bên suối', spawn:[648, 428],
  canWalk:(x, y) => x >= 110 && x <= 850 && y >= 88 && y <= 552 && Math.hypot((x - patrolMound.x) / 24, (y - patrolMound.y) / 11) >= 1});
// Bộ chiêu của Huyết Nha Lang Vương trong tháp, sức vừa với người mới lên Luyện Khí tầng 4.
export const wolfFoe = Object.freeze({name:'Tuyết Lang Vương', cub:'Tuyết Lang con', at:[430, 236], stats:[1150, 19, 7]});
export const createWolfBattle = ({onDamage}) => createTowerBattle(6, {onDamage, foe:wolfFoe});
export const pickWolf = (enemy, x, y) => {
  const [size, lift] = enemy.boss ? [57, 43] : [33, 23];
  return ((x - enemy.x) / size) ** 2 + ((y - enemy.y + lift) / size) ** 2 <= 1;
};
