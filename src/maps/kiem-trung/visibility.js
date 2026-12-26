import {canvas} from '../../engine/pixels.js';

// One reusable 2x layer for whichever prop is currently hiding an actor.
// The caller has already translated to the foot. Trees use a local Y-up
// frame, stone and metal use projected world units.
let buffer;
export function reveal(g,p,cover,kx,ky,w,above,below,paint){
  const width=w*2,height=(above+below)*2;
  if(!buffer||buffer.width<width||buffer.height<height)
    buffer=canvas(Math.max(900,width),Math.max(928,height));
  const ctx=buffer.getContext('2d');
  ctx.save();
  ctx.setTransform(2,0,0,2,w,above*2);
  // Filtered sampling may touch the neighbouring texels of the last prop.
  ctx.clearRect(-w/2-1,-above-1,w+2,above+below+2);
  paint(ctx);
  ctx.globalCompositeOperation='destination-out';
  ctx.globalAlpha=cover;
  for(const {x,y} of p.spots){
    ctx.save();
    ctx.translate((x-p.x)/kx,(y-p.y-29)/ky);ctx.scale(61/kx,85/ky);
    const gap=ctx.createRadialGradient(0,0,0,0,0,1);
    gap.addColorStop(0,'#000000f5');gap.addColorStop(.42,'#000000ea');
    gap.addColorStop(.72,'#00000069');gap.addColorStop(1,'#00000000');
    ctx.fillStyle=gap;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
  ctx.restore();
  g.imageSmoothingEnabled=true;
  g.drawImage(buffer,0,0,width,height,-w/2,-above,w,above+below);
}
