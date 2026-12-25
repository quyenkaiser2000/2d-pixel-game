import {createBeastBattle} from './beast-battle.js';

// Trong ấn môn Trấn Uyên, nơi hàn khí dưới phong ấn dâng lên.
export const windCenter = Object.freeze({x:480, y:320});
export const windWorld = Object.freeze({mapWidth:960, mapHeight:640, title:'Trấn Uyên', spawn:[480, 372],
  canWalk:(x, y) => x >= 110 && x <= 850 && y >= 88 && y <= 552});
export const windRules = {attack:26};
const ring = (kind, count, radius, turn = 0, delay = 0) => Array.from({length:count}, (_, i) => {
  const a = turn + i / count * Math.PI * 2;
  return [kind, Math.round(Math.cos(a) * radius), Math.round(Math.sin(a) * radius * .62), delay + i * .25];
});
const waves = [
  {name:'Đợt hàn linh thứ nhất', mobs:ring('han-linh', 3, 230, .4)},
  {name:'Đợt hàn linh thứ hai', mobs:[...ring('han-linh', 3, 230, 1.2), ...ring('bang-linh', 1, 280, 4.2, 1)]},
  {name:'Đợt hàn linh thứ ba', mobs:[...ring('han-linh', 3, 240, .1), ...ring('bang-linh', 2, 290, 2.2, 1.5)]},
  {name:'Đợt hàn linh thứ tư', mobs:[...ring('han-linh', 4, 240, .8), ...ring('bang-linh', 2, 300, .2, 2)]},
  {name:'Hàn Linh Tướng', mobs:[['han-linh-tuong', 0, -190], ...ring('han-linh', 2, 250, 0, 3), ...ring('bang-linh', 2, 290, 1.5, 9)]}
];
const says = {
  start:['Yến Thạch', 'Hàn khí sẽ ngấm vào kinh mạch. Đừng tránh nó, đánh tan hàn linh thì khí lạnh tự rút.'],
  'after-1':['Yến Thạch', 'Hơi thở đã đều. Giữ nguyên như vậy.'],
  cold:['Yến Thạch', 'Hàn khí sắp đầy! Hạ một con, mau!'],
  'wave-4':['Yến Thạch', 'Thứ mạnh nhất dưới ấn môn đang lên. Đây là lượt cuối.']
};
export const createWindBattle = ({onDamage}) => createBeastBattle({onDamage, waves, says, attack:windRules.attack, center:windCenter, cold:true,
  bounds:{left:118, right:842, top:98, bottom:546}});
