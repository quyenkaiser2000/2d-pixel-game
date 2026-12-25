import {createLordBattle} from './lord-battle.js';

// Nguyệt Đài lúc trăng lên: sân đá tròn trên biển mây, ba trụ ấn quanh sân.
export const moonGate = Object.freeze({x:2560, y:785});
export const moonPillars = Object.freeze([[480, 96], [140, 452], [820, 452]].map(Object.freeze));
export const moonWorld = Object.freeze({mapWidth:960, mapHeight:640, title:'Nguyệt Đài', spawn:[480, 486],
  canWalk:(x, y) => ((x - 480) / 366) ** 2 + ((y - 330) / 226) ** 2 <= 1});
export const moonMoves = Object.freeze({
  fist:{shape:'slam', windup:1.05, radius:112, power:1.25, near:96, rest:1.6, low:true, tip:'Sắp nện · Nhảy hoặc lùi xa'},
  shard:{shape:'jet', windup:.95, radius:18, power:.85, reach:380, near:300, count:3, spread:.38, rest:1.9, tip:'Sắp bắn băng · Đứng giữa hai tia'},
  halo:{shape:'ring', windup:1.3, radius:236, inner:84, power:1.3, near:220, rest:1.9, tip:'Nguyệt luân · Áp sát vào thân nó'},
  frost:{shape:'mark', windup:1.05, radius:50, power:.95, near:460, count:4, scatter:100, stagger:.2, rest:1.9, tip:'Hàn quang rơi · Rời vòng'},
  charge:{shape:'rush', windup:.85, radius:32, power:1.1, reach:320, speed:660, rest:1.7, tip:'Sắp lao · Né ngang'}
});
export const moonLord = Object.freeze({id:'tran-linh', name:'Hàn Nguyệt Trấn Linh', x:480, y:250, hp:13500, attack:205, defense:50, radius:34, speed:74});
const phases = [
  {from:1, moves:['fist', 'shard', 'charge']},
  {from:.66, moves:['halo', 'fist', 'shard', 'halo', 'charge'], text:'Trụ thứ nhất sáng · Trấn Linh vận nguyệt luân'},
  {from:.33, moves:['frost', 'halo', 'charge', 'fist', 'frost', 'shard'], pace:.8, text:'Trụ thứ hai sáng · Hàn quang phủ sân'}
];
const says = {
  start:['Hàn Nguyệt Trấn Linh', 'Kẻ nào… dưới trăng… đụng vào ấn…'],
  'phase-2':['Hàn Nguyệt Trấn Linh', 'Lạnh… ai mở van… lạnh quá…'],
  'phase-3':['Hàn Nguyệt Trấn Linh', 'Ba trụ… phải giữ… ba trụ…']
};
export const createMoonBattle = ({onDamage}) => createLordBattle({onDamage, lord:moonLord, moves:moonMoves, phases, says,
  bounds:{left:190, right:770, top:170, bottom:490}});
