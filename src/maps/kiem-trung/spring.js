// Tẩy Kiếm Trì. All coordinates in this file are relative to the lake centre.
import {canvas,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {arc,diamond,outline,path,TAU,wash} from '../tong-mon/inlay-art.js';
import {paintBoulder} from '../dong-bang-mach/frost-boulder.js';
import {drawSpringSword} from './giant-swords.js';
import {lakeDepth,creekEnd,creekX,bridge,dock,pool} from './layout.js';
import {windAt} from './wind.js';
import {smallSprite} from '../tong-mon/static-sprite.js';

const {sin,cos,PI}=Math;
const line=(g,p,c,w=1)=>outline(g,p,c,w,false);
const falls=[[-119,-159,182,90],[151,-163,129,36]];
function ramp(g,x,y,u,v,...colors){
  const grad=g.createLinearGradient(x,y,u,v);
  colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c));
  return grad;
}

// Trace the same shore that the walk grid and terrain sample. Only the
// submerged passes are clipped here, reeds and spray may cross the waterline.
function trace(){

  return Array.from({length:216},(_,i)=>{
    const x=pool.rx*cos(TAU*i/216),y=pool.ry*sin(TAU*i/216);
    let a=.84,b=1.16;
    for(let k=0;k<7;k++){
      const t=(a+b)/2,d=lakeDepth(pool.x+x*t,pool.y+y*t);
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
  // Caustics and broken ledge reflections.
  for(let i=0;i<560;i++){
    const x=rand()*840-420,y=rand()*460-230,d=rand()*32+8,h=rand()*6;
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
    const u=x+i*1.3,v=y+rand()*3,w=u+i*(rand()*2+1),b=v-h*(.22+rand()*.42);
    const tip=[w,b],mid=[(w+u)*.5-2,b-1];
    polygon(g,'#103845',[[u-3,v],mid,tip,[(u+w)*.5+2,b+2],[u+2,v]]);
    polygon(g,i%3?'#278570':'#74ba8a',[[u-2,v],mid,tip,[mid[0]+2,b+2]]);
  }
}

const onBank=([x,y])=>!(y< -131&&Math.abs(x)<303||x>203&&x<356&&y>0||y>150&&Math.abs(x+84)<112);
let reeds;
const reedHeads=Array.from({length:4},(_,i)=>smallSprite(54,44,6,g=>{
  const rand=randomFrom(4831+i*29);
  for(let j=-3;j<=3;j++){
    const u=j*5+rand()*4-2,v=-17-rand()*15;
    line(g,[[j,0],[j*2,v*.6],[u,v]],'#34826d',1.7);
    polygon(g,'#65b78a',[[j,-2],[u-3,v*.63],[u+4,v-3],[u+1,v*.6]]);
    if(j%3===0){
      ellipse(g,'#784646',u,v,2.1,5);
      ellipse(g,'#de955b',u-.7,v-1,1.5,3.6);
      pixel(g,u-1,v-4,1,2,'#fff6bb');
    }
  }
},{density:1.5}));

function outcrop(g,x,y,s,variant){
  g.save();g.translate(x,y);g.scale(s,Math.abs(s));
  paintBoulder(g,variant,'garden');
  g.restore();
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

// Each shelf rises from the wet edge into the existing northern ridge.
function headwall(g,rand){
  for(let tier=0;tier<3;tier++){
    for(let x=-304;x<304;){
      const w=24+rand()*44;
      const y=-210+Math.abs(x)*.16-tier*74+rand()*12;
      const h=86+rand()*38-23*Math.cos(x/54);
      const u=x+w,v=y-h;
      const profile=[[x-6,y],[x+3,v+19],[x+14,v],[u,v+6],[u+9,y-9],[u-12,y+5]];
      polygon(g,ramp(g,x,v,x,y,'#506476','#2b3a53','#101e32'),profile);
      polygon(g,'#172338',[[u-13,v+13],[u,v+6],[u+9,y-9],[u-13,y+3]]);
      polygon(g,'#62798b',[[x+3,v+19],[x+14,v],[u,v+6],[u-13,v+16]]);
      line(g,[[x+3,v+19],[x+14,v],[u,v+6]],'#91a6b4',2);
      for(let j=0;j<15;j++){
        const a=x+6+rand()*(w-10),b=v+22+rand()*(h-39);
        pixel(g,a,b,2+rand()*5,rand()*16,j%3?'#0b172b55':'#9dc3cd40');
      }
      x=u-3;
    }
  }
  for(let j=0;j<32;j++){
    const x=rand()*570-285,y=-212+Math.abs(x)*.16-rand()*200;
    outcrop(g,x,y,(rand()>.5?1:-1)*(.22+rand()*.59),j%5);
  }
  for(const [x,y,h,w] of falls){
    ellipse(g,'#09182a',x,y-h,w*.61,25);
    for(const d of [-1,1])outcrop(g,x+d*w*.68,y-h+12,d*.65,3);
  }
}
function outlet(g,rand){
  const channel=[];
  for(let y=130;y<=creekEnd;y+=2)channel.push([creekX(y),y]);
  g.lineJoin='round';
  for(const [w,c] of [[82,'#172739'],[73,'#4da8a1'],[62,'#247e92'],[44,'#145978']])
    line(g,channel.slice(w>73?22:0),ramp(g,0,130,0,192,c+"00",c),w);
  for(let j=0;j<7;j++){
    const y=147+j*6;
    wash(g,creekX(y),y,47,26,'#17768d91');
    arc(g,creekX(y),y,27+j,4,0,PI,'#82ddd974',1.4);
  }
  for(let i=0;i<132;i++){
    const y=155+rand()*359,x=creekX(y),u=rand()*50-25;
    line(g,[[x+u,y],[creekX(y+8)+u,y+8]],'#afffee68',1.4);
    if(i%4===0&&y>194)outcrop(g,x+(i%8?38:-38),y,.12+rand()*.19,i%5);
  }
  const end=creekX(creekEnd);
  ellipse(g,'#071625',end,creekEnd,50,16);
  for(const d of [-1,1])outcrop(g,end+d*51,creekEnd+20,d*.9,3);
  outcrop(g,end,creekEnd+46,1.12,4);
  const x=bridge.x-pool.x,y=bridge.y-pool.y;
  g.save();g.translate(x,y);
  // Cross-laid voussoirs with a brighter crown over the current.
  g.fillStyle='#142337';g.fillRect(-85,-51,170,111);
  for(let j=-4;j<4;j++){
    const u=j*21,v=Math.abs(j+.5)*1.7-7;
    for(let i=0;i<4;i++){
      const y=-47+i*24+v;
      g.fillStyle=['#718395','#65778b','#5a6f81'][(j+4+i)%3];
      g.fillRect(u,y,20,23);
      g.fillStyle='#a3b4bd';g.fillRect(u,y,19,2);
      g.fillStyle='#3d4d62';g.fillRect(u+18,y+2,2,21);
    }
  }
  ellipse(g,'#0c1e32',0,58,36,10);
  arc(g,0,60,37,11,Math.PI,TAU,'#99acb7',4);
  for(const d of [-1,1]){
    g.fillStyle='#172232';g.fillRect(-85,d*51-6,170,15);
    for(let i=-4;i<4;i++){
      g.fillStyle='#56657a';g.fillRect(i*21,d*51-5,20,10);
      g.fillStyle='#b7c2bd';g.fillRect(i*21,d*51-5,20,2);
    }
    for(const pos of [-79,79]){
      g.fillStyle='#1a293a';g.fillRect(pos-8,d*53-18,16,24);
      g.fillStyle='#8396a4';g.fillRect(pos-7,d*53-17,14,7);
      diamond(g,pos,d*53-6,4,4,'#d7ae70');
    }
  }
  g.restore();
}
function pier(g){
  g.save();g.translate(dock.x-pool.x,dock.y-pool.y);
  for(let j=0;j<10;j++){
    const half=j<5?dock.half:66,step=j<5?17:10;
    const y=j<5?j*17:85+(j-5)*10;
    g.fillStyle='#1b283c';g.fillRect(-half,y,half*2,step+2);
    for(let i=0;i<4;i++){
      const x=-half+i*half/2;
      g.fillStyle=['#5a6979','#526172','#637485'][(i+j)%3];
      g.fillRect(x+1,y,half/2-2,step-3);
      g.fillStyle='#a2b2ba';g.fillRect(x+1,y,half/2-2,2);
    }
    for(const d of [-1,1]){
      g.fillStyle='#334457';g.fillRect(d*half-5,y-2,10,step);
      g.fillStyle='#abb6af';g.fillRect(d*half-5,y-2,10,2);
    }
  }
  g.restore();
}
function landscapeArt(g){
  const rand=randomFrom(13924),rim=trace();
  g.lineJoin='round';
  outline(g,rim,'#071128c5',12);
  basin(g,rim,rand);
  headwall(g,rand);
  for(const f of falls)cascade(g,...f,rand);
  for(const [x,y] of rim.filter(onBank)){
    if(rand()<.56)outcrop(g,x,y,(.12+rand()**2*.44)*(rand()>.5?1:-1),Math.floor(rand()*6));
    if(rand()<.33)rushes(g,x,y,12+rand()*21,rand);
  }
  outlet(g,rand);
  pier(g);
  wash(g,0,58,104,36,'#001427eb');
  outcrop(g,-33,59,-.86,4);
  outcrop(g,29,62,1,3);
  outcrop(g,0,52,1.25,1);
  for(let i=0;i<6;i++)arc(g,0,59,67+9*i,13+i*4,.13+i*.32,PI+.07*i,'#b0fff485',1.4);
}

// The bank spans several tiles. Build one source in each renderer (including
// the worker), then let the destination tile crop it with its own transform.
let still;
export function paintSpring(g){
  if(!still){
    still=typeof OffscreenCanvas==='function'?new OffscreenCanvas(1120,1120):canvas(1120,1120);
    const brush=still.getContext('2d');
    brush.translate(560,520);
    landscapeArt(brush);
  }
  g.drawImage(still,pool.x-560,pool.y-520);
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
      const x=346*cos(a)*r+sin(i+t)*7,y=20+153*sin(a)*r;
      g.globalAlpha=.7*Math.max(0,sin(t*2+i*1.7))**2;
      diamond(g,x,y,8+i%6,1.2,'#c6fffd');
      if(i%5===0)diamond(g,x,y,1,5,'#f6ffff');
    }
    g.globalAlpha=1;
  }
  reeds??=trace().filter(onBank).filter((_,i)=>i%9===3||i%13===4);
  for(const [i,[x,y]] of reeds.entries()){
    const bend=graphics.foliage&&!reduced?windAt(x+pool.x,y+pool.y,time)*.17:0;
    g.save();g.translate(x,y);g.transform(1,0,-bend,1,0,0);
    reedHeads[i%4](g,0,0);g.restore();
  }
  g.translate(0,10);drawSpringSword(g,t,reduced);
  g.restore();
}
