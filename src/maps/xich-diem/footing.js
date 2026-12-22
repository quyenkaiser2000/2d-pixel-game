import {ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {arc,diamond,outline,wash,TAU} from '../tong-mon/inlay-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {graphics} from '../../engine/graphics.js';
import {shine} from './fire-art.js';

const {sin,cos,PI}=Math,ink='#1a1121';
const line=(g,p,c,w=1)=>outline(g,p,c,w,false);
const bronze=['#9e502d','#774333','#482736','#b67544','#ffda83'];
const basalt=['#4a3444','#362939','#241c2d','#685157','#b89376'];

const shade=smallSprite(130,31,33,g=>{
  wash(g,0,1,64,31,'#0c0814ea');
  ellipse(g,'#120b199e',0,2,39,16);
},{density:1});

// Slivers of shale collect on the downhill side of an exposed seam.
const shale=Array.from({length:6},(_,seed)=>smallSprite(106,8,27,g=>{
  const rand=randomFrom(7613+seed*9137);
  for(let i=0;i<24;i++){
    const u=rand()*2-1,x=u*41,y=14-10*u*u+rand()*6;
    const r=1+rand()**2*5;
    polygon(g,'#221825',[[x-r,y],[x,y-r*.58],[x+r,y],[x+r*.57,y+r*.57],[x-r*.62,y+r*.4]]);
    polygon(g,i%4?'#533644':'#7a4c45',[[x-r,y],[x,y-r*.58],[x+r,y],[x-r*.2,y+r*.17]]);
    if(!(i%3))line(g,[[x-r,y],[x,y-r*.58]],'#ae6851',.8);
  }
},{density:2}));

// Project contact patches before the object is mirrored. Only the buried
// course of a plinth changes depth, the dressed courses above it stay level.
export function groundContact(g,p){
  const {kind,size,plane}=p;
  let radius,depth;
  if(kind==='needle'){radius=size*.48;depth=size*.14;}
  else if(kind==='gem'){radius=size*.5;depth=size*.19;}
  else if(kind==='spire'){radius=size*37/96;depth=radius*.45;}
  else if(kind==='sign'){radius=10;depth=4.5;}
  else if(kind==='brazier'&&plane){radius=23;depth=8;}
  else return;
  const loose=plane&&(kind==='needle'||kind==='gem');
  if(graphics.shadows||loose){
    g.save();
    if(plane)g.transform(1,plane.dx,0,plane.dy,0,0);
    g.scale(radius/37,depth/16);
    if(graphics.shadows)shade(g,0,0);
    if(loose)shale[p.variant%6](g,0,0);
    g.restore();
  }
  if(!plane||(kind!=='spire'&&kind!=='sign'))return;
  const edge=ring(kind==='spire'?-size/96:0,radius);
  const foot=edge.map(([x,y])=>[x,plane.dx*x+plane.dy*y]);
  for(let i=0;i<3;i++){
    polygon(g,i===1?'#342431':'#251826',[edge[i],edge[i+1],foot[i+1],foot[i]]);
    line(g,[edge[i],foot[i]],ink);
  }
  line(g,foot.slice(0,4),ink,1.5);
}

const ring=(v,w)=>Array.from({length:8},(_,j)=>{
  const a=(j-1.5)*PI*.25;
  return [1.0824*w*sin(a),v+.49*w*cos(a)];
});

// Elliptical courses keep the top plane at the same angle on the tall stele,
// flame bowls and small wayfinding stones.
export function octagon(g,y,r,h,color=basalt,base=r){
  const top=ring(y,r),foot=ring(y+h,base);
  polygon(g,ink,foot);outline(g,foot,ink,1.65);
  for(let i=0;i<3;i++){
    polygon(g,color[i],[foot[i],foot[i+1],top[i+1],top[i]]);
    line(g,[foot[i],top[i]],i?color[3]:ink,1.25);
  }
  polygon(g,color[3],top);outline(g,top,ink,1.4);
  line(g,top.slice(0,4),color[4],1.15);
}

// The facets of each stone course share their corners, including the
// shadow beneath the projecting bands and the rough cut of the front face.
function course(g,y,r,h,base,metal,rand){
  const top=ring(y,r),bottom=ring(y+h,base);
  octagon(g,y,r,h,metal?bronze:basalt,base);
  for(let i=0;i<3;i++){
    const point=(u,v)=>{
      const a=(1-u)*(1-v),b=u*(1-v),c=u*v,d=(1-u)*v;
      return [0,1].map(k=>top[i][k]*a+top[i+1][k]*b+bottom[i+1][k]*c+bottom[i][k]*d);
    };
    const color=metal?'#feb858':'#b79893';
    const beam=g.createLinearGradient(...top[i],...top[i+1]);
    beam.addColorStop(0,'#170e2182');
    beam.addColorStop(.16,metal?'#ffb43a69':'#8f767e47');
    beam.addColorStop(.41,metal?'#ffc26830':'#99798b17');
    beam.addColorStop(1,'#140a197e');
    polygon(g,beam,[top[i],top[i+1],bottom[i+1],bottom[i]]);
    if(h>=6){
      for(let j=0;j<h*1.5;j++){
        const v=.08+rand()*.82,u=.02+rand()*.72;
        line(g,[point(u,v),point(u+rand()*.2,v+.024)],j%3?'#110b1a61':'#deb58c68',rand()*.62+.48);
      }
      polygon(g,'#120a1b8c',[top[i],top[i+1],point(1,.19),point(.28,.1),point(0,.14)]);
      line(g,[point(.07,.25),point(.07,.92)],color+'99',.83);
      line(g,[point(0,.82),point(1,.82)],'#201422aa',1);
    }
    line(g,[top[i],top[i+1]],i===2?'#835340':color,1.18);
    line(g,[top[i],point(.39,0)],metal?'#ffeb9d':'#ffd095b0',1.04);
    line(g,[bottom[i],bottom[i+1]],ink,1.36);
  }
}

const altar=smallSprite(100,124,24,g=>{
  const rand=randomFrom(6621);
  g.lineJoin='round';
  for(const args of [[-9,34,8,37,false],[-12,33,3,34,true],[-20,27,8,30,false],
    [-24,28,4,29,true],[-30,21,6,26,false],[-78,16,48,20,false],
    [-82,20,5,18,true],[-90,25,9,20,false],[-94,27,4,26,true],[-98,24,5,27,false]])
    course(g,...args,rand);
  for(const side of [-1,1]){
    g.save();g.scale(side,1);
    // Buttresses follow the taper of the shaft into the lower cornice.
    const flank=[[8,-26],[7,-66],[10,-71],[11,-49],[16,-38],[18,-34],[18,-24],[14,-21]];
    polygon(g,'#3d2939',flank);outline(g,flank,ink,1.8);
    polygon(g,'#70505b',[flank[0],flank[1],[10,-44],[13,-34],[14,-21]]);
    line(g,flank.slice(0,4),'#b97746',1.24);
    line(g,[[11,-27],[12,-35],[17,-30],[17,-26]],'#e9a255',1.08);
    for(let j=0;j<3;j++){
      const u=10+j*.5,v=-67+7*j;
      line(g,[[u,v],[u+5,v-4],[u+6,v-7]],ink,3.8);
      line(g,[[u,v],[u+5,v-4],[u+6,v-7]],'#b6754b',1.2);
    }
    for(const [x,y] of [[9,-8],[18,-11],[27,-15],[6,2],[17,1],[26,-3]]){
      diamond(g,x,y,2.4,2.05,ink);diamond(g,x,y-.3,1.45,1.2,'#af643a');
      g.fillStyle='#ffda82';g.fillRect(x-1,y-1,1.1,.85);
    }
    g.restore();
  }
  const panel=[[-7,-71],[0,-76],[7,-71],[8,-36],[0,-29],[-8,-36]];
  polygon(g,ink,panel);outline(g,panel,'#ba7743',1.1);
  for(const [w,h,c] of [[7,20,'#854030'],[5.5,17,'#dda14f'],[4.2,15,ink],[3,11,'#b32f1d']])
    diamond(g,0,-52,w,h,c);
  for(const y of [-27,-12,3]){
    diamond(g,0,y,6,3.2,ink);diamond(g,0,y-.5,4.3,2.1,'#d69547');
    diamond(g,0,y-.4,2.35,1.08,'#692b2c');
  }
  // A recessed cup surrounds the levitating core. The two forward
  // claws are painted last, so the lowest point slips behind the lip.
  ellipse(g,ink,0,-98,23,9.9);
  ellipse(g,'#742328',0,-97,20,7.6);
  arc(g,0,-98,22,9.2,PI,TAU,'#e9a050',1.32);
  arc(g,0,-97,17,6,0,TAU,'#ff9e37',1.6);
  for(let i=0;i<16;i++){
    const a=TAU*i/16;
    line(g,[[cos(a)*13,-97+sin(a)*5],[cos(a)*17,-97+sin(a)*6]],'#ffc760',1);
  }
},{density:2.5});

// Gilded, swept-back phoenix wings clamp to both sides of the bowl.
const talons=smallSprite(88,142,3,g=>{
  g.lineJoin='round';
  for(const s of [-1,1]){
    g.save();g.scale(s,1);
    const arm=[[2,-85],[13,-96],[19,-106],[19,-116],[17,-120],[20,-117],
      [22,-121],[24,-131],[27,-123],[26,-114],[32,-120],[32,-112],
      [28,-105],[27,-94],[16,-86],[8,-82]];
    polygon(g,'#482435',arm);outline(g,arm,ink,3.4);
    polygon(g,'#965336',[[6,-87],[19,-102],[24,-119],[24,-107],[28,-111],[25,-97],[16,-89]]);
    polygon(g,'#432535',[[15,-92],[24,-108],[25,-99],[22,-96]]);
    line(g,arm.slice(0,9),'#ffd574',1.6);
    line(g,arm.slice(8),'#c17b44',1.47);
    line(g,[[10,-87],[18,-95],[24,-108],[29,-111],[32,-120]],'#eba355',1.23);
    line(g,[[8,-86],[16,-88],[22,-95],[23,-99]],'#f5b859',1.23);
    line(g,[[20,-108],[24,-116],[24,-126]],'#fff2aa',.9);
    diamond(g,24,-100,4.7,7.4,ink);diamond(g,24,-100,3,5.5,'#d08c55');
    diamond(g,24,-100,1.95,4,'#821e24');diamond(g,24,-101,1,2.7,'#ff9e31');
    g.restore();
  }
  const beak=[[-11,-90],[-2,-94],[0,-99],[2,-94],[11,-90],[4,-84],[0,-76],[-4,-84]];
  polygon(g,'#42172a',beak);outline(g,beak,ink,3);outline(g,beak,'#eaa956',1.3);
  polygon(g,'#ffca65',[[0,-96],[-4,-89],[0,-80]]);
  polygon(g,'#af4d2c',[[0,-96],[4,-89],[0,-80]]);
},{density:2.5});

// Project a revolving six-facet crystal. The near edge of the girdle sits
// lower than the far edge; the upper and lower facets turn at the same rate.
function prism(g,angle,y){
  g.save();g.translate(0,y);
  const apex=[0,-21],tip=[0,20],face=TAU/6;
  const point=a=>[12*sin(a),4.65*cos(a)-2];
  let a=point(angle);
  const alpha=g.globalAlpha;
  for(let i=0;i<6;i++){
    const b=point(angle+(i+1)*face),u=angle+(i+.5)*face;
    const spec=.5+.5*cos(u+.76);
    for(const p of [apex,tip]){
      const top=p===apex;
      if((a[0]*(b[1]-p[1])-b[0]*(a[1]-p[1]))*(top?1:-1)>=0)continue;
      const tri=[a,b,p];
      g.globalAlpha=alpha;
      polygon(g,top?'#a41225':'#761326',tri);
      g.globalAlpha=alpha*spec**4;
      polygon(g,top?'#ff9e10':'#ff4714',tri);
      g.globalAlpha=alpha*spec**16;
      polygon(g,top?'#fff399':'#ffbd38',tri);
      g.globalAlpha=alpha*.82;
      line(g,tri,'#ffdd67',.86);
    }
    a=b;
  }
  g.globalAlpha=alpha;
  diamond(g,0,-1,4.3,13,'#ff8e1f');
  diamond(g,0,-1,2.8,10,'#fff2ad');
  g.restore();
}

export function drawStele(g,p,t,reduced){
  const k=p.size/96,phase=t*1.65;
  g.scale(k,k);
  altar(g,0,0);
  const y=-121+2.4*sin(phase);
  shine(g,0,-3,68,27,.23+.042*sin(phase));
  shine(g,0,y,52,57,.54+.12*sin(phase));
  shine(g,0,-96,29,13,.58+.1*sin(phase));
  prism(g,t*.56,y);
  talons(g,0,0);
  shine(g,0,-51,13,37,.57+.2*sin(phase+.8));
  diamond(g,0,-52,1.6,7,'#ffce4e');
  if(!reduced && graphics.particles){
    for(let i=0;i<5*graphics.particles/100;i++){
      const u=(i*.361+t*.34)%1;
      g.save();g.globalAlpha*=sin(u*PI);
      diamond(g,sin(3.1*i+u*6)*17,-95-u*58,1.1,2,'#ffdd85');g.restore();
    }
  }
}
