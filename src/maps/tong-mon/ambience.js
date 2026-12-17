import {drawStaticSprite} from './static-sprite.js';
import {canvas} from '../../engine/pixels.js';
import {ascentLamps,entranceCourt,entranceGateY} from './ascent-layout.js';
import {outline,wash} from './inlay-art.js';
import {drawMoonDetails} from './moon-art.js';
import {drawTransitStone} from './transit-array.js';
import {drawAscentInlays,peakInlays,stairGlow} from './peak-inlays.js';
import {ascentArtBounds,drawAscent} from './mountain-art.js';
import {courtArenaLayer} from './court-arena.js';
import {courtGardenLayers} from './court-gardens.js';
import {courtInlays} from './court-inlays.js';

const moonBounds={x:2260,y:435,w:605,h:445};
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


function overlaps(view,bounds) {
  return view.x<bounds.x+bounds.w && view.x+view.w>bounds.x &&
    view.y<bounds.y+bounds.h && view.y+view.h>bounds.y;
}

export function createSectAmbience(land) {
  const layers=[
    ...peakInlays,
    ...[...courtInlays,courtArenaLayer,...courtGardenLayers].map(layer=>({...layer,court:true})),
    {bounds:ascentArtBounds,paint:drawGateGround,motion:stairGlow,scale:2},
    {bounds:moonBounds,paint:g=>drawMoonDetails(g),scale:2}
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
        layer.paint(art,land);
      }
      ctx.save();
      if(scale>1) ctx.imageSmoothingEnabled=layer.court || ctx.getTransform().a<scale;
      drawStaticSprite(ctx,layer.image,bounds.x,bounds.y,bounds.w,bounds.h);
      ctx.restore();
      if(!reduced && !(reduceCourt && layer.court) && (!layer.motionBounds || overlaps(view,layer.motionBounds)))
        layer.motion?.(ctx,time);
    }
  }
  return {drawGround};
}
