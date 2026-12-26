import {createLordBattle} from './lord-battle.js';

// Lòng núi Dung Nham: phiến bazan nổi giữa hồ dung nham, chỗ Hỏa Quy nằm ngủ.
export const turtleBank = Object.freeze({x:1108, y:538});
export const magmaSlab = Object.freeze({x:480, y:342, rx:392, ry:226});
export const magmaWorld = Object.freeze({mapWidth:960, mapHeight:640, title:'Lòng núi Dung Nham', spawn:[480, 506],
  canWalk:(x, y) => ((x - magmaSlab.x) / (magmaSlab.rx - 18)) ** 2 + ((y - magmaSlab.y) / (magmaSlab.ry - 14)) ** 2 <= 1});
export const magmaMoves = Object.freeze({
  stomp:{shape:'slam', windup:1.1, radius:142, power:1.3, near:118, rest:1.7, low:true, tip:'Sắp giậm chân · Nhảy hoặc lùi xa'},
  magma:{shape:'jet', windup:1, radius:22, power:.9, reach:430, near:330, count:3, spread:.4, rest:1.9, tip:'Sắp phun nham thạch · Đứng giữa hai tia'},
  ember:{shape:'mark', windup:1.15, radius:48, power:.95, near:480, count:4, scatter:112, stagger:.22, linger:4, burn:.28, rest:2.1, tip:'Đá lửa sắp rơi · Rời vòng, tránh vũng lửa'},
  spin:{shape:'rush', windup:1, radius:44, power:1.25, reach:460, speed:640, rest:1.6, tip:'Rụt vào mai, sắp xoay tới · Né ngang'},
  heat:{shape:'ring', windup:1.3, radius:252, inner:100, power:1.25, near:232, rest:1.9, tip:'Sóng nhiệt · Áp sát vào thân nó'}
});
export const magmaLord = Object.freeze({id:'hoa-quy', name:'Hỏa Quy Ngàn Năm', x:480, y:262, hp:34000, attack:720, defense:110, radius:46, speed:50,
  shell:.4, daze:4, broken:'Hỏa Quy lật ngửa · Đánh ngay!'});
const phases = [
  {from:1, moves:['stomp', 'magma', 'spin']},
  {from:.64, moves:['ember', 'heat', 'stomp', 'spin', 'magma'], text:'Mai nứt ra ánh lửa · Đá lửa rơi khắp phiến đá'},
  {from:.3, moves:['spin', 'ember', 'heat', 'spin', 'magma', 'stomp', 'ember'], pace:.8, text:'Hỏa Quy nổi giận · Dung nham dâng quanh phiến đá'}
];
const says = {
  start:['Hỏa Quy Ngàn Năm', 'Hừm… lại có người làm ta mất giấc.'],
  shell:['Hỏa Quy Ngàn Năm', 'Gãi ngứa à? Mai này ta mọc ngàn năm rồi.'],
  'phase-2':['Hỏa Quy Ngàn Năm', 'Nóng rồi đấy. Đừng trách ta không báo trước.'],
  'phase-3':['Hỏa Quy Ngàn Năm', 'Đủ rồi! Cả ngọn núi này là lửa của ta!']
};
export const createMagmaBattle = ({onDamage}) => createLordBattle({onDamage, lord:magmaLord, moves:magmaMoves, phases, says,
  bounds:{left:200, right:760, top:206, bottom:478}});
