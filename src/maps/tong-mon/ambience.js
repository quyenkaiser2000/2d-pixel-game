import {canvas,detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {ascentLamps,entranceCourt} from './ascent-layout.js';
import {beveled,outline,path,wash} from './inlay-art.js';
import {moonLake,moonWaterAt} from './moon-layout.js';
import {drawTransitStone} from './transit-array.js';
import {drawAscentInlays,peakInlays,stairGlow} from './peak-inlays.js';
import {ascentArtBounds,drawAscent} from './mountain-art.js';
import {ritual,ritualPondOutline,ritualPonds} from './plaza-layout.js';
import {drawRitualPlatform} from './ritual-array.js';

const ritualBounds={x:1395,y:825,w:610,h:305};
const moonBounds={x:2280,y:438,w:585,h:440};
export function drawGateGround(ctx) {
  drawAscent(ctx);
  drawAscentInlays(ctx);
  const {y,h}=entranceCourt;
  wash(ctx,1545,1955,119,111,'#143d404d');
  wash(ctx,1820,1960,110,109,'#143d404d');

  for(const side of [-1,1]) {
    const inner=1700+side*55,outer=1700+side*148;
    const rim=[[inner,y+9],[outer,y+9],[outer+side*10,y+19],[outer+side*10,1946]];
    const front=[[inner,y+h-8],[outer,y+h-8],[outer+side*10,y+h-18],[outer+side*10,1981]];
    for(const points of [rim,front]) {
      outline(ctx,points,'#294743',5,false);
      outline(ctx,points,'#daba7b',1,false);
    }
  }
  for(const side of [-1,1]) {
    const x=1700+side*112;
    for(const y of [1931,2013]) {
      const turn=side*19;
      outline(ctx,[[x-turn,y],[x,y],[x,y+5],[x-turn*.5,y+5],[x-turn*.5,y+2]],'#405d52',2,false);
    }
    wash(ctx,1700+side*74,1943,38,12,'#132e32a8');
  }
  drawTransitStone(ctx);
  for(const [px,py] of ascentLamps) wash(ctx,px,py,40,17,'#46e8bc54');
  for(const side of [-1,1]) wash(ctx,1700+side*51,1941,34,21,'#efbd7354');
}

function waterRim(ctx,pond) {
  outline(ctx,ritualPondOutline(pond,3),'#293f41a8',3);
  outline(ctx,ritualPondOutline(pond,5),'#c2af79ba');
  ctx.save();
  path(ctx,ritualPondOutline(pond,7));
  ctx.clip();
  wash(ctx,pond.x-28,pond.y-65,105,136,'#479d95a0');
  wash(ctx,pond.x+40,pond.y+39,92,118,'#101e475d');
  const random=randomFrom(pond.x);
  for(let i=0;i<33;i++) {
    const x=pond.x-64+random()*128,y=pond.y-93+random()*186;
    detailLine(ctx,x-2,y+2,x+6+random()*20,y,i%3?'#a4dfc83f':'#d4e9bc50');
  }
  ctx.restore();
}

function drawRitualGround(ctx) {
  const {x}=ritual;
  for(const pond of ritualPonds) waterRim(ctx,pond);
  for(const side of [-1,1]) {
    const px=x+side*97;
    pixel(ctx,px-3,868,6,206,'#5b77735c');
    pixel(ctx,px,868,1,206,'#f1d08d9c');
    for(const py of [887,923,1020,1056]) {
      const tile=beveled(px,py,7,5,3);
      polygon(ctx,'#3c646270',tile);
      outline(ctx,tile,'#c6b586');
    }
  }
  drawRitualPlatform(ctx);
}

function drawMoonGround(ctx) {
  ctx.save();
  path(ctx,moonLake);
  ctx.clip();
  wash(ctx,2572,624,182,122,'#1b355dbe');
  wash(ctx,2654,626,108,113,'#9cbdf04f');
  const random=randomFrom(6931);
  for(let i=0;i<88;i++) {
    const px=2414+random()*304,py=579+random()*161;
    if(!moonWaterAt(px,py)) continue;
    pixel(ctx,px,py,3+random()*17,1,i%5?'#a2c8e149':'#d6e5ed80');
  }
  ctx.restore();
  outline(ctx,moonLake,'#cde0dd90',1.4);
  for(const [px,py] of [[2428,690],[2676,714],[2710,668],[2474,591]]) {
    for(let i=0;i<3;i++) {
      const tx=px+i*6,ty=py+Math.sin(i*3)*4;
      ellipse(ctx,'#2c606c',tx,ty,4,2);
      ellipse(ctx,'#85b3ad',tx-1,ty-1,3,1);
      if(i===1) {
        pixel(ctx,tx-2,ty-4,4,2,'#d6bdda');
        pixel(ctx,tx,ty-5,1,2,'#f4eadf');
      }
    }
  }
}

function overlaps(view,bounds) {
  return view.x<bounds.x+bounds.w && view.x+view.w>bounds.x &&
    view.y<bounds.y+bounds.h && view.y+view.h>bounds.y;
}

export function createSectAmbience() {
  const layers=[
    ...peakInlays,
    {bounds:ascentArtBounds,paint:drawGateGround,motion:stairGlow,scale:2},
    {bounds:ritualBounds,paint:drawRitualGround},
    {bounds:moonBounds,paint:drawMoonGround}
  ].map(layer=>({...layer,image:null}));
  function drawGround(ctx,x,y,w,h,time,reduced) {
    const view={x,y,w,h};
    for(const layer of layers) {
      const {bounds,scale=1}=layer;
      if(!overlaps(view,bounds)) continue;
      if(!layer.image) {
        layer.image=canvas(bounds.w*scale,bounds.h*scale);
        const art=layer.image.getContext('2d');
        art.scale(scale,scale);
        art.translate(-bounds.x,-bounds.y);
        layer.paint(art);
      }
      ctx.save();
      if(scale>1) ctx.imageSmoothingEnabled=ctx.getTransform().a<scale;
      ctx.drawImage(layer.image,bounds.x,bounds.y,bounds.w,bounds.h);
      ctx.restore();
      if(!reduced) layer.motion?.(ctx,time);
    }
  }
  return {drawGround};
}
