// Tẩy Kiếm Trì. All coordinates in this file are relative to the lake centre.
import {canvas,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {arc,diamond,outline,path,TAU,wash} from '../tong-mon/inlay-art.js';
import {paintBoulder} from '../dong-bang-mach/frost-boulder.js';
import {lotus} from '../van-moc/banks.js';
import {landscape,cols,cell,pool} from './layout.js';

const {sin,cos,PI}=Math;
const line=(g,p,c,w=1)=>outline(g,p,c,w,false);
const falls=[[-108,-68,101,46],[122,-64,76,39],[157,-55,45,13]];
const pads=[[-173,-16,15],[-141,53,19],[-91,83,10],[-168,29,8],[119,68,13],[174,29,20],[198,7,8],[202,-20,10]];
function ramp(g,x,y,u,v,...colors){
  const grad=g.createLinearGradient(x,y,u,v);
  colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c));
  return grad;
}

// Trace the same shore that the walk grid and terrain sample. Only the
// submerged passes are clipped here, reeds and spray may cross the waterline.
function trace(){
  const {shore}=landscape();
  return Array.from({length:216},(_,i)=>{
    const x=pool.rx*cos(TAU*i/216),y=pool.ry*sin(TAU*i/216);
    let a=.84,b=1.16;
    for(let k=0;k<7;k++){
      const t=(a+b)/2,u=(pool.x+x*t)/cell,v=(pool.y+y*t)/cell;
      const j=Math.floor(u),l=Math.floor(v),n=l*cols+j,f=u-j,h=v-l;
      const d=(shore[n]*(1-f)+shore[n+1]*f)*(1-h)+(shore[n+cols]*(1-f)+shore[n+cols+1]*f)*h;
      if(d>0)a=t;
      else b=t;
    }
    return [x*a,y*a];
  });
}

function basin(g,rim,rand){
  g.save();
  path(g,rim);g.clip();
  const deep=ramp(g,0,-140,0,150,'#071a32','#073955','#0c6490','#0a5477','#148583');
  polygon(g,deep,rim);
  wash(g,0,15,219,120,'#08234ecf');
  wash(g,-118,-42,115,75,'#30dbe282');
  wash(g,125,-42,108,71,'#19dfce86');
  for(const [w,c] of [[68,'#00b3b03f'],[41,'#70f4ce2d'],[21,'#8affd942'],[8,'#0a2648c6']])outline(g,rim,c,w);
  for(let i=0;i<460;i++){
    const [x,y]=rim[Math.floor(rand()*rim.length)],s=1-rand()**2*.24,r=1+rand()**2*7;
    ellipse(g,'#0c335678',x*s,y*s,r,r*.54);
    ellipse(g,'#65b1a95e',x*s-1,y*s-2,r*.86,r*.35);
  }
  // Veins in a flooded stone carving appear blue at depth.
  g.save();g.translate(0,28);g.scale(1,.47);
  for(let i=0;i<12;i++){
    g.rotate(PI/6);
    arc(g,0,0,119,119,.02,.49,'#8aeece54',3);
    arc(g,0,0,98,98,.09,.46,'#55bfc47f',2);
    diamond(g,0,-109,7,14,'#8ce4c767');
    const motif=[[0,-90],[9,-68],[0,-25],[-9,-68]];
    polygon(g,'#45beec30',motif);outline(g,motif,'#9ce6dd66',2);
  }
  g.restore();
  // Caustics and broken ledge reflections.
  for(let i=0;i<220;i++){
    const x=rand()*520-260,y=rand()*294-142,d=rand()*32+8,h=rand()*6;
    line(g,[[x,y],[x+d*.27,y-h*.3],[x+d*.62,y+h],[x+d,y+h*.7]],i%4?'#a0fff527':'#07305743',1+rand()*2);
    pixel(g,x-7,y+2,rand()*9,1,i%3?'#83efef5a':'#091f4366');
  }
  for(let i=0;i<180;i++){
    const [x,y]=rim[Math.floor(rand()*rim.length)];
    pixel(g,x-12,y+rand()**2*39,rand()*27,2,'#04223a54');
  }
  g.restore();
}

function rushes(g,x,y,h,rand){
  ellipse(g,'#09252499',x,y,14,4);
  for(let i=-5;i<=5;i++){
    const u=x+i*1.3,v=y+rand()*3,w=u+i*(rand()*2+2),b=v-h*(.4+rand()*.6);
    polygon(g,'#164e49',[[u-3,v],[u+2,v],[w,b]]);
    polygon(g,i%3?'#5eb481':'#bdd779',[[u-2,v-4],[u,v-3],[w,b]]);
    if(i%4===0&&h>16){
      ellipse(g,'#d87358',w,b,1.8,4);
      pixel(g,w-1,b-4,2,3,'#ffda80');
    }
  }
}

function outcrop(g,x,y,s,variant){
  g.save();g.translate(x,y);g.scale(s,Math.abs(s));
  paintBoulder(g,variant,'garden');
  g.restore();
}

// Low curtains of hanging leaves break up the dark faces behind the falls.
function fern(g,x,y,n,rand){
  for(let i=0;i<n;i++){
    const u=x+i*3,v=y+sin(i*.6)*3,d=12+rand()**2*35;
    line(g,[[u,v],[u+1,v+.53*d],[u-3,v+d]],'#1b3834',1.8);
    for(let j=0;j<d;j+=3){
      const a=u+rand()*3-j*.09,b=v+j,r=rand()*2+1;
      ellipse(g,'#102d34',a,b+2,r,2);
      ellipse(g,j<6?'#7ac689':j%2?'#3f9265':'#226553',a,b,r,1.8);
      if(rand()<.08)pixel(g,a,b,1,2,'#ffc468');
    }
  }
}

function cascade(g,x,y,h,w,rand){
  g.save();g.translate(x,y);
  const sheet=ramp(g,0,-h,0,0,'#abffff','#40bada','#2874ab','#5ac8d6','#d1fff2');
  for(const d of [-1,1]){
    const u=d*w*.55;
    polygon(g,'#113752',[[u,-h+13],[u*1.29,-h-3],[u*.72,-h-12],[u*.45,-h-9],[u*.76,-h+3]]);
    line(g,[[u*1.29,-h-3],[u*.72,-h-12],[u*.45,-h-9]],'#82b59e',2);
  }
  ellipse(g,'#12728e',0,-h,w*.6,5);
  ellipse(g,'#9cfdeb',0,-h,w*.5,3);
  polygon(g,sheet,[[-w*.49,-h],[-w*.36,-h*.55],[-w*.54,0],[w*.53,0],[w*.4,-h*.68],[w*.49,-h]]);
  for(let i=0;i<38;i++){
    const u=(rand()-.5)*w;
    line(g,[[u,-h+rand()*4],[u*.85,-h*.7],[u*.81,-h*.45],[u*1.05,-rand()*12]],i%3?'#cdfdfc69':'#09568373',rand()*2+.5);
  }
  for(let j=0;j<5;j++)arc(g,0,0,w*.7+j*8,6+j*4,.2,PI-.12,'#8bf9f37a',1.5);
  wash(g,0,0,w+40,36,'#7bfaf6cd');
  for(let i=0;i<40;i++){
    const a=(rand()-.5)*(w+21),b=rand()*11-7;
    ellipse(g,i%3?'#bcfef6b9':'#e8ffffde',a,b,rand()*5+1,rand()*3+1);
    pixel(g,a,b+rand()*15,rand()*12,1,'#9afff1ae');
  }
  g.restore();
}

function lily(g,x,y,s,rand){
  for(let i=0;i<9;i++){
    const a=i*2.4,r=s*(.5+rand());
    lotus(g,x+r*cos(a),y+r*.52*sin(a),s*(.24+rand()*.4),false,i%3);
  }
  lotus(g,x,y,s,false,true);
  wash(g,x,y-7,s*2.2,s*1.8,'#82eaf681');
  for(let i=0;i<3;i++)pixel(g,x-rand()*6,y+6+rand()*9,rand()*9,1,'#eba5ecbb');
  for(const [n,h] of [[9,1],[6,.85]]){
    for(let i=0;i<n;i++){
      const a=TAU*i/n,c=cos(a),d=sin(a),u=x+c*s*h,v=y-(h-d*.55)*s;
      const pts=[[x,y],[x+(c*.66-.27)*s*h,v+(y-v)*.25],[u,v],[x+(c*.66+.27)*s*h,v+(y-v)*.25]];
      polygon(g,ramp(g,x,y,u,v,'#8b43a2','#ea8be4','#fff0fd'),pts);
      line(g,pts.slice(0,3),'#ffedf5',.9);
    }
  }
  ellipse(g,'#ffd47d',x,y-5,5,3);
  for(let i=-2;i<=2;i++)pixel(g,x+2*i,y-9+Math.abs(i),1,4,'#fff9ab');
}

function landscapeArt(g){
  const rand=randomFrom(13924),rim=trace();
  g.lineJoin='round';
  outline(g,rim,'#071128c5',12);
  basin(g,rim,rand);
  for(const [x,y,s,v] of [[-165,-97,-1.15,3],[-97,-98,1.57,1],[-44,-95,1.34,3],[21,-103,-1.47,4],
    [89,-102,1.4,1],[145,-84,-1.27,4],[194,-64,1.05,3]])outcrop(g,x,y,s,v);
  for(const [x,y,n] of [[-172,-173,9],[-124,-195,8],[-66,-161,8],[-14,-172,9],[28,-159,8],[76,-180,7],[122,-148,9],[171,-123,7]])fern(g,x,y,n,rand);
  for(const f of falls)cascade(g,...f,rand);
  for(const [x,y,s,v] of [[-169,-66,-1,1],[-59,-71,.93,4],[74,-77,-.93,3],[191,-52,.81,1]])outcrop(g,x,y,s,v);
  for(const [x,y,n] of [[-174,-116,6],[-69,-112,8],[65,-120,6],[180,-89,7]])fern(g,x,y,n,rand);
  for(let i=0;i<rim.length;i+=2){
    const [x,y]=rim[i];
    if(y<-77&&Math.abs(x)<200)continue;
    if(rand()<.49)outcrop(g,x,y,(.13+rand()**2*.42)*(rand()>.5?1:-1),Math.floor(rand()*6));
    if(rand()<.37)rushes(g,x,y,10+rand()*19,rand);
    else if(rand()<.55)pixel(g,x-4,y,7,1,'#affbe8');
  }
  for(const pad of pads)lily(g,...pad,rand);
}

// The bank spans several tiles. Build one source in each renderer (including
// the worker), then let the destination tile crop it with its own transform.
let still;
export function paintSpring(g){
  if(!still){
    still=typeof OffscreenCanvas==='function'?new OffscreenCanvas(680,416):canvas(680,416);
    const brush=still.getContext('2d');
    brush.translate(340,232);
    landscapeArt(brush);
  }
  g.drawImage(still,pool.x-340,pool.y-232);
}

// The same blade is mirrored in strips beneath the water. A central jade
// channel remains visible against both the waterfall and the shadowed cliff.
function sword(g){
  const shape=[[0,0],[-11,-32],[-11,-94],[-16,-109],[0,-130],[16,-109],[11,-94],[11,-32]];
  const gold=ramp(g,0,-146,0,-94,'#793326','#fff6ba','#d5863a','#744226','#fed582');
  const metal=ramp(g,-12,0,12,0,'#6a97b3','#ffffff','#9aedf5','#18718e','#8ed9e6');
  polygon(g,metal,shape);outline(g,shape,'#08132d',3);
  line(g,[[0,-5],[-9,-32],[-9,-91],[-13,-108]],'#e6ffff',2);
  polygon(g,'#134769',[[0,-15],[-6,-41],[-5,-109],[0,-118],[5,-109],[6,-41]]);
  diamond(g,0,-67,3,42,'#61ffea');
  diamond(g,0,-66,1,29,'#e7fff5');
  pixel(g,-6,-161,12,49,'#0e1831');
  pixel(g,-4,-161,8,49,'#83324d');
  for(let i=0;i<6;i++)line(g,[[-5,-157+i*5],[5,-153+i*5]],'#ffbe6b',2);
  for(const side of [-1,1]){
    g.save();g.scale(side,1);
    const wing=[[0,-136],[16,-121],[29,-125],[51,-147],[45,-125],[33,-114],[51,-117],
      [33,-104],[21,-105],[13,-98],[7,-84],[0,-93]];
    polygon(g,gold,wing);outline(g,wing,'#172036',2);
    line(g,wing.slice(0,4),'#ffe9a5',2);
    line(g,[[11,-103],[25,-111],[35,-122],[15,-117]],'#522d29',3);
    line(g,[[12,-103],[24,-111],[35,-122]],'#fecc72',1.4);
    diamond(g,23,-114,5,4,'#81fff0');
    g.restore();
  }
  for(const [y,s] of [[-116,15],[-165,8],[-84,4]]){
    for(const [k,c] of [[1.1,'#142342'],[1,gold],[.76,'#122850'],[.52,'#01c0ca'],[.31,'#defff7']])diamond(g,0,y,s*k,s*k*1.5,c);
    wash(g,0,y,s*2,s*2,'#67ffe583');
  }
}

let blade;
function sacredSword(g,t,animated){
  if(!blade){
    blade=canvas(120,188);
    const b=blade.getContext('2d');
    b.translate(60,184);sword(b);
  }
  const y=15+3.6*sin(t*1.82),v=28;
  if(graphics.light){
    wash(g,0,v,104,54,'#3fffe2ba');
    wash(g,0,y-93,91,144,'#70ffff87');
  }
  const stripes=animated?26:1;
  g.save();
  g.translate(0,v+(v-y)*.46);
  g.scale(1,-.46);
  for(let i=0;i<stripes;i++){
    const h=188/stripes,f=i/stripes;
    g.globalAlpha=.48-.24*f;
    g.drawImage(blade,0,188-h*(i+1),120,h,-60+f*4*sin(t*2.7+12*i),-(i+1)*h,120,h);
  }
  g.restore();
  // Replace the short, reflected wake with longer arcs as it spreads.
  for(let i=0;i<4;i++){
    const a=(t*.45+i*.25)%1,r=8+96*a;
    g.globalAlpha=.84*(1-a);
    arc(g,0,v,r,r*.38,0,TAU,'#90fffc',1.3);
    arc(g,0,v+3,r,r*.38,.4,1.9,'#d8ffff',1.3);
  }
  g.globalAlpha=1;
  ellipse(g,'#bffef9',0,v,13,3);
  wash(g,0,v,45,14,'#fbfff6de');
  g.save();g.translate(0,y-114);
  for(let i=0;i<12;i++){
    g.rotate(TAU/12);
    arc(g,0,0,56,56,0,.43,'#113453',3);
    arc(g,0,0,56,56,0,.43,'#fad689',1.25);
    arc(g,0,0,62,62,.12,.32,'#a0efefba',1);
    diamond(g,0,-56,2.6,5,'#ffd999');
  }
  g.restore();
  g.drawImage(blade,-60,Math.round(y)-184);
  if(graphics.light){
    wash(g,0,y-113,35,36,'#4dfffbbb');
    diamond(g,0,y-114,2,14,'#ffffffee');
    diamond(g,0,y-114,15,2,'#ffffffee');
  }
}

function spray(g,t,[x,y,h,w]){
  for(let i=0;i<29;i++){
    const u=sin(i*3.81)*w*.43,f=(t*(.85+.14*sin(i*3))+i*.617)%1;
    const d=h*f*(.18+.82*f),r=1+4*f;
    pixel(g,x+u*(1-f*.14),y-h+d,1+i%2,Math.min(h-d,2+r*f*4),i%2?'#feffff9e':'#45edf99d');
    const a=x+u*(1+f),b=y-f*(1-f)*.36*h+f*4;
    pixel(g,a,b,2,2,'#f5ffffdc');
    if(i%4===0)pixel(g,a+f*4,y+f*18,4+f*7,1,'#c8fbff9c');
  }
}

export function drawSpring(g,time,reduced){
  const animated=!reduced&&graphics.water,t=animated?time:0;
  g.save();g.translate(pool.x,pool.y);
  if(animated){
    for(const fall of falls){
      const [x,y,h,w]=fall;
      spray(g,t,fall);
      if(graphics.mist)wash(g,x+w*.27*sin(t+x),y-7+4*cos(t+y),w+23,h*.38,'#baffff74');
    }
    for(let i=0;i<64;i++){
      const a=i*2.4,r=Math.sqrt((i+.5)/64);
      const x=221*cos(a)*r+sin(i+t)*7,y=20+95*sin(a)*r;
      g.globalAlpha=.7*Math.max(0,sin(t*2+i*1.7))**2;
      diamond(g,x,y,8+i%6,1.2,'#c6fffd');
      if(i%5===0)diamond(g,x,y,1,5,'#f6ffff');
    }
    g.globalAlpha=1;
  }
  sacredSword(g,t,animated);
  g.restore();
}
