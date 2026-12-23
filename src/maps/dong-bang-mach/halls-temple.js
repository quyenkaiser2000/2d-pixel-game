import {arc,beveled,diamond,outline,wash,TAU} from '../tong-mon/inlay-art.js';
import {clamp,ellipse,polygon} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {gameFont} from '../../engine/game-font.js';
import {temple} from './layout.js';
import {mirrored,jewel,etch} from '../tong-mon/seal-stone-art.js';
import {bronze,carve,course,gold,ink,jade,line,marble,pearl,plinth,prism,roof,roofSurface,sample,schist,shape,star,tint} from './halls-stone.js';

function column(g,x,r,h) {
  g.save();g.translate(x,0);
  plinth(g,r*1.76);
  const b=1.49*r;
  course(g,r*1.14,b,b+4,bronze);
  course(g,r,b+4,h-19,schist);
  const mid=-h/2;
  const face=beveled(0,mid,r*.48,h*.25,4);
  for(const s of [-1,1]){
    const p=[[.6*r*s,mid-h*.23],[.6*r*s,mid+h*.24]];
    line(g,p,ink,1.2);
    line(g,p.map(([x,y])=>[x-1,y]),schist[4],.7);
    if(r>16){
      for(const v of [-1,1]){
        const y=mid+v*h*.25;
        etch(g,[[.59*r*s,y],[.82*r*s,y+v*4],[.82*r*s,y+v*10],[.55*r*s,y+v*10],[.55*r*s,y+v*7]]);
      }
    }
  }
  shape(g,face,tint(g,-r*.46,0,r*.46,0,ink,'#1d4960',ink));
  outline(g,face,gold,1);
  for(const s of [-1,1]) {
    line(g,[[0,mid+s*h*.21],[0,mid+s*r*.71]],gold,1.2);
    diamond(g,0,mid+s*h*.19,r*.14,r*.18,jade);
  }
  jewel(g,0,mid,r*.35,r*.73,jade);
  course(g,r*1.16,h-27,h-21,bronze);
  course(g,r*1.33,h-21,h-13,schist);
  course(g,r*1.66,h-13,h-6,marble);
  course(g,r*1.8,h-6,h,schist);
  g.restore();
}

function lantern(g,x,y,s) {
  g.save();g.translate(x,y);g.scale(s,s);
  line(g,[[0,-17],[0,23]],ink,3);
  shape(g,[[-10,-11],[-5,-15],[5,-15],[10,-11],[10,10],[5,14],[-5,14],[-10,10]],
    tint(g,-10,0,10,0,'#cc7037','#ffe597','#fffbd9','#ffac53','#8b4236'));
  for(const x of [-5,5]) line(g,[[x,-14],[x,14]],'#a45a38',.8);
  for(const y of [-13,13]) {
    line(g,[[-8,y],[8,y]],ink,4);
    line(g,[[-8,y],[8,y]],gold,2);
  }
  diamond(g,0,24,3,6,gold);
  wash(g,0,0,34,44,'#ffbf5985');
  g.restore();
}

// All trim and embroidery use the same textile coordinates. The suspension
// rod stays level while the hem catches a delayed gust.
function banner(g,t,side) {
  const at=(u,v)=>{
    const wind=Math.sin(t*1.57-v*3+side*.4)+.4*Math.sin(t*2.57-v*4.6);
    return [u*(18-v*2)+v*v*9*wind, v*(102-18*Math.abs(u))+Math.cos(u*6-v+t)*v*2];
  };
  const row=v=>sample(16,i=>at(2*i-1,v));
  const seam=u=>sample(10,v=>at(u,v));
  const cloth=seam(-1).reverse().concat(row(0),seam(1),row(1).reverse());
  line(g,[[-24,0],[24,0]],ink,5);line(g,[[-24,0],[24,0]],gold,3);
  for(const s of [-1,1])jewel(g,s*25,0,2.5,4,jade);
  shape(g,cloth,tint(g,-16,0,17,0,'#1b6b84','#153c62','#4493a3','#175374','#102955'));
  for(const u of [-.74,-.21,.34,.7]){
    line(g,seam(u),u<0?'#92f9ff23':'#0d20393b',3.1);
  }
  outline(g,cloth,gold,1.3);
  for(const s of [-1,1]){
    line(g,sample(11,f=>at(s*.78,.05+f*.87)),pearl);
    line(g,[at(.12*s,.58),at(.53*s,.5),at(.53*s,.35),at(.28*s,.28)],gold,1.2);
  }
  line(g,sample(14,f=>at((2*f-1)*.79,.916)),pearl,1.4);
  g.save();g.translate(...at(0,.4));star(g,0,0,10,jade);g.restore();
  jewel(g,...at(0,.705),3.3,7,jade);
  const [u,v]=at(0,1);
  line(g,[[u,v],[u+1,v+7]],gold,1.8);diamond(g,u+1,v+9,2,5,jade);
}

const support=carve(144,233,38,g=>{
  column(g,0,26,199);
  for(const s of [-1,1]){
    line(g,[[s*19,-149],[s*19,-52]],s<0?'#bfedfa':'#142542',1.7);
    line(g,[[s*16,-144],[s*16,-60]],s<0?'#8bb6db':'#596e92',1.3);
  }
  for(const y of [-149,-52]){
    for(const [d,w,c] of [[0,11,ink],[0,8,'#855a40'],[-1.2,5,gold],[-3,1.25,pearl],[2,1.4,'#34293d']]){
      arc(g,0,y+d,27,6,0,Math.PI,c,w);
    }
    jewel(g,0,y+6,4,6,jade);
  }
  for(const x of [-13,0,13]){
    g.save();g.translate(x,-173);
    course(g,7,1,6,bronze,10);course(g,9,6,11,marble,17);
    g.restore();
  }
});

export function supportAt(g,{time}){
  support(g,0,0);
  if(graphics.light)wash(g,0,-99,28,49+4*Math.sin(time*1.31),'#43eafa54');
}

const lowerRoof=[-221,317,63,.55];
const surface=roofSurface(...lowerRoof);
export const eaves=[-.952,.939].map(u=>{
  const [dx,edge]=surface(u,1);
  const slope=(surface(u+.025,1)[1]-surface(u-.025,1)[1])/(lowerRoof[1]*.05);
  return {dx,dy:edge+12,slope,scale:1.35,length:u<0?36:28};
});

const arch=carve(728,456,0,g=>{
  mirrored(g,()=>{
    const brace=[[169,-138],[164,-138],[128,-173],[101,-173],[101,-196],[188,-196]];
    shape(g,brace,schist[0]);etch(g,brace.slice(0,-1));
    etch(g,[[128,-178],[133,-184],[146,-184],[161,-170],[161,-161],[155,-161],[155,-166]]);
    jewel(g,147,-175,4,6,jade);
  });
  course(g,246,191,212,schist,31);
  course(g,248,209,214,bronze,31);
  for(let x=-200;x<=200;x+=25)diamond(g,x,-185,5,2.7,pearl);
  course(g,172,248,335,schist,24);
  for(let x=-161;x<=161;x+=14) {
    g.fillStyle=tint(g,0,-322,0,-288,'#311e31','#fabe66','#ffe7b5');
    g.fillRect(x-5,-319,10,30);
    line(g,[[x,-319],[x,-289]],ink,1.4);
    line(g,[[x-5,-309],[x,-314],[x+5,-309]],ink,1.2);
  }
  for(let x=-168;x<=168;x+=56){
    g.fillStyle=schist[0];g.fillRect(x-4,-320,8,34);
    line(g,[[x-3,-318],[x-3,-286]],gold);
  }
  // Carved, projecting brackets run in pairs under the eaves.
  for(const x of [-221,-194,-165,165,194,221]){
    g.save();g.translate(x,-191);
    course(g,8,2,7,bronze,10);course(g,12,7,13,schist,17);
    course(g,15,13,17,bronze,19);
    jewel(g,0,-7,3,4,jade);g.restore();
  }
  roof(g,-322,216,42,.39,false);
  roof(g,...lowerRoof,false);
  g.save();g.translate(0,-188);
  mirrored(g,()=>{
    etch(g,[[87,5],[111,5],[122,-5],[141,-5],[148,0],[143,5],[133,5],[131,2],[133,0],[138,0]]);
    jewel(g,111,4,4,4,jade);
  });
  const panel=beveled(0,0,96,21,9);
  shape(g,beveled(0,4,98,22,9),'#0a1224');
  shape(g,panel,tint(g,0,-21,0,21,'#fceab7','#bd8249','#955330','#edc476'));
  const face=beveled(0,0,91,17,8);
  shape(g,face,tint(g,-80,0,89,0,'#0b1d34','#205265','#0c223c'));
  outline(g,face,'#ffeab2',1.2);
  for(const x of [-81,81]){star(g,x,0,9,jade);jewel(g,x,0,3,5,jade);}
  g.font=gameFont(19);
  g.textAlign='center';
  g.fillStyle=ink;g.fillText('Băng Mạch',1,8);
  g.fillStyle='#fff1c2';g.fillText('Băng Mạch',0,6.5);
  g.restore();
});

const lotus=carve(194,81,32,g=>{
  wash(g,0,-18,94,61,'#72f7ff80');
  for(const [x,h,w,b] of [[-57,32,13,3],[57,32,13,3],[-38,47,14,2],[38,47,14,2],[0,59,16,0],[-33,20,10,6],[33,20,10,6]]){
    const edge=[[0,b],[x*.52-w,-h*.52],[x,-h],[x*.52+w,-h*.52]];
    shape(g,edge,tint(g,0,-h,0,6,'#dbfaff','#2a91af','#1c3c5e'));
    polygon(g,'#cffbffb8',[edge[0],edge[1],edge[2],[x*.56,-h*.5]]);
    outline(g,edge,gold,1.7);line(g,[[0,b],[x*.56,-h*.5],[x,-h]],'#fff5c7',1.2);
  }
  mirrored(g,()=>{
    const socket=[[0,5],[22,1],[46,-13],[39,1],[28,7],[0,11]];
    shape(g,socket,schist[0]);etch(g,socket);
    line(g,[[9,7],[31,1],[39,-6]],jade,1.4);
  });
  course(g,24,-16,-11,schist,10);course(g,20,-11,-8,bronze,8);
  jewel(g,0,11,6,7,jade);
});

export function entrance(g,{time,reduced,hero}) {
  arch(g,0,0);
  const t=reduced?0:time;
  const near=hero?clamp(1-Math.hypot(hero.x-temple.x,hero.y-temple.y)/390,0,1):0;
  for(const s of [-1,1]) {
    g.save();g.translate(266*s,-215);g.rotate(.03*Math.sin(1.7*t+s));
    line(g,[[0,-12],[0,70]],ink,3);line(g,[[0,-12],[0,70]],gold,1.6);
    lantern(g,0,27,1.25);
    for(const v of [50,58])jewel(g,0,v,3.5,4,jade);
    g.translate(0,70);banner(g,t,s);
    g.restore();
    if(graphics.light){
      wash(g,s*266,-186,57,64,'#ffc57465');wash(g,s*266,-185,13,23,'#ffffcbaa');
    }
  }
  if(graphics.light)wash(g,0,-306,235,67,'#ffd38c37');
  lotus(g,0,-381);
  const glow=near*(.8+.2*Math.sin(t*2));
  if(graphics.light){
    wash(g,0,-397,67+glow*26,67,'#47efff84');
    for(const s of [-1,1])wash(g,s*81,-188,18+glow*8,19,'#95ffff70');
  }
  prism(g,0,-399+2*Math.sin(t*1.7),8,17,t*.65);
  if(reduced||!graphics.particles)return;
  const alpha=g.globalAlpha;
  for(let i=0;i<graphics.particles*.18;i++){
    const age=(.618*i+t*(.23+.013*(i%7)))%1;
    const a=i*2.31+age*2.75;
    const u=(46+age*25)*Math.sin(a),v=-381-age*69+Math.cos(a)*8;
    g.globalAlpha=alpha*(.51+.46*glow)*Math.sin(Math.PI*age);
    diamond(g,u,v,1.6,3.4,'#ecffff');
  }
  g.globalAlpha=alpha;
}

const pavilion=carve(368,270,77,g=>{
  wash(g,4,10,180,85,'#051727cb');
  for(let i=0;i<4;i++)course(g,139-i*3,i*6,i*6+6,i%2?schist:marble,92-i*5);
  shape(g,[[-120,-22],[-120,-113],[120,-113],[120,-22]],ink);
  for(const x of [-96,-69,69,96]) {
    g.fillStyle=tint(g,0,-100,0,-19,'#542d36','#e99059','#fff8c4','#cf793e');g.fillRect(x-12,-98,24,65);
    for(let i=-2;i<=2;i++)line(g,[[x+i*5,-98],[x+i*5,-33]],ink);
    for(let y=-90;y<-32;y+=16)line(g,[[x-13,y],[x,y+7],[x+13,y]],ink,1.5);
  }
  for(const x of [-118,-43,43,118]) {
    g.save();g.translate(x,-17);column(g,0,10,101);g.restore();
  }
  g.save();g.translate(0,-18);
  plinth(g,31);
  lantern(g,-28,-72,.68);lantern(g,28,-72,.68);
  star(g,0,-55,22,'#8eacb0');
  jewel(g,0,-55,8,16,jade);
  g.restore();
  for(let i=0;i<5;i++){
    g.save();g.translate(0,57-i*5);
    course(g,48-i*1.4,i*5,(i+1)*5,marble,13);g.restore();
  }
  course(g,76,143,185,schist,28);
  for(let x=-70;x<=70;x+=14)diamond(g,x,-165,5,6,pearl);
  roof(g,-186,95,40,.34);
  roof(g,-115,170,49,.46,false);
});

export function shrine(g,{time,reduced}) {
  pavilion(g,0,0);
  const t=reduced?0:time;
  wash(g,0,-73,46,60,'#35f5ff6a');
  prism(g,0,-73+Math.sin(t*2)*2,6,15,t*.7);
}

const gardenLamp=carve(104,147,23,g=>{
  wash(g,0,4,38,20,'#071525ce');
  plinth(g,18);
  course(g,8,15,55,schist);
  course(g,12,52,55,bronze);
  course(g,15,55,58,marble);
  jewel(g,0,-30,3.2,7,jade);
  g.save();g.translate(0,-91);g.scale(.52,.52);roof(g,0,56,30,.25);g.restore();
  lantern(g,0,-74,1.13);
});

export function lamp(g,{time,reduced}) {
  gardenLamp(g,0,0);
  const f=reduced?0:Math.sin(time*2.1)+Math.cos(time*3.14)*.4;
  wash(g,0,-74,57+f*3,65,'#ffb24272');
  wash(g,0,-74,15+f,24,'#fff5b2aa');
  wash(g,0,-18,42,18,'#ffca7454');
}
