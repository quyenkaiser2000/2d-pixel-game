import {canvas,clamp} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {field,fieldNode} from '../tong-mon/terrain-field.js';
import {sampleChannel} from '../snow-river.js';
import {DECK,LAVA,rivers,mapHeight} from './layout.js';
import {terrainHeightAt} from './elevation.js';

const {sin,cos,abs,PI,floor}=Math;
export function heatPulse(x,y,t){
  return .5+.28*sin(t*2.13+x*.019-y*.008)+.15*sin(t*3.27+y*.027)+.07*cos(t*5.8+x*.035);
}

// The transverse coordinate follows the bends of each actual river. Let
// the axis run a little past the end of a survey into its rounded pool.
const axes=rivers.map(points=>{
  const axis=new Float32Array(mapHeight+1);
  for(let y=points[0][0],i=0;y<=points.at(-1)[0];y++){
    if(y>points[i+1][0])i++;
    axis[y]=sampleChannel(y,i,points);
  }
  for(const [y,x,slope] of [points[0],points.at(-1)]){
    if(y===0||y===mapHeight)continue;
    const direction=y===points[0][0]?-1:1;
    for(let i=1;i<=80;i++)axis[y+i*direction]=x+i*direction*slope;
  }
  return axis;
});
export function stream(x,y){
  for(const axis of axes)if(axis[y]&&abs(axis[y]-x)<210)return axis;
}

// Split the lake current at the north tip of the island and reunite it
// under the two bridges. Slow eddies in the small pools spread from the falls.
export function flowAt(x,y){
  const row=Math.round(y),axis=stream(x,row);
  if(axis){
    // Use a one-sided tangent where the river meets the map boundary.
    const lo=axis[row-12]?row-12:row,hi=axis[row+12]?row+12:row;
    const slope=(axis[hi]-axis[lo])/(hi-lo);
    const inv=1/Math.hypot(slope,1);
    return {u:(x-axis[row])*.54,v:y*.42,dx:slope*inv,dy:inv};
  }
  if(x>5540){
    const u=x-6216,v=(y-3240)*1.45,r=Math.max(1,Math.hypot(u,v));
    const side=Math.tanh(u/65);
    // Keep the texture continuous at the forks, without mirroring the same
    // streak on both sides. Skew the travel time with the bearing around
    // the island and soften the cusp where the two currents meet.
    const bearing=Math.atan2(Math.hypot(u,48)-48,-v);
    const offset=u/r;
    return {u:r*.48+offset*(27+12*v/r),v:bearing*156+offset*69,
      dx:-v*side/r,dy:abs(u)/r*.69};
  }
  const u=x-(x<3900?3376:4424),v=(y-742)*1.64,r=Math.max(1,Math.hypot(u,v));
  return {u:x*.36,v:r*.63,dx:u/r*.61,dy:v/r*.38};
}

// Two speeds of melt pass through the same warped coordinates. The hotter
// layer pulls apart the slower dark crust, exposing thin gold seams. Build
// the two seamless noise fields once, then interpolate only their rows.
function noise(u,v,n,m,seed){
  const x=u*n,y=v*m,i=floor(x),j=floor(y);
  const dx=x-i,dy=y-j,a=dx*dx*(3-2*dx),b=dy*dy*(3-2*dy);
  const l=i&(n-1),r=(i+1)&(n-1),p=j&(m-1),q=(j+1)&(m-1);
  return (1-b)*((1-a)*fieldNode(l,p,seed)+a*fieldNode(r,p,seed))+
    b*((1-a)*fieldNode(l,q,seed)+a*fieldNode(r,q,seed));
}
function skin(){
  const crust=new Uint8Array(65536),core=new Uint8Array(65536);
  for(let i=0;i<65536;i++){
    const x=(i&255)/256,y=(i>>8)/256;
    const warp=noise(x,y,8,4,370)-.5;
    const u=x+warp*.153+.034*(noise(x,y,32,16,8)-.5);
    const v=y+.052*noise(x,y,8,8,632);
    const grain=noise(u,v,64,32,908);
    const fold=noise(u,v,16,8,170)*.74+noise(u,v,32,16,928)*.19+grain*.07;
    const seam=Math.max(0,1-abs(fold-.54)*15);
    const dark=Math.max(0,.42-fold);
    crust[i]=clamp(70+seam*94-168*dark+grain*19,0,168);
    core[i]=clamp(noise(u+warp*.06,v,16,8,59)*56+noise(x,y,8,4,55)*28,0,86);
  }
  return {crust,core};
}
const stops=[[36,14,28],[55,19,30],[88,25,32],[124,30,24],[174,39,17],
  [217,56,13],[253,85,12],[255,139,19],[255,192,45],[255,232,120]];
// Five shoreline opacities. Pack RGBA through the native view so one
// palette lookup and one write update a whole pixel on any byte order.
const palette=new Uint32Array(5*256);
const rgba=new Uint8Array(palette.buffer);
for(let i=0;i<256;i++){
  const shade=clamp((i-47)/19,0,8.999),lo=floor(shade);
  for(let k=0;k<5;k++){
    const p=(k*256+i)*4;
    for(let c=0;c<3;c++)
      rgba[p+c]=stops[lo][c]+(stops[lo+1][c]-stops[lo][c])*(shade-lo);
    rgba[p+3]=Math.round((k+1)/5*183);
  }
}
let molten;

// Fade before the toe of the exposed north bank. All tests are against
// the plan, so no animated surface is projected on a deck or on dry land.
export function clearance(at,x,y){
  if(at(x,y)!==LAVA||at(x,y-32)!==LAVA||at(x,y+12)!==LAVA||
     at(x-12,y)!==LAVA||at(x+12,y)!==LAVA)return 0;
  let strength=1;
  for(let n=8;n<=32;n+=8){
    if(at(x-n-12,y)!==LAVA||at(x+n+12,y)!==LAVA||
       at(x,y-n-32)!==LAVA||at(x,y+12+n)!==LAVA)break;
    strength++;
  }
  return strength/5;
}

const resolution=128;
// Faint refraction above the far rim. Sample only the cached background,
// before any actors, railings or combat indicators have entered the frame.
function hotLips(left,top,span,at,high){
  const lips=[];
  for(let i=24;i<span-20;i+=48){
    for(let j=0;j<span;j+=8){
      const x=left+i,y=top+j,k=at(x,y-8);
      if(k===LAVA||k===DECK||at(x,y)!==LAVA||at(x,y+24)!==LAVA)continue;
      lips.push([i,j+high-terrainHeightAt(x,y),fieldNode(x,y,356)*2*PI]);
    }
  }
  return lips;
}
function shimmer(g,source,t,lips){
  g.save();
  for(const [x,y,phase] of lips)for(let i=0;i<4;i++){
    const f=(phase+t*.56+i*.25)%1,v=y+11-46*f;
    if(v<1||v+5>source.height*.5)continue;
    const u=x-15+4*sin(phase+f*9),dx=1.55*sin(phase+t*4+f*8);
    g.globalAlpha=.49*sin(f*PI);
    g.drawImage(source,2*(u+dx),2*v,60,7,u,v,30,3.5);
  }
  g.restore();
}
function flowTile(left,top,span,at){
  const n=resolution,scale=n/span;
  let hot=false;
  for(let y=top;y<top+span&&!hot;y+=8)for(let x=left;x<left+span;x+=8)
    if(at(x,y)===LAVA){hot=true;break;}
  if(!hot)return null;
  const high=terrainHeightAt(left,top),low=terrainHeightAt(left,top+span);
  const rows=n+Math.ceil((high-low)*scale),len=rows*n;
  const uv=new Uint16Array(len),alpha=new Uint8Array(len);
  let count=0;
  // Fill the vertical span of each projected sample. Tile edges share
  // landing heights with the cached ground, even at fractional zoom.
  for(let i=0;i<n;i++){
    const x=left+(i+.5)/scale;
    let row=0;
    for(let j=0;j<n;j++){
      const y=top+(j+.5)/scale;
      const stop=high===low?j+1:Math.min(rows,Math.round(j+1+(high-terrainHeightAt(x,top+(j+1)/scale))*scale));
      const edge=clearance(at,x,y);
      if(!edge){row=stop;continue;}
      const {u,v}=flowAt(x,y);
      const warp=field(x/46,y/57,631)-.5;
      const a=Math.round(u+warp*15+(field(x/18,y/12,591)-.5)*4);
      const b=Math.round(v+warp*9);
      for(;row<stop;row++){
        const k=row*n+i;
        uv[k]=((b&255)<<8)|(a&255);
        alpha[k]=edge*5;
        count++;
      }
    }
  }
  if(!count)return null;
  const image=canvas(n,rows),g=image.getContext('2d'),frame=g.createImageData(n,rows);
  const data=new Uint32Array(frame.data.buffer),indices=new Uint32Array(count);
  for(let i=0,k=0;i<len;i++)if(alpha[i]){
    indices[k++]=(i<<8)|(alpha[i]-1);
  }
  return {image,g,frame,data,indices,uv,lips:hotLips(left,top,span,at,high)};
}

export function createLavaFlow(at,span){
  const cache=new Map();
  function draw(g,x,y,w,h,left,top,t,source){
    const key=top*10000+left;
    const tile=cache.has(key)?cache.get(key):flowTile(left,top,span,at);
    cache.delete(key);
    cache.set(key,tile);
    if(cache.size>64)cache.delete(cache.keys().next().value);
    if(!tile)return;
    const {image,frame,data,indices,uv}=tile;
    molten??=skin();
    const {crust,core}=molten;
    const u=t*4.47,v=t*8.58,a=floor(u),b=floor(v),p=u-a,q=v-b;
    const slow=a<<8,fast=b<<8;
    for(let j=0;j<indices.length;j++){
      const packed=indices[j],k=packed>>>8,id=uv[k],s=id-slow,f=id-fast;
      const temp=crust[s&65535]*(1-p)+crust[(s-256)&65535]*p+
        core[f&65535]*(1-q)+core[(f-256)&65535]*q;
      data[k]=palette[((packed&255)<<8)|(temp|0)];
    }
    tile.g.putImageData(frame,0,0);
    g.drawImage(image,x,y,w,h);
    if(graphics.mist&&tile.lips.length){
      g.save();
      g.translate(x,y);
      g.scale(2*w/source.width,2*h/source.height);
      shimmer(g,source,t,tile.lips);
      g.restore();
    }
  }
  draw.dispose=()=>cache.clear();
  return draw;
}
