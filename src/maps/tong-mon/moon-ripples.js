import {canvas} from '../../engine/pixels.js';
import {artFrame,artTime} from '../../engine/art-cache.js';
import {moonPitch} from './moon-layout.js';
import {moonWaterline} from './moon-lake-rim.js';

// A few extra pixels around the waterline for tilted reflection samples.
// The finished layer is clipped to the coping, never to this rectangle.
export const lakeBounds={x:2400,y:568,w:324,h:176,density:1.5};
const {x:left,y:top,w,h,density}=lakeBounds;
const width=w*density,height=h*density,rate=30;

// Skip dry margins but fill both bays in one span. The clip on the
// destination canvas resolves gaps and the exact subpixel waterline.
function spans() {
  const rows=Array.from({length:height},(_,y)=>({y,lo:width,hi:0}));
  for(let y=0;y<height;y++) {
    const v=top+(y+.5)/density,cuts=[];
    for(let i=0;i<moonWaterline.length;i++) {
      const [a,b]=moonWaterline[i],[c,d]=moonWaterline.at(i-1);
      if((b>v)!==(d>v)) cuts.push((a+(c-a)*(v-b)/(d-b)-left)*density);
    }
    if(!cuts.length) continue;
    const lo=Math.floor(Math.min(...cuts))-3,hi=Math.ceil(Math.max(...cuts))+3;
    for(let j=y-1;j<=y+1;j++) {
      rows[j].lo=Math.min(rows[j].lo,lo);
      rows[j].hi=Math.max(rows[j].hi,hi);
    }
  }
  return rows.filter(row=>row.hi>row.lo);
}

export function wakeRadius(radius,age) {
  return radius*(1-(1-age)**2);
}

const tableSize=2048,mask=tableSize-1,turn=tableSize/(2*Math.PI);
const wave=Float32Array.from({length:tableSize},(_,i)=>Math.sin(i/turn));

// A drop has a short attack, then two travelling crests which flatten as
// their circumference grows. Accumulate their slopes before sampling light.
function disturb(slopes,x,y,radius,age) {
  if(age>=1) return;
  const r=wakeRadius(radius,age)*density;
  const strength=Math.min(1,age*14)*(1-age)**1.35;
  const cx=(x-left)*density,cy=(y-top)*density;
  const reach=r+5;
  for(let j=Math.max(0,Math.floor(cy-reach*moonPitch));j<=Math.min(height-1,cy+reach*moonPitch);j++) {
    const v=(j-cy)/moonPitch;
    const half=Math.sqrt(Math.max(0,reach*reach-v*v));
    for(let i=Math.max(0,Math.ceil(cx-half));i<=Math.min(width-1,cx+half);i++) {
      const u=i-cx,d=Math.sqrt(u*u+v*v),q=d-r;
      if(q< -10 || q>4) continue;
      const slope=q*Math.exp(-q*q*.48)+.5*(q+5)*Math.exp(-.39*(q+5)**2);
      slopes[j*width+i]+=slope*strength*(v-.26*u)/Math.max(d,1)*3.1;
    }
  }
}

// Shared by the background renderer and the synchronous fallback.
export function createLakeSampler(source,drops) {
  const slopes=new Float32Array(width*height),rows=spans();
  return (out,t)=>{
    slopes.fill(0);
    for(const [x,y,period,phase,radius] of drops) disturb(slopes,x,y,radius,(t/period+phase)%1*period/3.1);
    for(let row=0;row<rows.length;row++) {
      const {y,lo,hi}=rows[row],depth=y/density;
      // Oblique wave fronts of different lengths. The long swell carries
      // the short ripples, so highlights don't shear across a whole row.
      const wind=turn*(depth*.446-1.17*t),cross=turn*(depth*1.08+.94*t);
      const fine=turn*(depth*2.32-1.64*t),slow=turn*(depth*.19+.55*t);
      const reach=.42+.67*y/height;
      for(let x=lo;x<hi;x++) {
        const i=y*width+x;
        const a=wave[(wind+x*13)&mask],b=wave[(cross-x*27+155*a)&mask];
        const c=wave[(fine+x*43-248*b)&mask],d=wave[(slow-x*9)&mask];
        const ripple=slopes[i];
        const u=x+(a*.94-b*.64+c*.74+.55*d+.46*ripple)*reach*density;
        const v=y+(.37*a+.68*b+.48*c+.13*d+ripple)*reach*density;
        // Four-bit subpixel weights total 256. Red and blue can share
        // one multiply without bleeding into each other at full white.
        const ix=u|0,iy=v|0,dx=(u*16)&15,dy=(v*16)&15;
        const p=iy*width+ix,q=p+width;
        const tl=source[p],tr=source[p+1],bl=source[q],br=source[q+1];
        const w0=(16-dx)*(16-dy),w1=dx*(16-dy),w2=(16-dx)*dy,w3=dx*dy;
        const rb=((tl&0xff00ff)*w0+(tr&0xff00ff)*w1+(bl&0xff00ff)*w2+(br&0xff00ff)*w3)>>>8;
        const green=((tl&0xff00)*w0+(tr&0xff00)*w1+(bl&0xff00)*w2+(br&0xff00)*w3)>>>16;
        const spec=Math.max(0,.39*a+.61*b+.59*c+.24*d-1.02);
        const light=spec*spec*154+ripple*54+3*(b+c);
        const k=i*4;
        out[k]=(rb&255)+light*.73;
        out[k+1]=green+light;
        out[k+2]=(rb>>>16)+light;
        out[k+3]=255;
      }
    }
  };
}

// Read the local reflection texture once, never the game canvas. The
// worker borrows a single buffer to prepare the next frame while this
// frame is on screen. No queue can accumulate when the camera moves away.
export function createLakeWaves(paint,drops) {
  const surface=canvas(width,height);
  const g=surface.getContext('2d',{willReadFrequently:true});
  g.setTransform(density,0,0,density,-left*density,-top*density);
  paint(g);
  const source=new Uint32Array(g.getImageData(0,0,width,height).data.buffer);
  const frame=g.createImageData(width,height),sample=createLakeSampler(source,drops);
  let previous,worker,started=false,ready=false,next,buffer;
  function dispose() {
    worker?.terminate();
    worker=next=buffer=undefined;
    ready=false;
  }
  function start() {
    started=true;
    if(typeof Worker==='undefined') return;
    try {
      worker=new Worker(new URL('./moon-ripples-worker.js',import.meta.url),{type:'module'});
      worker.onmessage=({data})=>{
        if(data.ready) {
          ready=true;
          buffer=new Uint8ClampedArray(frame.data.length);
        } else next=data;
      };
      worker.onerror=e=>{e.preventDefault();dispose();};
      worker.postMessage({source,drops});
    } catch { dispose(); }
  }
  function draw(ctx,time,reduced) {
    const key=reduced?-1:artFrame(time,rate);
    if(!started && !reduced) start();
    const seek=previous===undefined || previous<0 || key<previous || key-previous>rate/4;
    if(next && (key>=next.key || seek)) {
      buffer=next.out;
      if(!seek && next.key>previous) {
        g.putImageData(new ImageData(buffer,width,height),0,0);
        previous=next.key;
      }
      next=undefined;
    }
    if(previous!==key && (reduced || seek || !ready)) {
      sample(frame.data,reduced?1.8:artTime(key,rate));
      g.putImageData(frame,0,0);
      previous=key;
    }
    if(ready && buffer && !reduced) {
      worker.postMessage({key:key+1,time:artTime(key+1,rate),out:buffer},[buffer.buffer]);
      buffer=undefined;
    }
    ctx.imageSmoothingEnabled=ctx.getTransform().a<density;
    ctx.drawImage(surface,left,top,w,h);
  }
  return {draw,dispose};
}
