import {canvas,ellipse,polygon,randomFrom} from '../engine/pixels.js';
import {dab} from './tong-mon/grove-tree-art.js';
import {contour,outline,path,wash} from './tong-mon/inlay-art.js';
import {drawStoneChip} from './tong-mon/rock-art.js';
import {iceFringe} from './snow-rime.js';

const slate=['#15243a','#253b55','#37526e','#557690','#7898ad','#aac7db'];
const gneiss=['#1b263d','#313e55','#475971','#687d92','#8f9faa','#c0d2df'];
const schist=['#17283c','#264556','#3a6474','#598290','#85a8b4','#b8d5df'];

// Back to front. Each outcrop occupies the same 14 by 7 half-footprint.
// Individual blocks give the centre, radii, height, lean and summit tilt.
const groups=[
  [[-1,0,13,6,16,2,.13],[-9,3,5,3,6,1,-.35]],
  [[-4,-1,9,5,23,3,-.52],[7,1,7,4,14,2,-.31],[-6,4,5,2,6,1,-.12]],
  [[-2,-1,12,5,11,-1,-.14],[5,3,9,4,6,-1,-.07]],
  [[3,-1,11,5,19,-3,.45],[-9,1,5,3,10,-1,.36],[8,4,5,2,4,-1,.2]],
  [[-5,-2,8,4,11,0,-.18],[6,0,8,5,16,-2,-.13],[-4,3,8,4,8,1,.12]],
  [[-1,0,13,6,14,-2,.31],[10,2,4,3,5,0,.31]],
  [[1,-1,13,5,10,1,-.24],[-5,2,8,4,7,1,-.28],[-11,4,4,2,4,0,-.12]],
  [[-3,-1,10,5,21,-3,.26],[8,1,6,4,8,-1,-.28],[3,3,5,4,6,-2,.34]],
  [[-6,-1,7,5,13,2,.35],[5,1,9,5,9,1,-.23]],
  [[6,-1,8,4,18,-3,.47],[-5,1,8,5,12,-3,.41],[-2,4,5,2,5,0,.28]],
  [[-2,-2,11,4,12,-1,-.06],[4,2,10,4,9,-1,.16],[-9,3,6,3,5,1,.27]],
  [[0,0,14,6,13,1,-.28]]
];

const shift=(p,dy)=>p.map(([x,y])=>[x,y+dy]);
const mix=([x,y],[u,v],t)=>[x+(u-x)*t,y+(v-y)*t];
const edge=(g,p,c,w=.51)=>outline(g,p,c,w,false);

function drift(g,top,depth,h,rand) {
  const first=top[0],last=top.at(-1),width=last[0]-first[0];
  const r=width*.5;
  const rear=[first,...top.slice(1,-1).map(([x,y],i)=>[x,y-depth*(i===1?1.76:1.48)]),last];
  const crest=rear.map(([x,y])=>[x,y-1-rand()*1.54]);
  const lip=[];
  for(let i=0;i<top.length-1;i++) {
    const a=top[i],b=top[i+1];
    lip.push(a);
    if(b[0]-a[0]>2) {
      const [x,y]=mix(a,b,.45);
      lip.push([x,y+.36+rand()*1.72]);
    }
  }
  lip.push(last);
  // Ice grows from the front edge, with its base buried in the drift.
  if(h>8) {
    const i=rand()>.52?1:2;
    const a=top[i],b=top[i+1];
    const length=Math.min(9.4,h*.58);
    for(const t of [.17,.48,.88]) {
      const [x,y]=mix(a,b,t);
      iceFringe(g,x,y+1,.59+rand()*.57,(t===.48?1:.41+rand()*.45)*length);
    }
  }
  const crust=(dy,c)=>{
    contour(g,[...crest,...shift(lip,dy).reverse()],true,.33);
    g.fillStyle=c;
    g.fill();
  };
  crust(1.96,'#203f5cc7');
  crust(1.28,'#6996b6');
  crust(.63,'#b6d7e9');
  const white=g.createLinearGradient(first[0],first[1]-depth,last[0],last[1]+1);
  white.addColorStop(0,'#fffffa');
  white.addColorStop(.54,'#e6f8ff');
  white.addColorStop(1,'#a7c8e0');
  crust(-.24,white);
  g.save();
  g.clip();
  for(let i=0;i<r*1.4;i++) {
    const [x,y]=mix(first,last,rand());
    dab(g,x,y-depth*rand(),.63+rand()*1.7,.64,i%3?'#ffffffac':'#719cb551');
  }
  g.restore();
  edge(g,crest.slice(0,3),'#fffcf3',.67);
  for(const [x,y] of lip.slice(1,-1)) dab(g,x-.66,y-.12,1.25,.56,'#efffff8c');
}

// Planes on the left pick up skylight. The concave foot and underside of
// every shelf stay in shadow, including on mirrored formations.
function block(g,[x,y,r,d,h,lean,tilt],dir,tones,rand) {
  x*=dir;
  lean*=dir;
  tilt*=dir;
  const cap=.42+rand()*.4;
  const uneven=[-1,-.63+rand()*.21,rand()*.39-.23,.39+rand()*.28,1];
  const ring=(level,width)=>uneven.map((u,i)=>{
    const depth=[-.12,.73,1,.76,-.14][i];
    const px=x+lean*level+u*r*width+(rand()-.5)*.82;
    const py=y-h*level+depth*d*width+level*u*r*tilt+(rand()-.5)*.94;
    return [px,py];
  });
  const base=ring(0,.98),skirt=ring(.18,1),shoulder=ring(.74,cap+.18),top=ring(1,cap);
  const bed=.23+rand()*.46,cracked=rand()<.54?1:2;
  polygon(g,tones[0],[...top,shoulder[4],skirt[4],...base.toReversed(),skirt[0],shoulder[0]]);
  for(let i=0;i<4;i++) {
    const light=3-i;
    const a=shoulder[i],b=shoulder[i+1],c=skirt[i+1],e=skirt[i];
    polygon(g,tones[Math.max(0,light-2)],[e,c,base[i+1],base[i]]);
    polygon(g,tones[light],[a,b,c,e]);
    polygon(g,tones[light+1],[top[i],top[i+1],b,a]);
    edge(g,[a,b],tones[light+2]+'b4');
    const ridge=mix(a,e,.37+rand()*.38);
    polygon(g,'#9fc7db48',[a,mix(a,b,.33),ridge,e]);
    if(h<6) continue;
    const at=(u,v)=>mix(mix(a,b,u),mix(e,c,u),v);
    const seam=[at(0,bed),at(.26,bed-.12*rand()),at(.68,bed+.09),at(1,bed)];
    g.save();
    path(g,[a,b,c,e]);
    g.clip();
    for(let k=0;k<7;k++) {
      const u=rand(),v=rand(),w=.06+rand()*.19;
      polygon(g,k%2?'#c3dfeb41':'#11223754',[at(u,v-.4),at(u+w*.6,v-.61),
        at(u+w,v),at(u+.11,v+.1),at(u-.07,v+.54),at(u,v)]);
    }
    if(rand()>.34) {
      edge(g,seam,'#10233f9c',.64);
      edge(g,shift(seam,.54),'#bde3f070',.51);
    }
    for(let k=0;k<6;k++) {
      const [u,v]=at(rand()*.83,rand());
      dab(g,u,v,.5+rand()*1.42,.54,k%2?'#b4daea55':'#1421376a');
    }
    if(i<2 && h>12 && rand()<.41) {
      // A few patches of alpine lichen grow in the sunlit seam.
      for(let j=0;j<6;j++) {
        const [p,q]=at(.2+.4*rand(),bed-.08+rand()*.24);
        dab(g,p,q,1.6,.92,'#36575a');
        dab(g,p-.24,q-.42,1,.65,j%2?'#97af88':'#789678');
      }
    }
    g.restore();
    if(i!==cracked || h<10) continue;
    const fault=[at(.44,0),at(.38,.21),seam[2],at(.46,.82),at(.59,1)];
    polygon(g,'#122339cc',[...fault,...fault.toReversed().map(([u,v])=>[u+.6,v])]);
    edge(g,fault.slice(1),'#aac7db99',.44);
    if(rand()>.48) {
      const lip=[a,mix(a,b,.42),mix(a,b,.62)];
      edge(g,lip,'#89b4cf',1.19);
      edge(g,shift(lip,-.5),'#e2f7ff',.84);
    }
  }
  drift(g,top,d*cap,h,rand);
  // Wind deposits shallow drifts in the cracks along the foot. Dry
  // sections of the ledge expose the blue reflected light below the rim.
  for(let i=0;i<4;i++) {
    const a=base[i],b=base[i+1];
    edge(g,[a,b],'#18314a',.78);
    const [u,v]=mix(a,b,.4+rand()*.26);
    const height=rand()*1.32+.22;
    if(rand()<.23) continue;
    const bank=[a,[u-1.9,v-height*.49],[u-.7,v-height],[u+1,v-height*.86],
      b,[u+1,v+.41],[u-.4,v+.63]];
    for(const [dy,shade] of [[.46,'#668aa7'],[.02,'#a5c6d9'],[-.25,'#d9f2f9']]) {
      contour(g,shift(bank,dy),true,.32);
      g.fillStyle=shade;
      g.fill();
    }
    dab(g,u-1.48,v-height-.46,1.79,.52,'#f4feff');
    dab(g,u+.16,v+.59,1.38,.64,'#d3eafa');
  }
}

function paint(key) {
  const image=canvas(52*4,51*4),g=image.getContext('2d');
  g.setTransform(4,0,0,4,26*4,37*4);
  g.lineJoin='round';
  const rand=randomFrom(30469+key*90751);
  const group=groups[key%groups.length],dir=key<groups.length?1:-1;
  const tones=[slate,gneiss,schist][Math.floor(rand()*3)];
  const h=group[0][4];
  wash(g,4,2,20,9,'#3c5b7fbb');
  const reach=10+h*.38;
  wash(g,reach*.64,2.23,11,5.6,'#2b517653');
  wash(g,1,1,16,8,'#1f3b58de');
  for(const part of group) block(g,part,dir,tones,rand);
  // Chips break through the bank of snow packed against the low face.
  for(let i=0;i<7;i++) {
    const x=(rand()-.5)*34,y=6.3-x*x*.016+rand()*1.7,r=.56+rand()*1.47;
    ellipse(g,'#38567975',x+.31,y+.24,r*1.28,r*.44);
    drawStoneChip(g,x,y,r,.22,tones);
    dab(g,x-r*.71,y-r*.68,r*1.19,.78,'#abd1e9');
    if(i%2) dab(g,x-r*.8,y-r*.89,r,.51,'#f5fcff');
  }
  return image;
}

const sprites=new Array(groups.length*2);

export function drawSnowRock(g,{x,y,size}) {
  const hash=Math.imul(Math.round(x),457)^Math.imul(Math.round(y),6343);
  const key=(hash>>>0)%sprites.length;
  const image=sprites[key]??=paint(key);
  g.drawImage(image,x-26*size,y-37*size,52*size,51*size);
}
