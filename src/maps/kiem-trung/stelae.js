import {ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {arc,beveled,diamond,outline,TAU,wash} from '../tong-mon/inlay-art.js';
import {bronze,carve,gold,ink,line,pearl,sample,shape,tint} from '../dong-bang-mach/halls-stone.js';
import {etch,jewel,mirrored,scroll,stoneCourse} from '../tong-mon/seal-stone-art.js';
import {inscription} from './inscriptions.js';

const slate=['#394959','#536778','#1a273b','#627883','#b0beb6'];
const basalt=['#243441','#384e5d','#111c2d','#425964','#869e9a'];
const jade='#9effe5';
const glyphs=[[0,4],[0,1],[0,2],[0,3],[4,5],[0,5]];

// Weathering follows the material underneath. A chipped edge has a lit lip on
// the lower side, with moss rooted in the horizontal joints of the stone.
function weather(g,rng,w,h,joints){
  g.save();
  g.globalCompositeOperation='source-atop';
  for(let i=0;i<w*h/13;i++){
    pixel(g,rng()*w*2-w,10-rng()*(h+10),.8+rng()*2,1,i%3?'#c6dfce29':'#0b152e52');
  }
  for(const [x,y] of joints){
    for(let i=0;i<26;i++){
      const u=x+(rng()-rng())*8,v=y+(rng()-rng())*3;
      pixel(g,u,v-i*.07,1+rng()*3,1+rng()*2,i<10?'#183238':i<21?'#3c6658':'#88a275');
    }
  }
  g.restore();
}
function fissure(g,x,y,s){
  const pts=[[x,y],[x-5*s,y+2],[x-4*s,y+5],[x-10*s,y+9],[x-9*s,y+12]];
  line(g,pts.map(([u,v])=>[u,v+1]),'#b8ceb38a',.9);
  line(g,pts,ink,1.2);
  line(g,[pts[2],[x-8*s,y+4],[x-12*s,y+6]],ink,.8);
}

// The chamfers use the same half-depth projection as the collision plan.
function socket(g,small){
  const w=small?28:42,cut=small?12.32:13.44,z=small?1:0;
  stoneCourse(g,0,w,small?21:22,cut,z,5,basalt);
  stoneCourse(g,0,w-2,19,cut-1,5,8,slate);
  const top=small?17:25;
  stoneCourse(g,0,w-7,15,cut-3,8,top,basalt);
  const y=4-top*.5;
  mirrored(g,()=>{
    const x=w-cut-6;
    etch(g,[[0,y+1],[x*.45,y-2],[x-1,y-2],[x+1,y],[x-1,y+2],[x-4,y+2]]);
  });
  jewel(g,0,y,small?2:4,small?3:5,jade);
  stoneCourse(g,0,w-5,17,cut-2,top,top+2,bronze);
  stoneCourse(g,0,w-3,19,cut-1,top+2,top+7,slate);
  ellipse(g,'#0c203bb8',0,-top-6,w-6,7.8);
}

function face(g,y,w,h){
  const rim=beveled(0,y,w,h,6);
  shape(g,rim,tint(g,0,y-h,0,y+h,'#0b1729','#203c45','#142033'));
  line(g,rim.slice(2,7),'#98b6af',1.1);
  outline(g,beveled(0,y,w-2,h-2,5),'#b49465',.9);
  for(const sign of [-1,1]){
    const edge=y+sign*(h-2);
    line(g,[[-6,edge],[0,edge-sign*4],[6,edge]],gold,.9);
    diamond(g,0,edge-sign*1.3,1.6,1.8,jade);
  }
}

// Recessed bronze rings receive the rope on the two facing arch stones.
function ring(g){
  ellipse(g,'#0e1728',27,-118,4.3,5.1);
  arc(g,27,-119,3.6,4.4,0,TAU,'#925435',2);
  arc(g,27,-119,3.6,4.4,2.8,5.9,pearl,1.2);
}

function crown(g,row){
  stoneCourse(g,0,33,13,9,126,132,basalt);
  stoneCourse(g,0,36,15,10,132,135,bronze);
  stoneCourse(g,0,38,17,10,135,140,slate);
  const peak=row===0?23:13;
  stoneCourse(g,0,peak+5,13,8,140,144,basalt);
  stoneCourse(g,0,peak,11,7,144,148,slate);
  mirrored(g,side=>{
    const ridge=[[0,-156],[peak,-145],[peak+3,-140],[0,-147]];
    polygon(g,side<0?'#9cafad':'#546976',ridge);
    line(g,ridge.slice(0,2),ink,1.8);
    shape(g,[[0,-147],[peak+3,-140],[peak,-135],[0,-130]],basalt[0]);
    etch(g,[[0,-145],[peak,-138],[13,-138],[7,-134]]);
    if(!row)scroll(g,26,-135,.88);
  });
  jewel(g,0,-140,6,10,jade);
}

function tablet(g,{variant,row,lean}){
  const rng=randomFrom(1948+variant*255+row*11);
  socket(g,false);
  g.save();
  g.transform(1,0,-lean,1,-lean*32,0);
  const broken=row>=2;
  const crest=!broken?[[-24,-134],[24,-134]]:row===2?
    [[-24,-134],[-10,-143],[-2,-141],[8,-149],[23,-139]]:
    [[-24,-140],[-12,-149],[-3,-135],[3,-137],[8,-131],[23,-135]];
  const back=crest.map(([x,y])=>[x,y-7]);
  shape(g,[...crest,...back.reverse()],slate[3]);
  shape(g,[[-31,-33],[-30,-132],back[back.length-1],crest[0],[-24,-26]],slate[1]);
  shape(g,[[24,-26],crest[crest.length-1],back[0],[30,-130],[31,-33]],basalt[2]);
  const slab=[[-24,-26],...crest,[24,-26]];
  shape(g,slab,tint(g,-24,-133,20,-34,'#728997','#435968','#283a49'));
  line(g,slab.slice(0,-1),slate[4],1.2);
  face(g,-78,19,45);
  const text=broken?[variant]:glyphs[variant];
  text.forEach((ch,i)=>inscription(g,ch,0,-78+(i-(text.length-1)/2)*32,27,broken?'#bad2bc':jade));
  if(broken){
    for(const y of [-104,-52])jewel(g,0,y,3,6,gold);
    fissure(g,6,-138,1);
  }else crown(g,row);
  mirrored(g,side=>{
    line(g,[[22,-39],[22,-113]],side<0?'#90afb1':'#142f41',1);
    etch(g,[[20,-36],[24,-41],[26,-52],[30,-55]]);
    if(!row)ring(g);
  });
  for(let i=0;i<3;i++){
    const side=i%2?1:-1;
    fissure(g,30*side,-108+i*26+rng()*10,side);
  }
  g.restore();
  weather(g,rng,43,156,[[22,-26],[-25,-24],[variant%2?32:-34,1],[lean*101-16,-129]]);
}

function stele(g,{variant}){
  socket(g,true);
  const cut=variant%2?6:13;
  stoneCourse(g,0,19,12,5,23,77,slate);
  face(g,-47,12,22);
  inscription(g,variant,0,-47,17,'#ffe6a4');
  stoneCourse(g,0,20,14,6,77,80,bronze);
  stoneCourse(g,0,22,15,7,80,84,basalt);
  stoneCourse(g,0,cut,10,4,84,87,slate);
  mirrored(g,()=>{
    etch(g,[[0,-77],[7,-75],[14,-75],[18,-79]]);
    line(g,[[13,-69],[13,-28]],'#1a2636');
  });
  jewel(g,0,-78,4,7,jade);
  fissure(g,variant%2?-18:18,-40,variant%2?-1:1);
  weather(g,randomFrom(1123+variant),28,92,[[-14,-19],[17,-75],[13,2]]);
}

function fallen(g,{variant}){
  // Exposed face lies flat. Both lettering and frame turn into the ground plane.
  stoneCourse(g,0,39,28,18,0,9,basalt);
  stoneCourse(g,0,38,26,17,9,11,slate);
  g.save();
  g.transform(0,.5,-1,0,0,-11);
  face(g,0,18,31);
  glyphs[variant].forEach((ch,i)=>inscription(g,ch,0,i*22-11,19,'#8fa99a'));
  g.restore();
  fissure(g,34,-15,1);
  fissure(g,-22,-11,-1);
  weather(g,randomFrom(327+variant),39,25,[[22,3],[-29,-14],[-9,7]]);
}

// Forest layout puts the two 170-high tablets 80 units either side, one
// unit behind the rope. Match the bronze rings in their scaled local frame.
const span=80-27*170/156;
const ropePoint=u=>[span*(2*u-1),-1-119*170/156+93*u*(1-u)];
const cord=carve(116,140,0,g=>{
  const p=sample(42,ropePoint);
  line(g,p,ink,4.6);line(g,p,'#93603e',3.1);
  for(let i=0;i<42;i+=2)line(g,p.slice(i,i+2),'#e0b978',1.8);
  for(const u of [0,1])ellipse(g,gold,...ropePoint(u),2,2);
});
const strip=carve(14,4,29,g=>{
  shape(g,[[-4,0],[4,0],[3,25],[0,22],[-4,26]],tint(g,0,0,2,26,'#997246','#edd6a0','#b28f60'),.8);
  line(g,[[-3,2],[3,2]],'#772a25',2);
  diamond(g,0,9,2.6,4,'#9f352d');
  line(g,[[0,7],[0,17],[-2,15]],'#902c28',1);
});
const tassel=carve(16,4,38,g=>{
  line(g,[[0,0],[0,20]],ink,2.4);
  line(g,[[0,0],[0,20]],gold,1);
  for(let i=-2;i<=2;i++)line(g,[[0,18],[i*1.5,33-Math.abs(i)]],i%2?'#8b2833':'#d54938',1.5);
  jewel(g,0,13,3,5,'#d45035');
});
const stones=new Map();

export function drawStele(g,p,t,reduced){
  if(p.kind==='cord'){
    cord(g,0,0);
    for(let i=0;i<7;i++){
      g.save();
      g.translate(...ropePoint((i+.5)/7));
      if(!reduced&&graphics.foliage)g.rotate(.09*Math.sin(t*1.7+i*.52+p.x)+.04*Math.sin(t*3+i));
      (i%2?tassel:strip)(g,0,0);
      g.restore();
    }
    return;
  }
  const small=p.kind==='stele';
  const key=[p.kind,p.variant,p.row,p.lean,p.fallen].join('/');
  if(!stones.has(key)){
    const sprite=small?carve(62,96,13,c=>stele(c,p)):p.fallen?
      carve(84,28,17,c=>fallen(c,p)):carve(110,160,14,c=>tablet(c,p));
    stones.set(key,sprite);
  }
  stones.get(key)(g,0,0);
  if(!graphics.light||p.fallen||p.row>=2)return;
  const pulse=reduced?0:Math.sin(t*1.4+p.x);
  g.save();
  g.globalAlpha*=.72+.22*pulse;
  if(small)wash(g,0,-78,12,15,'#4ffbd668');
  else{
    wash(g,0,-78,28,52,'#46edc847');
    wash(g,0,-140,18,21,'#65ffda74');
  }
  g.restore();
}
