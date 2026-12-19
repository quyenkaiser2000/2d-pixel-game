import {directions} from './directions.js';

// Per-species shadow, midtone, highlight and accent ramps. Keep the original
// shading of each pose and resolve costume layers separately, after the body.
const ramps={
  tiger:[
    ['10182f','253965','7794be','d3eeff','ffffff','6ee9ff'],
    ['160d25','270e26','65132b','d32121','ffb64a','ff6744']],
  deer:[
    ['102d31','206052','53ad70','c5ed97','fffcd6','ffca5a'],
    ['160e36','432667','8468c2','ccbcff','f8fcff','a1faff']],
  crane:[
    ['321838','7d3547','d58456','ffe1ac','fffef3','ffe592'],
    ['0b213c','164c7a','1ba9bb','89efe3','efffff','7bf5ff']],
  kun:[
    ['0c193b','154878','0f94b8','50e0e7','e9ffff','ffd985'],
    ['140e30','271944','553694','9872dc','eae0ff','89eaff']]
};
export function rideStyle(kind,path) {
  return path===1 || path===2 ? ramps[kind]?.[path-1] : undefined;
}
const lookup=new Map();
function gradient(colors) {
  if (lookup.has(colors)) return lookup.get(colors);
  const rgb=colors.map(hex=>hex.match(/../g).map(x=>parseInt(x,16)));
  const table=Array.from({length:256},(_,i)=>{
    const t=i*4/255, k=Math.min(3,Math.floor(t));
    return rgb[k].map((c,j)=>c+(rgb[k+1][j]-c)*(t-k));
  });
  lookup.set(colors,table);
  return table;
}

// Cache only visible crops, never duplicate entire 20–40 MB atlases.
const frames=new Map(),ids=new WeakMap();
let serial=0,pixels=0;
export function bodyFrame(ctx,colors,image,sx,sy,sw,sh,x,y,w,h) {
  if (!colors || typeof document==='undefined') {
    ctx.drawImage(image,sx,sy,sw,sh,x,y,w,h);
    return;
  }
  if (!ids.has(image)) ids.set(image,++serial);
  const key=[ids.get(image),sx,sy,sw,sh,colors[0]].join('/');
  let tile=frames.get(key);
  if (tile) frames.delete(key);
  else {
    tile=document.createElement('canvas');
    const scale=Math.min(1,800/Math.max(sw,sh));
    tile.width=Math.max(1,Math.round(sw*scale));
    tile.height=Math.max(1,Math.round(sh*scale));
    const c=tile.getContext('2d',{willReadFrequently:true});
    c.imageSmoothingQuality='high';
    c.drawImage(image,sx,sy,sw,sh,0,0,tile.width,tile.height);
    const bitmap=c.getImageData(0,0,tile.width,tile.height);
    const b=bitmap.data,table=gradient(colors);
    for(let i=0;i<b.length;i+=4) {
      if (!b[i+3]) continue;
      const r=b[i],g=b[i+1],blue=b[i+2];
      const rgb=table[(r*77+g*150+blue*29)>>8];
      // Preserve small areas of warm trim on green, violet and blue coats.
      const gold=r>g+10 && g>blue+35;
      const keep=colors===ramps.tiger[0] ? .025 : colors===ramps.tiger[1] ? .07 : gold ? .68 : .20;
      b[i]=r*keep+rgb[0]*(1-keep);
      b[i+1]=g*keep+rgb[1]*(1-keep);
      b[i+2]=blue*keep+rgb[2]*(1-keep);
    }
    c.putImageData(bitmap,0,0);
    pixels+=tile.width*tile.height;
    while(pixels>8_000_000 && frames.size) {
      const first=frames.keys().next().value,old=frames.get(first);
      pixels-=old.width*old.height;
      frames.delete(first);
    }
  }
  frames.set(key,tile);
  ctx.drawImage(tile,x,y,w,h);
}

// Integrate gait changes once per actor and frame, shared by all attachments.
const clocks=new WeakMap();
export function ornamentTime(actor,time,reduced) {
  if (reduced) return 0;
  let clock=clocks.get(actor);
  if (!clock) {
    clock={at:time,phase:0,speed:.5};
    clocks.set(actor,clock);
  }
  const dt=Math.max(0,Math.min(.1,time-clock.at));
  clock.at=time;
  clock.speed+=((actor.stride>0?1:.5)-clock.speed)*(1-Math.exp(-10*dt));
  clock.phase+=dt*clock.speed;
  return clock.phase;
}

const tau=Math.PI*2;
// Leave the painted formations and wings unobscured. Motes follow the
// longitudinal axis of the animal, drifting up as it comes to a stop.
export function rideMotion(ctx,actor,kind,time,reduced,seat,phase=0) {
  const path=actor.ridePath;
  const colors=rideStyle(kind,path);
  if (!colors) return;
  const axis=directions[actor.direction]??directions[2];
  const t=ornamentTime(actor,time,reduced);
  const radius={tiger:95,crane:64,deer:72,kun:108}[kind];
  ctx.save();
  const alpha=ctx.globalAlpha;
  for(let i=0;i<12;i++){
    const u=(t*(path===1 ? .65 : .9)+i*.618)%1;
    const angle=i*tau/12+(reduced?0:phase*.24);
    const back=radius*(.24+u*.95);
    const side=Math.cos(angle)*radius*.45;
    const x=side*axis.y-back*axis.x;
    const y=seat-.42*axis.y*back+side*axis.x*.4+Math.sin(angle)*18-u*22;
    const size=(i%3===0?1.7:.8)*Math.sin(Math.PI*u);
    ctx.globalAlpha=alpha*.85*Math.sin(Math.PI*u);
    ctx.fillStyle='#'+colors[i%2?5:3];
    ctx.beginPath();
    ctx.moveTo(x,y-size*2);
    ctx.lineTo(x+size,y);
    ctx.lineTo(x,y+size*2);
    ctx.lineTo(x-size,y);
    ctx.fill();
  }
  ctx.restore();
  return colors;
}
