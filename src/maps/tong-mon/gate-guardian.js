import {ellipse,polygon} from '../../engine/pixels.js';
import {contour,diamond} from './inlay-art.js';
import {jewel} from './seal-stone-art.js';

const ink='#152638',shade='#355061',slate='#547780',stone='#82aaa4';
const pale='#bbd7c2',light='#fff6d7',gold='#e6b76e',jade='#8affe0';
function stroke(g,color,width) {
  g.strokeStyle=color;
  g.lineWidth=width;
  g.stroke();
}

function line(g,points,color,width=1) {
  contour(g,points,false,.5);
  stroke(g,color,width);
}

function relief(g,points,color,round=.5) {
  contour(g,points,true,round);
  g.fillStyle=color;
  g.fill();
}

function carve(g,points,color,round=.42) {
  relief(g,points,color,round);
  stroke(g,ink,1.25);
}

// The tail turns back on itself like the clouds on the stone plinth.
function plume(g) {
  g.beginPath();
  g.moveTo(17,-5);
  g.bezierCurveTo(29,-15,24,-17,22,-25);
  g.bezierCurveTo(19,-34,32,-35,24,-43);
  g.bezierCurveTo(30,-42,35,-37,30,-29);
  g.quadraticCurveTo(33,-29,35,-33);
  g.bezierCurveTo(36,-25,29,-25,31,-17);
  g.quadraticCurveTo(35,-5,24,-3);
  g.closePath();
  g.fillStyle=slate;
  g.fill();
  stroke(g,ink,1.3);
  g.beginPath();
  g.moveTo(23,-6);
  g.bezierCurveTo(36,-13,16,-24,30,-36);
  g.quadraticCurveTo(27,-30,29,-25);
  g.quadraticCurveTo(32,-26,34,-30);
  g.bezierCurveTo(27,-20,37,-11,23,-6);
  g.fillStyle='#23847b';
  g.fill();
  line(g,[[24,-23],[21,-28],[28,-36],[27,-40]],pale,1.5);
  line(g,[[26,-9],[31,-15],[25,-24],[28,-31]],jade,1.5);
  line(g,[[29,-22],[31,-24],[33,-27]],jade);
}

function paw(g,x,y,near) {
  g.save();
  g.translate(x,y);
  carve(g,[[-7,0],[-7,-2],[-5,-5],[-1,-6],[3,-5],[5,-1],[4,0]],near?stone:slate);
  line(g,[[-6,-3],[-4,-5],[1,-5],[3,-4]],near?light:pale);
  for(const u of [-4,-1,2]) {
    line(g,[[u-1,-1],[u,-3]],shade);
    line(g,[[u,-1],[u+1,-2.5]],near?pale:stone);
  }
  g.restore();
}

function body(g) {
  carve(g,[[-18,-26],[-11,-23],[-15,-15],[-21,-6],[-21,-3],[-29,-3],
    [-26,-10],[-22,-14],[-22,-21]],slate);
  line(g,[[-25,-9],[-21,-15],[-20,-21]],pale,1.6);
  paw(g,-26,-2,false);
  carve(g,[[-21,-36],[-7,-45],[2,-33],[11,-26],[20,-26],[25,-22],
    [26,-11],[21,-7],[12,-7],[7,-10],[1,-8],[-7,-9],[-17,-15],
    [-22,-23],[-22,-29]],stone);
  relief(g,[[-18,-31],[-6,-28],[8,-16],[15,-20],[10,-9],[1,-8],
    [-8,-10],[-19,-19],[-20,-26]],slate);
  relief(g,[[-21,-23],[-21,-30],[-15,-31],[-11,-25],[-14,-17],[-17,-18]],pale);
  line(g,[[-21,-25],[-20,-22],[-17,-19]],light,1.5);
  relief(g,[[-8,-11],[-2,-15],[2,-22],[7,-20],[8,-16],[3,-12]],stone);
  line(g,[[-6,-12],[-1,-16],[2,-21]],pale,1.3);
  line(g,[[0,-12],[4,-15],[5,-18]],pale);
  // Bent haunch, hock and resting rear paw.
  carve(g,[[8,-12],[6,-18],[9,-23],[15,-26],[21,-25],[25,-21],[26,-15],
    [23,-9],[25,-5],[21,-1],[9,-1],[8,-5],[15,-7]],stone);
  relief(g,[[20,-23],[25,-20],[25,-15],[22,-9],[23,-5],[19,-3],
    [12,-3],[17,-8],[13,-13],[19,-12],[22,-16]],slate);
  relief(g,[[7,-18],[10,-23],[16,-25],[20,-23],[13,-21],[10,-16],[12,-10],[8,-13]],pale);
  line(g,[[9,-21],[14,-24],[18,-24]],light,1.4);
  g.beginPath();
  g.moveTo(18,-9);
  g.bezierCurveTo(11,-12,13,-20,18,-19);
  g.bezierCurveTo(22,-18,19,-13,17,-15);
  stroke(g,shade,1.25);
  line(g,[[15,-12],[12,-15],[14,-19],[17,-20]],pale);
  paw(g,10,-.5,true);
}

function shoulder(g) {
  carve(g,[[-16,-24],[-10,-29],[-4,-28],[1,-24],[1,-18],[-5,-13],[-10,-7],
    [-10,-3],[-19,-3],[-18,-9],[-15,-14]],stone);
  relief(g,[[-15,-23],[-10,-27],[-5,-25],[-10,-20],[-12,-13],[-17,-8],[-14,-15]],pale);
  relief(g,[[-5,-25],[0,-21],[-2,-16],[-6,-14],[-11,-7],[-16,-6],[-9,-14]],slate);
  line(g,[[-16,-11],[-14,-16],[-15,-21],[-12,-25]],light,1.5);
  line(g,[[-18,-10],[-10,-7]],ink,3.5);
  line(g,[[-18,-10],[-10,-7]],gold,1.7);
  paw(g,-16,0,true);
  for(const [r,color] of [[5.8,shade],[5,gold],[4,slate]]) ellipse(g,color,-8,-21,r,r);
  line(g,[[-12,-23],[-10,-25],[-7,-26]],light);
  jewel(g,-8,-21,2.1,2.8,jade);
}

function mane(g) {
  // Each lock has two sweeping arcs on its lit edge. The reverse curve
  // narrows to the same point, so the tufts stay distinct at game scale.
  carve(g,[[-18,-47],[-8,-51],[4,-50],[7,-45],[13,-43],[13,-37],
    [18,-34],[11,-30],[9,-25],[4,-26],[6,-22],[0,-24],[-9,-32],[-17,-33]],slate);
  const locks=[
    [[-15,-47],[-9,-53,-4,-50,3,-50],[8,-50,11,-51,14,-54],[10,-43,0,-44,-12,-40]],
    [[-10,-44],[-1,-49,5,-44,11,-43],[14,-42,18,-43,21,-46],[18,-35,9,-37,-9,-38]],
    [[-10,-40],[-2,-44,5,-37,12,-36],[17,-35,21,-36,24,-39],[23,-26,9,-29,-10,-35]],
    [[-13,-36],[-6,-40,1,-35,6,-31],[9,-28,12,-27,16,-27],[11,-20,2,-26,-11,-31]]
  ];
  for(const [root,crest,tip,back] of locks) {
    g.beginPath();
    g.moveTo(...root);
    g.bezierCurveTo(...crest);
    g.bezierCurveTo(...tip);
    g.bezierCurveTo(...back);
    g.closePath();
    g.fillStyle='#226b6b';
    g.fill();
    stroke(g,ink,1.25);
    g.save();
    g.clip();
    g.beginPath();
    g.moveTo(...root);
    g.bezierCurveTo(...crest);
    g.bezierCurveTo(...tip);
    stroke(g,jade,5.5);
    stroke(g,light,2.3);
    g.restore();
  }
}

function head(g) {
  // Forked antler, swept ear and a raised brow over the recessed eye.
  carve(g,[[-22,-45],[-16,-51],[-14,-57],[-12,-52],[-5,-54],[3,-60],
    [0,-54],[-5,-51],[-13,-49],[-17,-44]],gold,.12);
  line(g,[[-17,-50],[-6,-53],[1,-58]],light,1.2);
  carve(g,[[-34,-41],[-30,-43],[-27,-42],[-23,-48],[-16,-48],[-10,-46],
    [-4,-47],[1,-44],[-6,-42],[-9,-38],[-5,-33],[-11,-33],[-7,-29],
    [-15,-30],[-18,-26],[-24,-28],[-29,-31],[-28,-34],[-22,-34],
    [-25,-36],[-32,-35],[-35,-38]],pale,.22);
  polygon(g,slate,[[-19,-41],[-11,-45],[-4,-46],[-10,-42],[-13,-36],
    [-8,-34],[-15,-34],[-10,-30],[-18,-31],[-21,-28],[-23,-30],[-19,-35]]);
  polygon(g,ink,[[-33,-36],[-25,-38],[-20,-36],[-19,-34],[-23,-31],[-28,-32]]);
  polygon(g,light,[[-31,-36],[-28,-37],[-29,-33]]);
  polygon(g,light,[[-25,-32],[-24,-35],[-23,-32]]);
  line(g,[[-34,-39],[-31,-42],[-28,-41],[-24,-43]],light,1.5);
  line(g,[[-33,-39],[-31,-40],[-30,-39]],ink,1.5);
  line(g,[[-27,-42],[-22,-45],[-17,-45],[-12,-48]],light,2);
  polygon(g,ink,[[-26,-42],[-21,-43],[-15,-44],[-20,-39],[-24,-39]]);
  diamond(g,-22,-41.2,2.4,1.25,gold);
  diamond(g,-22,-41.2,1.4,.85,light);
  line(g,[[-22,-38],[-16,-40],[-12,-44]],stone,1.5);
  line(g,[[-15,-39],[-15,-36],[-10,-34]],light,1.3);
  line(g,[[-28,-31],[-23,-30],[-18,-33]],light);
  g.beginPath();
  g.moveTo(-26,-29);
  g.bezierCurveTo(-29,-24,-19,-26,-23,-20);
  stroke(g,ink,3.5);
  stroke(g,jade,1.65);
  g.beginPath();
  g.moveTo(-30,-37);
  g.bezierCurveTo(-20,-42,-21,-31,-14,-33);
  g.quadraticCurveTo(-10,-34,-11,-36);
  stroke(g,shade,2.25);
  stroke(g,light,1);
}

// Local origin is the top of the pedestal. Mirror the whole carving for the other side.
export function gateGuardian(g) {
  g.save();
  g.lineJoin='round';
  g.lineCap='round';
  ellipse(g,'#12263594',-2,-2,33,3);
  plume(g);
  body(g);
  shoulder(g);
  mane(g);
  head(g);
  g.restore();
}
