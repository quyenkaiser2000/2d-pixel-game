import {canvas, pixel, randomFrom} from '../../engine/pixels.js';
import {toWorldPoint} from './layout.js';

function paintShaft() {
  const art=canvas(64,112), g=art.getContext('2d');
  const image=g.createImageData(art.width,art.height);
  for(let y=0;y<art.height;y++) {
    const v=(y+.5)/art.height;
    const fade=Math.sin(Math.PI*v)**1.3;
    for(let x=0;x<art.width;x++) {
      const u=((x+.5)/art.width-.5)/(.20+.28*v);
      const edge=Math.max(0,1-u*u);
      const bands=.61+.23*Math.cos(u*12+v*.6)+.12*Math.cos(u*25-v);
      const i=(y*art.width+x)*4;
      image.data[i]=159;
      image.data[i+1]=222;
      image.data[i+2]=247;
      image.data[i+3]=fade*edge*edge*bands*99;
    }
  }
  g.putImageData(image,0,0);
  return art;
}

function paintMist() {
  const art=canvas(112,22), g=art.getContext('2d');
  const image=g.createImageData(art.width,art.height);
  for(let y=0;y<art.height;y++) for(let x=0;x<art.width;x++) {
    const u=(x+.5)/art.width, v=(y+.5)/art.height;
    const drift=.09*Math.sin(u*7)+.055*Math.sin(u*15+.7);
    const width=.32+.09*Math.sin(u*9);
    const band=Math.max(0,1-Math.abs((v-.5-drift)/width));
    const i=(y*art.width+x)*4;
    image.data[i]=119;
    image.data[i+1]=191;
    image.data[i+2]=222;
    image.data[i+3]=52*Math.sin(Math.PI*u)**2*band**2*(.76+.24*Math.sin(u*22+v*9));
  }
  g.putImageData(image,0,0);
  return art;
}

// Shafts stay anchored to roof fissures. Only motes within the beam drift.
const fissures=[
  [766,907,93,295,.39,.86], [803,923,42,219,.39,.66],
  [505,171,156,404,.53,.95], [550,189,88,346,.53,.66],
  [1009,170,157,366,.36,.72], [180,651,113,252,.47,.67],
  [1341,639,83,244,.41,.54], [795,11,102,238,.42,.74]
].map(([sx,sy,w,h,shear,opacity])=>{
  const [x,y]=toWorldPoint([sx,sy]);
  return {x,y,w,h,shear,opacity};
});

// Cold air pools at the ledges and the damp end of the stream.
const banks=[
  [491,452,470,53,.37],[1149,476,454,63,.62],[809,231,535,65,.93],
  [215,894,394,52,.45],[1236,883,338,54,.75],[700,657,325,49,.18],
  [951,1104,335,59,.87],[872,117,326,47,.34]
].map(([sx,sy,w,h,phase])=>{
  const [x,y]=toWorldPoint([sx,sy]);
  return {x,y,w,h,phase};
});

function visible(bounds,x,y,w,h) {
  return x+w>bounds.left && x<bounds.right && y+h>bounds.top && y<bounds.bottom;
}

export function createCaveAtmosphere() {
  const beam=paintShaft(), mist=paintMist(), random=randomFrom(73145);
  const lights=fissures.map(fissure=>({...fissure,motes:Array.from({length:7},()=>({
    cross:(random()-.5)*.58, phase:random(), speed:.045+random()*.06
  }))}));

  return function drawAtmosphere(g,bounds,time) {
    g.save();
    g.imageSmoothingEnabled=true;
    for(const {x,y,w,h,shear,opacity,motes} of lights) {
      if (!visible(bounds,x-w/2,y,w+h*shear,h)) continue;
      g.save();
      g.transform(1,0,shear,1,x,y);
      g.globalAlpha=opacity;
      g.drawImage(beam,-w/2,0,w,h);
      for(const {cross,phase,speed} of motes) {
        const age=(time*speed+phase)%1;
        g.globalAlpha=Math.sin(Math.PI*age)**2*opacity*.56;
        pixel(g,w*cross+Math.sin(age*9+phase*6)*6,age*h,phase<.3?1:2,1,'#d4f2ff');
      }
      g.restore();
    }
    for(const {x,y,w,h,phase} of banks) {
      const offset=Math.sin(time*.16+phase*6)*29;
      if(!visible(bounds,x+offset-w/2,y-h/2,w,h)) continue;
      g.globalAlpha=.67+Math.sin(time*.24+phase*7)*.13;
      g.drawImage(mist,x+offset-w/2,y-h/2,w,h);
    }
    g.restore();
  };
}
