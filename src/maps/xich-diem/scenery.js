import {crispFrame} from '../crisp-frame.js';
import {canvas,randomFrom,ellipse,polygon} from '../../engine/pixels.js';
import {field} from '../tong-mon/terrain-field.js';
import {shoulder} from '../snow-cliff-art.js';
import {wash,outline,beveled} from '../tong-mon/inlay-art.js';
import {falls,LAVA} from './layout.js';

import {frames,makeFooting} from './footing.js';

const basalt=['#100d19','#171322','#201c2b','#282332','#332c39','#423443','#51404c','#785058'];
function crag(seed,spire){
  const image=canvas(220,240),g=image.getContext('2d'),rand=randomFrom(seed*773+77);
  function cap(ctx,front,back){
    polygon(ctx,spire?'#885044':'#594453',[...back,...front.slice().reverse()]);
    outline(ctx,front,spire?'#ff9856':'#886058',1,false);
  }
  for(let i=0;i<8;i++){
    const x=110+[0,-43,43,-66,66,-30,30,0][i],y=200+i*3;
    shoulder(g,{x,y,w:26+rand()*17,d:10,h:(181-i*19)*(.73+rand()*.28),
      lean:rand()*20-10,cap:spire?.33:.53+rand()*.36,tilt:rand()*14-7,rank:1},basalt,rand,[],()=>230,cap);
  }
  wash(g,110,214,108,25,'#120e1ae6');
  if(spire||seed%4===1){
    const points=[[104,137],[120,156],[106,173],[110,179],[98,196],[102,212]];
    wash(g,106,186,32,44,'#ff421857');
    outline(g,points,'#8e261a',4,false);outline(g,points,'#ff8028',1.3,false);
  }
  crispFrame(g,image.width,image.height,1);
  return image;
}

function fixture(g,{kind,text,variant},t){
  if(kind==='sign'){
    g.font='bold 13px serif';g.textAlign='center';
    const w=g.measureText(text).width/2+10;
    g.fillStyle='#241624';g.fillRect(-4,-38,8,38);
    const rim=beveled(0,-34,w,12,5);
    polygon(g,'#321f28',rim);outline(g,rim,'#c88853',1.5);
    g.fillStyle='#ffd69e';g.fillText(text,0,-30);
    return;
  }
  for(const [y,w,h] of [[-4,14,5],[-12,8,9],[-24,5,8],[-30,13,4],[-35,17,3]]){
    const edge=beveled(0,y,w,h,2);
    polygon(g,'#3a2833',edge);outline(g,edge,'#bd7544',1.5);
  }
  wash(g,0,-43,76,72,'#ff5a16bf');
  for(let i=-6;i<=6;i++){
    const h=(30-Math.abs(i)*3)*(.78+.23*Math.sin(t*9+i+variant));
    for(const [a,c] of [[1,'#f44711'],[.75,'#ff9b15'],[.43,'#fff39d']]){
      g.fillStyle=c;g.fillRect(i*2,-36-Math.round(h*a),2,Math.round(h*a));
    }
  }
}

export function scenery(art){
  const rocks=Array.from({length:24},(_,i)=>crag(i,i>=12));
  const cache=new Map(),models=new Map();
  function model(kind,w){
    const [a,b,c,d]=frames[kind];
    // Bucket random tree and crystal sizes so nearby props share a raster.
    const width=Math.min(c-a,Math.ceil(w*2.5/16)*16),key=kind+width;
    if(!models.has(key)){
      const height=Math.round(width*(d-b)/(c-a));
      const image=canvas(width,height),ctx=image.getContext('2d');
      ctx.imageSmoothingQuality='high';
      ctx.drawImage(art.palace,a,b,c-a,d-b,0,0,width,height);
      crispFrame(ctx,width,height,kind==='tree'||kind==='gem'?1.25:1.9);
      models.set(key,image);
    }
    return models.get(key);
  }
  function contact(g,p){
    if(p.kind==='crag')return;
    const key=[p.kind,p.size,p.flip,p.variant].join('/');
    if(!cache.has(key))cache.set(key,makeFooting(p,art.palace));
    const {image,r,h,lift}=cache.get(key);
    g.drawImage(image,p.x-r,p.y-h,r*2,h*2);
    return lift;
  }
  function sources(g){
    for(const [x,y,h,w] of falls){
      for(const i of [0,-1,1,-2,2]){
        const u=x+i*(w*.45+14),height=h+105-Math.abs(i)*25;
        g.drawImage(rocks[(x+i)%12],u-94,y+h-height,188,height);
      }
      ellipse(g,'#241421',x,y,w*.64,17);
      ellipse(g,'#fa6515',x,y,w*.53,10);
      ellipse(g,'#ffcd58',x,y,w*.41,6);
    }
  }
  function paint(g,{kind,x,y,size:w,width,flip,variant,text},t,lift=0){
    g.save();g.translate(x,y+lift);if(flip)g.scale(-1,1);
    if(kind==='crag'||kind==='needle'){
      const needle=kind==='needle',h=needle?w*1.46:w;
      if(!needle)g.globalAlpha*=.36+.64*field(x/380,y/260,137);
      g.drawImage(rocks[variant+(needle?12:0)],-width/2,-h*.93,width,h);
    }else if(frames[kind]){
      const [a,b,c,d,row]=frames[kind],h=w*(d-b)/(c-a);
      g.drawImage(model(kind,w),-w/2,-row*w/(c-a),w,h);
      if(['gem','forge','jail','idol','ruin'].includes(kind))
        wash(g,0,-h*(kind==='idol'?.67:.28),w*.5,h*.4,'#ff521a36');
      if(kind==='gate')for(const s of [-1,1])wash(g,s*w*.41,-h*.43,75,75,'#ff531d77');
    }else fixture(g,{kind,text,variant},t);
    g.restore();
  }
  return {paint,sources,contact};
}

export function drawLava(g,{x,y,width,height},at,t){
  for(let u=Math.floor(x/34)*34;u<x+width;u+=34)for(let v=Math.floor(y/18)*18;v<y+height;v+=18){
    const a=u+Math.round(8*Math.cos(t+v)),b=v+Math.round(7*Math.sin(t*1.8+u+v));
    if(at(a,b)!==LAVA)continue;
    g.fillStyle='#ffdd727d';g.fillRect(a,b,8,1.5);g.fillRect(a+5,b+3,5,1);
    if((u+v)%14===0)wash(g,a,b,138,91,'#ff651e47');
  }
  for(const [u,v,h,w] of falls){
    if(u<x-160||u>x+width+160||v>y+height||v+h<y)continue;
    const rand=randomFrom(u);
    wash(g,u,v+h*.5,w*1.8,h,'#ff551ea3');
    for(let j=-w/2;j<w/2;j+=3){
      const a=u+j,b=v+Math.round(rand()*4),speed=rand()+1;
      g.fillStyle=['#fe5112','#ff9c21','#ffbe3f','#df3511'][Math.floor(rand()*4)];
      g.fillRect(a,b,4,h+3);
      const d=((rand()+t*.5*speed)%1)**2;
      g.fillStyle='#ffef89aa';g.fillRect(a,b+Math.floor(h*.87*d),3,5+d*18);
      const r=(t+rand())%1;
      ellipse(g,'#ffdb58',a+12*Math.sin(j)*r,v+h+10-66*r*(1-r),3,2);
    }
    wash(g,u,v+h,w*1.3,48,'#ffdb48dc');
  }
}
