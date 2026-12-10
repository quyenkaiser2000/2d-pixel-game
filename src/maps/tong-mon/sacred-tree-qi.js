import {canvas,clamp,randomFrom} from '../../engine/pixels.js';
import {TAU} from './inlay-art.js';
import {moonLake} from './moon-layout.js';

function glow(colors) {
  const image=canvas(48,48),ctx=image.getContext('2d');
  const light=ctx.createRadialGradient(24,24,0,24,24,24);
  colors.forEach((color,i)=>light.addColorStop([0,.26,.58,1][i],color));
  ctx.fillStyle=light;
  ctx.fillRect(0,0,48,48);
  return image;
}

function bloomSprite() {
  const image=canvas(54,54),ctx=image.getContext('2d');
  const petals=glow(['#ffffec','#ffe7aee8','#e7a24b97','#e4a04e00']);
  ctx.translate(27,27);
  for(let i=0;i<5;i++) {
    ctx.rotate(TAU/5);
    ctx.drawImage(petals,-8,-26,16,26);
  }
  ctx.drawImage(petals,-9,-9,18,18);
  return image;
}

let jade,gold,blossom,silver;
const fadeInOut=t=>Math.sin(Math.PI*t);
const spriteY=(tree,v)=>tree.anchor-(1-v)*tree.h;
const spriteX=(tree,u)=>tree.spriteLeft+u*tree.w;

function clarity(x,y,heroX,heroY) {
  if(heroY>=0) return 1;
  return clamp((Math.hypot((x-heroX)/58,(y-heroY+33)/68)-.60)/.85,0,1);
}

function dab(ctx,image,x,y,w,h,alpha) {
  if(alpha<.015) return;
  ctx.globalAlpha=alpha;
  ctx.drawImage(image,x-w/2,y-h/2,w,h);
}

function drawPineCurrents(ctx,tree,time,front,heroX,heroY) {
  jade??=glow(['#eefff7','#8cf8c6a5','#4ab99c4c','#4ab99c00']);
  for(let band=0;band<3;band++) {
    const rise=(time*(.17+band*.021)+band*.367)%1;
    for(let i=0;i<28;i++) {
      const trail=i/27;
      const h=rise*1.31-trail*.34;
      if(h<0 || h>1) continue;
      const angle=h*TAU*1.18+band*TAU/3+time*.46;
      const depth=Math.sin(angle);
      if((depth>=0)!==front) continue;
      const spread=tree.w*(.106+.092*Math.sin(h*Math.PI));
      const x=spread*Math.cos(angle)+tree.w*(.053*Math.sin(h*5.8)-.168*h**2);
      const y=-h*tree.h*.85+11*depth;
      const edge=clamp(h*11,0,1)*clamp((1-h)*5,0,1)*fadeInOut(trail*.91+.05);
      const strength=edge*(front?.82:1)*clarity(x,y,heroX,heroY);
      const width=33+32*trail+9*Math.sin(h*16+band);
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(-.70+Math.cos(angle)*.74);
      dab(ctx,jade,0,0,width,11+15*trail,strength*.78);
      const flicker=.53+.47*Math.sin(h*42-time*6+band);
      dab(ctx,jade,4,0,width*.48,7,strength*flicker*.87);
      if(i%5===2) dab(ctx,jade,10,-8,10,8,strength*.92);
      ctx.restore();
    }
  }
  if(front) return;
  const {rx,ry}=tree.planter;
  const pulse=(time*.38)%1;
  for(let i=0;i<10;i++) {
    const a=i*2.399;
    const t=(pulse+i*.343)%1;
    const x=Math.cos(a)*rx*(.48+t*.55);
    const y=-3+Math.sin(a)*ry*.59-t*24;
    dab(ctx,jade,x,y,32+24*t,13+12*t,fadeInOut(t)*.81);
  }
}

const buds=[
  [.12,.49],[.22,.38],[.29,.47],[.36,.35],[.43,.41],[.48,.27],[.54,.26],
  [.60,.19],[.65,.15],[.71,.20],[.78,.16],[.82,.31],[.89,.37],[.92,.46]
];
const flowerRandom=randomFrom(89073);
const pollen=Array.from({length:98},(_,i)=>({
  bud:i%buds.length,jitter:flowerRandom()*.36,angle:flowerRandom()*TAU,
  drift:flowerRandom()*2-1,speed:.48+flowerRandom(),size:flowerRandom()
}));

function bloomTime(i,time) {
  return (time*.24+(1-buds[i][0])*.88+i%3*.052)%1;
}

function drawOrchard(ctx,tree,time,front,heroX,heroY) {
  gold??=glow(['#fff9cb','#ffdd8eba','#d38c424d','#d38c4200']);
  blossom??=bloomSprite();
  if(!front) {
    for(let i=0;i<buds.length;i++) {
      const age=bloomTime(i,time);
      const [u,v]=buds[i];
      const x=spriteX(tree,u),y=spriteY(tree,v);
      const flash=clamp(1-Math.abs(age-.26)*4.2,0,1);
      dab(ctx,gold,x,y,110,70,flash*.83);
    }
    return;
  }
  for(let i=0;i<buds.length;i++) {
    const age=bloomTime(i,time);
    const [u,v]=buds[i];
    const x=spriteX(tree,u),y=spriteY(tree,v);
    const flash=clamp(1-Math.abs(age-.24)*5.1,0,1);
    const size=(27+i%3*6)*(1+age);
    dab(ctx,blossom,x,y,size,size,flash*clarity(x,y,heroX,heroY));
  }
  for(const {bud,jitter,angle,drift,speed,size} of pollen) {
    const t=(bloomTime(bud,time)-.18-jitter)*1.65;
    if(t<=0 || t>=1) continue;
    const [u,v]=buds[bud];
    const x=spriteX(tree,u)+t*(65+91*drift)*speed+Math.cos(angle+t*6)*17*t;
    const y=spriteY(tree,v)+105*t*t-36*Math.sin(t*2.8)*speed+Math.sin(angle)*28*t;
    const alpha=fadeInOut(t)*clarity(x,y,heroX,heroY);
    const radius=7+size*10;
    dab(ctx,gold,x,y,radius*(1+.7*t),radius,alpha*.93);
    if(size>.75) {
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(angle+t*3);
      const width=14+size*12;
      const turn=.68+.32*Math.abs(Math.cos(time*2+angle));
      dab(ctx,blossom,0,0,width,width*turn,alpha*.98);
      ctx.restore();
    }
  }
}

// The same cycle places each droplet and the ripple where it touches the lake.
const dew=[[.19,.65,-205,-38,.14],[.36,.68,-128,-26,.64]];
const moonPhase=(time,offset)=>(time*.15+offset)%1;
const driftDuration=.56;

function drawMoonPool(ctx,tree,time) {
  ctx.save();
  ctx.beginPath();
  for(const [i,[x,y]] of moonLake.entries()) {
    if(i===0) ctx.moveTo(x-tree.x,y-tree.y);
    else ctx.lineTo(x-tree.x,y-tree.y);
  }
  ctx.closePath();
  ctx.clip();
  for(const [,,x,y,offset] of dew) {
    const t=(moonPhase(time,offset)-driftDuration)/.29;
    if(t<=0 || t>=1) continue;
    const r=2+t*15;
    dab(ctx,silver,x,y,28+10*t,9+5*t,(1-t)*.17);
    ctx.globalAlpha=fadeInOut(t)*.24;
    ctx.lineWidth=.85;
    ctx.strokeStyle='#d6f5ff';
    ctx.beginPath();
    ctx.ellipse(x,y,r,r*.30,0,0,TAU);
    ctx.stroke();
  }
  ctx.restore();
}

function drawMoonDew(ctx,tree,time,front,heroX,heroY) {
  silver??=glow(['#f0fbff','#adddf6a6','#7aaed64d','#7aaed600']);
  if(!front) {
    drawMoonPool(ctx,tree,time);
    return;
  }
  for(const [u,v,x1,y1,offset] of dew) {
    const t=moonPhase(time,offset)/driftDuration;
    if(t>=1) continue;
    const x0=spriteX(tree,u),y0=spriteY(tree,v);
    const x=x0+(x1-x0)*t+8*Math.sin(t*TAU)*fadeInOut(t);
    const y=y0+(y1-y0)*t**1.16;
    const gleam=fadeInOut(t)*clarity(x,y,heroX,heroY);
    dab(ctx,silver,x,y-7,16,27,gleam*.28);
    dab(ctx,silver,x,y,9,12,gleam*.66);
  }
}

const painters={
  'thanh-tam':drawPineCurrents,'van-diep':drawOrchard,'ngan-nguyet':drawMoonDew
};

export function drawGroveRearQi(ctx,tree,time) {
  ctx.save();
  ctx.translate(tree.x,tree.y);
  ctx.imageSmoothingEnabled=true;
  painters[tree.id](ctx,tree,time,false,0,0);
  ctx.restore();
}

export function drawGroveFrontQi(ctx,tree,heroX,heroY,time) {
  ctx.save();
  ctx.imageSmoothingEnabled=true;
  painters[tree.id](ctx,tree,time,true,heroX,heroY);
  ctx.restore();
}
