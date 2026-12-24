// Run with node scripts/render-swords.mjs. Draw directly on the 64x64 pixel
// grid so the actual hand anchor, point and portrait all agree at any scale.
import {writeFileSync} from 'node:fs';
import {swordVisuals} from '../src/characters/sword-visuals.js';
import {encodePng} from './pixel-png.mjs';
import {swordProfiles, swordPalette, paintSwordDetails} from '../src/characters/sword-design.js';

function draw(visual) {
  const {grip, motif} = visual;
  const palette = swordPalette(visual);
  const {dark,mid,edge,gem,metal,gleam,shadow,bright,ink,gold,white,deep} = palette;
  const mix=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t));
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
  const shape=swordProfiles[motif];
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
    if(deep) {
      if(d>1.8) c=v<-.2?mix(dark,mid,.35):shadow;
    }
    set(x,y,c);
  }
  paintSwordDetails(visual, palette, {line,poly,jewel});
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

// Truyền thêm tên bộ để chỉ vẽ lại vài thanh: node scripts/render-swords.mjs loi-tieu
const only=process.argv.slice(2);
for (const [id,visual] of Object.entries(swordVisuals)) {
  if(only.length && !only.some(name=>id.includes(name))) continue;
  writeFileSync(new URL(`../assets/ui/equipment/${id}.png`,import.meta.url),draw(visual));
}
