import {randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {drawCliffWater} from '../tong-mon/cliff-waterfall.js';
import {drawMoonLotus} from '../tong-mon/moon-lotus.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {arc,diamond,wash} from '../tong-mon/inlay-art.js';
import {landscape,POOL,cell} from './layout.js';
import {project} from './elevation.js';

const {sin,cos,PI}=Math;
const visible=(b,x,y,w,h)=>x+w>b.x&&x-w<b.x+b.width&&y+h>b.y&&y-h<b.y+b.height;

// Find the same zero-crossing as the interpolated island mask, at each
// column of the lip. This also lets a sheet follow a sloping bank.
function spill(bank,x,width,length){
  const crest=Array.from({length:width+1},(_,i)=>{
    const u=x-width/2+i,left=Math.floor(u/cell)*cell,f=(u-left)/cell;
    const depth=v=>bank(left,v)*(1-f)+bank(left+cell,v)*f;
    let v=3616;
    while(v<3760&&depth(v+cell)>0)v+=cell;
    const a=depth(v),b=depth(v+cell);
    return project(u,v+cell*a/(a-b)+2);
  });
  const edge=crest.map(([u,v])=>[u,v-11]),y=crest[width/2][1]-3;
  return {x,y,width,length,edge,mouth:crest,sword:true,drift:12,
    branches:[{bank:edge,crest,mid:x,end:y+length,launch:3,drift:12}]};
}

const gleam=smallSprite(48,24,24,g=>wash(g,0,0,24,24,'#adceffb0'),{density:1});
function mote(g,x,y,t,seed){
  const phase=(t*(.19+.04*sin(seed))+seed)%1;
  const u=x+7*sin(phase*PI*2),v=y-31*(1-cos(phase*PI*2))*.5;
  if(phase<.35){
    const f=phase/.35,r=22*f*(2-f);
    g.globalAlpha=sin(PI*f)*.52;
    arc(g,x,y,r,r*.38,.2,2.4,'#a2cee9');
    arc(g,x,y,r,r*.38,3.4,5.5,'#e3fdff');
  }
  g.globalAlpha=.53+.39*cos(phase*PI*6);
  if(graphics.light)gleam(g,u,v);
  diamond(g,u,v,1.3,2,'#fffad6');
  g.globalAlpha*=.4;
  g.fillStyle='#fff1be';g.fillRect(u-2,y+(y-v)*.68,5,1);
}

// Refracted afterglow of the storm. Break each stroke into wavelets,
// sharing a travelling phase rather than jumping between random offsets.
const sheen=smallSprite(334,130,130,g=>{
  wash(g,0,0,164,126,'#9184ff64');
  wash(g,-24,-27,101,62,'#69d8ff46');
},{density:1});
function reflection(g,x,y,t){
  const power=.38+.18*sin(.9*t)+.4*Math.max(0,cos(t*1.57))**9;
  g.globalAlpha=power;sheen(g,x,y);
  for(let i=0;i<78;i++){
    const f=i/78;
    const u=f<.3?18-f*180:f<.38?-36+(f-.3)*600:12-110*(f-.38);
    const wave=sin(i*.94-t*1.5)+.5*cos(i*.25+t*2.2);
    const dx=wave*6+sin(i*4.7)*3;
    g.globalAlpha=power*(.43+.28*wave)*sin(f*PI);
    g.fillStyle='#a5baff';g.fillRect(x+u+dx-7,y-115+3*i,14,1);
    g.fillStyle='#eff9ff';g.fillRect(x+u+dx-2,y-115+3*i,5+wave*2,1.5);
  }
}

export function createPond(){
  const {bank,at}=landscape(),rand=randomFrom(4718);
  const falls=[spill(bank,7367,38,370),spill(bank,7407,42,337)];
  const pools=[6072,6520].map(x=>project(x,1320));
  const center=project(7304,3032),flowers=[],glints=[],motes=[];
  for(let i=0;i<810;i++){
    const u=6960+rand()*688,v=2720+rand()*940;
    if(at(u,v)!==POOL)continue;
    const [x,y]=project(u,v);
    if(at(u-19,v)===POOL&&at(u+19,v)===POOL)
      glints.push([x,y,rand()*9,rand()*7+2,v>3430]);
    if(v>3390||[0,1,2,3,4,5,6,7].some(k=>at(u+34*cos(k*PI/4),v+23*sin(k*PI/4))!==POOL))continue;
    if(motes.length<23)motes.push([x,y,rand()*12]);
    if(Math.hypot(x-center[0],y-center[1])<158||flowers.length>=15)continue;
    if(flowers.every(([a,b])=>Math.hypot(a-x,b-y)>85))flowers.push([x,y,.86+rand()*.53,i%4]);
  }
  return (g,b,t,reduced)=>{
    if(b.x+b.width<5960)return;
    const quiet=reduced||!graphics.water;
    if(quiet)t=0;
    g.save();
    for(const [x,y] of pools){
      if(!visible(b,x,y,78,54))continue;
      g.save();g.beginPath();g.ellipse(x,y,66,23,0,0,2*PI);g.clip();
      g.globalAlpha=.6;sheen(g,x,y);
      for(let i=0;i<21;i++){
        const u=x+sin(i*5+x)*58+cos(t+i)*4;
        g.fillStyle=i%2?'#a1ebff91':'#c7a1ff85';g.fillRect(u,y-19+i*2,8,1);
      }
      g.restore();
      if(!quiet&&graphics.particles)mote(g,x-24,y,t,x*.053);
      g.globalAlpha=1;
      drawMoonLotus(g,x+21,y+.7*sin(t+x),1.08,x%3);
    }
    if(visible(b,...center,370,647)){
      if(graphics.light)reflection(g,...center,t);
      for(const [x,y,p,w,flow] of glints){
        if(!visible(b,x,y,20,12))continue;
        g.globalAlpha=.18+.15*sin(t*1.49+p);
        g.fillStyle='#97ddff';
        if(flow)g.fillRect(x,y+sin(t*2+p)*4,1,w*.7);
        else g.fillRect(x+cos(t+p)*6-w*.5,y,w,1);
      }
      if(!quiet)for(let i=0;i<motes.length*graphics.particles/100;i++){
        const [x,y,p]=motes[i];
        if(visible(b,x,y,30,42))mote(g,x,y,t,p);
      }
      g.globalAlpha=1;
      for(const [x,y,w,i] of flowers){
        if(visible(b,x,y,44,40))drawMoonLotus(g,x+sin(.68*t+y),y+sin(t+x)*.8,w,i);
      }
    }
    for(const f of falls){
      if(visible(b,f.x,f.y+f.length/2,82,f.length/2+30))drawCliffWater(g,f,t,quiet,b);
    }
    g.restore();
  };
}
