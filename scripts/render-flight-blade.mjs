import {encodePng} from './pixel-png.mjs';
import {directions} from '../src/characters/directions.js';
import {windStyles,flightViews,bladeWidth,bladeHeight,bladeDensity,projection,sealFrames,sealColumns,sealWidth,sealHeight} from '../src/effects/wind-sword.js';

// Wind-swept jian. Coordinates are measured along and across the blade,
// with the rider's feet at (0,0). Keep the facets flat like the HUD icon.
function paint(poly,style) {
  const ink=0x17152e, gold=0xeaa53f, shadow=0x91502b, light=0xfff2b0;
  const {teal,jade,mint,white}=style;
  const gem=(x,r)=>{
    poly(ink,x-r,0,x,-r,x+r,0,x,r);
    poly(gold,x-r+.5,0,x,.5-r,x+r-.5,0,x,r-.5);
    poly(teal,x-r+1,0,x,1-r,x+r-1,0,x,r-1);
    poly(jade,x-r+1,0,x,1-r,x+r-1,0,x,r*.22);
    poly(white,x-.7,-.3,x,-1,x+.6,-.3,x,.2);
  };

  // Silk, wrapped handle and pommel.
  poly(ink,-30,0,-34,2,-39,1,-43,3,-38,3,-34,4,-30,2);
  poly(jade,-30,.5,-34,2.5,-39,1.6,-41,2.6,-38,2.4,-34,3.4,-30,1.6);
  poly(ink,-31,-1.8,-16,-1.8,-16,1.8,-31,1.8);
  poly(teal,-30,-1.2,-16,-1.2,-16,1.2,-30,1.2);
  poly(mint,-30,-1,-16,-1,-16,-.5,-30,-.5);
  for(let x=-28;x<-18;x+=2.3) poly(gold,x,-1.3,x+.7,-1.3,x+1.8,1.3,x+1.1,1.3);
  gem(-31,2.8);

  // Tapered silver edges and two jade facets meeting along a central ridge.
  poly(ink,-17,-4.8,25,-3.8,43,0,25,3.8,-17,4.8);
  poly(white,-17,-3.8,25,-2.8,39,0,25,2.8,-17,3.8);
  poly(mint,-16,-2.9,24,-2,35,0,-16,0);
  poly(style.facet,-16,0,36,0,25,2.2,-16,3.1);
  poly(teal,-16,-1.3,23,-.8,32,0,23,.8,-16,1.3);
  poly(jade,-16,-.8,23,-.8,29,0,-16,0);
  // Short bands of reflected light instead of a continuous polished sheen.
  for(const a of [6,8,17]) poly(white,a,-2.9,a+1,-2.9,a+3,-1,a+2,-1);
  poly(mint,10,1,19,1,16,2,9,2);

  // Paired gold cloud quillons with jade inlay.
  for (const side of [-1,1]) {
    const wing=(c,...p)=>poly(c,...p.map((v,i)=>i%2?v*side:v));
    wing(ink,-20,0,-19,5,-17,8,-10,10,-13,7,-13,5,-6,3,-13,0);
    wing(shadow,-19,0,-18.4,5,-16.6,7.5,-12,9,-14,6,-13,4,-9,3,-13,1);
    wing(gold,-19,0,-17.6,5,-16,7,-12.5,8.5,-15,5,-10,3,-14,1);
    wing(light,-18,2,-16,6.5,-13,8,-15.5,5.5,-14,3);
    wing(teal,-16,2,-15,4.5,-8,3,-12,2);
    wing(mint,-15,2.5,-14.5,3.6,-10,3);
    wing(gold,-14,0,-12,2,-6,0);
  }
  gem(-17,4.3);
  gem(-10,2.2);
}

// Project a jade seal into the same pixel grid as the blade. Draw it first
// so the solid blade and the rider always occlude its translucent strokes.
const jade=0x65ffdfce, gold=0xffda82ee, pearl=0xfffbd4ff;
function pixelLine(plot) {
  return (c,...p)=>{
    for(let i=2;i<p.length;i+=2) {
      const a=p[i-2], b=p[i-1], da=p[i]-a, db=p[i+1]-b;
      const n=Math.ceil(Math.hypot(da,db)*bladeDensity*2);
      for(let j=0;j<=n;j++) plot(a+da*j/n,b+db*j/n,c);
    }
  };
}

function paintSeal(plot,rotation,style) {
  const jade=style.mint<<8|206;
  const line=pixelLine(plot);
  // Thin arcs, eight cloud petals and four gold cardinal points.
  const step=Math.PI/4;
  for(let i=0;i<8;i++) {
    const angle=step*i+rotation, u=Math.cos(angle), v=Math.sin(angle);
    const local=(c,...p)=>{
      const coords=[];
      for(let j=0;j<p.length;j+=2) coords.push(p[j]*u-p[j+1]*v,p[j]*v+p[j+1]*u);
      line(c,...coords);
    };
    for(const [r,c,gap] of [[13,jade,.02],[16,gold,.14]]) {
      for(let t=gap;t<=step-gap;t+=.012) plot(r*Math.cos(angle+t),r*Math.sin(angle+t),c);
    }
    local(style.mint<<8|176,8,-3,11,0,8,3);
    local(jade,10,-4,14,0,10,4);
    local(gold,14,0,16,-1.6,18,0,16,1.6,14,0);
    local(pearl,15.5,0,16.5,0);
    if(i%2===0) local(pearl,18,0,20,0);
  }
}

function paintClouds(plot) {
  const line=pixelLine(plot);
  for(const s of [-1,1]) {
    line(jade,15,9*s,20,9*s,24,6*s,32,5*s,38,3*s);
    line(gold,19,7*s,21,7*s,24,5*s);
    line(jade,-16,10*s,-20,9*s,-24,6*s,-33,5*s);
    line(gold,-19,7*s,-23,5*s,-28,4*s);
    line(pearl,27,6*s,29,6*s);
  }
}

// Draw the silhouette of each aura in blade space before projecting it.
function paintAura(plot,level,style) {
  if(level===1) return paintClouds(plot);
  const line=pixelLine(plot), glow=style.mint<<8|245, core=style.white<<8|255;
  const rim=style.teal<<8|230, body=style.jade<<8|205;
  for(const side of [-1,1]) {
    const stroke=(c,...p)=>line(c,...p.map((v,i)=>i%2?v*side:v));
    const plume=(x,y,tip,height)=>{
      stroke(rim,x,y,x-5,y+4,tip+6,height,tip,height,tip+8,height-3,x,y);
      stroke(body,x,y+1,x-6,y+3,tip+5,height-1,tip+9,height-2,x,y+1);
      stroke(glow,x,y,x-6,y+2,tip+6,height-1,tip,height);
    };
    if(level===2) {
      for(let i=0;i<3;i++) plume(-10-i*4,9-i*2,-31-i*5,20-i*5);
      stroke(glow,14,9,22,8,28,5,38,3);
      stroke(core,17,7,22,6,25,5);
    } else if(level===3) {
      for(const path of [[-41,8,-30,13,-33,9,-23,12,-15,6],
        [9,10,20,14,17,10,31,8,27,6,42,2],[22,9,26,14,32,15]]) {
        for(const dy of [-1,1]) stroke(body,...path.map((v,i)=>i%2?v+dy:v));
        stroke(core,...path);
      }
    } else if(level===4) {
      for(const [x,y] of [[-14,8],[4,10],[23,5],[38,2]]) {
        stroke(rim,x,y,x-10,y+8,x-9,y+4,x-20,y+9,x-12,y+1,x,y);
        stroke(body,x,y,x-9,y+6,x-8,y+3,x-18,y+8,x-11,y+2,x,y);
        stroke(glow,x,y,x-10,y+3,x-8,y+2,x-15,y+6);
        stroke(core,x,y,x-6,y+1);
      }
    } else {
      // Two pairs of short spirit blades, with separate guards and hilts.
      for(const [x,y] of [[-28,18],[-11,24]]) {
        stroke(rim,x-6,y,x+17,y,x+25,y,x+16,y+2,x,y+2,x,y-2,x+16,y-2,x+25,y);
        stroke(gold,x-5,y,x+23,y);
        stroke(glow,x,y-1,x+16,y-1,x+22,y,x+16,y+1,x,y+1);
        stroke(core,x,y,x+19,y);
        stroke(gold,x+2,y-4,x,y-2,x,y+2,x+2,y+4);
        stroke(core,x,y-2,x,y+2);
      }
      stroke(glow,10,11,25,9,39,3,29,6,25,5,19,8);
      stroke(gold,-17,10,-26,8,-40,6);
    }
  }
}

// Snap each projected view directly to the pixel grid. No interpolated
// colours or partial alpha, including along the four diagonal silhouettes.
function renderTier(level,style) {
  const k=bladeDensity, w=bladeWidth*k, h=bladeHeight*k;
  const sw=sealWidth*k, sh=sealHeight*k;
  const rows=h*flightViews.length+Math.ceil(sealFrames/sealColumns)*sh;
  const rgba=new Uint8Array(w*rows*4);
  let offset=0;
  for(const dir of flightViews) {
    const {x,y}=directions[dir];
    const pixels=new Uint32Array(w*h);
    const clouds=new Uint32Array(w*h);
    paintAura((a,b,c)=>{
      const i=Math.floor(w/2+k*(x*a-y*b)),j=Math.floor(h/2+k*projection*(y*a+x*b));
      clouds[j*w+i]=c;
    },level,style);
    paint((color,...p)=>{
      const points=[];
      for(let i=0;i<p.length;i+=2) {
        const a=p[i],b=p[i+1];
        points.push([w/2+k*(x*a-y*b),h/2+k*projection*(y*a+x*b)]);
      }
      const ys=points.map(point=>point[1]);
      const bottom=Math.max(...ys);
      for(let j=Math.floor(Math.min(...ys));j<bottom;j++) {
        const row=j+.5, hits=[];
        let [u,v]=points.at(-1);
        for(const [a,b] of points) {
          if ((v>row)!==(b>row)) hits.push(u+(row-v)*(a-u)/(b-v));
          u=a; v=b;
        }
        hits.sort((a,b)=>a-b);
        for(let i=0;i<hits.length;i+=2) pixels.fill(color,j*w+Math.round(hits[i]),j*w+Math.round(hits[i+1]));
      }
    },style);
    for(let i=0;i<pixels.length;i++) {
      const c=pixels[i] ? (pixels[i]<<8)|255 : clouds[i];
      if (c) rgba.set([c>>>24,(c>>>16)&255,(c>>>8)&255,c&255],offset);
      offset+=4;
    }
  }
  // Rotate before projection so the ellipse stays level at every angle.
  const base=new Uint32Array(sw*sh);
  for(let j=0;j<sh;j++) for(let i=0;i<sw;i++) {
    const r=Math.hypot((i+.5-sw/2)/k,(j+.5-sh/2)/(k*projection));
    if (r<16) base[j*sw+i]=r>13 ? style.teal<<8|190 : style.teal<<8|105;
  }
  for(let f=0;f<sealFrames;f++) {
    const seal=base.slice();
    paintSeal((a,b,c)=>{
      const i=Math.floor(sw/2+k*a), j=Math.floor(sh/2+k*projection*b);
      seal[j*sw+i]=c;
    },f*Math.PI/(2*sealFrames),style);
    const origin=offset+4*((f%sealColumns)*sw+Math.floor(f/sealColumns)*sh*w);
    for(let j=0;j<sh;j++) for(let i=0;i<sw;i++) {
      const c=seal[j*sw+i];
      if(c) rgba.set([c>>>24,(c>>>16)&255,(c>>>8)&255,c&255],origin+4*(j*w+i));
    }
  }
  return rgba;
}

// One column per level keeps the same animation phase across upgrades.
export function renderFlightBlade() {
  const w=bladeWidth*bladeDensity, width=w*windStyles.length;
  const columns=windStyles.map((style,i)=>renderTier(i+1,style));
  const rows=columns[0].length/(4*w);
  const atlas=new Uint8Array(width*rows*4);
  columns.forEach((column,i)=>{
    for(let y=0;y<rows;y++) atlas.set(column.subarray(y*w*4,(y+1)*w*4),(y*width+i*w)*4);
  });
  return encodePng(width,rows,atlas);
}
