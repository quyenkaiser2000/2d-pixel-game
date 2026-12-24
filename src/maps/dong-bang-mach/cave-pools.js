import {ellipse,pixel,randomFrom} from '../../engine/pixels.js';
import {arc,outline,path,TAU,wash} from '../tong-mon/inlay-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {fieldNode} from '../tong-mon/terrain-field.js';
import {bankField,batGateX,beds,canWalk,campFire,gardenBridges,gardenStreamAt,iceCrystal,iceGates,
  iceStageAt,mineRail,obstacles,projectY,road,rooms,shrineSite,temple,unprojectY} from './layout.js';

// Water collects in pockets alongside the causeway. Never wet the floating
// span, the railway, a planter, a shrine floor or the frozen combat lake.
function dry(x,y,r){
  const near=(p,w,h)=>Math.abs(x-p.x)<w+r&&Math.abs(y-p.y)<h+r*.63;
  const {lake,vault}=rooms;
  return bankField(x,y)<r+25||!canWalk(x,y)||gardenStreamAt(x,y,72+r)||
    ((x-lake.x)/(lake.rx+r+28))**2+((y-lake.y)/(lake.ry+r*.6+23))**2<1||
    near(vault,397,152)||near(iceCrystal,242,169)||near(campFire,139,76)||
    near(iceGates.mine,277,89)||near(iceGates.bats,94,55)||near(shrineSite,185,110)||
    (Math.abs(y-iceGates.bats.y)<iceGates.bats.dy+28+r*.63&&Math.abs(x-batGateX(y))<38+1.4*r)||
    near(temple,264,95)||near({x:temple.x,y:temple.y+174},131,88)||
    gardenBridges.some(p=>near(p,p.w/2+24,p.h/2+16))||beds.some(p=>near(p,p.w/2+8,p.h/2+8))||
    mineRail.some(([u,v])=>Math.abs(x-u)<66+r&&Math.abs(y-v)<52+r*.6);
}

export function poolSites(groves,eaves){
  const sites=[];
  function add(x,py,r,source,mirror){
    const y=unprojectY(x,py),seed=fieldNode(Math.round(x),Math.round(y),517)*4294967296;
    const rng=randomFrom(seed);
    if(dry(x,y,r)||sites.some(p=>((x-p.x)/(r+p.rx+104))**2+((py-p.py)/(r+p.rx+39))**2<1))return;
    if(!source&&obstacles.some(p=>Math.abs(p.x-x)<p.rx+r+5&&Math.abs(p.y-y)<p.ry+r*.55+4))return;
    const rx=r,ry=r*(.33+rng()*.16);
    sites.push({x,y,py,rx,ry,seed,source,mirror,stage:iceStageAt(x,y)});
  }
  for(const ledge of eaves){
    const py=projectY(temple.x,temple.y);
    add(temple.x+ledge.dx,py+45,31,{...ledge,top:py+ledge.dy,y:temple.y,w:728,h:455,clearance:72});
  }
  for(const {x,y,w,h,ledge} of groves){
    if(!ledge)continue;
    const py=projectY(x,y),s=ledge.scale;
    add(x+ledge.dx,py+24*s+6,22+10*s,{...ledge,top:py+ledge.dy,y,w,h});
  }
  // A real mirrored crystal sprite can only appear in front of its base.
  for(const {x,y,mirror} of groves){
    if(!mirror||fieldNode(x,y,38)>.56)continue;
    const dx=(fieldNode(x,y,350)-.5)*24;
    add(x+dx,projectY(x,y)+mirror.scale*33+11,24+11*mirror.scale,null,
      {...mirror,x,py:projectY(x,y)});
  }
  // A few ceiling drips along otherwise dry passages. Scatter on alternating
  // banks using the local road normal, not an axis-aligned grid.
  const rng=randomFrom(7719);
  for(let i=3;i<road.length-1;i+=3+Math.floor(5*rng())){
    const [x,y]=road[i],[a,b]=road[i-1],[u,v]=road[i+1];
    const d=(rng()<.5?-1:1)*(132+rng()*78)/Math.hypot(u-a,v-b);
    const dx=x-d*(v-b),dy=y+d*(u-a)*.77;
    if(road.some(([x,y])=>Math.hypot(dx-x,(dy-y)/.77)<118))continue;
    add(dx,projectY(dx,dy),19+rng()*18);
  }
  // Keep the centre readable during the boss fight. Only the outer shelf
  // between the ice rim and the cliff can collect meltwater here.
  const {lake}=rooms;
  for(let i=0;i<19;i++){
    const a=(i+.5)*TAU/19;
    add(lake.x+(lake.rx+78)*Math.cos(a),projectY(lake.x,lake.y)+(lake.ry+55)*Math.sin(a),21);
  }
  return sites;
}

const frost=['#122f4e','#286788','#76c6dc','#e2ffff'];
const garden=['#10353f','#186069','#74dbbe','#e9ffdc'];
const ore=['#1c2048','#3e5386','#a3acff','#f7eeff'];
const roost=['#141f43','#254674','#76a9ea','#e3faff'];

export function poolArt({rx,ry,seed,stage}){
  const rng=randomFrom(seed),shift=rng()*TAU,tilt=(rng()-.5)*.26;
  const colors=stage===2?garden:stage===3?ore:stage===4?roost:frost;
  const [deep,mid,light,gleam]=colors;
  const rim=Array.from({length:46},(_,i)=>{
    const a=TAU*i/46;
    const f=.84+.115*Math.cos(3*a+shift)+.083*Math.sin(5*a-shift)+.061*Math.cos(9*a+shift)+rng()*.082;
    return [rx*f*Math.cos(a),ry*f*(Math.sin(a)+tilt*Math.cos(a))];
  });
  function paint(g){
    g.lineJoin='round';
    wash(g,0,0,rx*1.36,ry*1.43,'#021739b4');
    outline(g,rim,'#13253b4f',5.2);
    outline(g,rim,deep+'cb',2.4);
    const water=g.createLinearGradient(0,-ry,0,ry);
    water.addColorStop(0,deep+'eb');water.addColorStop(.42,mid+'ce');
    water.addColorStop(.81,light+'9e');water.addColorStop(1,mid+'c4');
    g.save();path(g,rim);g.clip();g.fillStyle=water;g.fill();
    wash(g,-rx*.38,-ry*.12,rx*.69,ry,deep+'bf');
    for(let j=0;j<24;j++){
      const x=(rng()*2-1)*rx,y=(rng()*2-1)*ry;
      pixel(g,x,y,1+rng()**2*12,1,j%3?gleam+'36':deep+'65');
      if(j%4===0)ellipse(g,mid+'6b',x,y,2.7,1.1);
    }
    g.restore();
    for(let i=0;i<rim.length-1;i++){
      const [x,y]=rim[i],front=y>0;
      const edge=[rim[i],rim[i+1]];
      outline(g,edge.map(([x,y])=>[x,y+1]),front?light+'aa':deep+'bf',1.4,false);
      if(rng()<.54)outline(g,edge,front?gleam+'a1':light+'8a',.86,false);
      if(rng()<.22){
        const dx=x*1.12,dy=y*1.18,r=.7+rng()*2.6;
        ellipse(g,deep+'83',dx,dy,r,r*.43);
        pixel(g,dx-r*.6,dy-1,r,1,gleam+'9e');
      }
    }
  }
  const h=Math.ceil(ry*1.6+3);
  return {rim,light,gleam,base:smallSprite(Math.ceil(rx*2.9),h,h,paint,{density:2,smooth:false})};
}

// Offset narrow slices of the actual mineral along the reflected wavefront.
export function reflect(g,p,t){
  const {mirror:m,py,x,rx,ry}=p;
  g.save();
  g.globalAlpha*=.5;
  const depth=ry*1.28;
  const n=t===0?1:7;
  for(let i=0;i<n;i++){
    const y=-depth+i*depth*2/n;
    g.save();
    g.beginPath();g.rect(-rx*1.2,y,rx*2.4,depth*2/n+.18);g.clip();
    g.translate(m.x-x+Math.sin(y*.51+t*2.4)*1.26,m.py-py);
    g.scale(m.scale,-m.scale*.88);m.paint(g,0,0);
    g.restore();
  }
  g.restore();
}

export function ripple(g,x,y,age,r,color){
  if(age<0||age>=.91)return;
  g.save();g.translate(x,y);
  const u=age/.91;
  g.globalAlpha*=(1-u)**1.45;
  const a=1+r*(1-(1-u)**1.72),b=a*.49;
  arc(g,0,.9,a,b,0,TAU,'#112c57b0',1.4);
  arc(g,0,0,a,b,0,TAU,color+'a8',1);
  arc(g,0,0,a,b,.23,1.78,color,1.25);
  arc(g,0,0,a,b,3.52,4.57,'#f7ffff',1.35);
  g.restore();
}
