import {clamp,ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {dab,wood} from '../tong-mon/grove-tree-art.js';
import {outline,wash} from '../tong-mon/inlay-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';

const {sin,cos,PI}=Math;
const bark=['#100e1c','#221a28','#382634','#593740','#945148','#ce7850'];
// The exposed stone forest carries low, wind-pruned crowns. Copper maples
// by the lake fork upwards, leaving the entrance its original scarlet arch.
const west={
  leaf:['#150f20','#2c122a','#4c1531','#741a37','#a5263c','#cd393b','#eb603c','#ff9651','#ffce81'],
  forms:[3,1,3,0,1],width:1.13,depth:.84,gust:1.21
};
const court={
  leaf:['#1f1020','#461327','#6a172c','#931b32','#bf2738','#de4836','#f37542','#ffa65d','#ffda86'],
  forms:[0,1,2,0,1,2],width:1,depth:1,gust:.91
};
const east={
  leaf:['#22101e','#4b1623','#792524','#a33c24','#c85624','#e57928','#f69b38','#ffbf58','#ffe494'],
  forms:[4,2,4,1,0],width:.92,depth:1.11,gust:.8
};
const ink=(g,p,c,w)=>outline(g,p,c,w,false);

function blade(g,x,y,dx,dy,tone,leaf){
  const mx=x+dx*.48,my=y+dy*.48;
  polygon(g,leaf[tone-1],[[x,y],[mx+dy*.24,my-dx*.24],[x+dx,y+dy],[mx-dy*.28,my+dx*.28]]);
  polygon(g,leaf[tone+1],[[x,y],[mx+dy*.24,my-dx*.24],[x+dx*.85,y+dy*.85]]);
}

// Positive Y grows up from the root collar. Each bough starts at a real
// trunk joint and passes an elbow before it fans into terminal shoots.
const forms=[
  {
    trunk:[[0,0,17],[-7,19,12],[2,39,10],[20,53,9],[23,67,7.3],[15,82,6.4],
      [9,99,4.7],[18,114,4],[38,124,3],[41,140,2.3],[35,154,.6]],
    back:[[2,-21,54,-47,64,21],[4,44,83,54,100,21],[6,-17,104,-36,123,18],[8,58,127,66,138,17]],
    front:[[3,40,52,65,68,23],[5,-14,74,-35,88,22],[6,24,93,39,109,20],[7,1,131,-13,136,22],[9,19,146,16,159,19]]
  },
  {
    trunk:[[0,0,18],[7,16,13],[3,30,11],[-12,46,9.4],[-13,65,7.7],[4,83,6],
      [24,91,5],[32,106,4],[27,123,3],[40,136,2],[61,144,.6]],
    back:[[2,27,43,32,65,18],[4,-36,76,-45,91,19],[5,-4,109,-16,119,22],[7,49,110,67,118,18]],
    front:[[3,-34,48,-54,61,20],[4,10,60,34,76,22],[6,45,88,65,94,21],
      [7,9,116,2,137,19],[9,26,145,21,151,21]]
  },
  {
    trunk:[[0,0,16],[12,17,12],[18,39,9],[12,52,8],[-6,62,7],[-19,79,6.4],
      [-16,99,5],[-6,114,3.6],[-10,131,3],[1,149,2],[17,157,.5]],
    back:[[2,40,54,54,75,21],[4,-27,59,-57,71,19],[6,1,115,30,120,20],[8,-29,148,-44,148,18]],
    front:[[3,33,73,51,89,22],[5,-42,86,-49,101,22],[6,3,92,20,106,18],
      [7,-29,121,-46,129,20],[9,24,132,39,145,22]]
  },
  {
    trunk:[[0,0,18],[-13,18,14],[-17,36,11],[-5,46,10],[17,51,8.6],[30,66,7],
      [26,83,6],[34,95,4.9],[55,104,3.7],[65,116,2.4],[63,131,.6]],
    back:[[2,-43,39,-61,56,16],[4,39,52,63,61,23],[6,5,93,-19,105,19],[8,35,118,23,126,19]],
    front:[[3,-27,58,-50,72,20],[5,6,62,-8,78,18],[6,47,77,68,86,23],
      [7,18,111,2,120,18],[9,42,137,30,146,21]]
  },
  {
    trunk:[[0,0,17],[5,20,13],[-6,37,11],[-11,56,9.6],[-1,72,8],[12,84,7],
      [16,101,5.4],[5,117,4.4],[1,131,3.2],[9,146,2],[23,158,.6]],
    back:[[2,18,50,26,68,20],[4,-36,88,-34,110,17],[5,41,97,55,119,20],[8,-18,145,-14,155,16]],
    front:[[3,-38,59,-56,81,22],[4,34,78,59,96,21],[6,-12,97,-26,116,19],
      [7,33,113,43,137,17],[8,-29,124,-43,142,17]]
  }
];

// Lumps overlap from the shaded skirt towards the rim. Narrow pairs of
// blades break the outline, with occasional bright veins on the sun side.
function spray(seed,rear,leaf){
  return smallSprite(76,29,29,g=>{
    const rand=randomFrom(seed*7597+1246);
    const count=11+Math.floor(rand()*4);
    const tilt=(rand()-.5)*.33;
    for(let i=0;i<count;i++){
      const u=(i%5)/2-1,x=u*19+rand()*8-4,y=tilt*x+Math.floor(i/5)*7-4*u*u+rand()*7-6;
      const w=7+rand()*5,h=3.5+rand()*4;
      const tone=1+Math.floor(i/5)+(rear?0:1)+(rand()>.68?1:0);
      ellipse(g,leaf[0],x,y-2,w+1.3,h);
      ellipse(g,leaf[tone-1],x,y-1,w,h);
      ellipse(g,leaf[tone],x-.75,y+.5,w*.93,h*.76);
      for(let j=0;j<26;j++){
        const a=j*2.4,d=Math.sqrt(j/25),dx=cos(a)*d,dy=sin(a)*d;
        const px=x+w*dx,py=y+h*dy;
        const s=dx+u*.5>0?1:-1,r=1.2+rand()*2.6;
        const lit=clamp(tone+Math.floor(dy*2-dx*.63+rand()*2.1),1,7);
        const lo=py-1.4+dy*1.3;
        dab(g,px-r*.55,lo-1,r+.75,1.5,leaf[lit-1]);
        dab(g,px-r*.47+s*.5,lo,r,1.6,leaf[lit]);
        dab(g,px-r*.34+s,lo+.9,r*.73,1,leaf[lit+1]);
        if(j%3===0||j>20){
          const sx=px+s,sy=lo+1.5;
          blade(g,sx,sy,s*(2+r*.9),dy*3.5-.8,lit,leaf);
          blade(g,sx,sy,s*1.7,dy*2-r,Math.max(1,lit-1),leaf);
        }
      }
    }
  },{density:2});
}
for(const region of [west,court,east]){
  region.sprays=Array.from({length:12},(_,i)=>spray(i,i<6,region.leaf));
  region.trees=[];
}

// The tree's local Y axis points up and the trunk may be mirrored. Separate
// the ground run from the height of each root so its collar stays on the trunk.
function roots(g,stem,rand,shear,grade,leaf){
  const bed=(u,v)=>v*grade-u*shear;
  for(const [dx,dy,size] of [[-42,1,6],[37,2,7],[-25,-8,8],[19,-10,7],[-7,-13,5]]){
    const x=stem[1][0],rise=10+rand()*11;
    const knots=[[x*.82,rise,.5],[x*.32+dx*.17,9,size],[dx*.38,4+bed(dx*.38,dy*.36),size*.68],
      [dx*.64,1+bed(dx*.64,dy*.78),size*.45],[dx*.83,bed(dx*.83,dy)+2,size*.22],[dx,bed(dx,dy),.22]];
    wood(g,knots,false,bark);
    ink(g,knots.slice(2,5),'#ae4132',.8);
  }
  for(let i=0;i<74;i++){
    const x=(rand()-.5)*92,y=rand()*16-12;
    if(y>0&&Math.abs(x)<23)continue;
    const c=rand();
    if(c<.7)dab(g,x,bed(x,y),1+rand()*2.5,1+rand(),'#211726');
    else blade(g,x,bed(x,y),(i%2?1:-1)*(3+rand()*2),rand()*3-1,c<.95?2:4,leaf);
  }
}

// Melt seen between the twisting ribbons of bark. Split it into short
// charcoal-edged seams so a pulse can climb the trunk without outlining it.
function fissures(stem,rand){
  const cracks=[];
  for(let i=0;i<stem.length-2;i++){
    const [x,y,r]=stem[i],[u,v,s]=stem[i+1];
    const point=(t,a)=>[x+(u-x)*t+(r+(s-r)*t)*a,y+(v-y)*t];
    const side=i%2?-1:1;
    const bend=rand()*.29-.15;
    const points=[point(.06+rand()*.16,-side*.27),point(.27,bend),point(.37,-side*.13),
      point(.52+.15*rand(),side*.23),point(.77,side*.14),point(.96,side*.25)];
    const fork=[points[2],point(.53,-side*.5),point(.7,-side*.38),point(.83,-side*.71)];
    cracks.push({points,fork,core:points.slice(1,5),width:(.43+r*.059)*(.6+rand()*.52)});
  }
  return cracks;
}

function build(region,variant){
  const {leaf,sprays}=region;
  const form=forms[region.forms[variant]],rand=randomFrom(3281+variant*3229);
  const lean=(rand()-.5)*.12,stretch=.88+rand()*.15;
  const point=(x,y)=>[x+lean*y+rand()*4-2,y*stretch+rand()*6-3];
  const trunk=form.trunk.map(([x,y,r])=>y?[...point(x,y),r]:[0,0,r]);
  const cracks=fissures(trunk,rand);
  const pads=[],limbs=[];
  function leaves(x,y,r,rear,s=1){
    pads.push({x,y,w:r*region.width,h:r*region.depth,rear,s,
      draw:sprays[(rear?0:6)+Math.floor(rand()*6)],phase:rand()*PI*2});
  }
  for(const rear of [true,false]){
    for(const [joint,ex,ey,tx,ty,r] of rear?form.back:form.front){
      const [x,y,d]=trunk[joint],[px,py]=trunk[joint-1];
      const [u,v]=point(ex,ey),[a,b]=point(tx,ty);
      const side=Math.sign(a-x),base=d*(rear?.7:.81);
      const elbow=[u+(a-u)*.52,v+(b-v)*.26+rand()*4,base*.36];
      const main=[[px*.53+x*.47,py*.53+y*.47,.3],[x+side*base*.39,y,base],
        [x+(u-x)*.58,y+(v-y)*.2,base*.79],[u,v,base*.61],elbow,[a,b,.48]];
      const tip=[u-side*(1+rand()*6),v+11+rand()*10,.33];
      const twig=[a+side*(6+rand()*5),b-rand()*10,.18];
      const fork=[[u,v,base*.56],[u+side*2,v+8,base*.31],tip];
      limbs.push({rear,main,fork,spur:[elbow,[a-side*3,b-6,1],twig]});
      leaves(a,b,r,rear,side);
      leaves(tip[0],tip[1],r*.62,rear,-side);
      if(rand()>.35)leaves(twig[0],twig[1],r*.5,rear,side);
    }
  }
  const [x,y]=trunk.at(-1);
  leaves(x,y,24,false);
  pads.sort((a,b)=>b.y-a.y);
  function branches(g,rear){
    for(const limb of limbs)if(limb.rear===rear){
      for(const path of [limb.main,limb.fork,limb.spur])wood(g,path,rear,bark);
      // Shorter fire-scorched twigs break up the bare inside of each elbow.
      const [,j,[x,y,r],[u,v]]=limb.main;
      const s=Math.sign(u-j[0]),a=x+s*4,b=y+8;
      ink(g,[[x,y],[a,b],[a-s*2,b+3],[a+s*1.6,b+8]],bark[0],1.35);
      ink(g,[[a,b],[a+s*5,b+2],[a+s*6,b+5]],bark[0],.91);
      for(const d of [-1,1]){
        blade(g,a+s*6,b+5,d*4,4,rear?2:4,leaf);
        blade(g,a,b+7,d*3,4,rear?3:5,leaf);
      }
      if(!rear){
        ink(g,[[j[0],j[1]+r*.3],[x,y+r*.26],[u,v]],'#842f2d',r*.19);
        ink(g,[[x,y+r*.26],[u,v]],'#e3592c',r*.095);
      }
    }
  }
  const back=smallSprite(180,8,176,g=>branches(g,true),{density:2});
  const body=smallSprite(180,20,176,g=>{
    wood(g,trunk,false,bark);
    branches(g,false);
    g.lineJoin='round';
    for(const {points,width,fork,core} of cracks){
      ink(g,points,'#180f1d',width*3.2);
      ink(g,fork,'#170e1b',width*1.95);
      ink(g,points,'#bc3a22',width*1.6);
      ink(g,core,'#f96732',width*.74);
      ink(g,fork,'#ac422d',width*.65);
      for(let i=0;i<8;i++){
        const q=points[i%4],s=i<4?1:-1;
        const x=q[0]+s*(2+rand()*2)*width,y=q[1];
        dab(g,x,y,rand()*1.4+.6,rand()+1,i%3===0?bark[1]:bark[4]);
      }
    }
  },{density:2});
  const rootBed=(dx,dy)=>smallSprite(110,28,30,g=>{
    roots(g,trunk,randomFrom(3421+variant*3229),dx,dy,leaf);
  },{density:2});
  return {region,body,back,pads,trunk,cracks,rootBed,flatRoots:rootBed(0,1)};
}

const ashBed=smallSprite(134,21,47,g=>{
  wash(g,0,3,57,16,'#0c0917f2');
  ellipse(g,'#13091b7d',1,0,36,8);
  wash(g,14,19,50,24,'#180f1f9c');
},{density:1});
const ember=smallSprite(42,22,22,g=>wash(g,0,0,21,21,'#ff481681'),{density:2});
const hillsideRoots=new WeakMap();
function model(p){
  const region=p.x<2900?west:p.x>5000?east:court;
  // Mix a prime-period offset into the scattered grove. The large trees
  // framing the gate and galleries retain their authored silhouettes.
  const i=(p.variant+(p.size>180?0:Math.floor(p.x)%79))%region.forms.length;
  return region.trees[i]??=build(region,i);
}
const scale=p=>p.size/176;

// A gust travels east through the grove even when the trunk is mirrored.
// Short tips flutter faster than the sway shared with their parent bough.
function gust(t){
  return .73+.23*sin(t*1.31)+.14*sin(t*.73);
}
function sway(t,x,y){
  return sin(t*1.62+y*.028+x*.017)*y*.014;
}
function tiltAt(t,x,y,phase){
  return sin(t*1.96+y*.036+x*.021)*.052+sin(t*3.1+phase)*.027;
}
function foliage(g,pads,rear,time,wind){
  for(const {x,y,w,h,draw,s,phase,rear:far} of pads){
    if(far!==rear)continue;
    const tilt=wind*tiltAt(time,x,y,phase);
    g.save();g.translate(x+wind*sway(time,x,y),y+tilt*6);
    g.rotate(tilt);g.scale(s*w/29,h/29);draw(g,0,0);g.restore();
  }
}

// Sample the tip only at release. The leaf then drifts independently until
// it reaches the same local ground plane as the tree's roots.
function shed(g,tree,t,seed,wind,dx,dy){
  const alpha=g.globalAlpha,leaf=tree.region.leaf;
  for(let i=0;i<3*graphics.particles/100;i++){
    const rate=.174+.042*sin(i*3.5+seed);
    const cycle=t*rate+seed+i*.427,n=Math.floor(cycle),f=cycle-n;
    const j=(n*5+i*7+Math.floor(seed*11))%tree.pads.length;
    const {x,y,phase}=tree.pads[(j+tree.pads.length)%tree.pads.length];
    const release=t-f/rate,push=wind*gust(release);
    const u=x+push*sway(release,x,y),v=y+push*tiltAt(release,x,y,phase)*6;
    const wave=sin(f*PI),spin=f*13+phase;
    const px=u+push*34*f+wave*14*sin(spin);
    const floor=(3+7*cos(phase))*dy-px*dx;
    const py=v+(floor-v)*f+wave*3.8*cos(spin*2);
    g.save();
    g.globalAlpha=alpha*Math.min(1,5*wave);
    g.translate(px,py);g.rotate(spin*.68);
    g.scale(1,.22+.78*Math.abs(cos(phase+f*16)));
    polygon(g,leaf[5],[[-3,0],[-3,2],[-1,1],[.5,3.2],[1,.9],[3,1],[2,-1],[0,-1.7]]);
    dab(g,-1,-1,2,1.5,leaf[7]);
    dab(g,0,-2.5,.8,1.5,leaf[3]);
    g.restore();
  }
}

function sparks(g,tree,t,seed,wind){
  const alpha=g.globalAlpha;
  for(let i=0;i<7*graphics.particles/100;i++){
    const rate=.49+.07*sin(i*1.59);
    const f=(t*rate+seed+i*.657)%1;
    const a=f*PI;
    const [x,y]=tree.cracks[i%tree.cracks.length].points[3];
    const px=x+sin(3*a+i)*5+wind*gust(t-f/rate)*f*19,py=y+f*45+7*sin(a);
    g.globalAlpha=alpha*sin(a);
    if(graphics.light&&i%2===0)ember(g,px,py);
    dab(g,px,py,1.45,2.3,f<.5?'#ffda89':'#ff6c32');
  }
  g.globalAlpha=alpha;
}

export function drawEmberTree(g,p,t,reduced){
  const tree=model(p),k=scale(p),time=reduced?0:t;
  const clock=time-p.x*.006+(p.planY??p.y)*.002;
  const breeze=reduced||!graphics.foliage?0:(p.flip?-1:1)*tree.region.gust;
  const wind=breeze*gust(clock);
  const dx=(p.plane?.dx??0)*(p.flip?-1:1),dy=p.plane?.dy??1;
  g.save();g.scale(k,-k);
  if(graphics.shadows){
    g.save();g.transform(1,-dx,0,dy,0,0);ashBed(g,0,0);g.restore();
  }
  tree.back(g,0,0);
  foliage(g,tree.pads,true,clock,wind);
  tree.body(g,0,0);
  let bed=tree.flatRoots;
  if(p.plane){
    bed=hillsideRoots.get(p);
    if(!bed){
      bed=tree.rootBed(dx,dy);
      hillsideRoots.set(p,bed);
    }
  }
  bed(g,0,0);
  if(graphics.light&&graphics.treeAura){
    const alpha=g.globalAlpha;
    for(const {points,width,core} of tree.cracks){
      const [x,y]=points[3];
      const heat=.5+.5*sin(time*2+p.variant-y*.053);
      g.globalAlpha=alpha*(.12+.62*heat*heat);
      ember(g,x,y);
      ink(g,core,'#ffdc85',width*.84);
    }
    g.globalAlpha=alpha;
  }
  foliage(g,tree.pads,false,clock,wind);
  if(!reduced&&graphics.particles){
    if(breeze)shed(g,tree,clock,p.variant+p.x*.073,breeze,dx,dy);
    if(graphics.treeAura)sparks(g,tree,time,p.variant+p.x*.193,breeze);
  }
  g.restore();
}

// Projected head-to-foot overlap in the same joint and crown coordinates.
export function emberCover(p,heroX,footY){
  if(footY>=p.y)return 0;
  const {pads,trunk}=model(p),k=scale(p);
  const x=(heroX-p.x)*(p.flip?-1:1)/k,y=(p.y-footY)/k;
  if(y>190||Math.abs(x)>119)return 0;
  const head=y+45/k;
  let cover=0;
  for(const {x:u,y:v,w,h} of pads){
    const dy=Math.max(0,v-head,y-v);
    const d=Math.hypot((x-u)/(w+8/k),dy/(.67*h+5/k));
    cover=Math.max(cover,clamp((1.14-d)*3,0,1));
  }
  for(let i=1;i<trunk.length;i++){
    const [u,v,r]=trunk[i-1],[a,b]=trunk[i];
    if(y>b||head<v)continue;
    const start=u+(a-u)*clamp((y-v)/(b-v),0,1);
    const end=u+(a-u)*clamp((head-v)/(b-v),0,1);
    const dx=Math.max(0,Math.min(start,end)-x,x-Math.max(start,end));
    cover=Math.max(cover,clamp((r+13/k-dx)/9,0,1));
  }
  return cover;
}
