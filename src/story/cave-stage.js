import {createLordBattle} from './lord-battle.js';

// Động phủ vùi dưới cát cạnh Cổng cổ. Sảnh đá chữ nhật, đài tọa hóa ở phía bắc.
export const caveHall = Object.freeze({left:124, right:836, top:158, bottom:566});
export const caveSeat = Object.freeze({x:480, y:112});
export const caveWorld = Object.freeze({mapWidth:960, mapHeight:640, title:'Động phủ dưới cát', spawn:[480, 504],
  canWalk:(x, y) => x >= caveHall.left && x <= caveHall.right && y >= caveHall.top && y <= caveHall.bottom});
export const caveMoves = Object.freeze({
  arc:{shape:'slam', windup:1.05, radius:120, power:1.2, near:104, rest:1.5, tip:'Sắp chém vòng · Lùi xa'},
  qi:{shape:'jet', windup:.9, radius:16, power:.8, reach:470, near:360, count:5, spread:.3, rest:1.7, tip:'Sắp phóng kiếm khí · Đứng giữa hai tia'},
  ride:{shape:'rush', windup:.8, radius:30, power:1.1, reach:400, speed:900, rest:1.1, tip:'Sắp ngự kiếm lao tới · Né ngang'},
  rain:{shape:'mark', windup:1, radius:46, power:.9, near:480, count:6, scatter:98, stagger:.16, rest:1.9, tip:'Kiếm sắp rơi · Rời vòng'},
  array:{shape:'row', windup:1.15, radius:36, power:1.2, near:560, count:2, stagger:.85, rest:2.2, tip:'Kiếm trận dọc · Né sang luồng bên cạnh rồi né về'},
  cross:{shape:'row', across:true, windup:1.15, radius:34, power:1.2, near:560, count:2, stagger:.85, rest:2.2, tip:'Kiếm trận ngang · Né sang luồng bên cạnh rồi né về'}
});
export const caveLord = Object.freeze({id:'kiem-y', name:'Thủ Môn Kiếm Ý', x:480, y:250, hp:34000, attack:440, defense:80, radius:30, speed:96});
const phases = [
  {from:1, moves:['arc', 'qi', 'ride']},
  {from:.66, moves:['array', 'ride', 'arc', 'qi', 'array', 'ride', 'ride'], text:'Kiếm quanh sảnh rung lên · Kiếm ý bày trận'},
  {from:.33, moves:['rain', 'cross', 'ride', 'ride', 'arc', 'array', 'qi'], pace:.8, text:'Kiếm ý dốc hết · Kiếm trận đan ngang dọc'}
];
const says = {
  start:['Thủ Môn Kiếm Ý', 'Chủ nhân ngồi đó đã ba trăm năm. Muốn lại gần thì để kiếm nói trước.'],
  'phase-2':['Thủ Môn Kiếm Ý', 'Được. Tay ngươi cầm kiếm, không phải cầm sắt.'],
  'phase-3':['Thủ Môn Kiếm Ý', 'Đây là đường kiếm cuối cùng người để lại. Nhìn cho kỹ.']
};
export const createCaveBattle = ({onDamage}) => createLordBattle({onDamage, lord:caveLord, moves:caveMoves, phases, says, field:caveHall,
  bounds:{left:172, right:788, top:200, bottom:516}});
