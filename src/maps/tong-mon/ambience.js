import {drawStaticSprite} from './static-sprite.js';
import {canvas,ellipse,pixel,randomFrom} from '../../engine/pixels.js';
import {artFrame,artTime,createArtCache} from '../../engine/art-cache.js';
import {ascentLamps,entranceCourt,entranceGateY} from './ascent-layout.js';
import {outline,path,wash} from './inlay-art.js';
import {moonLake,moonWaterAt} from './moon-layout.js';
import {drawTransitStone} from './transit-array.js';
import {drawAscentInlays,peakInlays,stairGlow} from './peak-inlays.js';
import {ascentArtBounds,drawAscent} from './mountain-art.js';
import {courtArenaLayer} from './court-arena.js';
import {courtGardenLayers} from './court-gardens.js';
import {courtInlays} from './court-inlays.js';

const moonBounds={x:2280,y:438,w:585,h:440};
export function drawGateGround(ctx) {
  drawAscent(ctx);
  drawAscentInlays(ctx);
  const {y,h}=entranceCourt;
  wash(ctx,1545,entranceGateY+15,119,111,'#143d404d');
  wash(ctx,1820,entranceGateY+20,110,109,'#143d404d');

  for(const side of [-1,1]) {
    const inner=1700+side*55,outer=1700+side*148;
    const rim=[[inner,y+9],[outer,y+9],[outer+side*10,y+19],[outer+side*10,y+37]];
    const front=[[inner,y+h-8],[outer,y+h-8],[outer+side*10,y+h-18],[outer+side*10,y+72]];
    for(const points of [rim,front]) {
      outline(ctx,points,'#294743',5,false);
      outline(ctx,points,'#daba7b',1,false);
    }
  }
  for(const side of [-1,1]) {
    const x=1700+side*112;
    for(const py of [y+22,y+h-19]) {
      const turn=side*19;
      outline(ctx,[[x-turn,py],[x,py],[x,py+5],[x-turn*.5,py+5],[x-turn*.5,py+2]],'#405d52',2,false);
    }
    wash(ctx,1700+side*74,entranceGateY+3,38,12,'#132e32a8');
  }
  drawTransitStone(ctx);
  for(const [px,py] of ascentLamps) wash(ctx,px,py,40,17,'#46e8bc54');
  for(const side of [-1,1]) wash(ctx,1700+side*51,entranceGateY+1,34,21,'#efbd7354');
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
    ...[...courtInlays,courtArenaLayer,...courtGardenLayers].map(layer=>({...layer,court:true})),
    {bounds:ascentArtBounds,paint:drawGateGround,motion:stairGlow,scale:2},
    {bounds:moonBounds,paint:drawMoonGround}
  ].map(layer=>({...layer,image:null}));
  function drawGround(ctx,x,y,w,h,time,reduced,reduceCourt=reduced) {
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
      if(scale>1) ctx.imageSmoothingEnabled=layer.court || ctx.getTransform().a<scale;
      drawStaticSprite(ctx,layer.image,bounds.x,bounds.y,bounds.w,bounds.h);
      ctx.restore();
      if(!reduced && !(reduceCourt && layer.court) && layer.motion) drawMotion(ctx,layer,view,time);
    }
  }
  // Ánh sáng, sương và đèn chuyển động chậm: vẽ phần đang thấy vào ảnh tạm 20 lần mỗi giây
  // rồi dùng lại giữa hai lần vẽ, thay vì vẽ lại hàng trăm nét và gradient mỗi khung.
  // Ảnh tạm phủ thêm một khoảng quanh màn hình nên đi bộ không phải vẽ lại vì lệch khung nhìn.
  const margin=96, overflow=80;
  function drawMotion(ctx,layer,view,time) {
    if(layer.liveMotion) { layer.motion(ctx,time); return; }
    // Khung riêng đã bao gồm quầng sáng. Các lớp khác chừa thêm mép ngoài.
    const bounds=layer.motionBounds ?? layer.bounds;
    const pad=layer.motionBounds?0:overflow;
    const bx=bounds.x-pad,by=bounds.y-pad;
    const bx1=bounds.x+bounds.w+pad,by1=bounds.y+bounds.h+pad;
    const x0=Math.max(bx,view.x),y0=Math.max(by,view.y);
    const x1=Math.min(bx1,view.x+view.w),y1=Math.min(by1,view.y+view.h);
    if(x1<=x0 || y1<=y0) return;
    let area=layer.motionArea;
    if(!area || x0<area.x || y0<area.y || x1>area.x+area.w || y1>area.y+area.h) {
      const ax=Math.max(bx,Math.floor(x0-margin)),ay=Math.max(by,Math.floor(y0-margin));
      const aw=Math.min(bx1,Math.ceil(x1+margin))-ax,ah=Math.min(by1,Math.ceil(y1+margin))-ay;
      const extent={left:ax,top:ay,width:aw,height:ah};
      if(area) area.cache.setBounds(extent);
      area=layer.motionArea={x:ax,y:ay,w:aw,h:ah,cache:area?.cache ?? createArtCache(extent)};
    }
    const frame=artFrame(time);
    area.cache(ctx,frame,g=>layer.motion(g,artTime(frame)));
  }
  return {drawGround};
}
