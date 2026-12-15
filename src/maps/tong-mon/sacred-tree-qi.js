import {canvas,clamp,pixel,polygon} from '../../engine/pixels.js';
import {TAU} from './inlay-art.js';
import {moonLake} from './moon-layout.js';
import {artFrame,artTime,createArtCache} from '../../engine/art-cache.js';

function glow(colors) {
  const image=canvas(48,48),ctx=image.getContext('2d');
  const light=ctx.createRadialGradient(24,24,0,24,24,24);
  colors.forEach((color,i)=>light.addColorStop([0,.26,.58,1][i],color));
  ctx.fillStyle=light;
  ctx.fillRect(0,0,48,48);
  return image;
}

let jade,gold,silver,leafSprites;
const fadeInOut=t=>Math.sin(Math.PI*t);
const spriteY=(tree,v)=>tree.anchor-(1-v)*tree.h;
const spriteX=(tree,u)=>(tree.spriteLeft ?? -tree.w/2)+u*tree.w;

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

const orchardPeriod=20;
const orchardLeaves=[
  {branch:[.23,.56],start:1,life:8.4,drift:-28,ground:5,phase:.7,size:8,front:true},
  {branch:[.79,.42],start:4.6,life:9.8,drift:29,ground:-2,phase:2.3,size:7,front:false},
  {branch:[.90,.44],start:8.3,life:8.8,drift:23,ground:7,phase:3.7,size:8,front:true},
  {branch:[.40,.41],start:14.1,life:8.2,drift:-37,ground:11,phase:1.2,size:7,front:true},
  {branch:[.13,.59],start:17.6,life:9.4,drift:-15,ground:4,phase:4.2,size:7,front:false}
];
const orchardMotes=[
  [-59,-33,.05],[-31,-17,.37],[22,-24,.65],[51,-30,.87],[8,-27,.54]
];

function orchardLeafSprite(mid,rim) {
  const image=canvas(10,6),ctx=image.getContext('2d');
  polygon(ctx,'#665735',[[0,3],[2,2],[4,0],[7,0],[9,2],[8,4],[5,5],[2,4]]);
  polygon(ctx,mid,[[1,3],[3,2],[5,1],[9,2],[7,4],[4,4]]);
  pixel(ctx,4,1,3,1,rim);
  pixel(ctx,2,3,4,1,'#c2a366');
  return image;
}

function drawOrchard(ctx,tree,time,front,heroX,heroY) {
  const phase=(time%orchardPeriod+orchardPeriod)%orchardPeriod;
  if(!front) {
    gold??=glow(['#e6cf8e','#bea25e7d','#b2895030','#b2895000']);
    const breath=.5+.5*Math.cos(phase*TAU/orchardPeriod);
    dab(ctx,gold,-36,-25,38,25,.065+.07*breath);
    dab(ctx,gold,27,-17,32,20,.07+.05*(1-breath));
  }
  if(front || !tree.drawCanopyBody) {
    for(const [baseX,baseY,offset] of orchardMotes) {
      const t=(phase/orchardPeriod*2+offset)%1;
      const x=baseX+9*t+4*Math.sin(t*TAU+offset),y=baseY-t*25;
      ctx.globalAlpha=fadeInOut(t)*.33*clarity(x,y,heroX,heroY);
      pixel(ctx,x,y,1.5,1.5,'#e2cd89');
    }
  }
  leafSprites??=[orchardLeafSprite('#b28b46','#d3ad62'),orchardLeafSprite('#a29351','#c3af67')];
  for(const [i,leaf] of orchardLeaves.entries()) {
    if(tree.drawCanopyBody && leaf.front!==front) continue;
    const t=((phase-leaf.start+orchardPeriod)%orchardPeriod)/leaf.life;
    if(t>=1) continue;
    const [u,v]=leaf.branch;
    const flutter=t*TAU*1.65+leaf.phase;
    const x=spriteX(tree,u)+leaf.drift*t+Math.sin(flutter)*13*Math.sin(Math.PI*t);
    const y0=spriteY(tree,v);
    const y=y0+(leaf.ground-y0)*t*(.72+.28*t);
    const fade=clamp(t*9,0,1)*clamp((1-t)*7,0,1)*clarity(x,y,heroX,heroY);
    ctx.save();
    ctx.translate(Math.round(x),Math.round(y));
    ctx.rotate(.6+Math.sin(flutter)*.66);
    ctx.imageSmoothingEnabled=false;
    const thickness=2.3+2.2*Math.abs(Math.cos(flutter));
    dab(ctx,leafSprites[i%2],0,0,leaf.size,thickness,fade*(front?.89:.67));
    ctx.restore();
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

// The pine's currents are a few hundred soft dabs. They are redrawn into a
// copy a few times a second, and whenever the hero moves near enough to thin them.
export function pineBounds(tree) {
  const half=Math.max(tree.w*.45+45,tree.planter.rx*1.03+45),top=tree.h*.85+60;
  return {left:-half,top:-top,width:half*2,height:top+60};
}
const pineCaches=new WeakMap();
// The pine straddles two camera zones. Keep the original pixel phase while
// avoiding hundreds of rotated glows on the far side of the tree.
function pineCache(ctx,tree,front,bounds) {
  const {a,b,c,d,e,f}=ctx.getTransform();
  const {left,top,width,height}=bounds;
  let x=left,y=top,right=x+width,bottom=y+height;
  if(a>0 && d>0 && !b && !c) {
    x=Math.max(x,-e/a);
    y=Math.max(y,-f/d);
    right=Math.min(right,(ctx.canvas.width-e)/a);
    bottom=Math.min(bottom,(ctx.canvas.height-f)/d);
    if(right<=x || bottom<=y) return;
  }
  let caches=pineCaches.get(tree);
  if(!caches) pineCaches.set(tree,caches=[{},{}]);
  const area=caches[front?1:0];
  if(!area.draw || x<area.x || y<area.y || right>area.right || bottom>area.bottom) {
    const pad=32;
    area.x=Math.max(left,x-pad);
    area.y=Math.max(top,y-pad);
    area.right=Math.min(left+width,right+pad);
    area.bottom=Math.min(top+height,bottom+pad);
    const region={left:area.x,top:area.y,width:area.right-area.x,height:area.bottom-area.y};
    if(area.draw) area.draw.setBounds(region);
    else area.draw=createArtCache(region);
  }
  return area.draw;
}

function paintQi(ctx,tree,time,front,heroX,heroY) {
  if(tree.id!=='thanh-tam') {
    painters[tree.id](ctx,tree,time,front,heroX,heroY);
    return;
  }
  const frame=artFrame(time);
  // The hero only thins the front currents, from behind the trunk and within
  // about 100 units of them (see clarity).
  const bounds=pineBounds(tree);
  const {left,top,width}=bounds;
  const near=front && heroY<0 && heroX>left-100 && heroX<left+width+100 && heroY>top-110;
  const key=near?frame+':'+Math.round(heroX)+':'+Math.round(heroY):frame;
  pineCache(ctx,tree,front,bounds)?.(ctx,key,g=>{
    g.imageSmoothingEnabled=true;
    drawPineCurrents(g,tree,artTime(frame),front,heroX,heroY);
  });
}

export function drawGroveRearQi(ctx,tree,time) {
  ctx.save();
  ctx.translate(tree.x,tree.y);
  ctx.imageSmoothingEnabled=true;
  paintQi(ctx,tree,time,false,0,0);
  ctx.restore();
}

export function drawGroveFrontQi(ctx,tree,heroX,heroY,time) {
  ctx.save();
  ctx.imageSmoothingEnabled=true;
  paintQi(ctx,tree,time,true,heroX,heroY);
  ctx.restore();
}
