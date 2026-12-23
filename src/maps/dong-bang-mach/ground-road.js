import {ellipse,polygon,randomFrom,pixel} from '../../engine/pixels.js';
import {outline,diamond,arc,TAU,beveled,wash} from '../tong-mon/inlay-art.js';
import {field} from '../tong-mon/terrain-field.js';
import {project,unprojectY,shrineSite,rooms,gardenStream,gardenBridges,streamWidth,bankField} from './layout.js';
import {paving,interpolate} from './ice-paving.js';
import {railBed,runningRails} from './mine-rails.js';
import {post} from './ground-bridge.js';

const ink='#10243b',gold='#c1a87c',ice='#96e3f5';
const line=(g,p,c,w=1)=>outline(g,p,c,w,false);
const shift=(p,h)=>p.map(([x,y])=>[x,y+h]);
const point=([x,y])=>project(x,y);
const slate=['#5b728a','#768c9d','#8397a5','#637e97','#728ba4'];

function survey(points,radius){
  return points.map(([x,y],i)=>{
    const a=points[i-1]??points[i],b=points[i+1]??points[i];
    const p=b[0]-a[0],q=b[1]-a[1],hyp=Math.hypot(p,q)||1;
    return d=>project(x-d*radius*q/hyp,y+d*radius*p/hyp);
  });
}
const fordBridge=gardenBridges.find(b=>b.y===rooms.garden.y);
const stream=survey(gardenStream,streamWidth);

// Adjacent rooms share cool limestone. Wet jade, mine slate and the indigo
// roost come through in the cut faces, with matching aggregate at the verge.
const surfaces=[
  {stone:slate,kerb:['#485e77','#405a75'],fleck:'#d8f4fb',metal:'#b3c5c8'},
  {stone:['#526e80','#718c97','#7b979b','#557886','#688997'],kerb:['#3d5e6d','#435d65'],fleck:'#9ad9b1',metal:'#bdae80'},
  {stone:['#4e5f79','#697e97','#7c8c9c','#5c6e89','#677b8e'],kerb:['#3a5168','#384d63'],fleck:'#88e8f5',metal:'#99b8c6'},
  {stone:['#444d70','#5b6888','#737e9f','#536384','#656c8f'],kerb:['#343e62','#3a4569'],fleck:'#cba3f9',metal:'#a096b8'},
  {stone:['#526e86','#6c879b','#7b94a7','#608099','#708fa3'],kerb:['#375775','#3d5876'],fleck:'#f6dbac',metal:gold}
];

function material(y,j){
  // Blend old and new stones over several courses at each pass.
  const v=y+87*(field(j*.26,7,911)-.5);
  return surfaces[v>8360?0:v>7310?1:v>5784?2:v>4664?3:4];
}

function flag(g,at,a,b,color,rng){
  const p=(t,s)=>at(t,a+(b-a)*s);
  const chip=.03+rng()**3*.19;
  const v=[p(.035,.05),p(.09,.015),p(.96-chip,.015),p(.97,chip*.44),p(.965,.95),p(.89,.98),p(.04,.98)];
  polygon(g,'#263853',shift(v,1.7));
  polygon(g,color,v);
  polygon(g,'#edf8ff1b',[v[1],v[2],v[3],p(.89,.6),p(.78,.25),p(.46,.19)]);
  polygon(g,'#14253922',[v[0],p(.17,.25),p(.12,.63),p(.31,.97),v[6]]);
  const [x,y]=p(.5,.5);
  for(let j=0;j<v.length;j++){
    const u=v[j],w=v[(j+1)%v.length];
    const lit=u[1]+w[1]-2*y+.4*(u[0]+w[0]-2*x)<0;
    line(g,[u,w],lit?'#e3faff8f':'#223654aa',1.4);
  }
  if(rng()<.29){
    const k=.21+rng()*.31;
    const crack=[p(.03,k),p(.15,k+.07),p(.28,k+.02),p(.34+rng()*.45,k+.2)];
    line(g,shift(crack,1),'#eaf6ff91');line(g,crack,'#334158');
    line(g,[crack[2],p(.47,k-.05),p(.52,k-.04)],'#263b537f');
  }
  for(let j=0;j<17;j++){
    const [u,v]=p(.2+rng()*.6,.2+rng()*.6);
    pixel(g,u,v,1+rng()*5,1,j%3?'#12355436':'#dff5ff64');
  }
}

// Treat the near edge as a vertical riser. Its height is the difference
// between the world and projected advances, so the top still meets the
// next paving course exactly, even when the path curves across the slope.
function course(g,at,rise,rng,surface,j){
  const stepped=rise>1.2;
  const top=stepped?(t,s)=>{
    const [x,y]=at(t,s);
    return [x,y-rise*(1-t)];
  }:at;
  if(stepped){
    const left=at(0,-.77),right=at(0,.77);
    const strip=[left,right,top(0,.77),top(0,-.77)];
    polygon(g,'#344760',strip);
    line(g,strip.slice(0,2),'#111e35',2);
    line(g,strip.slice(2),'#a1becd',2);
  }
  // Alternate long and short headers so a joint never runs the length
  // of a straightaway. Short offcuts are more frequent in the valley.
  const offset=(rng()-.5)*.14;
  const joints=j%2?[-.77,-.24+offset,.27+offset,.77]:
    (surface===surfaces[1]||rng()<.38)?[-.77,-.49+offset,offset,.49+offset,.77]:
    [-.77,offset,.77];
  for(let i=1;i<joints.length;i++){
    const a=joints[i-1],b=joints[i];
    flag(g,top,a,b,surface.stone[Math.floor(rng()*surface.stone.length)],rng);
    if(stepped){
      line(g,[top(.05,a+.02),top(.05,b-.02)],'#e8fdff',1.6);
      line(g,[at(0,a),top(0,a)],ink,1.3);
    }
  }
}

// Powder settles across several adjoining blocks rather than tracing the
// edge of each tile. Draw the lit drift over a shallow blue occlusion line.
function dustEdge(g,at,s,rng){
  const [x,y]=at(.5,s);
  const wind=field((x+y*.42)/91,y/73,941);
  const exposed=y>rooms.entrance.y-740||y<rooms.camp.y+195;
  if(wind<(exposed?.43:.64))return;
  const amount=(wind-.38)*(exposed?.31:.21);
  // Individual windrows taper at both ends. No flat cut across a kerb joint.
  const piles=rng()>.55?2:1;
  for(let j=0;j<piles;j++){
    const t=.28+j*.45+(rng()-.5)*.19, len=.43+rng()*.31;
    const lip=[],back=[];
    for(let k=-5;k<=5;k++){
      const u=t+len*k/5,wide=amount*Math.sqrt(1-k*k/25);
      lip.push(at(u,s*(1-wide*(.53+.23*rng()))));
      back.unshift(at(u,s*(1+wide*(.8+.18*rng()))));
    }
    const cap=[...lip,...back];
    polygon(g,'#132a464c',shift(cap,2));
    polygon(g,exposed?'#9dbaca94':'#96b3cb61',cap);
    line(g,lip.slice(2,8),'#defcff78',1.3);
    for(let k=0;k<10;k++){
      const [x,y]=at(t+len*(rng()-.5)*2,s*(1+amount*(2*rng()-1)));
      pixel(g,x,y,1+rng()*4,1+rng(),k%3?'#e7f7ff99':'#49628075');
    }
  }
}

// The exposed side receives deeper drifts. Each bank is built from several
// connected clumps; independent seeds prevent a missed tile changing the next.
function snowbank(g,at,side,j){
  const rand=randomFrom(93+j*557+side*31);
  const [x,y]=at(.5,side);
  const rich=y>7100&&y<8210;
  const wet=field((x-y*.35)/142,y/112,682);
  if(wet<.34||Math.abs(x-2670)<156&&y>8830||Math.abs(y-7814)<100&&Math.abs(x-1260)<195)return;
  if(Math.abs(x-shrineSite.x)<86&&Math.abs(y-project(shrineSite.x,shrineSite.y)[1]-155)<38)return;
  const width=(rich?.1:.12+wet*.14)*(.63+rand()*.59);
  for(let i=0;i<3;i++){
    const t=rand()*.86+.07,r=.26+rand()*.45;
    const thickness=width*(.41+.68*rand());
    const cap=[],toe=[];
    for(let k=-7;k<=7;k++){
      const f=k/7,d=(1-f*f)*thickness;
      cap.push(at(t+r*f,side*(1.02-d*(.2+rand()*.57))));
      toe.unshift(at(t+r*f,side*(1.02+d*(.64+rand()*.55))));
    }
    const p=cap.concat(toe);
    polygon(g,'#0a294638',shift(p,3));
    polygon(g,rich?'#69899199':'#7a98b592',p);
    polygon(g,rich?'#97bbc79e':'#b8d5e3be',shift(p,-2));
    line(g,shift(cap.slice(2,12),-2.6),'#f2ffffac',1.5);
    for(let k=0;k<13;k++){
      const [u,v]=at(t+(rand()-.5)*r*2,side*(1.02+thickness*(rand()*2.4-.96)));
      pixel(g,u,v,1+rand()*5,1+rand(),k%4?'#e8fdffb0':'#20395373');
    }
  }
  if(rand()>(rich?.28:.13))return;
  const [u,v]=at(.17+rand()*.63,side*(1.19+rand()*.26));
  const groundY=unprojectY(u,v);
  if(bankField(u,groundY)<27)return;
  if(Math.abs(u-shrineSite.x)<73&&Math.abs(groundY-shrineSite.y-110)<90)return;
  ellipse(g,'#06193443',u+3,v+1,15,3);
  for(let k=0;k<11;k++){
    const f=(k-5)/5;
    const a=u+f*7,b=v+rand()*4;
    const size=5+rand()*12;
    const tip=[a+size*f,b-size*(1-f*f*.67)],joint=[a+f*4,b-size*.52];
    polygon(g,rich?'#204b46':'#213d52',[[a-2,b],joint,tip,[a+2,b]]);
    line(g,[[a,b-1],joint,tip],rich?'#60998d':'#91b3c3',1);
    if(k%3===1){
      const [m,n]=tip;
      diamond(g,m,n,2.3,3.4,rich?'#ba9ad7':'#7690b5');
      diamond(g,m+.5,n-1,1.4,2.2,rich?'#ffe1ee':'#e2ffff');
    }
  }
  ellipse(g,'#aac4d5aa',u,v+2,7,2);
}

function snowPetal(g,x,y,r,j){
  g.save();g.translate(x,y);g.scale(1,.64);
  const bat=j===rooms.bats.x,camp=j===rooms.camp.x;
  const inlay=bat?'#654e86':camp?'#37637a':'#267793';
  const gem=bat?'#daa3ff':camp?'#f5c47c':ice;
  ellipse(g,'#09122270',4,12,r+5,r+3);
  ellipse(g,ink,0,9,r+2,r+2);
  ellipse(g,'#3e5876',0,6,r+1,r+1);
  arc(g,0,6,r,r,0,Math.PI,'#7595a9',1.7);
  ellipse(g,ink,0,2,r+2,r+2);
  ellipse(g,bat?'#2c2850':'#213957',0,0,r,r);
  for(let k=0;k<24;k++){
    const a=k*TAU/24;
    arc(g,0,0,r-8,r-8,a+.008,a+TAU/24-.008,slate[(j+k)%5],14);
    arc(g,0,0,r-1,r-1,a+.008,a+TAU/24-.008,'#dfedf2',1);
    g.save();g.rotate(a+TAU/48);
    if(k%4===0){
      diamond(g,r-8,0,5.6,9,ink);diamond(g,r-8,0,3.8,6,gold);
      diamond(g,r-8,0,2.3,4,gem);
    }else line(g,[[r-13,0],[r-6,0]],'#1724398e');
    g.restore();
  }
  for(const w of [r-16,r-21,r*.32])arc(g,0,0,w,w,0,TAU,gold,2);
  for(let i=0;i<6;i++){
    g.rotate(TAU/6);
    const q=r-26;
    const fan=[[q*.4,9],[q*.72,20],[q*.78,35],[q*.6,30]];
    polygon(g,'#6488ad66',fan);line(g,fan,'#8da3a6',1.3);
    line(g,[[q*.36,18],[q*.51,31],[q*.53,42]],'#c8b78b',1.4);
    const petal=[[q,0],[q*.54,12],[q*.29,0],[q*.54,-12]];
    polygon(g,inlay,petal);outline(g,petal,gold,1.4);
    polygon(g,'#7aafca',[[q*.94,0],[q*.54,9],[q*.42,0]]);
    line(g,[[q*.62,17],[q*.75,7],[q*.83,12],[q*.98,11]],gold);
  }
  diamond(g,0,0,r*.18,r*.18,gold);diamond(g,0,0,r*.14,r*.14,ink);
  diamond(g,0,0,r*.11,r*.11,gem);
  wash(g,0,0,r*.66,r*.66,gem+'47');
  g.restore();
}

// The last row of the shrine walk is scribed to the inner garden kerb.
// Determine both corners from the projected seam, including its local skew.
function shrineJoin(x){
  for(let j=1;j<paving.length;j++){
    const a=paving[j-1],b=paving[j];
    if(Math.abs(a.planY-fordBridge.y)>72||Math.abs(a.x-x)>98)continue;
    const at=interpolate(a,b);
    const [u,v]=at(0,-.76),[w,z]=at(1,-.76);
    if(u<=x&&x<w)return v+(z-v)*(x-u)/(w-u);
  }
}

function shrinePath(g,visible){
  const [x,y]=project(shrineSite.x,shrineSite.y);
  if(!visible(x,y+100,114))return;
  const l=shrineJoin(x-53),r=shrineJoin(x+53);
  if(l==null||r==null)return;
  const rand=randomFrom(8261);
  const point=(t,s)=>[x+(45+8*t)*s,y+50+(l+(r-l)*(s+1)*.5-y-50)*t];
  const path=[point(0,-1),point(0,1),point(1,1),point(1,-1)];
  polygon(g,'#0b27394a',shift(path,4));
  polygon(g,ink,path);
  for(let i=0;i<6;i++){
    const at=(t,s)=>point((i+t)/6,s);
    const seam=i%2===0?-.18:.18;
    for(const [a,b] of [[-.79,seam],[seam,.79]]){
      flag(g,at,a,b,surfaces[1].stone[Math.floor(rand()*5)],rand);
    }
    for(const s of [-1,1]){
      flag(g,at,s*.79,s,surfaces[1].kerb[i%2],rand);
      line(g,[at(0,.79*s),at(1,.79*s)],gold,1);
    }
  }
  line(g,path.slice(2),ink,2.2);
  line(g,shift(path.slice(2),-1.5),'#c8d9cc');
}

// The bed and shoulders are a continuous mesh. Cast a short shadow on the
// ground below the visible face only, avoiding an outline on the uphill edge.
function bed(g,a,b,at){
  const row=[a.left,b.left,b.right,a.right];
  polygon(g,'#0d233738',[at(0,-1.12),at(1,-1.12),at(1,1.12),at(0,1.12)]);
  polygon(g,'#08182e43',shift(row,10));
  polygon(g,'#131c3597',shift(row,6));
  for(const s of [-1,1]){
    const edge=[at(0,s),at(1,s)];
    if((edge[1][0]-edge[0][0])*s<=0)continue;
    polygon(g,'#344b60',[...edge,...shift(edge,5).reverse()]);
    line(g,shift(edge,4.5),ink,1.7);
    line(g,shift(edge,2),'#8fadc260');
  }
  polygon(g,ink,row);outline(g,row,ink,1.8);
}

// Continue the deck inlay onto the sills of the approaches, tapering into
// the last uncut paver. Both banks use the dimensions of the actual deck.
function sill(g,at,a,b){
  const width=p=>Math.min(1,p.flare*1.71)*.3+p.fordEdge*28/fordBridge.h;
  const u=width(a),v=width(b);
  if(u+v<.002)return;
  const runner=[at(0,-u),at(1,-v),at(1,v),at(0,u)];
  polygon(g,b.flare>0?'#224468':'#243b5a',runner);
  line(g,[runner[0],runner[3]],ink);
  for(const s of [-1,1]){
    line(g,[at(0,u*s),at(1,v*s)],ink,3.6);
    line(g,[at(0,u*s),at(1,v*s)],gold,1.5);
    if(a.flare>.57){
      line(g,[at(0,.27*s),at(1,.27*s)],'#78aac1');
      const lip=[at(0,.3*s),at(0,.8*s),at(.17,.8*s),at(.17,.3*s)];
      polygon(g,ink,lip);
      line(g,lip.slice(2),gold,1.4);
    }
  }
}

function shoulder(g,at,s,j,surface,rng,flare){
  const [x,y]=at(.5,s);
  const wet=field((x+s*57)/133,y/85,826);
  if(wet>.44){
    const r=(wet-.44)*.61;
    const smear=f=>[at(0,s*.76),at(.02,s*(.75-r*f)),at(.49,s*(.74-r*f*1.22)),at(.97,s*(.75-r*f*.43)),at(1,s*.76)];
    polygon(g,'#142f4557',smear(.66));
    polygon(g,'#243e594f',smear(1.29));
  }
  flag(g,at,s*.77,s,surface.kerb[rng()<.5?0:1],rng);
  const seam=[at(0,.77*s),at(1,.77*s)];
  line(g,seam,ink,3);
  if(wet<.63||flare>.4)line(g,seam,surface.metal,1);
  if(flare>.57){
    line(g,[at(0,.8*s),at(1,.8*s)],gold,1.9);
    line(g,[at(0,.887*s),at(1,.887*s)],ink,9);
    line(g,[at(0,.887*s),at(1,.887*s)],'#697e94',6);
    line(g,[at(0,.887*s),at(1,.887*s)],'#e1bd7c',1.6);
  }
  if(j%9===0&&wet<.66&&flare<.4){
    const cut=[[.13,.88],[.5,.79],[.87,.88],[.5,.97]].map(([t,f])=>at(t,f*s));
    polygon(g,ink,cut);outline(g,cut,surface.metal,1.3);
    line(g,[at(.36,s*.88),at(.64,s*.88)],surface.fleck,2);
  }
  if(y>7000||y<4280){
    snowbank(g,at,s,j);
    return;
  }
  dustEdge(g,at,s,rng);
  if(wet<.52)return;
  // Broken scree sits beside the retaining blocks, collecting in hollows.
  for(let i=0;i<7;i++){
    const [u,v]=at(rng(),s*(1.04+.21*rng()));
    const w=1+rng()**2*6;
    const stone=[[u-w,v],[u-w*.52,v-w*.45],[u+w*.76,v-w*.36],[u+w,v+.3*w],[u,v+w*.42]];
    polygon(g,'#101e389e',shift(stone,1.5));
    polygon(g,surface.kerb[i%2],stone);
    line(g,stone.slice(0,3),i===1?surface.fleck:'#93acc2a6',1);
  }
}

export function drawWay(g,visible){
  const rows=[];
  for(let j=1;j<paving.length;j++){
    const a=paving[j-1],b=paving[j];
    if(!visible(a.x,a.y,242))continue;
    const at=interpolate(a,b);
    bed(g,a,b,at);
    rows.push({j,a,b,at});
  }
  for(const {j,a,b,at} of rows){
    const rng=randomFrom(j*4347),surface=material(a.planY,j);
    const rise=a.y-b.y>Math.abs(b.x-a.x)*.76?a.y-b.y+b.planY-a.planY:0;
    course(g,at,rise,rng,surface,j);
    sill(g,at,a,b);
    for(const s of [-1,1])shoulder(g,at,s,j,surface,rng,a.flare);
  }
  shrinePath(g,visible);
  for(const [a,b,r] of [[rooms.bats.x,rooms.bats.y,112],[rooms.camp.x,rooms.camp.y,133]]){
    const [x,y]=project(a,b);
    if(visible(x,y,r+10))snowPetal(g,x,y,r,a);
  }
}

function streamRock(g,x,y,w,light){
  const grain=field(x/14,y/9,449),lean=field(x/17,y/14,441)-.5;
  const h=w*(.49+grain*.47),rise=lean*w*.26;
  const a=[x-w,y],b=[x-w*.71,y-h*.74],c=[x+w*(.24+lean),y-h];
  const d=[x+w*.85,y-h*.55],e=[x+w,y+h*.19],f=[x+w*.32,y+h*.61];
  const heel=[x-w*.56,y+h*.48],ridge=[x-w*.18,y+rise];
  const dark=[a,b,c,d,e,f,heel];
  ellipse(g,'#091e3399',x+w*.21,y+.28*h,w*1.12,h*.91);
  polygon(g,'#162c41',shift(dark,1.7));
  polygon(g,'#28445b',dark);
  polygon(g,light?'#436663':'#3c5870',[a,b,ridge,f,heel]);
  polygon(g,'#101d395f',[ridge,d,e,f]);
  polygon(g,light?'#6b9187':'#718aa4',[a,b,c,d,ridge]);
  line(g,[a,b,c],light?'#bbd2b1':'#c3e8fc',1);
  if(w>7){
    line(g,[ridge,f],'#112f418e');
    line(g,[heel,f],'#83e7e573',1);
    if(grain>.46)line(g,[b,c,[x+w*.61,d[1]]],'#d5f3ffbd',1.7);
  }
}

function spring(g,channel){
  const [sx,sy]=channel[0],[tx,ty]=channel[1];
  const rng=randomFrom(6525);
  g.save();g.translate(sx,sy);
  // Width is perpendicular to the bed. Pillars remain world-vertical.
  const tilt=(sx-tx)/(ty-sy);
  const at=(u,v)=>[u-v*tilt,v+u*tilt];
  for(let i=0;i<23;i++){
    const u=(rng()-.5)*156,v=-18+.003*u*u+rng()*12;
    streamRock(g,...at(u,v),6+14*rng(),i%3);
  }
  const cap=beveled(0,5,77,21,11).map(([u,v])=>at(u,v));
  polygon(g,ink,shift(cap,18));polygon(g,'#29435b',shift(cap,15));
  polygon(g,'#657e95',cap);outline(g,cap,ink,2);
  line(g,cap.slice(2,7),gold,1.5);
  for(let off=-60;off<=60;off+=20)line(g,[at(off,-15),at(off,25)],ink);
  polygon(g,'#08172b',[at(-43,28),at(43,28),at(43,43),at(-43,43)]);
  for(let k=0;k<71;k++){
    const u=-42+rng()*84;
    const [x,y]=at(u,33+rng()*3);
    const h=15+rng()*11;
    line(g,[[x,y],[x-tilt*6,y+8],[x-tilt*8,y+h]],k%3?'#66d4da99':'#ccfff9a6',1.8);
    ellipse(g,'#eaffff70',x-tilt*8,y+h,rng()*4+1,1.8);
  }
  wash(g,...at(0,48),72,34,'#b9ffff63');
  for(const s of [-1,1])post(g,...at(s*60,13),true,.88);
  g.restore();
}

function bank(g,visible){
  if(!visible(...project(rooms.garden.x,rooms.garden.y),954))return;
  const rng=randomFrom(89324);
  const edge=gardenStream.findIndex(([x,y])=>bankField(x,y)<0);
  const channel=gardenStream.slice(0,edge<0?undefined:edge).map(point);
  g.save();g.lineCap='butt';
  for(const [width,c] of [[138,'#1328419d'],[128,'#526f7e'],[122,'#24384b'],[114,'#114259'],[102,'#186179'],[85,'#187687'],[62,'#228596']]){
    line(g,channel,c,width);
  }
  g.restore();
  for(let i=1;i<channel.length;i++){
    const p=stream[i-1],q=stream[i];
    for(let j=0;j<48;j++){
      const s=(j%2?1:-1)*(j<15?.93+rng()*.38:rng()*.9);
      // Draw adjacent tiles from the same sequence, even for culled stones.
      const f=rng(),size=rng(),[x,y]=p(s).map((v,k)=>v+(q(s)[k]-v)*f);
      if(!visible(x,y,18))continue;
      if(Math.abs(s)<.92){
        pixel(g,x,y,2+size*14,1,j%4?'#9af1ee68':'#1c536373');
      }else{
        streamRock(g,x,y,3+size*9,j%3);
      }
    }
  }
  // The first visible water emerges from a stone spring at the upper lip.
  if(visible(...channel[0],140))spring(g,channel);
  for(const b of gardenBridges){
    const [x,y]=project(b.x,b.y);
    if(!visible(x,y,b.w+25))continue;
    const rng=randomFrom(b.x);
    const l=x-b.w/2,r=x+b.w/2,t=y-b.h/2,h=y+b.h/2;
    // The narrow secondary crossing opens onto two pads of dressed stone.
    // The main causeway already fans out into the road on both banks.
    if(b!==fordBridge)for(const s of [-1,1]){
      const u=x+s*(b.w/2+18);
      const sill=beveled(u,y,43,b.h/2+3,16);
      polygon(g,ink,shift(sill,5));
      polygon(g,slate[0],sill);outline(g,sill,ink,2);
      outline(g,beveled(u,y,39,b.h/2-1,13),gold,1.4);
      for(let j=-1;j<=1;j++)line(g,[[u-36,y+j*21],[u+36,y+j*21]],ink);
      for(let j=-1;j<=1;j++){
        const q=beveled(u+s*(55+j*3),y+25*j,14,11,6);
        polygon(g,ink,shift(q,3));polygon(g,slate[2-j],q);
        line(g,q.slice(0,2),'#c7daeb');
      }
    }
    pixel(g,l+4,t+13,b.w,b.h,'#0c203a78');
    pixel(g,l,t,b.w,b.h+8,ink);
    pixel(g,l,t,b.w,b.h+5,'#344967');
    for(let j=0;j<10;j++){
      const u=l+j*b.w/10;
      pixel(g,u,t,b.w/10,b.h,ink);
      pixel(g,u,t+1,b.w/10-1,b.h-2,slate[j%5]);
      pixel(g,u,t+1,1,b.h-2,'#d5e8ef');
      pixel(g,u,y-14,b.w/10-1,28,'#243b5a');
      for(let k=0;k<15;k++){
        pixel(g,u+rng()*b.w/10,t+rng()*b.h,1+rng()*4,1,k%4?'#1c374555':'#e1ffff93');
      }
    }
    for(const s of [-1,1]){
      const a=s>0?h-4:t+4;
      line(g,[[l,y+14*s],[r,y+14*s]],gold,1.5);
      for(const [z,c,w] of [[0,ink,7],[1,slate[2],4],[11,ink,8],[12,gold,4],[14,'#dbe7e9',2]]){
        line(g,[[l,a-z],[r,a-z]],c,w);
      }
      for(let j=0;j<=4;j++)post(g,l+(r-l)*j/4,a,j===0||j===4,.58);
    }
    diamond(g,x,y,25,14,gold);diamond(g,x,y,21,11,ink);diamond(g,x,y,10,6,ice);
  }
}

function lake(g,visible){
  const {x,rx,ry}=rooms.lake;
  const [,y]=project(x,rooms.lake.y);
  if(!visible(x,y,rx+95))return;
  const rng=randomFrom(2815);
  g.save();
  g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);g.clip();
  // Submerged fault lines radiate from the rock sockets, tapering inland.
  for(let j=0;j<69;j++){
    const start=j*TAU/69;
    let a=start,r=1.01;
    const p=()=>[x+r*rx*Math.cos(a),y+r*ry*Math.sin(a)];
    const crack=[p()];
    const count=3+Math.floor(rng()**2*19);
    for(let k=0;k<count;k++){
      a+=(rng()-.48)*.072;r-=rng()*.037+.009;
      const [u,v]=p();crack.push([u,v]);
      if(rng()<.38){
        const side=rng()>.5?1:-1;
        line(g,[[u,v],[u+side*17,v-2],[u+side*38,v+13]],'#bdf6ff60',1);
      }
    }
    line(g,crack,'#0c38569b',4);
    line(g,shift(crack,-1.5),'#bdffff91',1.7);
  }
  for(let j=0;j<1200;j++){
    const a=rng()*TAU,r=Math.sqrt(rng());
    const u=x+r*rx*Math.cos(a),v=y+r*ry*Math.sin(a);
    if(visible(u,v,34))pixel(g,u,v,2+j%21,1,j%3?'#d3f8ff43':'#10395941');
  }
  g.restore();
  for(let j=0;j<200;j++){
    const a=j*TAU/200,b=a+TAU/200;
    const color=slate[j%5];
    const u=x+(rx+13)*Math.cos((a+b)*.5),v=y+(ry+13)*Math.sin((a+b)*.5);
    if(!visible(u,v,52))continue;
    arc(g,x,y+5,rx+13,ry+13,a,b,ink,27);
    arc(g,x,y,rx+13,ry+13,a,b,ink,27);
    arc(g,x,y,rx+13,ry+13,a+.001,b-.001,color,24);
    arc(g,x,y,rx+2,ry+2,a+.001,b-.001,'#aff2ff',2);
    arc(g,x,y,rx+22,ry+22,a+.001,b-.001,gold,1.6);
    if(j%5===0){
      diamond(g,u,v,10,6.7,ink);diamond(g,u,v,8,5,gold);
      diamond(g,u,v,6,3.5,'#174561');diamond(g,u,v,4,2.3,ice);
    }
  }
}

export function details(g,visible){
  railBed(g,visible);
  drawWay(g,visible);
  runningRails(g,visible);
  bank(g,visible);
  lake(g,visible);
}
