import {createBeastBattle} from './beast-battle.js';

// Đường qua bến vắng: dải bãi khô chạy dọc mép đầm, Mạc Tầm đi từ đông sang tây.
export const escortWidth = 1560, escortHeight = 640;
export const laneAt = x => 330 + Math.sin(x / 210) * 34;
export const laneHalf = 92;
export const escortExit = 160;
const start = 1420;
// Lực đánh gốc của yêu thú và khí huyết của Mạc Tầm.
export const escortRules = {attack:39, wardHp:440};
export const onLane = (x, y) => Math.abs(y - laneAt(x)) < laneHalf;
export const escortWorld = Object.freeze({mapWidth:escortWidth, mapHeight:escortHeight, title:'Bến vắng Liên Vụ', spawn:[start - 62, laneAt(start - 62) + 26],
  canWalk:(x, y) => x >= 110 && x <= 1470 && y >= 96 && y <= 548, movementSpeedAt:(x, y) => onLane(x, y) ? 1 : .86});
const waves = [
  {name:'Thủy Tức Oa chặn đường', mobs:[['thuy-tuc-oa', -200, -70], ['thuy-tuc-oa', -210, 60], ['thuy-tuc-oa', 40, -170, 4], ['thuy-tuc-oa', 60, 165, 5]]},
  {name:'Vụ Lân Ngư đuổi tới', mobs:[['vu-lan-ngu', -230, 0], ['vu-lan-ngu', -90, -180], ['vu-lan-ngu', -90, 180], ['vu-lan-ngu', 190, -60, 5], ['vu-lan-ngu', 190, 70, 6]]},
  {name:'Thanh Đằng Trùng Chúa', mobs:[['trung-chua', -230, 0], ['thanh-dang-trung', -150, -150, 1], ['thanh-dang-trung', -150, 150, 1.6], ['thanh-dang-trung', 130, -140, 9], ['thanh-dang-trung', 130, 140, 9.6]]}
];
const says = {
  start:['Mạc Tầm', 'Chân ta còn tê, đi chậm thôi. Con nào nhắm ta thì chém nó một nhát, nó sẽ quay sang ngươi.'],
  'wave-0':['Mạc Tầm', 'Mặt nước động rồi. Bám sát ta!'],
  'after-0':['Mạc Tầm', 'Đi tiếp đi, dừng lâu là bầy sau kéo tới.'],
  'wave-1':['Mạc Tầm', 'Lân Ngư! Chúng lao thẳng, né sang bên.'],
  'wave-2':['Mạc Tầm', 'Trùng Chúa… nó nuôi đám rễ đã giữ chân ta.'],
  'after-2':['Mạc Tầm', 'Qua khỏi bến này là tới đường về Tông Môn.'],
  weak:['Mạc Tầm', 'Ta không chịu được mấy đòn nữa!'],
  wait:['Mạc Tầm', 'Chờ ta với.']
};
export const createEscortBattle = ({onDamage}) => createBeastBattle({onDamage, waves, says, attack:escortRules.attack,
  bounds:{left:110, right:1460, top:104, bottom:540},
  ward:{id:'mac-tam', name:'Mạc Tầm', x:start, y:laneAt(start), hp:escortRules.wardHp, stops:[1170, 800, 430], exit:escortExit, pace:56, lane:laneAt}});
