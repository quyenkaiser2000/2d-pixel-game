import {reveal} from './visibility.js';
import {ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {wood,dab} from '../tong-mon/grove-tree-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {outline,wash,diamond} from '../tong-mon/inlay-art.js';
import {species,spray,hangWillow} from './canopy.js';
import {windAt} from './wind.js';

const {sin,cos,PI}=Math;
const line=(g,p,c,w)=>outline(g,p,c,w,false);
const models=new WeakMap();

// The high branches sweep with the prevailing wind, the lower ones
// counterbalance the lean. All branch joints reference a knot on the leader.
// Profile space is right/up, with origin at the collar of the tree.
const profiles=[
  // Old trees guarding the entrance and the memorial.
  {stem:[[0,0,16],[-6,19,13],[-4,38,11],[14,56,9],[21,68,8],[16,83,7],
      [-2,96,6],[-4,110,5],[9,126,4],[30,135,3],[34,148,2],[26,164,.4]],
   arms:[[2,-32,56,-54,78,25],[3,46,52,74,73,24],[4,30,83,63,101,27],
      [5,-23,79,-50,97,23],[6,-35,103,-65,121,23],[7,18,109,39,129,22],
      [8,-9,143,-34,147,25],[9,53,134,68,152,22]]},
  // The Bi Lâm pines and smaller trees out on the escarpment.
  {stem:[[0,0,16],[9,17,13],[7,34,11],[-8,50,9],[-12,64,8],[5,77,7],
      [27,82,6],[42,97,5],[36,114,4],[42,129,3],[67,137,2],[74,147,.4]],
   arms:[[2,40,34,68,49,24],[3,-34,57,-56,76,24],[4,13,55,41,63,22],
      [5,-20,88,-47,95,28],[6,60,82,81,93,26],[7,10,103,-17,118,27],
      [8,61,105,84,120,25],[9,33,135,7,142,26]]},
  // Fork overhanging the pool.
  {stem:[[0,0,17],[-8,21,13],[-14,41,11],[-3,58,10],[15,69,9],[25,84,7],
      [24,103,6],[10,121,5],[17,135,4],[37,147,3],[54,153,2],[67,149,.3]],
   arms:[[2,-43,65,-56,93,21],[3,44,58,74,76,22],[4,58,83,80,105,25],
      [5,-18,96,-34,115,29],[6,44,119,65,127,26],[7,-16,132,-45,137,25],
      [8,8,151,-13,157,29],[9,46,169,27,172,25]]},
  // An old lightning split, with a living shoot beyond the broken leader.
  {stem:[[0,0,16],[7,18,13],[4,36,11],[-14,56,10],[-13,74,9],[9,89,7],
      [22,106,6],[19,121,5],[2,134,4],[6,147,2],[23,161,.3]],
   arms:[[2,42,47,64,74,23],[3,-42,56,-68,73,21],[4,-32,90,-39,107,24],
      [5,43,90,72,106,24],[6,2,119,-23,135,23],[7,50,134,59,156,22],
      [8,-20,149,-41,152,17]]}
];
const unit=p=>p.w/(p.elder?136:180);
export const treeFrame=p=>[unit(p)*156,unit(p)*215];

function build(p){
  const seed=Math.imul(p.x,3797)^Math.imul(p.planY??p.y,7919);
  const rand=randomFrom(seed),name=p.variety,{leaf,bark}=species[name];
  const pine=name==='pine',dry=name==='scar',plum=name==='plum';
  const form=profiles[pine?1:name==='willow'?(p.variant%2?2:0):
    dry?(p.elder?3:p.variant%2):name==='cinder'?3:p.variant%2?3:0];
  const spread=.91+rand()*.14;
  const height=(p.elder?1:.9)+rand()*.06;
  const xy=(x,y)=>[p.lean*(x*spread*(p.windPruned&&x<0?.46:1)+rand()*9-4.5),y*height+rand()*7-3.5];
  const stem=form.stem.map(([x,y,r])=>y?[...xy(x,y),r]:[0,0,r]);
  const pads=[],limbs=[];
  function tuft(x,y,r,rear){
    const size=r*(dry?.62:plum?.75:p.windPruned&&x<0?.59:1);
    const scale=size/29;
    const tail=name==='willow'&&r>=19;
    pads.push({x,y,r:size,scale,rear,tail,phase:rand()*PI*2,
      lift:scale*(pine?16:dry?13:26),draw:spray(name,Math.floor(rand()*3),rear)});
  }
  for(const [i,arm] of form.arms.entries()){
    const [joint,ux,uy,vx,vy,r]=arm;
    const [x,y,d]=stem[joint],[px,py]=stem[joint-1];
    const [u,v]=xy(ux,uy),[a,b]=xy(vx,vy),s=Math.sign(a-x);
    const rear=i%3===0||i===5;
    const width=d*(rear?.65:.78);
    const knuckle=[u+(a-u)*.68,v+(b-v)*.21-2,width*.39];
    const path=[[px*.48+x*.52,py*.48+y*.52,.4],[x+width*.25*s,y,width],
      [x+(u-x)*.46,y+(v-y)*.27+(pine?-6:2),width*.86],[u,v,width*.64],knuckle,
      [a-s*3,b-7,width*.24],[a,b,.36]];
    const fork=[[u,v,width*.56],[u-s*4,v+10,width*.32],[u+s*(rand()*16-6),v+16+rand()*8,.33]];
    const spur=[knuckle,[a+s*2,b-10,1.4],[a+s*(7+rand()*9),b+rand()*11-5,.16]];
    limbs.push({path,fork,spur,rear});
    if(!dry||i%3===0)tuft(a,b,r,rear);
    if(!dry||i%2)tuft(...fork.at(-1).slice(0,2),r*.71,rear);
    if(plum||!dry&&rand()<.52)tuft(...spur.at(-1).slice(0,2),r*.6,rear);
  }
  const [x,y]=stem.at(-1);
  tuft(x,y,29,false);
  if(!dry)tuft(x-21*p.lean,y-4,23,true);
  pads.sort((a,b)=>b.y-a.y);
  const drawLimbs=(g,rear)=>{
    for(const {path,fork,spur,rear:far} of limbs){
      if(far!==rear)continue;
      for(const arm of [path,fork,spur])wood(g,arm,rear,bark);
      for(const arm of [path,fork,spur]){
        const [u,v]=arm.at(-2),[a,b]=arm.at(-1),s=Math.sign(a-u);
        const reach=rand()*11+3,tip=a+s*reach,h=b+rand()*14;
        const bend=tip+s*(rand()*7-5);
        line(g,[[u,v],[a,b],[tip,h],[bend,h+4]],bark[0],1.1);
        const twig=tip+s*(4+rand()*6);
        line(g,[[tip,h],[twig,h+1],[twig+s*2,h+rand()*8]],bark[2],.85);
        if(!pine&&rand()<.67){
          for(let j=0;j<3;j++){
            const l=2.5+rand()*4,m=rand()*7-3.5;
            polygon(g,leaf[3+j],[[bend,h+3],[bend+m,h+3+l],[bend-1.3,h+5]]);
          }
        }
      }
    }
  };
  const rear=smallSprite(280,12,212,g=>drawLimbs(g,true),{density:1.5});
  const bole=smallSprite(280,16,212,g=>{
    wood(g,stem,false,bark);
    // A second ribbon of heartwood turns around the leader, disappearing
    // into the fork. Fine seams follow the grain rather than crossing it.
    const twist=stem.slice(0,7).map(([u,v,r],i)=>[u+r*.61*sin(i*1.59),v,r*(i===6?.03:.42)]);
    wood(g,twist,false,bark);
    drawLimbs(g,false);
    for(let j=1;j<5;j++){
      const [u,v,r]=stem[j];
      const a=u+r*(rand()*.6-.32),b=v+3;
      ellipse(g,bark[1],a,b,2.5,4.1);
      ellipse(g,bark[0],a,b,1.6,3);
      line(g,[[a-2,b+1],[a-.7,b+4],[a-3,b+10]],bark[4],1);
      if(dry||name==='cinder'){
        const [px,py]=stem[j-1];
        line(g,[[a,b],[u-2,v-2],[(u+px)/2+2,(v+py)/2],[px,py]],leaf[3],1.1);
        dab(g,a-1,b,1.3,2.5,leaf[6]);
      }
      const [tx,ty]=stem[j+1];
      for(let i=0;i<9;i++){
        const f=rand()*.7,dx=r*(rand()*1.34-.67);
        const x=u+(tx-u)*f+dx,y=v+(ty-v)*f;
        line(g,[[x,y],[x-.66+(tx-u)*.1,y+(ty-v)*.1],[x+(tx-u)*.18,y+(ty-v)*.18]],
          bark[i%2?1:4],.75);
      }
    }
    // Lichen in the crooks only, leaving the sunlit ridges exposed.
    for(const {path} of limbs)for(let i=0;i<18;i++){
      const [u,v,r]=path[2+i%2];
      const a=u+rand()*14-8,b=v+r-rand()*4;
      dab(g,a,b,2+rand()*2,1.6,bark[1]);dab(g,a,b+1,1.6,1,dry?bark[4]:leaf[3+i%3]);
    }
  },{density:1.5});
  const {dx,dy}=p.plane??{dx:0,dy:1};
  const bed=smallSprite(104,32,44,g=>{
    const rand=randomFrom(seed+72);
    for(let i=0;i<12;i++){
      const u=rand()*66-33,v=rand()*10-5-u*dx,r=rand()*6+2;
      polygon(g,'#111826',[[u-r,v],[u-r*.3,v+r*.7],[u+r,v+2],[u+r*.6,v-r*.47],[u-2,v-3]]);
      polygon(g,'#415057',[[u-r,v],[u-r*.3,v+r*.7],[u+r,v+2],[u-2,v]]);
      dab(g,u-r*.52,v+r*.55,r*.54,1,'#8b9791');
    }
    for(const [u,z,r] of [[-30,4,6],[32,4,6],[25,-6,7],[-26,-8,8],[11,-12,6],[-6,-9,5]]){
      const x=u*(.82+rand()*.28),v=z*dy-x*dx;
      wood(g,[[stem[1][0]*.97,19+rand()*8,.38],[stem[1][0]*.48+u*.18,8,r],
        [u*.41,3+v*.2,r*.64],[x*.62,1+v*.66,r*.47],[x*.9,v+2,r*.22],[x,v,.26]],false,bark);
    }
    for(let i=0;i<56;i++){
      const x=rand()*70-35,y=rand()*14-9-x*dx;
      if(Math.abs(x)<15&&y>-6)continue;
      dab(g,x,y,2+rand()*2,1.5,'#111a26');
      dab(g,x,y+.84,1+rand()*2,1.22,leaf[2+i%5]);
    }
  },{density:2});
  const shadow=smallSprite(300,72,25,g=>{
    wash(g,2,0,43,15,'#070b17f5');
    ellipse(g,'#050c1e93',0,0,22,5);
    for(const {x,y,r} of pads){
      wash(g,x*.82+y*.19,-y*.21,r*1.57,r*.61,'#070d203e');
    }
  },{density:1});
  const token=p.elder?limbs[1].path[4]:null;
  return {pads,stem,limbs,rear,bole,bed,shadow,token,leaf};
}
function model(p){
  if(!models.has(p))models.set(p,build(p));
  return models.get(p);
}

export function shadeTree(g,p){
  const k=unit(p);
  g.save();
  g.translate(p.x,p.y);g.scale(k,-k);
  g.transform(1,-p.plane.dx,0,p.plane.dy,0,0);
  model(p).shadow(g,0,0);
  g.restore();
}

// Check a projected body segment against each real bough and canopy.
// A figure beneath open sky between two branches shouldn't fade the tree.
export function treeCovers(p,actorX,foot){
  const k=unit(p),x=(actorX-p.x)/k,y=(p.y-foot)/k;
  if(y<0||y>215||Math.abs(x)>155)return false;
  const {pads,stem,limbs}=model(p),head=y+49/k;
  for(const a of pads){
    const floor=a.y-(a.tail?86*a.scale:a.lift);
    if(Math.abs(x-a.x)<a.r*1.32+10/k&&head>=floor&&y<=a.y+a.lift)return true;
  }
  const crosses=path=>{
    for(let i=1;i<path.length;i++){
      const [u,v,r]=path[i-1],[a,b]=path[i],pad=r+10/k;
      if(Math.max(u,a)+pad<x||Math.min(u,a)-pad>x||Math.max(v,b)+r<y||Math.min(v,b)-r>head)continue;
      return true;
    }
    return false;
  };
  return crosses(stem)||limbs.some(l=>crosses(l.path)||crosses(l.fork));
}

// A tiny sword pendant is fastened to the branch itself. The silk at the
// pommel follows the weight of the jade a fraction of a beat later.
function charm(g,[x,y],t,breeze,color){
  g.save();g.translate(x,y);g.rotate(breeze*.12);
  line(g,[[-2,2],[0,-8],[2,2]],'#291727',2.5);
  line(g,[[-2,2],[0,-8],[2,2]],'#e2af64',1);
  line(g,[[0,-8],[0,-16]],'#993538',3);
  for(let i=0;i<3;i++)dab(g,-1,-8-i*2,2,1,'#ffbd63');
  polygon(g,'#101829',[[-3,-15],[-2,-29],[0,-34],[2,-29],[3,-15]]);
  polygon(g,color,[[-1.6,-16],[0,-31],[1.6,-16]]);
  polygon(g,'#ffe2a2',[[-6,-17],[-5,-14],[0,-13],[5,-14],[6,-17],[0,-15]]);
  if(graphics.light&&graphics.treeAura)wash(g,0,-20,12,18,color+'5f');
  diamond(g,0,-14,1.4,2,'#fff4c9');
  const k=breeze*(4+.83*sin(t*2.7));
  polygon(g,'#b32b32',[[2,-8],[5+k,-15],[7+k*1.6,-25],[3+k,-21],[2,-13]]);
  line(g,[[2,-8],[5+k,-15],[6+k*1.6,-23]],'#fd7950',.88);
  g.restore();
}

function sway(a,t,push){
  return push*(.7+a.y*.012)+.48*sin(2.72*t+a.phase);
}

function leaves(g,pads,rear,t,push,moving){
  for(const a of pads){
    if(a.rear!==rear)continue;
    const wind=moving?sway(a,t,push):0;
    g.save();g.translate(a.x+wind,a.y+wind*.17);
    g.rotate(wind*.022);g.scale(a.scale,a.scale);
    if(a.tail)hangWillow(g,a,t,wind*.46);
    a.draw(g,0,0);g.restore();
  }
}

// Only a few light-catching tips at a time. They share the same branch
// displacement as the leaf clusters and never travel through the trunk.
function glints(g,{pads,leaf},t,push,moving){
  for(let i=0;i<pads.length;i+=4){
    const a=pads[i],f=Math.max(0,sin(t*1.37+a.phase*3.61))**4;
    if(f<.05)continue;
    const wind=moving?sway(a,t,push):0;
    const x=a.x+wind+cos(a.phase)*a.r*.84,y=a.y+wind*.17+a.lift*.19;
    g.save();g.globalAlpha*=f;
    wash(g,x,y,14,11,leaf[6]+'9e');
    diamond(g,x,y,1,3.5,leaf[8]);diamond(g,x,y,2.6,.67,'#fffde2');
    g.restore();
  }
}

function shed(g,p,{pads,leaf},t){
  const seed=p.x*.127+p.planY*.071;
  for(let i=0;i<(p.elder?5:2)*graphics.particles/100;i++){
    const rate=.149+.023*i;
    const beat=t*rate+seed+i*.618,cycle=Math.floor(beat),age=beat-cycle;
    const source=pads[(cycle*5+i*7)%pads.length];
    // Freeze the release point and velocity instead of dragging a falling
    // leaf around with its branch. Touch down on the same tilted shelf.
    const born=t-age/rate,wind=windAt(p.x,p.planY,born);
    const dx=sway(source,born,wind),spin=source.phase+age*13;
    const wave=sin(PI*age);
    const x=source.x+dx+age*(24+wind*19)+wave*sin(spin)*11;
    const floor=-p.plane.dx*x+p.plane.dy*6*cos(source.phase);
    const y=(source.y+dx*.17)*(1-age)+floor*age+wave*3*sin(spin*1.65);
    g.save();
    g.translate(x,y);g.rotate(spin*.68);
    g.globalAlpha*=Math.min(1,wave*4);
    if(graphics.treeAura&&graphics.light&&i===0)wash(g,0,0,7,7,leaf[7]+'6b');
    g.scale(1,.19+.81*Math.abs(cos(spin)));
    polygon(g,leaf[6],[[-3,0],[-1,1.8],[1,1.3],[3,0],[-1,-1.7]]);
    dab(g,-1,0,2,1,leaf[8]);g.restore();
  }
}

function paint(g,p,t,moving){
  const tree=model(p);
  const push=moving?windAt(p.x,p.planY,t):0;
  tree.rear(g,0,0);leaves(g,tree.pads,true,t,push,moving);
  tree.bole(g,0,0);
  if(tree.token)charm(g,tree.token,t,push,tree.leaf[7]);
  leaves(g,tree.pads,false,t,push,moving);
  if(p.elder&&graphics.treeAura&&graphics.light)glints(g,tree,t,push,moving);
  if(moving&&graphics.particles)shed(g,p,tree,t);
  tree.bed(g,0,0);
}

// Composite only when occluding an actor. Fade just the silhouette and
// a soft margin, keeping the other boughs and the root bed in the scene.
export function drawTree(g,p,t,reduced,cover){
  const k=unit(p),moving=!reduced&&graphics.foliage;
  g.save();g.translate(p.x,p.y);g.scale(k,-k);
  if(cover&&p.spots){
    reveal(g,p,cover,k,-k,320,32,218,c=>paint(c,p,moving?t:0,moving));
  }else paint(g,p,moving?t:0,moving);
  g.restore();
}
