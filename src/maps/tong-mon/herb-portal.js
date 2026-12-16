import {gameFont} from '../../engine/game-font.js';
import {ellipse,polygon} from '../../engine/pixels.js';
import {herbDoorDepth} from './herb-hall-layout.js';
import {lotusCup} from './herb-lotus.js';
import {arc,beveled,diamond,outline,TAU,wash} from './inlay-art.js';

const ink='#0b2123',umber='#603822',gold='#dfa652',ivory='#ffedb0';
const bronze=['#593421','#c58842','#ffdf8a','#cb8946','#80502c','#edb466','#462c23'];
const enamel=['#103838','#448573','#8cb995','#376858','#154239','#08272b'];

function finish(g,x,y,u,v,colors) {
  const grad=g.createLinearGradient(x,y,u,v);
  colors.forEach((tone,i)=>grad.addColorStop(i/(colors.length-1),tone));
  return grad;
}

function trace(g,p,color,width) {
  g.lineWidth=width;
  g.strokeStyle=color;
  g.stroke(p);
}

function carve(g,p,face,edge=ink,w=.83) {
  g.fillStyle=face;
  g.fill(p);
  trace(g,p,edge,w);
}

function gilt(g,p,w) {
  trace(g,p,ink,w+1.1);
  trace(g,p,umber,w+.34);
  trace(g,p,gold,w);
  g.save();
  g.translate(0,-w*.26);
  trace(g,p,ivory,w*.38);
  g.restore();
}

// A curved brass shoe carries each end of the board. The return hooks sit
// behind the enamel and the polished stone projects in front of it.
function bracket(g) {
  const curl=new Path2D('M-4 -8 Q2 -8 7 -11 C6 -5 1 -5 3 -2 C7 1 12 -5 8 -5 Q6 -5 7 -3 M-4 8 C4 6 6 10 10 6 C13 2 7 0 7 4');
  gilt(g,curl,1.48);
  const mount=new Path2D('M-5 -10 Q2 -9 5 -1 Q2 8 -5 10 Q-1 4 -5 0 Q-1 -5 -5 -10Z');
  carve(g,mount,finish(g,-4,-8,3,6,bronze));
  for(const s of [-1,1]) {
    g.save();g.scale(1,s);
    const blade=new Path2D('M-1 2 Q0 7 -9 10 Q-7 4 -1 2Z');
    carve(g,blade,finish(g,-7,3,-2,8,enamel),gold,.73);
    trace(g,new Path2D('M-8 9 Q-4 7 -2 4'),'#ffe89f',.49);
    g.restore();
  }
  ellipse(g,ink,0,.6,4.49,5.52);
  ellipse(g,finish(g,-4,0,4,0,bronze),0,0,4.1,5.12);
  ellipse(g,ink,0,0,3.19,4.21);
  const stone=g.createRadialGradient(-.93,-1.75,.15,0,0,3.5);
  ['#eeffec','#78f4be','#1f9476','#0a4b43'].forEach((c,i)=>stone.addColorStop(i/3,c));
  ellipse(g,stone,0,0,2.67,3.69);
  ellipse(g,'#ffffe1',-.86,-1.89,.62,.83);
  arc(g,0,0,2.28,3.21,.59,1.67,'#a3f5ab',.54);
}

export function nameCrest(g,x,y,name) {
  g.save();
  g.translate(x,y);
  g.lineCap='round';
  // A raised lip follows the tile saddle. Above the arch the lower rail
  // returns upwards, leaving a small band of exposed wall between them.
  const board=new Path2D('M-46 -4 L-42 -9 Q-24 -8 -12 -10 Q0 -13 12 -10 Q24 -8 42 -9 L46 -4 V4 L42 10 Q25 11 13 10 Q0 8.6 -13 10 Q-25 11 -42 10 L-46 4Z');
  for(const [dy,c,w] of [[4.2,'#041616ae',3.6],[2.4,ink,3.6],[1.65,'#815030',2.35]]) {
    g.save();g.translate(0,dy);carve(g,board,c,c,w);g.restore();
  }
  const wood=finish(g,-2,-11,0,11,['#041f21','#0d3935','#1a4b3f','#103632','#071d22']);
  carve(g,board,wood,ink,4.1);
  trace(g,board,finish(g,-42,-9,42,9,bronze),2.99);
  trace(g,board,'#ffdf93',.78);
  g.save();g.scale(.944,.774);
  trace(g,board,'#021d1b',1.6);
  trace(g,board,'#ac8a4a',.75);
  g.restore();
  for(const side of [-1,1]) {
    g.save();
    g.scale(side,1);
    gilt(g,new Path2D('M1 -10 Q9 -10 15 -13 Q13 -10 9 -9'),.87);
    g.translate(46.3,0);
    bracket(g);
    g.restore();
  }
  lotusCup(g,0,-11.5,.55);
  g.textAlign='center';
  g.textBaseline='middle';
  g.font=gameFont(10.85);
  const width=78;
  g.strokeStyle='#071d1d';g.lineWidth=.97;
  g.strokeText(name,0,1.13,width);
  g.fillStyle='#87502a';g.fillText(name,0,1.18,width);
  g.fillStyle=finish(g,0,-5,0,5,['#fff9dc','#fff1be','#ffcf76']);
  g.fillText(name,0,.52,width);
  g.restore();
}

// The fanlight sits behind the lintel. Each rib follows a lotus petal
// and divides the warm glass into individual panes.
function fanlight(g) {
  g.save();
  g.translate(0,-35);
  const glass=new Path2D('M-23 0 A23 12.7 0 0 1 23 0 Z');
  const glow=g.createRadialGradient(0,1,0,0,0,20);
  ['#fffbd4','#ffdc80','#c48139','#5a3224','#112021'].forEach((c,i)=>glow.addColorStop(i/4,c));
  carve(g,glass,glow,ink,1.5);
  g.clip(glass);
  for(const s of [-1,1]) {
    g.save();g.scale(s,1);
    const lattice=new Path2D('M15 1 L22 -8 M7 2 L20 -11 M6 -1 L13 -14 M2 -4 L7 -15');
    trace(g,lattice,'#603820',1.24);
    const side=new Path2D('M0 1 C6 -7 14 -4 19 -5 Q16 1 0 1Z M1 1 Q2 -7 12 -10 Q11 -2 1 1Z');
    carve(g,side,finish(g,0,1,10,-10,['#efffb3','#69dc98','#117360','#0e422d']),ink,1.58);
    trace(g,side,gold,.69);
    g.restore();
  }
  const bud=new Path2D('M0 .55 Q-7 -3 0 -11.7 Q7 -3 0 .55Z');
  carve(g,bud,finish(g,0,-11,0,0,['#0f907e','#74faca','#fffeca']),ink,1.8);
  trace(g,bud,ivory,.8);
  carve(g,new Path2D('M0 -1 Q-3 -3 0 -8 Q2 -3 0 -1Z'),'#eaffbd','#77d89d',.52);
  wash(g,0,-3,9,7,'#94ffd98a');
  g.restore();
}

// Inlaid stems bend towards the seam. Their dark return and a thin vein
// keep the jade relief legible at the same scale as the nearby lanterns.
function bloom(g) {
  const stem=new Path2D('M9 -5 C17 -10 10 -16 13 -22');
  trace(g,stem,ink,1.75);
  trace(g,stem,gold,.89);
  for(const [x,y,tilt,k] of [[12.55,-10.2,-1.1,.84],[12.58,-13.3,.89,1.09],[12.3,-16.8,-.89,.82]]) {
    g.save();g.translate(x,y);g.rotate(tilt);g.scale(k,k);
    const leaf=new Path2D('M0 0 C-3 -3 -.2 -5 0 -7 Q4 -3 0 0Z');
    carve(g,leaf,finish(g,-1.7,0,1.8,0,['#f1ee99','#89cf87','#2f966e','#143c35']),ink,.66);
    trace(g,new Path2D('M0 -.5 Q1 -3 0 -6'),'#ffdb84',.52);
    g.restore();
  }
  g.save();g.translate(12.8,-20.8);
  for(const a of [-.97,.97,-.48,.48,0]) {
    g.save();g.rotate(a);
    const k=1.13-.29*Math.abs(a);
    g.scale(k,k);
    const petal=new Path2D('M0 .2 Q-4.2 -2 0 -7.3 Q4.2 -2 0 .2Z');
    const face=finish(g,-1.2,-5,1,-.2,['#ffffc5','#7de6b2','#1e937a']);
    carve(g,petal,face,ink,1.29);
    trace(g,petal,'#ffe691',.54);
    g.restore();
  }
  ellipse(g,ivory,0,-.17,1.01,.8);
  g.restore();
}

function knocker(g) {
  g.save();g.translate(4.58,-17.4);
  ellipse(g,'#011411c9',.36,1.19,2.93,4.15);
  ellipse(g,finish(g,-2,-2,2,1,bronze),0,-.65,2.59,2.71);
  ellipse(g,'#432c1e',0,-.52,1.83,1.96);
  arc(g,0,1.82,1.94,2.53,0,TAU,'#231c17',1.96);
  arc(g,0,1.82,1.94,2.53,0,TAU,finish(g,-2,-1,2,3,bronze),1.02);
  arc(g,0,1.82,1.94,2.53,1.52,2.81,ivory,.52);
  ellipse(g,gold,0,-.65,1.33,1.5);
  ellipse(g,ivory,-.31,-1.14,.64,.59);
  g.restore();
}

function doorLeaf(g) {
  const wood=finish(g,0,-35,0,0,['#071c20','#276755','#154239','#0c2e2d','#0a1f22']);
  g.fillStyle=wood;g.fillRect(.4,-34,22,34);
  const inset=beveled(12.15,-18,8.17,12.97,2.2);
  polygon(g,finish(g,6,-31,11,-6,['#031c1b','#174d43','#0b2a2c']),inset);
  polygon(g,'#02191980',[inset[7],inset[0],inset[1],inset[2],[17,-29.6],[7,-29.6],[5.3,-28],[5.3,-8],inset[6]]);
  outline(g,inset,ink,2.1);
  outline(g,inset,'#c79650',.83);
  outline(g,inset.slice(3,7),ivory,.58,false);
  bloom(g);
  for(const y of [-28.3,-8.3]) {
    const hinge=beveled(21,y,2.98,1.15,.9);
    polygon(g,finish(g,0,y-1.1,0,y+1.1,bronze),hinge);
    outline(g,hinge,umber,.51);
    ellipse(g,ivory,19.5,y-.26,.52,.52);
  }
  g.fillStyle=finish(g,.5,0,2.4,0,bronze);g.fillRect(.53,-34,1.7,33);
  outline(g,[[3,-2.9],[21,-2.9]],'#926b39',.7,false);
  diamond(g,12,-2.9,2.36,1.08,gold);
  knocker(g);
}

// Both jambs are in front of the leaves, with a narrow reveal back to
// the door plane. The top of the sill returns to the same plane.
function jamb(g) {
  g.fillStyle='#071819';
  g.fillRect(22,-34,6,34);
  g.fillStyle=finish(g,23,0,28,0,enamel);
  g.fillRect(23,-34,5,35);
  g.fillStyle=finish(g,23,0,25,0,bronze);
  g.fillRect(23,-34,1.58,35);
  outline(g,[[27.3,-32],[27.3,-2]],'#a58047',.7,false);
  for(const y of [-34.5,-1.65]) {
    const shoe=beveled(25.72,y,4.06,2.18,1.14);
    polygon(g,finish(g,22,0,30,0,bronze),shoe);
    outline(g,shoe,ink,.99);
    outline(g,shoe.slice(0,2),ivory,.74,false);
    diamond(g,25.72,y,2.08,1.6,ink);
    diamond(g,25.72,y,1.21,.97,'#80f2be');
  }
}

export function moonDoor(g,project) {
  const [x,y]=project(0,herbDoorDepth,0);
  const [u,v]=project(0,0,0);
  polygon(g,'#184a42',[[x-12,y],[x+12,y],[u+14,v],[u-14,v]]);
  for(const s of [-1,1]) {
    outline(g,[[x+s*10,y],[u+s*12,v]],gold,1.12,false);
    outline(g,[[x+s*9,y],[u+s*11,v]],'#a8cc8d',.55,false);
  }
  diamond(g,x,(y+v)/2,4.4,2.3,ivory);
  diamond(g,x,(y+v)/2,2.75,1.32,'#326959');
  g.save();
  g.translate(x,y);
  g.lineCap='round';
  const opening=new Path2D('M-26 0 V-34 A26 15.5 0 0 1 26 -34 V0 Z');
  carve(g,opening,'#07171a',ink,6.2);
  fanlight(g);
  for(const side of [-1,1]) {
    g.save();g.scale(side,1);
    doorLeaf(g);
    g.restore();
  }
  const arch=new Path2D('M-25.6 -34 A25.6 15 0 0 1 25.6 -34');
  trace(g,arch,ink,6.41);
  trace(g,arch,finish(g,-26,-44,26,-30,bronze),4.86);
  trace(g,arch,'#173a34',2.6);
  trace(g,arch,'#ae8852',.7);
  for(const a of [-1.18,-.85,-.52,0,.52,.85,1.18]) {
    const u=25.6*Math.sin(a),v=-34-15*Math.cos(a);
    diamond(g,u,v,1.57,1.68,'#e9bd6b');
    diamond(g,u,v-.12,.81,.91,a===0?'#8fffd9':'#fff1be');
  }
  g.fillStyle=finish(g,0,-36,0,-32.4,[ink,'#ffda85','#a16b39',ink]);
  g.fillRect(-24,-36,48,3.6);
  for(const side of [-1,1]) {
    g.save();g.scale(side,1);
    jamb(g);
    g.restore();
  }
  g.fillStyle=finish(g,0,-33,0,0,['#835732','#ffdc70','#fffcce']);
  g.fillRect(-.37,-32.6,.74,32);
  g.fillStyle=finish(g,0,1,0,3.6,['#d6b16d','#65442b',ink]);
  g.fillRect(-28,1,56,2.62);
  polygon(g,'#d1b77b',[[-26,-.84],[26,-.84],[28,1.2],[-28,1.2]]);
  outline(g,[[-27.6,1],[27.6,1]],ivory,.73,false);
  wash(g,0,0,19,3.4,'#ffdf79a4');
  g.restore();
}
