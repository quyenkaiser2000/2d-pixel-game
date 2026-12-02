import {pixel} from '../../engine/pixels.js';

const brickHash=(x,y)=>{let h=(x*374761393+y*668265263)|0;h=(h^(h>>>13))*1274126177|0;return((h^(h>>>16))>>>0)/4294967296;};
export function drawBrick(ctx,px,py,tiles) {
  pixel(ctx,px,py,46,14,tiles[Math.floor(brickHash(px,py)*4)]);
  pixel(ctx,px+1,py,44,1,'#fff8d969');
  pixel(ctx,px,py+13,46,1,'#2d4f5a55');
  pixel(ctx,px+45,py,1,14,'#2d4f5a40');
  pixel(ctx,px,py+1,1,12,'#ffffff30');
}

function clipBand(ctx,{x,y,rx,ry,deckX,deckY},outer,inner) {
  ctx.beginPath();
  ctx.ellipse(x,y,rx+outer,ry+outer,0,0,Math.PI*2);
  ctx.moveTo(x+deckX+inner,y);
  ctx.ellipse(x,y,deckX+inner,deckY+inner,0,0,Math.PI*2);
  ctx.clip('evenodd');
}

export function drawPondWalks(ctx,pond,walks,{floor,trim,joint,tiles}) {
  pond={...pond,tiles};
  // The top fills the openings in the coping. Tread joints and trim stop at the wet span.
  ctx.save();
  clipBand(ctx,pond,7,tiles?-14:-7);
  for(const {x,y,w,h} of walks) {
    pixel(ctx,x,y,w,h,tiles?joint:floor);
    if(!tiles) continue;
    ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
    const gridTop=pond.y-pond.deckY;
    for(let py=gridTop+15*Math.floor((y-gridTop)/15);py<y+h;py+=15) {
      const row=Math.round((py-gridTop)/15), x0=pond.x-pond.deckX-24*(((row%2)+2)%2);
      for(let px=x0+48*Math.floor((x-x0)/48);px<x+w;px+=48) drawBrick(ctx,px,py,tiles);
    }
    ctx.restore();
  }
  ctx.restore();

  ctx.save();
  clipBand(ctx,pond,-2,2);
  for(const {x,y,w,h} of walks) {
    const eastWest=Math.abs(x+w/2-pond.x)/pond.rx>Math.abs(y+h/2-pond.y)/pond.ry;
    if(eastWest) {
      pixel(ctx,x,y,w,3,trim);
      pixel(ctx,x,y+h-3,w,3,trim);
      if(!pond.tiles) for(let px=x+8;px<x+w;px+=14) pixel(ctx,px,y+3,1,h-6,joint);
    } else {
      pixel(ctx,x,y,3,h,trim);
      pixel(ctx,x+w-3,y,3,h,trim);
      if(!pond.tiles) for(let py=y+8;py<y+h;py+=13) pixel(ctx,x+3,py,w-6,1,joint);
    }
  }
  ctx.restore();
}
