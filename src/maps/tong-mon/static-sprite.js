import {canvas} from '../../engine/pixels.js';

// Tiny repeated ornaments should not need a new raster on each step of a
// camera zoom. Keep one high-density original per design, shared by instances.
export function smallSprite(width,above,below,paint,{density=4,smooth:filter=true}={}) {
  const height=above+below;
  let image;
  return (ctx,x,y)=>{
    if(!image) {
      image=canvas(width*density,height*density);
      const g=image.getContext('2d');
      g.setTransform(density,0,0,density,image.width/2,above*density);
      paint(g);
    }
    const smooth=ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled=filter;
    ctx.drawImage(image,x-width/2,y-above,width,height);
    ctx.imageSmoothingEnabled=smooth;
  };
}

// Keep one raster per immutable source. Camera translation is snapped to whole
// screen pixels, so even while walking the original sampling grid is preserved.
const copies=new WeakMap();
const resident=new Set();
let pixels=0;
function release(entry) {
  if(!resident.delete(entry)) return;
  pixels-=entry.image.width*entry.image.height;
  entry.image=null;
}
export function drawStaticSprite(ctx,image,x,y,w,h,owner=image) {
  const {a,b,c,d,e,f}=ctx.getTransform();
  const width=Math.ceil(w*a)+2,height=Math.ceil(h*d)+2;
  if(b || c || a<=0 || d!==a || !Number.isInteger(e) || !Number.isInteger(f) ||
     !ctx.imageSmoothingEnabled || width*height>2000000 || (owner===image && image.width<=width)) {
    ctx.drawImage(image,x,y,w,h);
    return;
  }
  let entry=copies.get(owner);
  const smooth=ctx.imageSmoothingEnabled,quality=ctx.imageSmoothingQuality;
  if(!entry || entry.scale!==a || entry.smooth!==smooth || entry.quality!==quality ||
     x!==entry.x || y!==entry.y || w!==entry.w || h!==entry.h) {
    release(entry);
    copies.set(owner,{scale:a,smooth,quality,x,y,w,h});
    ctx.drawImage(image,x,y,w,h);
    return;
  }
  const left=Math.floor(x*a)-1,top=Math.floor(y*a)-1;
  if(!entry.image) {
    const surface=canvas(width,height),g=surface.getContext('2d');
    g.imageSmoothingEnabled=smooth;
    g.imageSmoothingQuality=quality;
    g.setTransform(a,0,0,d,-left,-top);
    g.drawImage(image,x,y,w,h);
    entry.image=surface;
    pixels+=width*height;
    // Limit cached RGBA rasters to about 48 MiB across all islands.
    while(pixels>12582912) release(resident.values().next().value);
  }
  resident.delete(entry);
  resident.add(entry);
  ctx.save();
  ctx.setTransform(1,0,0,1,0,0);
  ctx.drawImage(entry.image,left+e,top+f);
  ctx.restore();
}
