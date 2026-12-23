import {clamp,ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {diamond,outline,wash} from '../tong-mon/inlay-art.js';
import {stoneCourse,jewel} from '../tong-mon/seal-stone-art.js';
import {bridgeInfo,projectY,unprojectY,rooms,bankField} from './layout.js';

const ink='#11263c',metal='#cead79',gem='#91f5ff';
const slate=['#344463','#697e94','#1c3151','#8eabbc','#d2ecf5'];
const gilt=['#936e47','#d1a167','#694744','#e1bd7c','#fff1ba'];
const blue=['#225174','#1b6580','#103354','#3787a0','#8ce0ed'];
const line=(g,p,c,w=1)=>outline(g,p,c,w,false);
const {ax,ay,bx,by,halfWidth}=bridgeInfo;
const length=Math.hypot(bx-ax,by-ay);
const tx=(bx-ax)/length,ty=(by-ay)/length;
export const bays=16;
const run=length/bays,rail=halfWidth-12;

function along(k,s,z=0){
  const x=ax+tx*k*run-ty*s,y=ay+ty*k*run+tx*s;
  return [x,projectY(x,y)-z];
}

// The same octagonal shaft carries a shorter finial in Dược Cốc.
export function post(g,x,y,end,scale=1){
  g.save();g.translate(x,y);g.scale(scale,scale);
  const foot=end?17:12;
  ellipse(g,'#070e2596',1,2,foot+3,foot*.53);
  const course=(r,b,h,p)=>stoneCourse(g,0,r,r*.92,r*.44,b,h,p);
  course(foot,0,5,slate);course(foot-2,5,7,gilt);course(foot-4,7,30,blue);
  for(const side of [-1,1])line(g,[[side*(foot-5)*.63,-5],[side*(foot-5)*.63,-28]],metal,1.1);
  jewel(g,0,-15,end?4:3,6,gem);
  course(foot-3,29,32,gilt);course(foot-1,32,37,slate);course(foot-3,37,39,gilt);
  if(end){
    course(11,39,43,blue);
    for(const s of [-1,1]){
      const blade=[[0,-40],[s*11,-49],[s*14,-57],[s*10,-42],[0,-37]];
      polygon(g,s===1?gilt[0]:gilt[1],blade);outline(g,blade,ink);
      line(g,blade.slice(0,3),gilt[4],1.3);
    }
    jewel(g,0,-54,8,16,'#37d6fb');diamond(g,0,-55,2.5,10,'#ddffff');
    wash(g,0,-55,22,27,'#38e8ff92');
  }else jewel(g,0,-40,6,3,gem);
  g.restore();
}

const below=(p,h)=>p.map(([x,y])=>[x,y+h]);

// Sample each end of the bridge on the same bank used by the walk grid.
// The underside goes from a low stone sill to the full height of the arch
// as the bank falls away. Keep the contour in world space across tile seams.
const contours=[];
function footing(k){
  if(contours[k])return contours[k];
  const points=Array.from({length:41},(_,i)=>{
    const [x,y]=along(k+i/40,halfWidth);
    const land=bankField(x,unprojectY(x,y));
    const f=clamp((15-land)/57,0,1);
    let depth=9+132*f*f*(3-2*f);
    // At the lower abutment a projecting shelf can hide the foot of a pier
    // even when its upper courses stand entirely above open air.
    if(land<0)for(let h=9;h<depth;h+=4){
      if(bankField(x,unprojectY(x,y+h))>2){depth=h;break;}
    }
    return [x,y+depth];
  });
  return contours[k]=points;
}

// Each span bears on two corbelled brackets. The ice pendants hang vertically,
// whereas the lower stringcourse follows the grade of the bridge.
function supports(g,k){
  const near=k<3||k>=bays-3;
  if(near){
    const rim=footing(k);
    const [x,y]=along(k,halfWidth),[u,v]=along(k+1,halfWidth);
    line(g,[[x,y+6],[u,v+6]],'#0b152e6b',11);
    g.save();g.beginPath();g.moveTo(x,y-12);g.lineTo(u,v-12);
    for(let i=rim.length-1;i>=0;i--)g.lineTo(...rim[i]);
    g.closePath();g.clip();
  }
  const curve=Array.from({length:17},(_,j)=>j/16);
  const span=z=>curve.map(t=>along(k+t,halfWidth,z(t)));
  const arch=t=>-41-61*(1-Math.sin(Math.PI*t)**.52);
  const rim=span(arch);
  polygon(g,'#20334e',[...span(()=>0),...rim.slice().reverse()]);
  // Radial voussoirs follow the top of the arch. The near face stays
  // vertical in screen space even where the grade changes.
  for(let j=0;j<8;j++){
    const a=j/8,b=(j+1)/8;
    const pediment=t=>along(k+t,halfWidth,arch(t));
    const joint=t=>along(k+t,halfWidth,-25);
    const stone=[pediment(a),pediment((a+b)*.5),pediment(b),joint(b),joint(a)];
    polygon(g,j%2?'#345076':'#416082',stone);
    line(g,[stone[0],stone[4]],'#162d48',1.5);
  }
  line(g,rim,ink,9);line(g,rim,'#5b7994',5);
  line(g,span(t=>arch(t)+2),metal,1.5);
  for(const t of [.12,.24,.42,.62,.79,.92]){
    const [x,y]=along(k+t,halfWidth,arch(t)-4);
    const dy=11+23*Math.cos(17*t+k*5);
    if(dy<6)continue;
    polygon(g,'#69a8d6cf',[[x-3,y],[x+2,y+3],[x,y+dy]]);
    polygon(g,'#c1f3ff8c',[[x-3,y],[x,y+3],[x,y+dy]]);
    line(g,[[x-2,y+1],[x,y+dy*.86]],'#ecfdff');
  }
  for(const [z,c,w] of [[-20,ink,12],[-19,slate[1],6],[-17,metal,2],[-8,blue[2],11],[-4,blue[1],3]]){
    line(g,span(()=>z),c,w);
  }
  if(near)g.restore();
}

// Bed the terminal posts in the cliff. Broken shale sits outboard of the
// rails, with a windward cap and a smaller, shaded return toward the ravine.
function abutment(g,upper){
  const rand=randomFrom(upper?9021:5719);
  const start=upper?bays:0,dir=upper?-1:1;
  for(const side of [-1,1]){
    const at=(d,s,z=0)=>along(start+dir*d/run,(halfWidth+s)*side,z);
    for(let j=0;j<18;j++){
      const d=rand()*176,offset=3+rand()**2*34;
      const [x,y]=at(d,offset);
      const r=3+rand()**2*9;
      if(bankField(x,unprojectY(x,y))<r)continue;
      const h=r*(.42+.26*rand());
      const cap=[[x-r,y],[x-r*.63,y-h],[x+r*.18,y-h*1.2],
        [x+r,y-h*.25],[x+r*.58,y+h*.32],[x-r*.4,y+h*.29]];
      ellipse(g,'#0a1a3654',x+2,y+3,r*1.3,h);
      polygon(g,'#20354c',below(cap,3));
      polygon(g,j%3?'#56738b':'#7695a7',cap);
      polygon(g,'#304663',[cap[3],cap[4],cap[5],[x,y-h*.3]]);
      line(g,cap.slice(0,3),j%4?'#a3c4cf':'#e5f6fe',1.4);
    }
    for(let i=0;i<4;i++){
      const d=17*i,w=17-2.5*i;
      const cap=[at(d,-3),at(d,w),at(d+17,w-2.5),at(d+17,-3)];
      polygon(g,ink,below(cap,5));polygon(g,slate[0],below(cap,3));
      polygon(g,i%2?slate[1]:slate[3],cap);outline(g,cap,ink,1.2);
      line(g,cap.slice(0,3),slate[4],1);
    }
    const [u,v]=at(0,rail-halfWidth);
    wash(g,u+3,v+3,37,21,'#071832bc');
  }
}

function course(g,k,random){
  const at=(f,s)=>along(k+f*.25,s);
  const points=(a,b)=>[at(0,a),at(0,b),at(1,b),at(1,a)];
  const row=points(-halfWidth,halfWidth);
  polygon(g,ink,row);outline(g,row,ink,2);
  for(const [a,b] of [[-149,-120],[-120,-45],[-45,45],[45,120],[120,149]]){
    const mid=a===-45,rim=Math.abs(a+b)>200;
    const tone=mid?'#224468':rim?'#304864':['#728ca4','#849db1','#7b92ab'][Math.floor(random()*3)];
    const top=[at(.02,a+.75),at(.02,b-.75),at(.94,b-.75),at(.94,a+.75)];
    polygon(g,tone,top);
    polygon(g,mid?'#2d78a950':'#ddfbff1e',[top[3],top[2],at(.71,b-4),at(.49,a+6)]);
    line(g,[top[1],top[2],top[3],top[0]],mid?'#82c2dd90':'#cde5efbb',1.35);
    line(g,[top[0],top[1]],'#233352',1.8);
    if(!mid&&random()<.18){
      const chip=a+(b-a)*(.22+.59*random());
      line(g,[at(.95,chip),at(.74,chip+3),at(.6,chip-2),at(.36,chip+2)],'#3448659a');
    }
    for(let i=0;i<9;i++){
      const f=.14+random()*.64,s=a+7+random()*(b-a-15);
      line(g,[at(f,s),at(f+.06,s+2)],i%3?'#14213f46':'#b8fbff69');
    }
  }
  for(const s of [-1,1]){
    // Frost collects at the base of the rail, away from the walking strip.
    const snow=3+random()**3*14;
    polygon(g,'#cdf4ff66',[at(.03,s*126),at(.2,s*(123-snow)),at(.73,s*(122-snow*.67)),at(.95,s*126)]);
    for(let j=0;j<7;j++){
      const [x,y]=at(random(),s*(124-random()*snow*1.7));
      ellipse(g,'#e6faffab',x,y,1+random()*2,.8);
    }
    for(const [offset,w,col] of [[45,5,ink],[45,1.7,metal],[41,1,'#78aac1'],[120,2,metal],[133,14,ink],[133,10,slate[1]],[132,2,gilt[3]]]){
      line(g,[at(0,s*offset),at(1,s*offset)],col,w);
    }
  }
}

function sigil(g,k){
  const at=(f,s)=>along(k+f,s);
  const shape=(a,b)=>[at(-a,0),at(0,b),at(a,0),at(0,-b)];
  const large=Math.round(k-.5)%3===0;
  const outside=shape(large?.27:.13,large?31:16);
  polygon(g,ink,outside);outline(g,outside,metal,1.5);
  if(!large){
    polygon(g,gem,shape(.073,8));
    for(const d of [-1,1]){
      const linework=[at(d*.36,0),at(d*.16,0),at(d*.04,14*d),at(d*.12,17*d)];
      line(g,linework,metal);
    }
    return;
  }
  polygon(g,'#257191',shape(.18,22));polygon(g,gem,shape(.085,8));
  polygon(g,'#ddffff',[at(-.085,0),at(0,-8),at(.085,0)]);
  for(const s of [-1,1]){
    line(g,[at(-.22,14*s),at(0,39*s),at(.22,14*s)],metal,1.2);
    const vine=[at(-.32,13*s),at(-.28,23*s),at(-.11,36*s),at(-.14,27*s),at(-.21,26*s)];
    line(g,vine,gilt[3]);
    const end=[at(.33,8*s),at(.21,20*s),at(.13,35*s),at(.21,31*s),at(.22,26*s)];
    line(g,end,gilt[3]);
  }
}

// Treads on a straight flight need a constant depth. Fit the skewed bank
// with a separate wedge of paving, ending exactly at the elliptical ice.
function lakeStairs(g){
  const {x,y,rx,ry}=rooms.lake;
  const n=5;
  // Keep the centre runners and kerbs on exactly the same axes as the deck.
  const joints=[-halfWidth,-120,-95,-70,-45,-22,0,22,45,70,95,120,halfWidth];
  const tiles=joints.length-1;
  function finish(s){
    const x0=bx-ty*s,y0=by+tx*s;
    const a=(tx/rx)**2+(ty/ry)**2;
    const b=(x0-x)*tx/(rx*rx)+(y0-y)*ty/(ry*ry);
    const c=((x0-x)/rx)**2+((y0-y)/ry)**2-1;
    return (-b-Math.sqrt(b*b-a*c))/a;
  }
  const landing=Math.min(finish(-halfWidth),finish(halfWidth))*.78;
  const step=(j,t,z=0)=>along(bays+landing*j/(n*run),t*halfWidth,z);
  const fan=(u,t)=>along(bays+(landing+u*(finish(t*halfWidth)-landing))/run,t*halfWidth);
  const random=randomFrom(8274);
  for(const side of [-1,1]){
    const rim=[step(0,side),step(n,side),fan(1,side)];
    const toe=rim.map(([x,y],i)=>[x,y+[9,14,6][i]]);
    polygon(g,'#10213a83',[...rim,...below(toe,4).reverse()]);
    polygon(g,slate[2],[...rim,...toe.slice().reverse()]);
    line(g,toe,ink,1.8);
    line(g,below(rim,4),slate[1],2.4);
  }
  for(let i=0;i<tiles;i++){
    const rows=1+Math.floor((finish((joints[i]+joints[i+1])*.5)-landing)/36);
    const left=joints[i]/halfWidth,right=joints[i+1]/halfWidth;
    for(let j=0;j<rows;j++){
      const at=(u,s)=>fan((u+j)/rows,left+(right-left)*s);
      const flag=[at(0,0),at(0,1),at(1,1),at(1,0)];
      const mid=i>=4&&i<8;
      polygon(g,mid?'#24476c':i===0||i===tiles-1?slate[0]:j%2?'#748da7':'#859db2',flag);
      outline(g,flag,ink,1.5);
      line(g,[at(.96,.94),at(.96,.04),at(.03,.04)],mid?'#5588a5':'#afe0f0',1.1);
      for(let k=0;k<7;k++){
        const [x,y]=at(.13+.74*random(),.13+.74*random());
        ellipse(g,k%2?'#e0faff63':'#16365663',x,y,1+random()*2,.7);
      }
    }
  }
  // A constant-width lip sits flush against the lake coping on the upper side.
  const edge=Array.from({length:25},(_,i)=>fan(1,i/12-1));
  for(const [v,w,c] of [[4,10,ink],[4,7,blue[0]],[2,1.5,gilt[3]],[6,1,slate[4]]]){
    line(g,edge.map(([x,y])=>[x,y+v]),c,w);
  }
  for(let j=n-1;j>=0;j--){
    for(let i=0;i<tiles;i++){
      const s=joints[i]/halfWidth,q=joints[i+1]/halfWidth;
      const p=[step(j,s,4),step(j,q,4),step(j+1,q),step(j+1,s)];
      const center=i>=4&&i<8,edge=i===0||i===tiles-1;
      const tint=center?blue[2]:edge?slate[0]:j%2?'#6f8da6':'#7e99b3';
      const rise=[step(j,s),step(j,q),p[1],p[0]];
      polygon(g,center?'#10213f':'#243d5a',rise);
      line(g,rise.slice(0,2),ink,1.4);
      polygon(g,tint,p);outline(g,p,tint,1);
      polygon(g,'#b8dfef26',[p[0],p[1],step(j+.34,q,3),step(j+.4,s,3)]);
      line(g,p.slice(0,2),center?blue[4]:slate[4],1.5);
      line(g,p.slice(2,4),ink,1.5);
      if(!center&&!edge&&(i+j)%2===0)line(g,[rise[0],p[0],p[3]],ink);
    }
  }
  for(const s of [-1,1]){
    for(const f of [1,120/halfWidth,45/halfWidth]){
      const p=[step(0,s*f),step(n,s*f),fan(1,s*f)];
      line(g,p,ink,4);line(g,p,metal,1.5);
    }
  }
  for(const s of [-1,1]){
    const curb=[step(0,.92*s),step(n,.92*s),fan(1,.92*s)];
    for(const [v,w,c] of [[0,11,ink],[-1,8,slate[0]],[-4,6,slate[3]],[-5,2,gilt[3]]]){
      line(g,curb.map(([x,y])=>[x,y+v]),c,w);
    }
    // Snow falls into the lee of the kerb. It never reaches the runner.
    const station=(t,u)=>along(bays+t*finish(s*u)/run,s*u);
    for(let i=0;i<6;i++){
      const t=.08+random()*.8;
      const size=3+random()**2*8;
      for(let j=-4;j<=4;j++){
        const k=1-j*j/16,d=t+j*.015;
        const [u,v]=station(d,132-size*k*random());
        ellipse(g,'#abcfe1cb',u,v,2+size*.33,2+k);
        ellipse(g,'#e9faffd8',u-1,v-1.5,1+size*.3,1+k*.72);
      }
    }
    const [x,y]=fan(.96,.92*s);
    ellipse(g,ink,x,y,12,7);
    ellipse(g,slate[3],x,y-3,11,6);
    jewel(g,x,y-4,7,3,gem);
  }
  const [u,v]=fan(.48,0);
  for(const [r,c] of [[33,ink],[31,metal],[29,blue[2]],[24,blue[1]],[22,ink]])ellipse(g,c,u,v,r,r*.64);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    const p=(r,t=0)=>[u+r*Math.cos(a+t),v+r*.64*Math.sin(a+t)];
    const arm=[p(7),p(14,-.23),p(25),p(14,.23)];
    polygon(g,i%2?blue[3]:blue[1],arm);outline(g,arm,metal,.9);
  }
  jewel(g,u,v,7,5,gem);
}

function balusters(g,k,side){
  const point=(f,z)=>along(k+f,side*rail,z);
  for(let j=1;j<5;j++){
    const d=j/5;
    line(g,[point(d,0),point(d,23)],ink,7);
    line(g,[point(d,0),point(d,23)],slate[1],4);
    line(g,[point(d,14),point(d,19)],gilt[3],4);
  }
  for(const [z,w,c] of [[4,6,ink],[5,2,slate[3]],[22,10,ink],[22,8,slate[1]],[20,2,metal],[25,1.75,slate[4]]]){
    line(g,[point(0,z),point(1,z)],c,w);
  }
  const frost=randomFrom(k*87+side*379+1117);
  for(let i=0;i<3;i++){
    const start=frost()*.78;
    line(g,[point(start,26),point(start+.06+.16*frost(),26)],'#cefdffcb',2.3);
  }
}

export function drawSpan(g,visible){
  const spans=[];
  for(let i=0;i<bays;i++){
    const [x,y]=along(i+.5,0);
    if(visible(x,y,302))spans.push(i);
  }
  if(visible(ax,projectY(ax,ay),350))abutment(g,false);
  if(visible(bx,projectY(bx,by),490)){
    abutment(g,true);
    lakeStairs(g);
  }
  for(const i of spans)supports(g,i);
  for(const i of spans){
    const random=randomFrom(44801+i);
    for(let j=0;j<4;j++)course(g,i+j*.25,random);
    sigil(g,i+.5);
  }
  // The uphill handrail throws a thin band of shade onto the paving.
  for(const i of spans){
    const a=along(i,-rail),b=along(i+1,-rail);
    const cast=([x,y])=>[x+12,y+13];
    polygon(g,'#0d203c45',[a,b,cast(b),cast(a)]);
    line(g,[cast(a),cast(b)],'#16264279',5);
  }
  for(const side of [-1,1]){
    for(const i of spans)balusters(g,i,side);
    for(let i=0;i<=bays;i++){
      const [x,y]=along(i,side*rail);
      if(visible(x,y,83))post(g,x,y,i%4===0);
    }
  }
}

// Occlude just the boots at a near parapet. Reuse the foot positions used
// by the baked uprights, including the larger endposts at the abutments.
export function drawFront(g,hero){
  const {x,y}=hero;
  const side=(y-ay)*tx-(x-ax)*ty;
  const d=((x-ax)*tx+(y-ay)*ty)/run;
  if(d<-1||d>bays+1||Math.abs(Math.abs(side)-rail)>68)return;
  const foot=projectY(x,y),s=Math.sign(side);
  if(side>s*rail+16)return;
  g.save();
  g.beginPath();g.rect(x-43,foot-78,86,88);g.clip();
  for(let i=0;i<=bays;i++){
    if(Math.abs(i-d)>1.5)continue;
    if(i<bays && side<s*rail)balusters(g,i,s);
  }
  for(let i=0;i<=bays;i++){
    if(Math.abs(i-d)>1.5)continue;
    const [u,v]=along(i,s*rail);
    if(v>=foot&&v<foot+72){
      // Fade the tall finial when it would cover the player's face.
      g.save();g.globalAlpha*=Math.abs(u-x)<23&&v-foot<32?.48:1;
      post(g,u,v,i%4===0);g.restore();
    }
  }
  g.restore();
}
