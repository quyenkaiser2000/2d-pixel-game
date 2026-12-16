import {ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {arc,diamond,outline,path,TAU,wash} from './inlay-art.js';
import {herbPond} from './island-layout.js';
import {etch,jewel,stoneCourse} from './seal-stone-art.js';

export {drawHerbFountain,drawHerbFountainRipples} from './jade-spring.js';

const {x,y,rx,ry}=herbPond;
const jade=['#56766b','#7d9580','#324e4c','#8aa18c','#f6edb5'];
const brass=['#8a603b','#bc9454','#593f32','#d3ab67','#ffe8a4'];
const ink='#192f34',gold='#e4b76e';
// Keep a three-sample stone layer only around this small pool.
export const herbPondLayer={
  bounds:{x:x-rx-14,y:y-ry-20,w:2*rx+28,h:2*ry+32},
  scale:3,paint:drawHerbPond
};

const count=20;
const angle=i=>i*TAU/count;
const point=(i,r,z)=>[(rx+r)*Math.cos(angle(i)),(ry+r*ry/rx)*Math.sin(angle(i))-z];
const edge=(i,r,z)=>[point(i-.5,r,z),point(i+.5,r,z)];
const waterZ=2,capZ=10,inside=-9;
const line=(g,pts,c,w=1)=>outline(g,pts,c,w,false);

// The water plane intersects the inner wall at the back, and disappears
// under the raised coping at the front. Intersect the two projected rims.
export const herbWaterline=Array.from({length:count},(_,i)=>{
  const [u,v]=point(i+.5,inside-1,i<count/2?capZ:waterZ);
  return [x+u,y+v];
});

function face(g,i,outer,z,inner,h,c) {
  polygon(g,c,[...edge(i,outer,z),...edge(i,inner,h).reverse()]);
}

function masonry(g,i,random) {
  const near=i<=10, sunny=Math.cos(angle(i))<0;
  const [a,b]=edge(i,inside,capZ);
  if(near) {
    // Project the foot out from under the recessed drum. Gold tracery
    // follows the changing slope of each panel, including the returns.
    face(g,i,5,0,6,-4,ink);
    face(g,i,5,1,5,-2,sunny?'#658177':'#3f5b56');
    face(g,i,3,2,5,1,'#a7ac89');
    face(g,i,2,9,2,1,sunny?'#496a60':'#2e4746');
    face(g,i,2,8,2,6,'#183238');
    line(g,edge(i,5,-1.5),sunny?'#afbb91':'#627971',1);
    const [p,q]=edge(i,2,4);
    if(i>0 && i<10) {
      g.save();
      g.transform((p[0]-q[0])/24,(p[1]-q[1])/24,0,1,(p[0]+q[0])*.5,(p[1]+q[1])*.5);
      line(g,[[-11,-1],[-6,-1],[-4,1],[4,1],[6,-1],[11,-1]],'#b9a475',.86);
      diamond(g,0,0,2.3,1.7,ink);
      diamond(g,0,0,1.5,1,gold);
      g.restore();
    }
    line(g,[point(i-.5,2,8),point(i-.5,2,1),point(i-.5,5,1),point(i-.5,5,-2)],ink);
    face(g,i,5,10,5,7,sunny?'#718c79':'#465e55');
    line(g,edge(i,5,7),ink,1.2);
    line(g,edge(i,5,8.3),'#ba985f',.7);
  } else {
    face(g,i,inside,capZ,inside,waterZ-1,sunny?'#244447':'#3c6059');
    face(g,i,inside,capZ,inside,capZ-3,'#142f36');
    line(g,edge(i,inside,waterZ),'#8fe4c68a',1.4);
    line(g,[a,point(i-.5,inside,waterZ)],ink);
  }
  const [c,d]=edge(i,5,capZ);
  polygon(g,['#90a38b','#a6af90','#929b84','#a5b39c'][i%4],[a,b,d,c]);
  line(g,[a,b],near?'#fff0ba':'#b9c99e',1.3);
  line(g,[c,d],near?'#eee1b0':'#53675f',1.2);
  line(g,[a,c],ink,1.05);
  line(g,[point(i-.48,inside,capZ),point(i-.48,5,capZ)],'#fffcc594',.86);
  line(g,edge(i,-7,capZ),'#435e5c',1.3);
  line(g,edge(i,-6,capZ),'#dccf99',.94);
  line(g,edge(i,1,capZ),'#465f56',2.6);
  line(g,edge(i,1,capZ),gold,.92);
  for(let j=0;j<11;j++) {
    const [u,v]=point(i+random()*.91-.45,random()*11-8,capZ);
    pixel(g,u,v,random()*2+.7,.8,j%3?'#24393940':'#fff9ce88');
  }
  const [u,v]=point(i,-2.5,capZ);
  g.save();
  g.translate(u,v);
  g.scale(1,ry/rx);
  g.rotate(angle(i)-Math.PI*.5);
  diamond(g,0,0,4,3,ink);
  diamond(g,0,0,2.9,2.2,gold);
  diamond(g,0,0,1.65,1.35,i%2?'#2f7c72':'#143c3e');
  for(const s of [-1,1]) {
    line(g,[[s*3,0],[s*7,0],[s*8,-1.5],[s*6,-1.5]],'#38514a',1.5);
    line(g,[[s*3,-.3],[s*6,-.3]],'#f5db95',.75);
  }
  g.restore();
}

function buttress(g,i) {
  const [u,v]=point(i,-1,0);
  g.save();
  g.translate(u,v);
  const rotation=Math.PI/2-angle(i);
  ellipse(g,'#0c2024a3',1,2,12,6);
  stoneCourse(g,rotation,9,10,4,-3,1,jade);
  stoneCourse(g,rotation,7.5,9,3,1,3,brass);
  stoneCourse(g,rotation,7,9,3,3,10,jade);
  stoneCourse(g,rotation,8.5,9,3,10,12,brass);
  stoneCourse(g,rotation,7.5,8,3,12,15,jade);
  for(const s of [-1,1]) {
    line(g,[[s*4,-7],[s*4,.5],[s*6,-1]],'#b2ae79',.85);
  }
  diamond(g,0,-15,5.8,3.1,ink);
  diamond(g,0,-15,4.3,2.2,gold);
  diamond(g,0,-15,2.7,1.6,'#174742');
  diamond(g,-.4,-15.6,1.7,1,'#aaffda');
  if(i===5) {
    for(const s of [-1,1]) {
      etch(g,[[s*3,-5],[s*9,-10],[s*13,-10],[s*16,-7],[s*13,-5],[s*11,-7]]);
    }
    jewel(g,0,-5,4,5,'#72ffdb');
  } else jewel(g,0,-3.3,2.45,3.4,'#77e7bd');
  g.restore();
}

// The stream under the apothecary bridge arrives from the northeast.
// Recess the top blocks and expose a short, wet chute between them.
function inlet(g) {
  // The upper edge of the spillway is flush with the bridge fascia.
  g.save();
  g.beginPath();
  g.rect(0,-71,52,36);
  g.clip();
  const stream=[[41,-74],[32,-57],[23,-47],[19,-41]];
  for(const [c,w] of [[ink,17],['#b1ba92',14],['#30544d',11],['#359a8b',8],['#92ccb2',4]])
    line(g,stream,c,w);
  line(g,[[37,-66],[31,-56],[22,-47],[18,-41]],'#c2f6d3',1);
  polygon(g,'#0d303685',[[30,-71],[48,-71],[42,-65],[28,-65]]);
  g.restore();
  polygon(g,'#103644',[[15,-45],[23,-50],[24,-46],[22,-41],[15,-40]]);
  polygon(g,'#42c4b7',[[19,-49],[25,-46],[22,-41],[15,-40]]);
  for(const dx of [-2,1,3]) line(g,[[dx+23,-48],[dx+20,-45],[dx+19,-41]],'#c7fff3',.94);
  for(const i of [15.5,16.5]) {
    const [u,v]=point(i,-1,0);
    g.save();
    g.translate(u,v);
    stoneCourse(g,.34,4,8,2,2,10,jade);
    stoneCourse(g,.34,5,9,2,10,12,brass);
    stoneCourse(g,.34,4,8,2,12,13,jade);
    diamond(g,0,-13,2,1.8,ink);
    diamond(g,0,-13,1.4,1,gold);
    g.restore();
  }
  ellipse(g,'#83e9ceaa',19,-41,6,1.7);
  line(g,[[14,-42],[17,-40],[21,-40],[23,-42]],'#d3fff4',1);
}

function pool(g,random) {
  const bed=Array.from({length:count},(_,i)=>point(i+.5,inside+1,waterZ));
  g.save();
  path(g,bed);
  g.clip();
  g.translate(0,-waterZ);
  g.scale(1,ry/rx);
  const depth=g.createRadialGradient(4,5,6,0,0,rx+inside);
  for(const [t,c] of [[0,'#103340'],[.45,'#124957'],[.73,'#177e89'],[.94,'#42a191'],[1,'#2c615f']])
    depth.addColorStop(t,c);
  g.fillStyle=depth;
  g.fillRect(-rx,-rx,2*rx,2*rx);
  wash(g,-42,-3,46,55,'#76ffc6bc');
  wash(g,38,-39,65,54,'#09253bc4');
  // Broken lines of the sunken lotus mosaic, dimmer in deeper water.
  for(let n=0;n<12;n++) {
    g.rotate(TAU/12);
    const petal=[[0,26],[8,39],[8,47],[0,60],[-8,47],[-8,39]];
    polygon(g,'#7ad6ac12',petal);
    outline(g,petal,'#a2e5c04a',1.3);
    diamond(g,0,49,2,5,'#defec540');
    arc(g,0,0,62,62,.02,.49,'#d4d39c47',1.2);
  }
  for(let i=0;i<115;i++) {
    const a=random()*TAU,r=58+random()*16;
    const u=Math.cos(a)*r,v=Math.sin(a)*r;
    ellipse(g,'#163e4894',u,v,1+random()*3,1+random()*2);
    pixel(g,u-1,v-1,1+random()*2,1,'#a3ce9775');
  }
  g.restore();
  wash(g,4,4,45,21,'#0a222fd9');
  for(const side of [-1,1]) {
    wash(g,side*32,22,23,13,'#62fbd455');
    wash(g,side*51,-13,19,11,'#61ffe658');
  }
}

function lily(g,u,v,r,bloom) {
  ellipse(g,'#133d3c98',u+1,v+1.5,r+1,r*.55);
  g.save();
  g.translate(u,v);
  g.scale(1,.53);
  g.rotate(Math.sin(u)*2.8);
  for(const [s,c] of [[1,'#1b5444'],[.9,'#4d8851'],[.73,'#7fa856']]) {
    g.beginPath();
    g.moveTo(0,0);
    g.arc(-.4,-.5,s*r,.32,TAU-.18);
    g.fillStyle=c;
    g.fill();
  }
  for(let i=1;i<7;i++) line(g,[[0,0],[r*.84*Math.cos(i),r*.84*Math.sin(i)]],'#a5c46c',.7);
  g.restore();
  if(!bloom) return;
  const [shade,lit]=bloom===1?['#af5184','#ffaac7']:['#785da4','#d5afff'];
  wash(g,u,v-4,12,8,lit+'54');
  for(const s of [-1,1]) {
    polygon(g,shade,[[u,v],[u+s*6,v-1],[u+s*8,v-6],[u+s*3,v-5],[u+s*3,v-9],[u,v-6]]);
    polygon(g,lit,[[u,v-1],[u+s*6,v-5],[u+s*2,v-5],[u,v-9]]);
    line(g,[[u+s*6,v-5],[u+s*3,v-4],[u,v-1]],'#fff2e2',.95);
  }
  diamond(g,u,v-5,2,4,'#fff9ef');
  diamond(g,u,v-2,2,1.5,'#ffc758');
}

export function drawHerbPond(g) {
  const random=randomFrom(49616);
  g.save();
  g.translate(x,y);
  g.lineJoin='round';
  ellipse(g,'#172f328c',2,4,rx+9,ry+6);
  pool(g,random);
  for(let i=11;i<count;i++) if(i!==16) masonry(g,i,random);
  inlet(g);
  for(const i of [12,18]) buttress(g,i);
  for(const pad of [[-15,-42,5,0],[-25,-41,4,0],[-21,-40,5.2,0],
    [-62,4,5,0],[-55,7,8,1],[-62,10,4,0],[-49,12,5,0],[-54,14,3,0],
    [56,4,6,0],[51,9,7,2],[58,10,5,0],[44,12,4,0],[51,13,5,0]])
    lily(g,...pad);
  for(let i=0;i<=10;i++) masonry(g,i,random);
  for(const i of [1,5,9]) buttress(g,i);
  for(const i of [1,5,9,12,18]) {
    const [a,b]=point(i,-1,4);
    wash(g,a,b,10,9,'#69ffe040');
  }
  // Moss collects on the damp sill, away from the gold coping.
  for(const i of [1.6,2.4,2.6,4.1,5.4,6.7,7.7,8.2]) {
    for(let k=0;k<12;k++) {
      const [a,b]=point(i+random()*.42,6,random()*2-3);
      pixel(g,a,b,1+random()*2,1,k%3?'#4a654e':'#a7c073');
    }
  }
  g.restore();
}
