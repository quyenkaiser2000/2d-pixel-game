import {canvas,clamp,ellipse,pixel,polygon} from '../engine/pixels.js';
import {graphics} from '../engine/graphics.js';
import {gameFont} from '../engine/game-font.js';
import {cragArt} from './snow-crags.js';
import {drawFrostRoof,frost} from './snow-landmarks.js';
import {springFlow,steam} from './snow-trails-art.js';
import {beam,column,slab} from './tong-mon/architecture-materials.js';
import {beveled,cloudMark,diamond,outline,wash} from './tong-mon/inlay-art.js';
import {smallSprite} from './tong-mon/static-sprite.js';
import {groveCover,layeredTreeSprite} from './tong-mon/grove-tree-art.js';
export {paintValleyFloor} from './snow-trails-art.js';

const ink='#1a253d',gold='#dbb46f',high='#ffe2a1',aqua='#85efe8';
const granite={edge:'#223248',dark:'#354963',face:'#526881',light:'#91abbc',trim:'#dae6ef'};
const lacquer={edge:'#2b1926',dark:'#522636',face:'#96392c',light:'#cc6a43',trim:gold};
const project=(x,d,z)=>[x,d*.52-z*.86];

function fixture(g,x,y) {
  ellipse(g,ink,x,y,6.2,8.6);
  ellipse(g,'#bc5830',x,y,5.6,8);
  ellipse(g,'#ffa849',x-.3,y,4.4,7);
  ellipse(g,'#fff5b1',x-.75,y,2.5,6.7);
  for(const s of [-1,1]) {
    pixel(g,x-4,y+s*7,8,2,ink);
    pixel(g,x-3,y+s*7,6,1,gold);
  }
}

const beacon=smallSprite(68,68,18,g=>{
  g.lineJoin='round';
  wash(g,4,1,16,6,'#283850cb');
  slab(g,project,-8,8,-8,8,0,5,granite,3);
  slab(g,project,-6,6,-6,6,5,9,granite,2);
  column(g,project,0,0,8,23,3.8,granite,granite);
  diamond(g,0,-18,2.5,5,ink);
  diamond(g,0,-18,1.65,3.45,gold);
  slab(g,project,-7,7,-6,6,29,32,granite);
  fixture(g,0,-35);
  for(const x of [-6,6]) pixel(g,x,-42,1,15,ink);
  drawFrostRoof(g,12,3,-51,9,41);
  diamond(g,0,-54,2.7,5,ink);
  diamond(g,0,-54,1.7,3.4,aqua);
});

const gate=smallSprite(252,158,35,g=>{
  g.lineJoin='round';g.lineCap='round';
  wash(g,13,8,112,25,'#223c61a4');
  for(const side of [-1,1]) {
    const x=side*58;
    for(const [w,base,h] of [[16,0,4],[14,4,4],[11,8,14],[13,22,4]]) {
      slab(g,project,x-w,x+w,-w,w,base,base+h,granite,3);
    }
    for(const [w,c] of [[7,ink],[5.7,gold],[4.4,'#347b89'],[2.5,aqua]]) diamond(g,x,-7.1,w,w*.83,c);
    frost(g,[[x-14,-2],[x-8,-2.7],[x-4,-1.2],[x-6,.2],[x-13,1]],1.68);
    column(g,project,x,0,25,70,8, lacquer,granite);
    for(const z of [39,72,80]) {
      slab(g,project,x-8,x+8,-5,5,z,z+2,granite,1);
      pixel(g,x-6,-z*.86+2,12,1.2,gold);
    }
    const p=(c,pts)=>polygon(g,c,pts.map(([u,v])=>[u*side,v]));
    p(ink,[[20,-77],[53,-77],[55,-42],[49,-45],[45,-54],[37,-64],[28,-67]]);
    p(gold,[[25,-74],[52,-76],[51,-46],[41,-62],[29,-67]]);
    p(lacquer.dark,[[26,-73],[50,-74],[50,-50],[43,-62],[32,-68]]);
    cloudMark(g,x-side*17,-67,5.3,high);
    const u=x+side*18;
    pixel(g,u-1,-78,2,26,ink);
    fixture(g,u,-50);
    pixel(g,u-1,-42,2,9,'#b33430');
    diamond(g,u,-32,1.8,3,gold);
    for(const i of [0,1,2]) {
      const w=11+4*i;
      slab(g,project,x-w,x+w,-6,5,87+i*4,91+i*4,lacquer,2);
    }
  }
  beam(g,project,-85,85,2,88,[-75,-58,-41,0,41,58,75],lacquer);
  drawFrostRoof(g,105,68,-120,33,415);
  for(const side of [-1,1]) cloudMark(g,side*49,-82,8,gold);
  drawFrostRoof(g,57,20,-133,34,109);
  for(const [w,h,c] of [[40,11,ink],[38.7,10,gold],[37.6,9,'#234459'],[36.4,8.1,'#122d40']]) {
    polygon(g,c,beveled(0,-77,w,h,4));
  }
  g.font=gameFont(7.4,800);g.textAlign='center';g.textBaseline='middle';
  g.fillStyle='#ffebbb';g.fillText('Thiên Tuyết Quan',0,-76.5,64);
  for(const s of [-1,1]) diamond(g,s*37,-77,2.3,4.3,aqua);
  for(const [s,c] of [[11,ink],[9,gold],[6,'#296a75'],[4,aqua]]) diamond(g,0,-136,s*.71,s,c);
  for(const side of [-1,1]) {
    outline(g,[[0,-129],[side*10,-132],[side*14,-138],[side*16,-142]],gold,1.6,false);
  }
});

function crystal(g,x,y,s,angle) {
  g.save();g.translate(x,y);g.rotate(angle);g.scale(s,s);
  const p=(c,a)=>polygon(g,c,a);
  const points=[[0,-63],[10,-47],[8,-4],[1,0],[-9,-4],[-11,-45]];
  const body=g.createLinearGradient(0,-60,0,0);
  for(const [t,c] of [[0,'#beffff'],[.29,'#4bdfea'],[.65,'#267bba'],[1,'#222e5c']]) body.addColorStop(t,c);
  p(body,points);outline(g,points,'#214561',1.5);
  p('#234383ab',[[10,-47],[3,-39],[1,0],[8,-4]]);
  p('#b9ffff99',[[-11,-45],[-4,-39],[-3,-6],[-9,-4]]);
  p('#d1ffff',[[0,-63],[-4,-39],[-11,-45]]);
  p('#6183d6',[[0,-63],[10,-47],[3,-39]]);
  outline(g,[[-10,-45],[-4,-39],[3,-39],[10,-47]],'#e2ffff',1,false);
  outline(g,[[-4,-39],[-3,-9]],'#eeffff',.84,false);
  p('#e4ffff63',[[-9,-23],[9,-37],[9,-33],[-9,-20]]);
  p('#bdfcfe90',[[-9,-17],[5,-27],[-9,-15]]);
  g.restore();
}

const vein=smallSprite(96,85,21,g=>{
  ellipse(g,'#29345399',5,2,30,9);
  for(const args of [[-4,-3,.69,-.51],[10,-2,.77,.36],[-1,2,1.12,-.11],[6,4,.58,.68],[-8,4,.4,-.72],[2,5,.31,.15]]) crystal(g,...args);
  frost(g,[[-23,4],[-17,2],[-6,5],[4,3],[14,6],[21,3],[25,5],[8,8],[-12,8]],2);
});
const pine={
  breadth:266,height:174,aspect:.37,needle:true,
  stem:[[0,0,14],[5,16,10],[-6,27,8],[-13,45,7],[-5,64,6],[16,75,5],[20,93,4],[10,111,3],[17,122,2],[36,135,1]],
  back:[[2,18,34,40,38,24],[4,-26,66,-48,68,24],[6,43,102,59,98,23],[7,-8,118,-28,117,18]],
  front:[[3,-36,40,-59,47,24],[4,13,55,38,59,25],[5,-9,83,-27,86,22],[6,1,94,-12,96,16],[8,28,112,52,116,22]],
  crown:31,shades:['#172944','#23435b','#24556c','#39768b','#82acbf','#b4d5e6','#d6edf5','#f2fcff']
};
const plum={...pine,needle:false,aspect:.52,
  stem:[[0,0,9],[-5,12,7],[-4,25,6],[7,41,5],[14,56,4],[11,72,3],[23,87,2],[31,104,1]],
  back:[[2,-23,40,-40,56,19],[3,30,51,52,54,21],[4,-14,74,-24,88,24]],
  front:[[3,-15,54,-35,58,18],[4,37,68,54,79,22],[5,8,93,-8,103,18]],
  crown:23,shades:['#502f4c','#7c3959','#af5770','#d17685','#e697a0','#ffc9ca','#ffe8e8','#fffafb']};
const elder={...pine,shades:['#132b3e','#193443','#164956','#266565','#609c93','#a1d0d1','#d1ebee','#edffff']};
const crags=new WeakMap();

function crag(g,item) {
  const {cullWidth:w,cullHeight:above,cullBelow:below}=item;
  if(!crags.has(item)) {
    const image=canvas(4*w,2*(above+below)),p=image.getContext('2d');
    p.setTransform(2,0,0,2,2*w,above*2);
    cragArt(p,item);
    crags.set(item,image);
  }
  g.drawImage(crags.get(item),-w,-above,w*2,above+below);
}

function glints(g,t,n,r,h,color) {
  for(let i=0;i<n*graphics.particles/100;i++) {
    const p=(i*.618+t*.26)%1;
    const x=Math.sin(4.13*i+p*.95)*r+6*p, y=-p*h;
    const a=Math.sin(p*Math.PI);
    g.save();g.globalAlpha*=a;
    diamond(g,x,y,a*(1+i%2*.53),a*2.3,color);
    g.restore();
  }
}

export function drawSnowScenery(g,item,time,reduced,hero) {
  const {x,y,type,kind,size}=item;
  if(!['crag','area','gate','frostTree','vein','beacon'].includes(type)) return false;
  const t=reduced?0:time,dx=hero?hero.x-x:Infinity,dy=hero?y-hero.y:Infinity;
  g.save();g.translate(x,y);
  if(type==='frostTree') {
    const art=layeredTreeSprite(item,kind==='plum'?plum:kind==='elder'?elder:pine);
    if(hero) g.globalAlpha*=1-.72*groveCover({...art,x,y},hero);
    if(graphics.foliage && !reduced) g.transform(1,0,Math.sin(x+t*1.51)*.012,1,0,0);
    g.drawImage(art.image,-art.w/2,art.anchor-art.h,art.w,art.h);
    if(kind==='elder' && graphics.treeAura) {
      wash(g,7,-79,97,89,'#9bffea51');
      if(!reduced) glints(g,t,32,94,175,'#d5fff0');
    }
    if(kind==='plum' && graphics.foliage && !reduced) {
      for(let i=0;i<11*graphics.particles/100;i++) {
        const p=(t*.13+.618*i)%1;
        const u=Math.sin(i*57)*52+Math.sin(t+i)*7+p*23;
        g.save();g.globalAlpha*=Math.sin(p*Math.PI);
        ellipse(g,'#ffccdb',u,(p-.96)*83*size,1.5,.87);
        g.restore();
      }
    }
  } else if(type==='area') {
    if(graphics.water && !reduced) springFlow(g,t);
    if(graphics.mist) steam(g,t);
  } else {
    if(dy>0) {
      const w=type==='gate'?106:item.rx;
      const h=type==='gate'?144:type==='beacon'?60:type==='vein'?69*size:item.height;
      const dist=Math.max(Math.abs(dx)-w,dy-h);
      g.globalAlpha*=.27+.73*clamp((dist+2)/16,0,1);
    }
    if(type==='crag') crag(g,item);
    if(type==='gate') {
      gate(g,0,0);
      if(graphics.light) {
        for(const s of [-1,1]) wash(g,s*76,-50,27,26,'#ffa74371');
        wash(g,0,-136,21,22,'#89fffc9b');
      }
      if(!reduced) glints(g,t,10,52,117,'#fff6b8');
    }
    if(type==='beacon') {
      beacon(g,0,0);
      if(graphics.light) {
        const r=24+Math.sin(t*3+x)*1.3;
        wash(g,0,-35,r,r,'#ffb03b99');
        wash(g,0,0,24,11,'#ffb6576a');
      }
    }
    if(type==='vein') {
      g.scale(size,size);vein(g,0,0);
      if(graphics.light) wash(g,0,-31,46,55,'#4ff8f36b');
      if(!reduced) glints(g,t,9,28,77,'#efffff');
    }
  }
  g.restore();
  return true;
}
