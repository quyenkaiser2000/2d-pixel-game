import {ellipse} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {arc,diamond,wash,TAU} from '../tong-mon/inlay-art.js';
import {etch,jewel,mirrored,stoneCourse} from '../tong-mon/seal-stone-art.js';
import {bronze,carve,gold,ink,line,pearl,schist,shape,tint} from '../dong-bang-mach/halls-stone.js';
import {altar} from './layout.js';
import {windAt} from './wind.js';
import {forgeSword} from './swordsmith.js';

const {sin,cos}=Math;
const jade='#8ffae4',basalt=['#22344b','#405471','#171d32','#455869','#8598a5'];
const baseHeight=29,band=58;
// Five matched pairs. World-facing bevels and lettering stay the same
// when the two weapons lean in opposite directions.
const blades=[
  {h:224,w:23,r:66,tilt:.048},
  {h:195,w:20,r:58,tilt:-.023},
  {h:181,w:18,r:56,tilt:-.064},
  {h:206,w:21,r:61,tilt:-.218},
  {h:174,w:20,r:58,tilt:.048}
];
const angle=p=>blades[p.variant].tilt*(p.flip?-1:1);

function socket(g){
  stoneCourse(g,0,35,24,15.4,0,5,basalt);
  stoneCourse(g,0,33,23,14,5,9,schist);
  stoneCourse(g,0,29,20,12,9,21,basalt);
  mirrored(g,()=>{
    etch(g,[[2,-4],[10,-2],[15,-4],[13,-7],[8,-7],[10,-5]]);
    line(g,[[18,-3],[26,-7]],gold,1.6);
  });
  jewel(g,0,-4,3.2,5,jade);
  stoneCourse(g,0,31,22,14,21,23,bronze);
  stoneCourse(g,0,33,23,14,23,27,schist);
  stoneCourse(g,0,25,18,9,27,baseHeight,basalt);
  ellipse(g,'#0e1724',0,-baseHeight,21,5);
  arc(g,0,-baseHeight,21,5,Math.PI,TAU,gold,1.6);
}
function clamp(g,w){
  const b=w*.85;
  for(const [y,c] of [[0,ink],[-2,bronze[0]],[-4,bronze[2]]]){
    const p=[[-b,y-4],[0,y],[b,y-4],[b,y+4],[0,y+9],[-b,y+4]];
    shape(g,p,c,1);line(g,p.slice(0,3),gold,1.25);
  }
  for(const s of [-1,1])diamond(g,s*(b-4),-2,1.6,2,pearl);
}

// The shackle and the ring bolt are expressed in the same coordinates as
// the socket. The slack is bounded by the height above the floor.
export function tetherPoint(p,q){
  const a=angle(p),dx=altar.x-p.x,dy=altar.y-(p.planY??p.y);
  const f=1-434/Math.hypot(dx,dy*altar.rx/altar.ry);
  const x=sin(a)*band,y=-baseHeight-cos(a)*band;
  return [x*(1-q)+dx*f*q,y*(1-q)+dy*f*q+52*q*(1-q)];
}
function chain(g,p){
  const [x,y]=tetherPoint(p,0),[u,v]=tetherPoint(p,1);
  ellipse(g,'#0d1725',u,v,10,5.8);ellipse(g,bronze[0],u,v-2,9,4.6);
  arc(g,u,v-2,8,4,2.5,5.6,gold,1.6);
  for(const [i,j] of [[x,y],[u,v-2]]){
    arc(g,i,j,6,7,0,TAU,ink,5);
    arc(g,i,j,6,7,0,TAU,'#967252',2.6);
    arc(g,i,j,6,7,3.1,5.45,pearl,1.4);
  }
  const n=Math.ceil(Math.hypot(u-x,v-y)/7.7);
  for(let i=0;i<n;i++){
    const q=(i+.5)/n;
    g.save();g.translate(...tetherPoint(p,q));
    g.rotate(Math.atan2(v-y+52*(1-2*q),u-x));
    const r=i%2?1.1:3.2;
    arc(g,0,0,5.1,r,0,TAU,ink,4);
    arc(g,0,0,5.1,r,0,TAU,i%2?'#9a805b':'#bfa276',1.7);
    arc(g,0,0,5.1,r,3.1,4.84,pearl,1);
    g.restore();
  }
  jewel(g,u,v,3.5,4,jade);
}
function locked(g,p){
  const v=p.variant,{h,w,r}=blades[v];
  socket(g);
  g.save();g.translate(0,-baseHeight);g.rotate(angle(p));
  forgeSword(g,h,w,r,v);
  g.translate(0,-band);clamp(g,w);g.restore();
  arc(g,0,-baseHeight,21,5,0,Math.PI,ink,3);
  arc(g,0,-baseHeight+1,22,5,0,Math.PI,gold,1.2);
  chain(g,p);
}

// Silk is pinned to the outer stud and hangs in gravity, even if the
// weapon is canted. Delay increases towards the wind-torn end.
function pennant(g,x,y,dir,p,t,reduced){
  const fixed=reduced||!graphics.foliage;
  const l=[],r=[],red=p.variant!==0;
  for(let j=0;j<=16;j++){
    const s=j/16,wind=fixed?0:windAt(p.x,p.planY??p.y,t-s*.63);
    const u=x+s*(dir*(13+11*sin(s*4))+wind*22),v=y+s*(87-5*wind*wind);
    const w=3.5+1.4*cos(s*8)-s**5*2;
    l.push([u-w,v]);r.push([u+w,v-5*s**4]);
  }
  const dye=red?'#aa3333':'#297570';
  shape(g,l.concat(r.reverse()),tint(g,0,y,0,y+88,dye,'#391f32',dye,'#342435',dye),1);
  line(g,l,red?'#f28b51':jade,1);
  arc(g,x,y,3,4,0,TAU,ink,3);arc(g,x,y,3,4,0,TAU,gold,1.4);
}

const cache=[];
export function drawGreat(g,p,t,reduced,charge){
  const v=p.variant,{h,r}=blades[v],a=angle(p);
  const id=v*2+Number(p.flip);
  // Offset the cached rectangle towards the chain, avoiding empty space
  // on the outside of the blade. No mirroring of the engraved characters.
  const offset=(p.flip?-1:1)*28;
  const sprite=cache[id]??=carve(292,h+118,80,c=>{
    c.translate(-offset,0);locked(c,p);
  });
  sprite(g,offset,0);
  const x=h*sin(a),y=-baseHeight-h*cos(a);
  if(v!==2){
    const dir=p.flip?1:-1,b=dir*41*r/60;
    pennant(g,x+b*cos(a)-5*sin(a),y+b*sin(a)+5*cos(a),dir,p,t,reduced);
  }
  const beat=reduced?1:.86+.14*sin(t*2+p.x);
  if(graphics.light)wash(g,x,y,32*beat,41*beat,'#4df2df63');
  if(charge>.005){
    g.save();g.globalAlpha*=charge;
    g.save();g.translate(0,-baseHeight);g.rotate(a);
    if(graphics.light)wash(g,0,-h*.64,40,h*.84,'#ff612b9c');
    line(g,[[0,-band-10],[0,-h+71]],'#ff994c',1.6);
    jewel(g,0,-h+1,10,15,'#ff812e');diamond(g,0,-h,2,7,'#ffefba');
    g.restore();
    if(graphics.light){
      const q=reduced?.5:(t*.64+.19*v)%1;
      g.globalAlpha*=sin(q*Math.PI);
      const [u,z]=tetherPoint(p,q);
      wash(g,u,z,24,19,'#fb974ba1');diamond(g,u,z,2.3,3.5,pearl);
    }
    g.restore();
  }
}

export function greatCovers(p,x,y){
  const {w,h,r}=blades[p.variant],dx=x-p.x,d=p.y-y;
  if(d<=0||d>baseHeight+h+84)return false;
  if(d<baseHeight+3&&Math.abs(dx)<42)return true;
  const a=angle(p),c=cos(a),s=sin(a);
  // Intersect the projected body of a character with each section.
  for(let j=0;j<=48;j+=12){
    const v=d+j-baseHeight,u=dx*c-v*s,b=v*c+dx*s;
    if(b<0||b>h+84)continue;
    if(Math.abs(u)<10+(Math.abs(b-h)<27?r:b>h?12:w))return true;
  }
  return false;
}

// At the barrow each buried tang faces outward along the local shoulder.
const offerings=Array.from({length:8},(_,i)=>carve(140,150,14,g=>{
  const k=[.29,.34,.31,.43,.48,.37,.30,.28][i];
  ellipse(g,'#151122cd',0,0,10,3.3);
  g.save();g.rotate((i-3.5)*.124+.07*sin(i*5));g.scale(k,k);
  forgeSword(g,187,19,55,(i+2)%6,.52);g.restore();
  arc(g,0,0,10,3.2,0,Math.PI,'#93858a',1.3);
}));
export function drawOffering(g,p){
  offerings[p.variant](g,0,0);
}

const pure=carve(124,258,8,g=>{
  g.scale(.83,.83);forgeSword(g,206,21,62,5);
});
export function drawSpringSword(g,t,reduced){
  const pulse=reduced?1:.86+.14*sin(t*2);
  pure(g,0,0);
  if(graphics.light){
    wash(g,0,-170,42*pulse,53*pulse,'#6fffff76');
    wash(g,0,-9,48,18,'#44ece98a');
  }
  arc(g,0,0,18,5,0,Math.PI,'#253d46',3);
  arc(g,0,0,18,5,0,Math.PI,'#b3d3c8',1);
}
