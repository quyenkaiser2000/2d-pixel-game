import {ellipse,polygon} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {arc,beveled,contour,diamond,outline,path,TAU,wash} from '../tong-mon/inlay-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {east,west,strikeAge} from './hall-circuit.js';

const {sin,cos,PI}=Math;
const pitch=.56,ink='#10142d',gold='#d1a569',glint='#ffe8b2';
const line=(g,p,c,w)=>outline(g,p,c,w,false);
const circle=(g,r,c,w)=>arc(g,0,0,r,r,0,TAU,c,w);
function brush(g,p,c,w){
  contour(g,p);g.strokeStyle=c;g.lineWidth=w;g.stroke();
}
function band(g,r,c,w=3){
  circle(g,r,ink,w+5);
  circle(g,r,'#775344',w+1);
  circle(g,r-1,c,w);
  arc(g,0,0,r-2,r-2,3.15,5.85,glint,1.1);
}
function gem(g,x,y,w,h,c){
  diamond(g,x,y,w+4,h+4,ink);
  diamond(g,x,y,w+2,h+2,gold);
  diamond(g,x,y,w,h,'#2c3156');
  polygon(g,c,[[x-w+1,y],[x,y-h+1],[x+w-1,y],[x,y+h*.38]]);
  diamond(g,x,y,w*.43,h*.54,'#eaffff');
}
function engraving(g,p,metal){
  line(g,p,ink,6);line(g,p,metal,2);
}

// Alternate the bedding of the radial paving with the courses in the apron.
function pavement(g,hall,rng){
  const r=hall.radius;
  ellipse(g,ink,0,0,r+6,r+6);
  for(let i=0;i<4;i++){
    const n=36-i*6,step=TAU/n;
    const width=r/4,radius=r-width*(i+.5);
    for(let j=0;j<n;j++){
      const a=step*(j+(i%2)*.5),gap=.78/radius;
      const tone=['#303856','#3b4463','#303c5f','#3b4a6b'][Math.floor(rng()*4)];
      arc(g,0,0,radius,radius,a+gap,a+step-gap,tone,width-1);
      arc(g,0,0,radius+width/2-2,radius+width/2-2,a+gap,a+step-gap,'#9fbdda85',1.5);
    }
  }
  ellipse(g,hall.stone+'82',0,0,r-7,r-7);
  band(g,r,hall.metal,4);
  band(g,r-15,hall.metal,2);
  for(let i=0;i<120;i++){
    g.rotate(TAU/120);
    if(i%5===0)diamond(g,r-8,0,3.6,7,hall.light);
    else line(g,[[r-10,0],[r-5,0]],'#afafc5',1.6);
  }
}

// Twelve repoussé sun rays echo the bosses on the western drum.
function sun(g){
  const r=west.radius;
  circle(g,183,'#21163094',50);
  for(let i=0;i<12;i++){
    g.rotate(TAU/12);
    const ray=[[41,0],[88,-24],[81,-13],[124,-15],[152,0],[124,15],[81,13],[88,24]];
    polygon(g,'#45244a',ray);outline(g,ray,ink,6);outline(g,ray,gold,2.5);
    polygon(g,'#bc784c',[[49,0],[88,-19],[78,-8],[127,-11],[145,0]]);
    polygon(g,'#734055',[[49,0],[127,10],[145,0]]);
    gem(g,108,0,22,7,west.gem);
    for(const s of [-1,1]){
      g.save();g.scale(1,s);
      engraving(g,[[148,6],[139,22],[119,22],[113,29],[88,23]],'#c38d60');
      const curl=[[167,0],[167,23],[178,34],[194,34],[199,29],[199,19],
        [193,13],[184,13],[180,17],[180,24],[188,24]];
      engraving(g,curl,gold);g.restore();
    }
    ellipse(g,ink,185,0,12,12);
    ellipse(g,'#93574c',185,0,9,9);
    ellipse(g,'#f4bd69',184,-2,7,7);
    ellipse(g,glint,181,-4,3,3);
  }
  for(const a of [155,163,206])band(g,a,gold,2);
  ellipse(g,'#462547',0,0,53,53);band(g,53,gold,5);
  for(let i=0;i<8;i++){
    g.rotate(TAU/8);
    diamond(g,31,0,17,6,i%2?gold:west.gem);
  }
  gem(g,0,0,16,16,west.light);
  circle(g,r+4,'#19162d',2);
}

// The spears are reflected in six long, silver chisel cuts. The cut
// between two blades continues out as an interlocking fret in the border.
function compass(g){
  const metal=east.metal;
  circle(g,191,'#0d223ca1',40);
  for(let i=0;i<6;i++){
    g.rotate(TAU/6);
    const blade=[[22,0],[83,-28],[73,-16],[123,-19],[170,0],[123,19],[73,16],[83,28]];
    polygon(g,'#1c3e66',blade);outline(g,blade,ink,7);outline(g,blade,metal,2.7);
    polygon(g,'#6a93b3',[[43,0],[73,-12],[121,-15],[158,0]]);
    polygon(g,'#30496e',[[43,0],[121,15],[158,0]]);
    gem(g,111,0,38,9,east.gem);
    for(const s of [-1,1]){
      g.save();g.scale(1,s);
      const hook=[[109,28],[126,27],[159,12],[168,20],[149,35],[122,35],[106,54],[78,43]];
      engraving(g,hook,metal);
      engraving(g,[[183,6],[194,17],[194,40],[174,60],[159,60],[166,48],[178,48]],gold);
      g.restore();
    }
    gem(g,195,0,13,8,east.gem);
    g.rotate(PI/6);
    const tine=[[48,0],[112,-12],[105,-4],[158,0],[105,4],[112,12]];
    polygon(g,'#297387',tine);outline(g,tine,ink,5);outline(g,tine,east.gem,1.5);
    gem(g,173,0,10,6,gold);
    g.rotate(-PI/6);
  }
  band(g,209,metal,2);
  for(const a of [0,PI/6]){
    const vertices=Array.from({length:6},(_,i)=>[55*cos(i*PI/3+a),55*sin(i*PI/3+a)]);
    polygon(g,'#103351',vertices);outline(g,vertices,metal,2);
  }
  for(let i=0;i<6;i++){g.rotate(TAU/6);diamond(g,24,0,18,5,east.gem);}
  gem(g,0,0,13,13,glint);
}

// All coordinates below lie on the court plane. The east well apertures
// must stay at the same locations as the clipped water in pond.js.
function well(g,x,y){
  g.save();g.translate(x,y);g.scale(1,.39);
  ellipse(g,ink,0,5,81,81);
  for(let i=0;i<18;i++){
    const a=TAU*i/18;
    arc(g,0,0,74,74,a+.012,a+TAU/18-.012,i%2?'#617396':'#516080',14);
  }
  band(g,79,gold,2);band(g,68,east.metal,2);
  ellipse(g,'#111635',0,0,66,66);g.clip();
  ellipse(g,'#245f81',0,10,66,66);
  arc(g,0,8,65,65,PI,TAU,'#536989',5);
  wash(g,0,19,67,63,'#45bbde91');
  g.restore();
}

// Link endpoints are in the same coordinates as the prop footprints.
function routes(hall,w,h){
  const lamp=[w*.59,h*.75];
  return [[233,-40],lamp];
}
function conduit(hall,x,y){
  const height=y-hall.offset;
  const angle=Math.atan2(height/pitch,x);
  return [[x,y],[cos(angle)*hall.radius,hall.offset+sin(angle)*hall.radius*pitch]];
}
function edges(g,hall,w,h,cut){
  const rim=d=>beveled(0,0,w-d,h-d,cut-d*(2-Math.SQRT2));
  const lip=rim(0);
  g.save();path(g,lip);g.clip();
  outline(g,lip,'#0f173555',92);
  outline(g,lip,hall.stone,39);
  for(const d of [2,7,18,22]){
    outline(g,rim(d),ink,4);
    outline(g,rim(d),d===7||d===22?hall.metal:'#8297af',1.45);
  }
  for(const [x,y] of rim(12))gem(g,x,y,12,6,hall.gem);
  for(const s of [-1,1])for(const up of [-1,1]){
    g.save();g.scale(s,up);
    const u=w-28,v=h-28,k=cut-16;
    g.translate(u,v);
    engraving(g,[[-k-68,0],[-k,0],[0,-k],[0,-k-35]],hall.metal);
    g.translate(-k/2,-k/2);g.rotate(-PI/4);
    const len=k*.57;
    for(const d of [-1,1]){
      g.save();g.scale(d,1);
      const cloud=[[4,-9],[19,-9],[27,-17],[29,-23],[19,-27],[13,-20],[20,-16],
        [35,-16],[42,-9],[len,-9]];
      brush(g,cloud,ink,5);brush(g,cloud,hall.metal,1.8);
      g.restore();
    }
    gem(g,0,-10,10,6,hall.gem);
    g.restore();
  }
  // Thin rows of inlaid studs at the three landings.
  for(const s of [-1,1]){
    for(let i=-3;i<=3;i++)diamond(g,s*(w-12),i*22,3.5,3,hall.metal);
    for(let i=1;i<8;i++)diamond(g,s*i*19,h-12,4,2,i%2?hall.metal:hall.light);
    if(hall===east)well(g,s*224,-160);
    for(const [x,y] of routes(hall,w,h)){
      const p=conduit(hall,x*s,y);
      for(const [col,width] of [[ink,16],[hall.metal,12],[hall.stone,9],[hall.gem+'a6',1.8]])line(g,p,col,width);
      wash(g,x*s,y,83,40,'#090924c9');
      ellipse(g,ink,s*x,y,28,13);
      arc(g,s*x,y,25,11,0,TAU,hall.metal,2);
    }
  }
  gem(g,0,h-12,13,6,hall.gem);
  g.restore();
}

export function paintHallFloor(g,hall,w,h,cut,rng){
  g.save();g.lineJoin=g.lineCap='round';
  edges(g,hall,w,h,cut);
  g.translate(0,hall.offset);g.scale(1,pitch);
  pavement(g,hall,rng);
  if(hall===west)sun(g);
  else compass(g);
  // Worn stone and tiny flecks of bronze, baked once in the tile worker.
  const r=hall.radius;
  for(let i=0;i<r*17;i++){
    const a=rng()*TAU,d=r*Math.sqrt(rng());
    g.fillStyle=i%3?'#0d10293d':'#f4e6ae3c';
    g.fillRect(cos(a)*d,sin(a)*d,1+rng()*4,1+rng()*1.8);
  }
  g.restore();
}

const glows=new Map();
function aura(hall){
  if(!glows.has(hall)){
    glows.set(hall,smallSprite(152,76,76,g=>{
      wash(g,0,0,75,75,hall.glow+'af');
      wash(g,0,0,33,33,hall.gem+'90');
    },{density:1}));
  }
  return glows.get(hall);
}

export function lightHallFloor(g,hall,t,w,h,reduced,active){
  if(!graphics.light||!active)return;
  const age=reduced?Infinity:strikeAge(hall,t),r=hall.radius;
  const wave=(age-.45)/.87,flash=Math.exp(-Math.abs(age-.45)*6);
  const pulse=reduced?.46:.48+.18*sin(1.8*t);
  const halo=aura(hall);
  g.save();g.globalCompositeOperation='lighter';
  for(const s of [-1,1])for(const [x,y] of routes(hall,w,h)){
    const p=conduit(hall,x*s,y);
    g.globalAlpha=.11+.62*flash;
    line(g,p,hall.glow,8);line(g,p,hall.gem,2);
    if(!reduced){
      const f=(age>.16&&age<.45)?(age-.16)/.29:(t*.45+y*.1+20)%1;
      const u=p[0][0]*(1-f)+p[1][0]*f,v=y*(1-f)+p[1][1]*f;
      g.globalAlpha=(.38+.55*flash)*sin(f*PI);
      diamond(g,u,v,5,2.7,hall.light);halo(g,u,v);
    }
  }
  g.translate(0,hall.offset);g.scale(1,pitch);
  g.globalAlpha=pulse*.35+flash*.46;halo(g,0,0);
  const count=hall===west?12:6;
  for(let i=0;i<count;i++){
    const a=i*TAU/count;
    const d=hall===west?185:195;
    g.save();g.rotate(a);
    g.globalAlpha=.11+.44*flash+(reduced?0:.17*Math.max(0,cos(1.6*t-a*2))**4);
    halo(g,d,0);
    g.globalAlpha=pulse+.3*flash;
    diamond(g,d,0,6,3,hall.gem);
    g.restore();
  }
  if(wave>0&&wave<1){
    const radius=22+(r-20)*wave;
    g.globalAlpha=.47*sin(PI*wave);
    circle(g,radius,hall.glow+'77',19);
    circle(g,radius,hall.light,2.6);
    if(hall===west&&wave>.15)circle(g,radius-28,hall.gem,1.8);
  }
  g.restore();
}
