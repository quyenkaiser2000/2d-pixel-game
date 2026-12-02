import {pixel} from '../../engine/pixels.js';

function clipBand(ctx,{x,y,rx,ry,deckX,deckY},outer,inner) {
  ctx.beginPath();
  ctx.ellipse(x,y,rx+outer,ry+outer,0,0,Math.PI*2);
  ctx.moveTo(x+deckX+inner,y);
  ctx.ellipse(x,y,deckX+inner,deckY+inner,0,0,Math.PI*2);
  ctx.clip('evenodd');
}

export function drawPondWalks(ctx,pond,walks,{floor,trim,joint}) {
  // The top fills the openings in the coping. Tread joints and trim stop at the wet span.
  ctx.save();
  clipBand(ctx,pond,7,-7);
  for(const {x,y,w,h} of walks) pixel(ctx,x,y,w,h,floor);
  ctx.restore();

  ctx.save();
  clipBand(ctx,pond,-2,2);
  for(const {x,y,w,h} of walks) {
    const eastWest=Math.abs(x+w/2-pond.x)/pond.rx>Math.abs(y+h/2-pond.y)/pond.ry;
    if(eastWest) {
      pixel(ctx,x,y,w,3,trim);
      pixel(ctx,x,y+h-3,w,3,trim);
      for(let px=x+8;px<x+w;px+=14) pixel(ctx,px,y+3,1,h-6,joint);
    } else {
      pixel(ctx,x,y,3,h,trim);
      pixel(ctx,x+w-3,y,3,h,trim);
      for(let py=y+8;py<y+h;py+=13) pixel(ctx,x+3,py,w-6,1,joint);
    }
  }
  ctx.restore();
}
