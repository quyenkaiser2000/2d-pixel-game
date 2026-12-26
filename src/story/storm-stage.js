import {createLordBattle} from './lord-battle.js';

// Bãi đá ngầm dưới chân thác Liên Vũ, giữa Lạch Nước Sâu. Kiếp vân tụ ngay trên đầu.
export const stormShoal = Object.freeze({x:1836, y:452});
export const stormReef = Object.freeze({x:480, y:348, rx:404, ry:236});
export const stormWorld = Object.freeze({mapWidth:960, mapHeight:640, title:'Lạch Nước Sâu', spawn:[480, 520],
  canWalk:(x, y) => ((x - stormReef.x) / (stormReef.rx - 16)) ** 2 + ((y - stormReef.y) / (stormReef.ry - 14)) ** 2 <= 1});
export const stormMoves = Object.freeze({
  tail:{shape:'slam', windup:1, radius:140, power:1.2, near:116, rest:1.6, low:true, tip:'Sắp quật đuôi · Nhảy hoặc lùi xa'},
  maul:{shape:'rush', windup:.8, radius:36, power:1.15, reach:430, speed:860, rest:1.4, tip:'Sắp bổ tới · Né ngang'},
  breath:{shape:'jet', windup:.95, radius:20, power:.85, reach:450, near:340, count:5, spread:.32, rest:1.8, tip:'Sắp phun hắc thủy · Đứng giữa hai tia'},
  whirl:{shape:'ring', windup:1.25, radius:252, inner:98, power:1.25, near:232, rest:1.8, tip:'Nước xoáy · Áp sát vào thân nó'},
  orbs:{shape:'mark', windup:1.05, radius:50, power:.9, near:480, count:5, scatter:112, stagger:.18, rest:1.9, tip:'Lôi châu sắp rơi · Rời vòng'}
});
export const stormLord = Object.freeze({id:'hac-giao', name:'Hắc Giao Độ Kiếp', x:480, y:262, hp:120000, attack:1600, defense:150, radius:42, speed:92});
const bolt = Object.freeze({windup:1.2, radius:54, power:1.25, smite:.01});
const phases = [
  {from:1, moves:['tail', 'breath', 'maul'], sky:{...bolt, every:5.4}},
  {from:.68, moves:['whirl', 'maul', 'orbs', 'tail', 'breath'], sky:{...bolt, every:4.4}, text:'Kiếp lôi thứ hai · Sét đánh cả nó lẫn bạn'},
  {from:.34, moves:['maul', 'orbs', 'whirl', 'maul', 'tail', 'breath'], pace:.82, sky:{...bolt, every:3.4}, text:'Kiếp lôi cuối cùng · Kiếp vân hạ thấp'}
];
const says = {
  start:['Hắc Giao', 'Ngàn năm mới tới một lần kiếp này… Kẻ nào dám chen vào?'],
  smitten:['Hắc Giao', 'Ngươi… dám dẫn lôi kiếp vào ta?'],
  'phase-2':['Hắc Giao', 'Đạo thứ nhất đã qua! Sấm nữa đi!'],
  'phase-3':['Hắc Giao', 'Còn một đạo nữa thôi… chỉ một đạo nữa là ta hóa rồng!']
};
export const createStormBattle = ({onDamage}) => createLordBattle({onDamage, lord:stormLord, moves:stormMoves, phases, says,
  bounds:{left:190, right:770, top:206, bottom:500}});
