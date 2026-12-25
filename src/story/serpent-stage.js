import {createLordBattle} from './lord-battle.js';

// Cửa van dưới lòng sông Vọng Triều. Bệ đá giữa hai bờ nước, cửa van ở phía bắc.
export const serpentGate = Object.freeze({x:747, y:868});
export const sluiceMouth = Object.freeze({x:480, y:92});
export const serpentWorld = Object.freeze({mapWidth:960, mapHeight:640, title:'Cửa van Vọng Triều', spawn:[480, 480],
  canWalk:(x, y) => x >= 116 && x <= 844 && y >= 118 && y <= 548});
export const serpentMoves = Object.freeze({
  coil:{shape:'slam', windup:1.05, radius:118, power:1.2, near:100, rest:1.7, low:true, tip:'Sắp quật đuôi · Nhảy hoặc lùi xa'},
  lunge:{shape:'rush', windup:.85, radius:30, power:1.05, reach:330, speed:720, rest:1.8, tip:'Sắp lao · Né ngang'},
  jet:{shape:'jet', windup:.95, radius:19, power:.85, reach:350, near:280, count:3, spread:.42, rest:2, tip:'Sắp phun nước · Đứng giữa hai tia'},
  tide:{shape:'mark', windup:1.1, radius:52, power:.95, near:420, count:3, scatter:104, stagger:.22, rest:2.1, tip:'Cột nước sắp dâng · Rời vòng'}
});
export const serpentLord = Object.freeze({id:'xa-quan', name:'Triều Tịch Xà Quân', x:480, y:236, hp:7600, attack:150, defense:34, radius:36, speed:88});
export const waterSnake = Object.freeze({kind:'thuy-am-xa', name:'Thủy Âm Xà', hp:430, defense:22, radius:15, speed:118});
const phases = [
  {from:1, moves:['coil', 'jet', 'lunge']},
  {from:.55, moves:['tide', 'coil', 'lunge', 'jet'], brood:4, text:'Xà Quân lặn xuống · Hạ bầy rắn con nuôi máu nó'},
  {from:.22, moves:['lunge', 'tide', 'lunge', 'coil'], brood:3, pace:.82, text:'Xà Quân lại lặn · Hạ bầy rắn con'}
];
const says = {
  start:['Đỗ Vọng', 'Nó nằm chắn cửa van! Nước đục là nó sắp ra đòn, để ý dưới chân!'],
  'phase-2':['Đỗ Vọng', 'Nó lặn rồi! Bầy rắn con đang nuôi máu cho nó, chém hết đi!'],
  surface:['Đỗ Vọng', 'Nó trồi lên hết hơi rồi, đánh ngay!']
};
export const createSerpentBattle = ({onDamage}) => createLordBattle({onDamage, lord:serpentLord, moves:serpentMoves, phases, says, broodling:waterSnake,
  bounds:{left:136, right:824, top:138, bottom:532}});
