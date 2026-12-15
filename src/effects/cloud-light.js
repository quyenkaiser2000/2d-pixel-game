import {canvas,clamp,randomFrom} from '../engine/pixels.js';

const wrap=(x,period)=>x-period*Math.floor(x/period);
const ease=x=>x*x*(3-2*x);

// Periodic noise. The same sheet can cross an entire map without ever
// respawning a cloud or jumping at the edge of a camera or terrain tile.
function lattice(random,n) {
  const values=Float32Array.from({length:n*n},()=>random());
  return (u,v)=>{
    const x=wrap(u*n,n),y=wrap(v*n,n);
    const ix=Math.floor(x),iy=Math.floor(y);
    const right=(ix+1)%n,row=iy*n,next=(iy+1)%n*n;
    const fx=ease(x-ix),fy=ease(y-iy);
    return (values[row+ix]*(1-fx)+values[row+right]*fx)*(1-fy)+
      (values[next+ix]*(1-fx)+values[next+right]*fx)*fy;
  };
}

export function vaporNoise(seed) {
  const random=randomFrom(seed),warp=lattice(random,3);
  const low=lattice(random,5),mid=lattice(random,10),high=lattice(random,23),fine=lattice(random,48);
  return (u,v)=>{
    const a=u+warp(v,u)*.081,b=v+warp(u,v)*.123;
    return low(a,b)*.53+mid(a,b)*.26+high(a,b)*.145+fine(a,b)*.065;
  };
}

// Keep a CPU copy only of the opacity. Shafts and water highlights sample
// the same bilinear filter as the canvas, including the seam between tiles.
export function makeCloudMask(seed,width=192,height=100) {
  const noise=vaporNoise(seed);
  const data=new Uint8ClampedArray(width*height);
  for(let y=0;y<height;y++) for(let x=0;x<width;x++) {
    const density=noise((x+.5)/width,(y+.5)/height);
    data[y*width+x]=255*ease(clamp((density-.344)*2.95,0,1));
  }
  return {width,height,data};
}

export function sampleCloud({width,height,data},u,v) {
  const x=wrap(u*width-.5,width),y=wrap(v*height-.5,height);
  const ix=Math.floor(x),iy=Math.floor(y),dx=x-ix,dy=y-iy;
  const a=iy*width,b=(iy+1)%height*width,j=(ix+1)%width;
  return ((data[a+ix]*(1-dx)+data[a+j]*dx)*(1-dy)+(data[b+ix]*(1-dx)+data[b+j]*dx)*dy)/255;
}

export function repeatingLayer(image,w,h) {
  const patterns=new WeakMap();
  return (g,bounds,x,y,alpha)=>{
    if(!patterns.has(g)) patterns.set(g,g.createPattern(image,'repeat'));
    const left=wrap(x,w),top=wrap(y,h),sx=w/image.width,sy=h/image.height;
    g.save();
    g.globalAlpha=alpha;
    g.imageSmoothingEnabled=true;
    g.translate(left,top);
    g.scale(sx,sy);
    g.fillStyle=patterns.get(g);
    g.fillRect((bounds.x-left-2)/sx,(bounds.y-top-2)/sy,(bounds.width+4)/sx,(bounds.height+4)/sy);
    g.restore();
  };
}

// Use the same world grid for the distant clouds and the veil in front of
// the scenery. A zoom change inside a 128 px bucket reuses the same buffer.
// `blend: 'lighter'` is for light that is additive throughout: it sums the same way
// in the buffer as on the scene, and the buffer is then added on top.
export function createSoftLayer(paint,{blend='source-over'}={}) {
  const buffer=canvas(1,1),g=buffer.getContext('2d');
  return (ctx,b,sky,hero)=>{
    const step=2,left=Math.floor(b.x/step)-1,top=Math.floor(b.y/step)-1;
    const w=Math.ceil(b.width/step)+3,h=Math.ceil(b.height/step)+3;
    if(buffer.width<w) buffer.width=Math.ceil(w/128)*128;
    if(buffer.height<h) buffer.height=Math.ceil(h/128)*128;
    g.save();
    g.clearRect(0,0,w,h);
    g.translate(-left,-top);
    g.scale(1/step,1/step);
    paint(g,b,sky,hero);
    g.restore();
    ctx.save();
    ctx.imageSmoothingEnabled=true;
    ctx.globalCompositeOperation=blend;
    ctx.drawImage(buffer,0,0,w,h,left*step,top*step,w*step,h*step);
    ctx.restore();
  };
}

function shadowSheet(seed,w,h,vx,vy,opacity,ambient=0) {
  const mask=makeCloudMask(seed);
  const image=canvas(mask.width,mask.height),g=image.getContext('2d');
  const tex=g.createImageData(mask.width,mask.height);
  for(let i=0;i<mask.data.length;i++) {
    tex.data[i*4]=9;
    tex.data[i*4+1]=18;
    tex.data[i*4+2]=53;
    tex.data[i*4+3]=ambient*255+(1-ambient)*opacity*mask.data[i];
  }
  g.putImageData(tex,0,0);
  return {mask,w,h,vx,vy,opacity,paint:repeatingLayer(image,w,h)};
}

export function createCloudLight(seed,ambient) {
  const high=shadowSheet(seed,1344,686,12,1.1,.31,ambient);
  const low=shadowSheet(seed+731,797,407,18,2.7,.145);
  return (time,reduced)=>{
    const t=reduced?0:time;
    const strength=reduced?.55:1;
    const x1=t*high.vx,y1=t*high.vy,x2=t*low.vx,y2=t*low.vy;
    return {
      time:t,reduced,
      sunlightAt(x,y) {
        return (1-strength*high.opacity*sampleCloud(high.mask,(x-x1)/high.w,(y-y1)/high.h))*
          (1-strength*low.opacity*sampleCloud(low.mask,(x-x2)/low.w,(y-y2)/low.h));
      },
      drawGround(g,bounds) {
        high.paint(g,bounds,x1,y1,strength);
      },
      drawCanopy(g,bounds) {
        low.paint(g,bounds,x2,y2,strength);
      }
    };
  };
}
