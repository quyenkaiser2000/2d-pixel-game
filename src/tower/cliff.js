import {clamp,randomFrom} from '../engine/pixels.js';
import {towerRidge} from './site.js';

const {x:cx,y:cy,rx,ry}=towerRidge;
const left=cx-rx-16,right=cx+rx+16,top=cy-ry-12,bottom=cy+ry+350;
const cache=new WeakMap();
const saturate=x=>clamp(x,0,1);

export function towerCliff(land,noise,x,y,w,h) {
  if(x>=right || x+w<=left || y>=bottom || y+h<=top) return;
  if(!cache.has(land)) cache.set(land,build(land,noise));
  return cache.get(land);
}

function build(land,noise) {
  // The entrance foothills share our biome. Trace only the first isolated
  // span, stopping at the next bank so its own rock face stays intact.
  const back=new Uint16Array(right-left),front=new Uint16Array(right-left);
  const foot=new Uint16Array(right-left);
  for(let x=left;x<right;x++) {
    const j=x-left;
    let y=top;
    while(y<cy+30 && (land.marginAt(x,y)<=0 || land.biomeAt(x,y)!==0)) y++;
    if(y===cy+30) continue;
    back[j]=y;
    while(y<cy+ry+12 && land.marginAt(x,y)>0) y++;
    front[j]=y;
    while(y<bottom && land.marginAt(x,y)<=0) y++;
    foot[j]=y;
  }
  const first=left+front.findIndex(Boolean),last=left+front.findLastIndex(Boolean);
  const below=(x,y)=>{
    const j=Math.floor(x)-left;
    return y>=front[j] && y<foot[j];
  };

  // Small steps and hairline fissures where the bedrock breaks through
  // the grass. A band of lichen softens the boundary with the garden.
  function rim(data,i,x,y,margin,grain) {
    const j=Math.floor(x)-left;
    if(!(y>=back[j] && y<front[j])) return;
    const flake=noise(x/25,y/13,141),chip=noise(x/5,y/5,142);
    const distance=margin+3*chip+grain*.24;
    const width=9+12*flake;
    if(distance>width+1) return;
    const joint=Math.atan2((y-cy)*rx/ry,x-cx)*15+flake*.68+chip*.15;
    const cut=joint-Math.floor(joint);
    const facet=cut<.08?-31:cut<.18?14:cut>.8?-9:4;
    const value=facet+Math.floor(flake*5)*7+grain*3+
      (distance<2?-36:distance<3.7?24:distance<7?6:distance<9?-13:0);
    const moss=saturate((noise(x/12,y/12,143)+chip*.31+distance*.012-.73)*7);
    const amount=saturate((width+1-distance)/3);
    data[i]+=(64+value+moss*7-data[i])*amount;
    data[i+1]+=(88+value+moss*26-data[i+1])*amount;
    data[i+2]+=(87+value-moss*25-data[i+2])*amount;
  }

  const rng=randomFrom(210693);
  const strata=[];
  for(let j=0;j<front.length;) {
    const width=13+Math.floor(rng()*29);
    const slab={x:j,width,light:.21+rng()*.32,shade:.64+rng()*.24,
      height:119+rng()*78,pitch:20+rng()*32,slope:rng()*.37-.29,
      off:rng()*36,chip:6+rng()*10,tone:rng()*23-13,
      vein:rng()<.27?38+rng()*55:0};
    for(let k=0;k<width;k++) strata[j++]=slab;
  }
  function face(data,i,x,y,weather,grain) {
    const depth=y-front[Math.floor(x)-left],side=(x-cx)/rx;
    for(let c=0;c<3;c++) data[i+c]=weather[c]+grain*.42;
    if(depth>240) return;
    const base=noise(x/57,y/41,227)-.5,chip=noise(x/8,y/11,228)-.5;
    const offset=base*11+chip*3+grain*.19;
    const fold=noise(x/27,(y+x*.4)/12,215);
    // Slabs project towards the underside of the peak. The side faces
    // recede much faster than the broad, darker stone keel in the middle.
    const drift=side*depth*(.15+depth*.0015);
    const u=x-left+drift+offset+Math.floor(fold*4)-2;
    const slab=strata[clamp(Math.floor(u),0,front.length-1)];
    const t=saturate((u-slab.x)/slab.width),seam=slab.width*Math.min(t,1-t);
    const height=slab.height*(1-.52*side*side)*(1-.22*Math.abs(2*t-1))+offset*2;
    const taper=saturate((height-depth)/17);
    const bank=saturate((Math.min(x-first,last-x)+1-Math.abs(drift)+chip*4)/2);
    const foreground=foot[Math.floor(x)-left]-y;
    const mist=saturate(depth*(.0020+weather[3]*.0031)+
      .64*saturate((55-foreground+offset)/55)*saturate(depth/85));
    const alpha=(1-mist)*bank*(taper+(1-taper)*.24*saturate((height+30-depth)/35));
    if(!alpha) return;
    const bed=(y+slab.off+slab.slope*(u-slab.x)+offset*.71+fold*5)%slab.pitch;
    const ledge=(bed<1.2?-21:bed<2.5?24:bed<5?7:0)*(fold>.35?1:.19);
    const facet=seam<1.3?-29:t<.14?-7:t<.19?32:t<slab.light?18:t<slab.shade?0:-16;
    const splinter=noise((u-depth*.07)/4,y/31,271);
    const plane=noise(u/19,(y+u*.55)/23,272);
    const shear=plane>.73?24:plane>.51?8:plane<.27?-19:-6;
    const cap=depth-(slab.chip+offset*.8)*(.53+Math.min(t,1-t));
    const lip=depth<1.4?-25:cap<-4?4:cap<1.5?-18:cap<2.7?17:0;
    const value=slab.tone+facet+ledge+shear+lip+Math.floor(splinter*4)*6-10+
      base*14+grain*2.5-side*10-16*(1-taper);
    const moss=saturate((noise(x/15,y/21,232)+chip*.25-.54)*8)*saturate(1-depth/70);
    let r=43+value,g=69+value+moss*26,b=76+value*.85-moss*14;
    if(slab.vein && depth<slab.vein && t<.5) {
      const diagonal=(bed-3)*1.4;
      const d=Math.min(Math.abs(seam-1.6),diagonal>1 && diagonal<11?Math.abs(seam-diagonal)+.4:12);
      const strength=Math.sin(Math.PI*depth/slab.vein)*(.38+.87*fold);
      const glint=d<.51+.51*splinter?strength:0;
      const bloom=saturate(1-d/8)**2*strength;
      const gold=bed<6 && splinter>.46;
      r+=glint*(gold?216:64)+bloom*10;
      g+=glint*(gold?152:140)+bloom*66;
      b+=glint*(gold?46:121)+bloom*40;
    }
    data[i]+=(r-data[i])*alpha;
    data[i+1]+=(g-data[i+1])*alpha;
    data[i+2]+=(b-data[i+2])*alpha;
  }

  // Broken projecting shelves run along the local tangent of the cliff.
  // Cache their cross-sections so a tile boundary never splits a rock.
  const shelves=[];
  for(let x=first+12;x<last-12;x+=24+Math.floor(rng()*47)) {
    const depth=rng()<.38?20+rng()*27:-rng()*4;
    for(let n=0;n<4;n++) {
      const center=x+Math.floor((rng()-.5)*36),radius=4+Math.floor(rng()*(n?9:15));
      const mid=front[center-left];
      const slope=(front[center+radius-left]-front[center-radius-left])/(2*radius);
      if(!mid || !(Math.abs(slope)<2.1)) continue;
      const top=mid+depth-6+rng()*8,h=10+rng()*15;
      const tint=rng()*17-9;
      const moss=rng()>.38;
      for(let j=-radius;j<=radius;j++) {
        const px=center+j,u=j/radius;
        const bevel=Math.max(0,Math.abs(u)-.55);
        const y=top+j*slope*.74+noise(px/6,mid,119)*3;
        const lip=Math.floor(y+4-bevel*7);
        const y0=Math.max(front[px-left]-11,Math.floor(y-3+5*bevel));
        const y1=Math.floor(lip+h*(1-.67*Math.abs(u)));
        const shade=tint+(u<-.61?20:u<-.49?9:u<.4?0:-16);
        if(lip>y0 && y1>lip) shelves.push({px,lip,y0,y1,shade,moss});
      }
    }
  }

  // Bake hanging banyan roots as world pixels once. The branches join
  // their parent before they split, then taper independently into mist.
  const roots=[];
  function root(x,y,length,drift,thick) {
    const phase=rng()*6;
    for(let j=0;j<length;j++) {
      x+=drift+Math.cos(j*.22+phase)*.58+rng()*.66-.33;
      const px=Math.round(x),py=y+j,edge=front[px-left];
      if(!edge || py>=foot[px-left] || py-edge>69) break;
      if(py<edge-7) continue;
      const width=thick && j<length*.73?2:1;
      roots.push({x:px,y:py,width,leaf:rng()<.21?(rng()<.5?-1:1):0});
      if(thick && j===Math.floor(length*.29)) root(px,py,length*.47,-drift+.29,false);
    }
  }
  for(let x=first+25;x<last-24;x+=24+Math.floor(rng()*43)) {
    const y=front[x-left];
    if(!y) continue;
    root(x,y-5,33+rng()*36,(rng()-.5)*.47,true);
    root(x+3,y-4,14+rng()*20,(rng()-.5)*.58,false);
  }

  function details(data,x0,y0,w,h) {
    for(const {px,y0:rear,y1:base,lip,shade,moss} of shelves) {
      if(px<x0 || px>=x0+w || rear>=y0+h || base<y0) continue;
      for(let y=Math.max(y0,rear);y<=base && y<y0+h;y++) {
        const i=4*((y-y0)*w+px-x0);
        const grain=noise(px,y,234);
        const plane=y===rear?-17:y<lip-1?24:y===lip-1?49:y===lip?-20:0;
        const light=shade+plane+grain*16;
        const lichen=moss?saturate((noise(px/7,y/7,235)+grain*.22-.52)*6):0;
        const amount=.9*saturate((base-y)/(base-lip));
        data[i]+=(49+light+lichen*10-data[i])*amount;
        data[i+1]+=(75+light+lichen*29-data[i+1])*amount;
        data[i+2]+=(80+light-lichen*20-data[i+2])*amount;
      }
    }
    function dot(x,y,r,g,b) {
      if(x<x0 || x>=x0+w || y<y0 || y>=y0+h) return;
      const i=((y-y0)*w+x-x0)*4;
      data[i]=r; data[i+1]=g; data[i+2]=b;
    }
    for(const {x,y,width,leaf} of roots) {
      dot(x+1,y+1,27,42,45);
      dot(x,y,77,64,54);
      if(width===2) dot(x-1,y,138,109,73);
      if(leaf) {
        dot(x+leaf*2,y,26,59,51);
        dot(x+leaf,y-1,72,129,91);
        dot(x+leaf*2,y-1,144,167,97);
      }
    }
  }
  return {rim,below,face,details};
}
