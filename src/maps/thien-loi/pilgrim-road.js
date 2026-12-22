import {ellipse,polygon,pixel,randomFrom} from '../../engine/pixels.js';
import {outline,arc,diamond,wash,TAU} from '../tong-mon/inlay-art.js';
import {field} from '../tong-mon/terrain-field.js';
import {across,forks,pitch} from './road-plan.js';

const ink='#182039',brass='#bf9a6b',jade='#94d8e4';
const slate=['#606c87','#75849a','#69788e','#78839c','#67718c','#6d7795'];
const trim=['#444e6a','#384665','#505b78','#525877'];
const line=(g,p,c,w=1)=>outline(g,p,c,w,false);
const below=(p,h)=>p.map(([x,y])=>[x,y+h]);
const lerp=(a,b,t)=>a+(b-a)*t;

// Adjacent stones use the same curved cross section. The narrow visible
// return is always on the camera side regardless of the heading.
function coursePoint(a,b){
  return (t,f)=>[lerp(a.x,b.x,t)+lerp(a.nx,b.nx,t)*f,
    lerp(a.y,b.y,t)+lerp(a.ny,b.ny,t)*f];
}

function slab(g,p,lo,hi,rng,color,wear){
  const at=(x,y)=>p(.028+.943*x,lerp(lo+.012,hi-.012,y));
  const chip=.035+wear*rng()*.12;
  const corners=[at(0,chip),at(chip*.76,0),at(.93,0),at(1,.067),
    at(1,1-chip*.7),at(1-chip,1),at(.06,1),at(0,.94)];
  polygon(g,'#262c43',below(corners,2));
  polygon(g,color,corners);
  const [cx,cy]=at(.5,.5);
  for(let i=0;i<8;i++){
    const u=corners[i],v=corners[(i+1)%8];
    const light=(u[0]+v[0]-2*cx)*.4+u[1]+v[1]-2*cy<0;
    if(light&&i%2){
      polygon(g,'#d3eaff23',[u,v,[lerp(v[0],cx,.23),lerp(v[1],cy,.23)],
        [lerp(u[0],cx,.21),lerp(u[1],cy,.21)]]);
    }
    line(g,[u,v],light?'#c6d9e7be':'#222c48be',light?1:1.4);
  }
  if(rng()<.09+.34*wear){
    const l=.19+rng()*.47;
    const crack=[at(0,l),at(.24,l+.07),at(.29,l+.18),at(.48+rng()*.29,l+.08)];
    line(g,below(crack,1),'#d5e8f676',.9);line(g,crack,'#2d364fcd',1.2);
    if(rng()<.47)line(g,[crack[1],at(.32,l-.06),at(.47,l-.09)],'#303b5694');
  }
  for(let i=0;i<7;i++){
    const [x,y]=at(.15+rng()*.65,.13+rng()*.69);
    pixel(g,x,y,1+rng()*4,1,i%3?'#0d173337':'#e1eef24a');
  }
}

// Bronze lightning key, inset into the central spine with two nested cuts.
export function thunderKey(g,p){
  const points=[[.02,0],[.5,-.31],[.98,0],[.5,.31]].map(([t,f])=>p(t,f));
  polygon(g,ink,points);outline(g,points,brass,1.3);
  polygon(g,jade,[p(.18,.025),p(.54,-.145),p(.49,-.024),p(.83,-.033),
    p(.45,.144),p(.50,.022)]);
}

function blocks(g,{a,b,main,index,seed}){
  const p=coursePoint(a,b),rng=randomFrom(seed);
  const wear=field(a.x/118,a.y/82,638),tone=()=>slate[Math.floor(rng()*slate.length)];
  if(main){
    const f=.285;
    for(const side of [-1,1]){
      slab(g,p,Math.min(side*.76,side*f),Math.max(side*.76,side*f),rng,tone(),wear);
    }
    slab(g,p,-f,f,rng,index%2?'#354567':'#3e4d71',wear*.3);
    if(index%6===2)thunderKey(g,p);
    for(const s of [-1,1])line(g,[p(0,s*f),p(1,s*f)],'#c6ac7e',1.15);
  }else{
    const seam=(index%2?1:-1)*(.1+rng()*.19);
    slab(g,p,-.76,seam,rng,tone(),wear);
    slab(g,p,seam,.76,rng,tone(),wear);
  }
  for(const side of [-1,1]){
    const pos=(u,v)=>p(u,v*side);
    const rim=[pos(.02,.76),pos(.98,.76),pos(.98,.97),pos(.89,1),pos(.11,1),pos(.02,.97)];
    polygon(g,trim[Math.floor(rng()*trim.length)],rim);
    line(g,rim.slice(1,5),'#b3c6df96');
    line(g,[pos(.02,.76),pos(.02,.98)],'#1b223d',1.3);
    const fillet=[pos(0,.76),pos(1,.76)];
    line(g,fillet,'#252138',3.6);
    line(g,fillet,wear>.82?'#8b8277':brass,1.28);
    if(index%5===1){
      const seal=[pos(.19,.875),pos(.5,.766),pos(.81,.875),pos(.5,.984)];
      polygon(g,ink,seal);outline(g,seal,brass,1.25);
      polygon(g,main?jade:'#c9bfaf',[pos(.33,.875),pos(.5,.813),pos(.67,.875),pos(.5,.938)]);
    }
    // Eroded grout and plants only in pockets along the outer return.
    const moss=field(a.x/82+side,a.y/52,547);
    if(moss<.53)continue;
    const t=rng(),size=(moss-.5)*2;
    for(let j=0;j<5+14*size;j++){
      const [x,y]=pos(t+(rng()-.5)*size,.96+rng()*.38*size);
      const w=1+rng()*4;
      pixel(g,x,y+1,w,2,'#0b142a82');
      pixel(g,x,y,w,1,j%4?'#557675':'#93a6a0');
      if(j%4===0){
        const h=1.6+rng()*5*size;
        polygon(g,'#2b5455',[[x,y+1],[x-h,y-h*.7],[x+1,y-1],[x+h*.53,y-h],[x+2,y]]);
        pixel(g,x+1,y-h*.55,1,2,'#91baa0');
      }
    }
  }
}

// The same bronze setting holds a wind vane, split quartz or a lotus.
// Keep the cuts inside the rim even on the smaller lakeside roundel.
function inlay(g,r,index,jewel){
  const reach=r-26,core=r*.244;
  const base=['#284858','#4e416d','#225057'][index];
  const shapes=[
    [[.22,0],[.54,-13],[.51,-5],[1,-1],[.43,12],[.48,4]],
    [[.28,0],[.56,-12],[1,0],[.56,12]],
    [[.24,0],[.49,-11],[.73,-10],[1,0],[.73,10],[.49,11]]
  ];
  for(let i=0;i<8;i++){
    g.rotate(TAU/8);
    const length=index!==2&&i%2?reach*.79:reach;
    const shape=shapes[index].map(([a,b])=>[length*a,b]);
    polygon(g,base,shape);
    polygon(g,jewel+'75',shape.slice(0,shape.length/2+1));
    outline(g,shape,'#d7b782',1.65);
    line(g,[[core,0],[length*.83,0]],jewel,1.45);
    g.save();g.rotate(TAU/16);
    diamond(g,reach*.82,0,5,3,'#c9a77b');
    g.restore();
  }
  wash(g,0,0,r*.63,r*.63,jewel+'88');
  ellipse(g,ink,0,0,core,core);
  arc(g,0,0,core,core,0,TAU,'#dfbe87',2);
  const q=core*.76;
  diamond(g,0,0,q+2,q+2,brass);
  diamond(g,0,0,q,q,base);
  polygon(g,jewel,[[-q,0],[0,-q],[q,0],[0,q*.48]]);
  polygon(g,'#ffffff98',[[-q,0],[0,-q],[0,0]]);
  polygon(g,'#14244574',[[q,0],[0,q],[0,-q*.38]]);
  diamond(g,0,0,q*.26,q*.56,'#f2ffff');
}

function roundel(g,x,y,r,index){
  const rng=randomFrom(x+y);
  const jewel=[jade,'#c3b4ff','#7ce5db'][index];
  g.save();g.translate(x,y);g.scale(1,pitch);
  ellipse(g,'#0f172b84',2,5,r+4,r+4);
  ellipse(g,'#181d38',0,3,r,r);
  ellipse(g,'#273453',0,0,r,r);
  for(let i=0;i<24;i++){
    const a=TAU*i/24,b=a+TAU/24;
    arc(g,0,0,r-10,r-10,a+.009,b-.009,slate[Math.floor(rng()*slate.length)],16);
    arc(g,0,0,r-2,r-2,a+.01,b-.01,i<12?'#2a344f':'#bed3e4',1.6);
    if(i%3===0){
      g.save();g.rotate(a+TAU/48);
      diamond(g,r-10,0,7,10,ink);diamond(g,r-10,0,5,7,brass);diamond(g,r-10,0,3,4,jewel);
      g.restore();
    }
  }
  for(const d of [r-18,r-23]){
    arc(g,0,0,d,d,0,TAU,ink,5);arc(g,0,0,d,d,0,TAU,brass,1.6);
  }
  inlay(g,r,index,jewel);
  g.restore();
}

export function pave(g,left,top,size,courses){
  g.save();g.lineJoin='round';
  // All foundations go down before the cut stone, including at the forks.
  for(const {a,b} of courses){
    const base=[across(a,-1),across(a,1),across(b,1),across(b,-1)];
    polygon(g,'#0c122873',below(base,5));
    polygon(g,'#262b40',below(base,3));
    polygon(g,ink,base);outline(g,base,ink,1.8);
  }
  for(const row of courses)blocks(g,row);
  for(const [i,[x,y,r]] of forks.entries()){
    if(x<left-r-10||x>left+size+r+10||y<top-r-10||y>top+size+r+10)continue;
    roundel(g,x,y,r,i);
  }
  g.restore();
}
