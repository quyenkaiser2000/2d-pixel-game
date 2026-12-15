// Run with node scripts/render-swords.mjs. Draw directly on the 64x64 pixel
// grid so the actual hand anchor, point and portrait all agree at any scale.
import {writeFileSync} from 'node:fs';
import {swordVisuals} from '../src/characters/sword-visuals.js';
import {encodePng} from './pixel-png.mjs';

const color = hex => hex.match(/../g).map(h=>Number.parseInt(h,16));
const ink=color('100f25'), pewter=color('403145'), white=color('fffef2');
const bronze=color('844024'), gold=color('efa642'), sun=color('fff2a6');
const mix=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t));
const profile = {
  pine:   [[9,4],[15,4],[18,3],[52,3],[64,0]],
  wind:   [[9,5],[18,4],[23,2],[46,3],[53,2],[64,0]],
  fang:   [[8,3],[16,6],[19,4],[21,5],[25,3],[44,4],[57,3],[64,0]],
  frost:  [[8,4],[17,6],[24,3],[38,3],[49,4],[64,0]],
  lotus:  [[9,3],[16,6],[24,3],[42,2],[51,4],[64,0]],
  wave:   [[8,4],[18,5],[25,3],[33,4],[42,3],[55,3],[64,0]],
  dune:   [[9,6],[15,7],[22,6],[26,4],[29,5],[51,5],[57,4],[64,0]],
  bamboo: [[8,4],[19,3],[21,4],[23,3],[37,3],[39,4],[41,3],[54,3],[64,0]],
  ice:    [[8,4],[16,7],[21,4],[26,5],[29,3],[44,3],[52,5],[64,0]],
  flame:  [[8,7],[17,6],[21,4],[24,6],[31,3],[35,5],[43,3],[46,4],[64,0]],
  moon:   [[9,4],[16,6],[23,4],[34,3],[46,4],[55,3],[64,0]],
  tide:   [[8,5],[16,7],[20,5],[32,4],[47,5],[55,3],[64,0]],
  storm:  [[8,4],[17,7],[23,3],[30,5],[37,3],[42,4],[47,2],[56,3],[64,0]],
  sun:    [[8,5],[16,8],[23,5],[28,4],[36,5],[44,4],[52,5],[64,0]]
};

function draw({grip,bladeColors,light,motif,bladeLength}) {
  const [dark,mid,edge]=bladeColors, gem=color(light);
  const silver=['fang','wave','frost','ice','storm'].includes(motif);
  const base=silver ? pewter : bronze, metal=silver ? color('9abad8') : gold;
  const gleam=silver ? white : sun;
  const shadow=mix(dark,ink,.55), bright=mix(mid,edge,.52);
  const grid=Array(4096);
  // Local u runs from pommel to tip, v runs across the fuller.
  const point=(u,v)=>[Math.floor(grip[0]+(u+v)*Math.SQRT1_2),Math.floor(grip[1]+(v-u)*Math.SQRT1_2)];
  function set(x,y,c) {
    if (x>0 && y>0 && x<63 && y<63) grid[y*64+x]=c;
  }
  function line(c,...p) {
    for(let j=2;j<p.length;j+=2) {
      const [x,y]=point(p[j-2],p[j-1]), [tx,ty]=point(p[j],p[j+1]);
      const n=Math.max(Math.abs(tx-x),Math.abs(ty-y),1);
      for(let i=0;i<=n;i++) set(Math.round(x+(tx-x)*i/n),Math.round(y+(ty-y)*i/n),c);
    }
  }
  function poly(c,...p) {
    for(let y=1;y<63;y++) for(let x=1;x<63;x++) {
      const u=(x-y+35)*Math.SQRT1_2, v=(x+y-63)*Math.SQRT1_2;
      let inside=false;
      for(let i=0,j=p.length-2;i<p.length;j=i,i+=2) {
        const a=p[i+1], b=p[j+1];
        if ((a>v)!==(b>v) && u < p[i]+(p[j]-p[i])*(v-a)/(b-a)) inside=!inside;
      }
      if(inside) set(x,y,c);
    }
    line(c,...p,p[0],p[1]);
  }
  function jewel(u,v,r,c) {
    const [x,y]=point(u,v);
    for(let j=-r;j<=r;j++) for(let i=-r;i<=r;i++) {
      const d=Math.abs(i)+Math.abs(j);
      if(d>r) continue;
      set(x+i,y+j,d===r ? (j+i<0?gleam:metal) : d===r-1 ? shadow :
        i+j<0 ? white : i+j>1 ? mid : c);
    }
  }
  const shape=profile[motif];
  for(let y=1;y<63;y++) for(let x=1;x<63;x++) {
    const u=(x-y+35)*Math.SQRT1_2, v=(x+y-63)*Math.SQRT1_2;
    if(u<shape[0][0]||u>64) continue;
    const j=shape.findIndex(([end])=>end>=u);
    const [a,w]=shape[j-1]??shape[0], [b,z]=shape[j];
    const width=w+(z-w)*(u-a)/(b-a||1), d=width-Math.abs(v);
    if(d<-.1) continue;
    const glint=(u+v*.55+8)%22<4;
    let c=d<1 ? (v<0?white:bright) : v<0 ? (glint?edge:bright) : (glint?mid:dark);
    if(Math.abs(v)<.55) c=motif==='pine'?gold:edge;
    else if(d>1.5 && v>0) c=mix(dark,mid,.53);
    if(motif==='dune'||motif==='flame'||motif==='tide') {
      if(d>1.8) c=v<-.2?mix(dark,mid,.35):shadow;
    }
    set(x,y,c);
  }
  // Inlaid runes along the blade.
  line(dark,11,0,21,-2,32,0,20,2,11,0);
  line(metal,11,0,19,-2,28,0,19,2,11,0);
  line(gem,14,0,40,0);
  if(motif==='storm') line(white,16,1,33,-2,30,2,46,-1,44,1,58,0);
  if(motif==='flame') line(gem,16,-3,25,2,30,0,34,2,43,-1,47,1,59,0);
  if(motif==='bamboo') for(const u of [21,39]) line(gleam,u,-3,u,3);
  if(bladeLength>=23) {
    jewel(21,0,3,gem);
    line(gleam,42,0,47,-2,51,0,47,2,42,0);
    line(white,46,0,57,0);
  }
  // Wrapped handle and faceted counterweight.
  poly(shadow,-13,-2,9,-2,9,2,-13,2);
  line(base,-10,1,8,1);
  for(let u=-8;u<6;u+=4) line(metal,u,-1.7,u+2,1.7);
  line(gleam,-10,-2,5,-2);
  jewel(-11,0,4,gem);
  for(const s of [-1,1]) {
    const wing=(c,...p)=>poly(c,...p.map((n,i)=>i%2?s*n:n));
    const trace=(c,...p)=>line(c,...p.map((n,i)=>i%2?s*n:n));
    switch(motif) {
      case 'sun':
        for(const [u,v] of [[1,13],[8,18],[19,16],[28,11]]) {
          wing(base,6,4,u,v,17,5);trace(gleam,7,4,u,v);
        }
        wing(metal,3,5,11,14,22,6,13,9);
        trace(white,5,6,11,13,20,7);
        break;
      case 'moon':
        wing(metal,18,4,21,11,17,16,9,17,2,12,8,14,15,13,18,10);
        trace(gleam,2,12,9,17,16,16,21,10);
        wing(bright,9,4,15,8,12,12,11,8);
        break;
      case 'wave': case 'tide':
        wing(dark,4,4,3,13,9,10,19,15,29,11,17,10,12,5);
        wing(bright,5,5,4,12,10,8,20,14,26,12,17,11,11,6);
        trace(edge,4,12,10,8,19,14,25,12);
        if(motif==='tide') trace(gold,9,12,15,17,22,16,32,9);
        break;
      case 'bamboo':
        wing(dark,4,3,1,14,6,11,10,4,15,11,25,14,17,6);
        wing(mid,4,4,2,13,8,5,16,9,22,12,16,5);
        trace(gem,2,13,7,5,15,7,23,13);
        trace(gleam,11,4,18,3,25,5);
        break;
      case 'lotus': case 'wind':
        wing(dark,4,2,2,9,6,14,10,7,13,10,23,8,18,4);
        wing(bright,5,3,5,12,9,6,19,8,15,5);
        trace(edge,5,12,9,5,22,8);
        if(motif==='lotus') wing(gem,10,7,11,13,15,16,15,11);
        break;
      case 'storm': case 'flame':
        wing(dark,1,9,8,6,10,16,16,11,14,15,29,8,16,8,8,2);
        wing(mid,3,9,9,5,11,14,16,10,25,9,14,8,9,3);
        trace(gem,3,9,10,5,11,13,16,9,26,9);
        if(motif==='flame') wing(metal,15,6,26,8,34,6,23,5);
        break;
      case 'fang':
        wing(base,5,4,4,11,8,14,7,8,14,10,21,5);
        wing(edge,6,5,5,10,7,13,7,7,13,8,17,5);
        trace(metal,10,5,13,6,21,4);
        break;
      case 'ice': case 'frost':
        wing(dark,4,4,6,12,12,16,11,10,20,10,24,7,12,5);
        wing(bright,5,5,7,11,11,14,10,8,22,8);
        trace(white,5,5,10,8,11,14);
        if(motif==='ice') {
          wing(mid,12,6,15,15,18,8,30,12,23,6);
          trace(edge,15,14,16,7,28,11);
        }
        break;
      case 'dune':
        wing(base,4,4,1,14,8,12,13,15,22,9,12,11,10,4);
        trace(gold,2,13,8,10,13,13,22,9);
        break;
    }
    wing(shadow,3,0,5,9,10,11,8,8,16,4,19,0);
    wing(base,4,0,6,8,9,10,8,6,14,4,17,0);
    trace(metal,6,9,7,5,15,3,18,0);
    trace(gleam,3,0,5,6,8,10);
    if(bladeLength>21) jewel(8,9*s,2,gem);
  }
  jewel(8,0,bladeLength>22?6:5,gem);
  if(motif==='moon'||motif==='sun') {
    const [cx,cy]=point(8,0);
    for(let x=-4;x<=4;x++) for(let y=-4;y<=4;y++) {
      const r=x*x+y*y;
      if(r<=17) set(cx+x,cy+y,r>11?shadow:motif==='moon'&&(x-1)**2+(y+1)**2<=8?dark:r<4?white:gem);
    }
  }
  const rgba=new Uint8Array(64*64*4);
  for(let i=0;i<4096;i++) {
    const c=grid[i]??([1,-1,64,-64].some(d=>grid[i+d])?ink:null);
    if(c) rgba.set([...c,255],4*i);
  }
  return encodePng(64,64,rgba);
}

for (const [id,visual] of Object.entries(swordVisuals)) {
  writeFileSync(new URL(`../assets/ui/equipment/${id}.png`,import.meta.url),draw(visual));
}
