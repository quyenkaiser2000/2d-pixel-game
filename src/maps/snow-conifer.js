import {canvas,ellipse,pixel,polygon,randomFrom} from '../engine/pixels.js';
import {contour,outline} from './tong-mon/inlay-art.js';

const needles=[
  ['#122539','#1b3444','#25505b','#36707a','#5a9394','#9ac5b8'],
  ['#132537','#20364d','#284d66','#406981','#668ea2','#a1c0ce'],
  ['#122330','#183440','#254a4c','#34605e','#60887a','#a8beb0']
];
const frost=['#477695','#759bb8','#a1c6d9','#c5e1ee','#e5f5fb','#fffefa'];
const line=(g,p,c,w)=>outline(g,p,c,w,false);

// All snow-state rasters use the same trunk and needle geometry. Frost has
// its own random stream so a gust only reveals the existing branches beneath.
export function coniferArt(seed,snowy,sceneryScale) {
  const art=canvas(98*sceneryScale,130*sceneryScale);
  const g=art.getContext('2d');
  g.scale(sceneryScale,sceneryScale);
  const rnd=randomFrom(seed*7531),drift=randomFrom(seed+844);
  const green=needles[seed%3];
  const sway=rnd()*17-8.5,waist=rnd()*4-2;
  const axis=y=>49+sway*(1-y/124)+waist*Math.sin(y*.04);
  const breadth=.72+.35*rnd(),crown=70+rnd()*18;
  const tiers=7+Math.floor(rnd()*3),load=.65+rnd()*.45;

  // Exposed bark, splayed roots and a dark contact patch follow the same
  // anchor the renderer uses for wind shear and player occlusion.
  ellipse(g,'#21345162',50,124,12,3.4);
  for(const s of [-1,1]) {
    polygon(g,'#222638',[[49,113],[49+s*6,121],[49+s*11,125],[49+s*5,125],[49,123]]);
    line(g,[[48,116],[49+s*5,122],[49+s*10,124]],'#795849',1.3);
  }
  const trunk=Array.from({length:12},(_,i)=>[axis(124-10*i),124-10*i]);
  for(const [offset,w,color] of [[0,4.8,'#252431'],[-.4,3.8,'#4d3935'],[-1.5,2,'#916b4d'],[-1,.83,'#bb9267']]) {
    const edge=s=>trunk.map(([x,y])=>[x+(offset+w*s)*y/124,y]);
    polygon(g,color,[...edge(-1),...edge(1).reverse()]);
  }
  for(let i=0;i<27;i++) {
    const y=93+25*rnd(),x=axis(y)+rnd()*6-3;
    pixel(g,x,y,1,1+rnd()*5,i%3?'#2e232ba3':'#cd9e6871');
  }

  function snowCap(back,ridge,light) {
    const height=(1.85+drift()*1.85)*load;
    const upper=ridge.map(([x,y])=>[x,y-height*(.68+drift()*.55)]);
    const lip=ridge.map(([x,y])=>[x,y+drift()*1.8]);
    const driftLine=[...upper,...lip.toReversed()];
    for(const [d,c] of [[1.6,back?0:1],[.68,light?3:2],[0,back?2:light?4:3]]) {
      contour(g,driftLine.map(([x,y])=>[x,y+d]),true,.31);
      g.fillStyle=frost[c];
      g.fill();
    }
    for(const [x,y] of upper) {
      pixel(g,x-1,y,1+drift()*2,1,frost[light?5:3]);
      if(drift()<.45) pixel(g,x,y+1.7,1+drift()*2,1,frost[light?3:1]);
    }
  }

  function bough(x,y,width,s,drop,back) {
    const light=s<0 && !back;
    const reach=width*(.79+.21*rnd());
    const bend=2+rnd()*3;
    const stem=t=>[x+s*reach*t,y+drop*t+bend*t*(1-t)*3.6];
    const twig=[stem(0),stem(.32),stem(.69),stem(1)];
    line(g,twig,'#212735',2);
    line(g,twig,'#665146',.8);
    const count=Math.max(3,Math.round(reach/4));
    const ridge=[],fringe=[];
    for(let i=0;i<=count;i++) {
      const t=i/count;
      const [u,v]=stem(t);
      ridge.push([u,v-(.6+rnd()*3)]);
      fringe.push([u+s*2,v+3+rnd()*3.4]);
    }
    polygon(g,green[0],[...ridge,...fringe.reverse()]);
    // Each spur grows out from the same bowed limb. The fine outer shoots
    // break up the silhouette and leave slots of sky between adjacent fans.
    for(let i=count;i>=0;i--) {
      const [u,v]=ridge[i],length=3.8+rnd()*5;
      const spread=2.4+rnd()*3.4;
      const tip=[u+s*spread,v+length];
      const shape=[[u-s*3,v+1.7],[u,v-1.2],[u+s*3,v+.5],[u+s*(spread+1.9),v+length*.52],
        [u+s*(spread-.6),v+length*.41],tip,[u+s*(spread-2.2),v+length*.56],
        [u+s*(spread-3),v+length+1.6],[u-s*2,v+length*.6],[u-s*3,v+length*.87]];
      polygon(g,green[0],shape);
      polygon(g,green[back?1:2],shape.map(([a,b])=>[a,b-1.7]));
      for(let j=0;j<6;j++) {
        const a=u-3+rnd()*5,b=v+rnd()*length*.66;
        const c=green[1+Math.floor(3*rnd())+(light?1:0)];
        line(g,[[a,b],[a+s*(1+rnd()*2.7),b+1+rnd()*2.6]],c,.84);
        pixel(g,a,b,1+rnd(),1,c);
      }
    }
    if(snowy && drift()>(back?.39:.06)) {
      const start=drift()<.48 && count>4?1:0;
      snowCap(back,ridge.slice(start),light);
    }
  }

  for(let i=tiers;i>=0;i--) {
    const f=i/tiers;
    const y=11+f*crown;
    const span=(6+34*f**.84)*breadth;
    const axisX=axis(y);
    for(const side of [-1,1]) {
      const reach=Math.min(span,side<0?axisX-7:91-axisX);
      bough(axisX,y+rnd()*3,reach,side,1+rnd()*5,true);
    }
    const near=rnd()<.5?1:-1;
    for(const side of [near,-near]) {
      bough(axisX,y-2+rnd()*4,span*(.55+rnd()*.35),side,6+rnd()*8,false);
    }
    if(i>0 && rnd()<.78) bough(axisX-near*1.7,y+1,span*.34,-near,11+rnd()*5,false);
  }
  const x=axis(6);
  polygon(g,green[2],[[x,2],[x+1.75,6],[x+5,13],[x+.7,10],[x-2,14],[x-1,9],[x-4,12]]);
  if(snowy) snowCap(false,[[x-2,9],[x,6],[x+2,9]],true);
  return art;
}
