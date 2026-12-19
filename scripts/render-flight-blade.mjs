import {encodePng} from './pixel-png.mjs';
import {directions} from '../src/characters/directions.js';
import {flightViews,bladeWidth,bladeHeight,bladeDensity,projection} from '../src/effects/wind-sword.js';

// Wind-swept jian. Coordinates are measured along and across the blade,
// with the rider's feet at (0,0). Keep the facets flat like the HUD icon.
function paint(poly) {
  const ink=0x17152e, gold=0xeaa53f, shadow=0x91502b, light=0xfff2b0;
  const teal=0x11556a, jade=0x17b499, mint=0x73e4cc, white=0xdafbf1;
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
  poly(0x3688a1,-16,0,36,0,25,2.2,-16,3.1);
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

// Snap each projected view directly to the pixel grid. No interpolated
// colours or partial alpha, including along the four diagonal silhouettes.
export function renderFlightBlade() {
  const k=bladeDensity, w=bladeWidth*k, h=bladeHeight*k;
  const rgba=new Uint8Array(w*h*4*flightViews.length);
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
    for(const c of pixels) {
      if (c) rgba.set([c>>16,(c>>8)&255,c&255,255],offset);
      offset+=4;
    }
  }
  return encodePng(w,h*flightViews.length,rgba);
}
