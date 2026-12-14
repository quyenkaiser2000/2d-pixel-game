import {ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {diamond,outline,path,TAU,wash} from './inlay-art.js';
import {gardens,gardenTrees} from './plaza-layout.js';
import {etch,jewel,mirrored,stoneCourse} from './seal-stone-art.js';

const basalt=['#334c54','#64807c','#203644','#52716d','#a1b7a7'];
const marble=['#778d87','#96b0a2','#475e64','#acbaa6','#ece1bb'];
const ink='#182c39',gold='#d6a464',jade='#83ffda';
const flowers=[
  ['#893f5a','#ed8391','#ffdac3'],
  ['#63517d','#aa9adf','#f5edff'],
  ['#985228','#efad50','#fff4be']
];

// Thanh Tâm has a wider established root seal. Leave the carved centre to
// forest-effects and wrap the planter around the outside of its glowing ring.
const beds=gardens.map(({x,y,w,h},index)=>{
  const sacred=index===2;
  return {x:x+w/2,y:y+h/2,rx:sacred?84:w/2,ry:sacred?37:h/2,
    cut:sacred?32:26,rise:sacred?8:11,sacred,seed:gardenTrees[index].seed,tones:flowers[index]};
});

// stoneCourse projects depth at half scale. Test the base on the floor,
// keeping its sloped corners open for characters passing the galleries.
export function courtGardenSolidAt(x,y) {
  return beds.some(bed=>{
    const a=bed.rx-Math.abs(x-bed.x),b=bed.ry-Math.abs(y-bed.y);
    return a>=0 && b>=0 && a+2*b>=bed.cut;
  });
}

function planter(g,{rx,ry,cut,rise}) {
  wash(g,5,5,rx+16,ry+11,'#1325309d');
  stoneCourse(g,0,rx,2*ry,cut,0,2,basalt);
  stoneCourse(g,0,rx-1,2*ry-1,cut-1,2,rise-2,basalt);
  const rim=stoneCourse(g,0,rx,2*ry,cut,rise-2,rise,marble);
  const front=ry-rise*.5;
  mirrored(g,()=>{
    const span=rx-cut;
    etch(g,[[5,front],[11,front],[15,front-1.8],[22,front-1.8],[25,front],[span-3,front]]);
    diamond(g,19,front,2.4,1.8,gold);
    for(const u of [.24,.5,.76]) {
      const x=span+u*cut,y=front-u*cut*.5;
      outline(g,[[x,y-2],[x,y+2]],ink,.8,false);
      diamond(g,x+4,y-2,2.6,1.4,'#ddc283');
    }
  });
  jewel(g,0,front,4,2.6,jade);
  const inset=distance=>rim.map(([u,v])=>[u*(1-distance/rx),v-(v+rise)*distance/ry]);
  polygon(g,ink,inset(2));
  outline(g,inset(2.7),gold,1.15);
  const soil=inset(5);
  outline(g,soil,'#506858',1.5);
  polygon(g,'#223e39',soil);
  return soil;
}

function bloom(g,x,y,r,tones) {
  ellipse(g,tones[0],x,y+.9,r*1.1,r*.77);
  for(let i=0;i<5;i++) {
    const a=i*TAU/5;
    ellipse(g,tones[i<2?1:2],x+r*.64*Math.cos(a),y+r*.5*Math.sin(a),r*.52,r*.44);
  }
  diamond(g,x,y,r*.43,r*.48,'#ffdc7d');
}

function shrub(g,x,y,size,rng,tones) {
  ellipse(g,'#112c30c6',x,y,size,3);
  for(let i=0;i<8;i++) {
    const a=(i+.4)*.39,r=size*(.68+rng()*.57);
    const dx=r*Math.cos(a),dy=-r*Math.sin(a)-2;
    const left=[x+dx*.55-1.6,y+dy*.63],tip=[x+dx,y+dy];
    polygon(g,i%2?'#25645a':'#3a7860',[[x,y],left,tip,[x+dx*.65+2,y+dy*.44]]);
    polygon(g,i%3?'#649c74':'#97bd81',[[x+dx*.24,y+dy*.24],left,tip]);
    pixel(g,tip[0],tip[1],2,1,'#c5d599');
  }
  if(rng()>.26) {
    bloom(g,x-2,y-size*.78,2.6+rng()*1.8,tones);
    bloom(g,x+3,y-size*.61,2.2,tones);
  }
}

function paintGarden(g,bed) {
  const {x,y,rx,ry,rise,sacred,seed,tones}=bed,rng=randomFrom(seed+295);
  g.save();
  g.translate(x,y);
  g.lineJoin='round';
  const soil=planter(g,bed);
  g.save();
  path(g,soil);
  g.clip();
  for(let i=0;i<370;i++) {
    const px=(rng()*2-1)*rx,py=(rng()*2-1)*ry-rise;
    ellipse(g,i%4?'#496c49':'#648259',px,py,1+rng()*4,1+rng()*1.3);
    pixel(g,px-1,py-1,2,1,i%6?'#9cb8779e':'#ffdc93');
  }
  wash(g,0,1,rx*.69,ry*.78,'#112630c7');
  g.restore();
  // Stagger the clusters in depth. The silver trees and the ancient pine
  // have different root spreads, so their front edges are planted separately.
  const row=sacred?[[48,-21],[62,-16],[71,-8],[73,1],[63,11]]:
    [[17,-21],[33,-21],[45,-18],[55,-12],[59,-4],[51,3],[38,5],[25,6]];
  for(const side of [-1,1]) {
    for(const [u,v] of row) shrub(g,side*(u+rng()*3),v+rng()*3,6+rng()*5,rng,tones);
    const px=side*(rx-4);
    ellipse(g,ink,px,-rise,5,3.4);
    jewel(g,px,-rise,3,3.6,jade);
    wash(g,px,-rise,12,10,'#67ffc853');
  }
  for(let i=0;i<22;i++) {
    const a=rng()*TAU,r=1.06+rng()*.17;
    const px=Math.cos(a)*rx*r,py=Math.sin(a)*ry*r;
    pixel(g,px,py+1,3,1,'#263c4560');
    pixel(g,px,py,2,1,i%3?tones[1]:tones[2]);
  }
  g.restore();
}

function gardenWind(g,{x,y,rx,ry,rise,tones,seed},t) {
  g.save();
  g.translate(x,y);
  const phase=t*1.48+seed,alpha=g.globalAlpha;
  for(const side of [-1,1]) {
    const u=side*(rx-4);
    wash(g,u,-rise,13+Math.sin(phase+side)*3,10,'#74ffde64');
    const sway=Math.sin(phase+u*.03)*2.6+Math.sin(phase*1.65)*1.5;
    g.beginPath();
    g.moveTo(u,-rise-5);
    g.quadraticCurveTo(u+sway,-rise-11,u+sway*.6,-rise-15);
    g.strokeStyle='#91ffdeb5';
    g.lineWidth=.85;
    g.stroke();
    diamond(g,u+sway*.6,-rise-15,1.3,2.6,'#defff1');
  }
  for(let i=0;i<13;i++) {
    const age=(t*(.135+i%4*.019)+i*.618+seed*.07)%1;
    const u=Math.sin(i*2.39+seed)*rx*.87+34*(age-.5)+6*Math.sin(phase+i);
    const v=ry*(.6+Math.sin(i*3.7)*.43)-54*(1-age)**.8;
    const tilt=Math.cos(phase*2+i);
    g.globalAlpha=alpha*Math.sin(age*Math.PI)*.93;
    ellipse(g,tones[i%2+1],u,v,2,.55+.55*Math.abs(tilt));
    pixel(g,u-1,v+tilt,1,1,tones[2]);
  }
  g.restore();
}

export const courtGardenLayers=beds.map(bed=>({
  bounds:{x:Math.floor(bed.x-bed.rx)-26,y:Math.floor(bed.y)-66,w:bed.rx*2+54,h:122},
  scale:2,paint:g=>paintGarden(g,bed),motion:(g,t)=>gardenWind(g,bed,t)
}));

// Low ground cover at the exposed foot of the western terrace leaves the
// bend into the Linh Dược bridge clear.
function cliffBlooms(g) {
  const rng=randomFrom(12538);
  for(const [x,y,r] of [[1246,1156,25],[1266,1169,21],[1229,1171,18],[1273,1200,13],[1215,1207,12]]) {
    wash(g,x,y,r*1.48,r,'#102e36c4');
    for(let i=0;i<27;i++) {
      const u=x+(rng()*2-1)*r,v=y+(rng()-.5)*r*.64;
      ellipse(g,i%3?'#375f4e':'#52775b',u,v,2+rng()*5,1+rng()*2);
      pixel(g,u-1,v-2,3,1,'#8eb579');
    }
    for(let i=-2;i<=2;i++) shrub(g,x+i*r*.36,y+2+rng()*5,5+rng()*8,rng,flowers[i%2?1:2]);
  }
}

courtGardenLayers.push({bounds:{x:1190,y:1128,w:108,h:100},scale:2,paint:cliffBlooms});
