import {encodePng} from './pixel-png.mjs';
import {directions} from '../src/characters/directions.js';
import {flightViews,bladeWidth,bladeHeight,bladeDensity,projection} from '../src/effects/wind-sword.js';

// Wind-swept jian. Coordinates are measured along and across the blade,
// with the rider's feet at (0,0). Keep the facets flat like the HUD icon.
function paint(poly) {
  const ink=0x10253b, gold=0xffc461, shadow=0x91502b, light=0xfff2b0;
  const teal=0x096474, jade=0x10cbb2, mint=0x9fffe9, white=0xf5ffff;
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
  poly(ink,-17,-4.5,28,-3.3,43,0,28,3.3,-17,4.5);
  poly(white,-17,-3.8,28,-2.6,40,0,28,2.6,-17,3.8);
  poly(mint,-16,-2.9,27,-1.9,38,0,-16,0);
  poly(0x3695ad,-16,0,38,0,27,2,-16,3.1);
  poly(teal,-16,-1.6,24,-.75,36,0,24,.75,-16,1.6);
  poly(jade,-16,-1,30,0,-16,1);
  poly(white,-10,-.35,28,0,-10,.35);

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

// Rasterize polygons after projection, then average 4×4 coverage samples.
// This avoids rotating already quantized pixels at runtime.
export function renderFlightBlade() {
  const n=4, k=bladeDensity*n;
  const w=bladeWidth*k, h=bladeHeight*k;
  const rgba=new Uint8Array(w*h*4*flightViews.length/(n*n));
  let offset=0;
  for(const dir of flightViews) {
    const {x,y}=directions[dir];
    const pixels=new Uint32Array(w*h);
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
    });
    for(let j=0;j<h;j+=n) for(let i=0;i<w;i+=n) {
      let r=0,g=0,b=0,count=0;
      for(let v=0;v<n;v++) for(let u=0;u<n;u++) {
        const c=pixels[(j+v)*w+i+u];
        if (!c) continue;
        r+=c>>16; g+=(c>>8)&255; b+=c&255; count++;
      }
      if (count) rgba.set([r/count,g/count,b/count,Math.round(255*count/(n*n))],offset);
      offset+=4;
    }
  }
  return encodePng(w/n,h/n*flightViews.length,rgba);
}
