import {canvas,pixel} from '../../engine/pixels.js';
import {vaporNoise} from '../../effects/cloud-light.js';
import {outline} from './inlay-art.js';
import {courtAxis,summitBounds} from './plaza-layout.js';

// Axis offset, lip, height, width and rock layer. The water and its spray
// share a source. Shorter distant falls disappear behind the nearer ridge.
export const springs=[[-552,86,264,14,3],[-536,91,170,4,3],[-320,-11,101,5,2],
  [354,13,79,4,2],[526,110,175,5,3],[547,122,251,13,3]];

export const flow=(w,t)=>w*(t*.64+t**4*.91-.39*Math.exp(-t*13));

// The nearer cranes live down in the valley layer. This much smaller
// flock crosses the high pass, giving the central face a sense of scale.
function passFlock(g,time) {
  const age=(time/39+.55)%1;
  if(age>.81) return;
  const x=age*1390-617,y=7-age*163+Math.sin(age*9)*17;
  g.globalAlpha=Math.min(1,age*8,(.81-age)*8)*.83;
  for(let i=0;i<5;i++) {
    const rank=Math.ceil(i/2);
    const u=x-rank*23+Math.sin(time*.54+i)*4;
    const v=y+(i%2?8:-5)*rank+Math.sin(time*1.54+i)*2;
    const beat=Math.sin(time*3.2+i*1.78);
    pixel(g,u-3,v,8,1,'#fff6d0');
    pixel(g,u+2,v-1,4,1,'#ffe7af');
    for(const side of [-1,1]) {
      const dy=beat*5+side*2;
      outline(g,[[u,v],[u+.4,v-dy*.58-1],[u-4,v-dy]],'#fff3de',1.4,false);
      pixel(g,u-5,v-dy,2,1,'#34425a');
    }
  }
}

// Wind stretches cloud tops out of the notches. Backlit edges look warm
// in the west, with the lower body in the reflected blue of the valley.
function cloud(warm) {
  const sprite=canvas(256,86),g=sprite.getContext('2d'),mist=g.createImageData(256,86);
  const noise=vaporNoise(warm?8701:7193);
  for(let col=0;col<256;col++) {
    const u=col/256,span=Math.sin(u*Math.PI),bend=noise(u*.6,.18)-.5;
    for(let row=0;row<86;row++) {
      const v=row/86,n=noise(u,v*.49),z=v-.5+bend*.41+(n-.5)*.48;
      const density=Math.exp(-z*z*32)*(.23+n*.89);
      const rim=Math.exp(-((z+.108)**2)*240)*(.5+n);
      const light=n*63+rim*54,k=(row*256+col)*4;
      mist.data[k]=(warm?169:111)+light;
      mist.data[k+1]=(warm?162:154)+light;
      mist.data[k+2]=(warm?154:191)+light;
      mist.data[k+3]=span**1.4*Math.min(1,v*9,(1-v)*8)*(232*density+22*rim);
    }
  }
  g.putImageData(mist,0,0);
  return sprite;
}

// Draw these banks after the valley weather, but before the citadel so
// even a dense fold can never wash out a roof, a sign or a character.
const drifts=[
  [-802,11,587,103,.62,34,false],[815,46,594,166,.79,32,false],
  [-492,-47,492,102,.53,24,true],[-222,46,427,97,.38,20,true],
  [214,-23,354,77,.39,26,false],[459,78,484,103,.44,19,false],
  [-580,225,579,161,.84,32,false],[612,217,562,162,.84,27,false],
  [-682,300,462,135,.64,21,false],[604,337,413,113,.74,25,false]
];

export function createSummitWeather() {
  let warm,cold;
  return (g,b,{time,reduced,sunlightAt})=>{
    if(b.y>450 || b.x>summitBounds.x+summitBounds.w || b.x+b.width<summitBounds.x) return;
    g.save();
    g.translate(courtAxis,0);
    if(!reduced) {
      if(b.y<59) passFlock(g,time);
      for(const [x,y,h,w] of springs) {
        if(y+h<b.y) continue;
        for(let i=0;i<w;i++) {
          const t=(time*(.41+.03*(i%5))+i*.618+Math.abs(x)*.13)%1;
          const dx=Math.sin(i*83+x)*w*(.4+t*t)+Math.sign(x)*flow(w,t);
          g.globalAlpha=(1-t)*Math.sin(t*Math.PI)*.87;
          pixel(g,x+dx,y+h*t*t,1,1+t*h*.105,'#edffff');
        }
      }
    }
    g.imageSmoothingEnabled=true;
    for(const [x,y,w,h,alpha,period,gold] of drifts) {
      if(y+h<b.y || courtAxis+x+w<b.x || courtAxis+x-w>b.x+b.width) continue;
      const sprite=gold?(warm??=cloud(true)):(cold??=cloud(false));
      const light=.6+.4*sunlightAt(x+courtAxis,y);
      for(let i=0;i<(reduced?1:2);i++) {
        const age=reduced?.5:(1+time/period+x*.001+i*.5)%1;
        const dx=(age-.5)*w*.51,dy=Math.sin(age*6.28)*h*.13;
        g.globalAlpha=alpha*light*Math.sin(age*Math.PI)**2;
        g.drawImage(sprite,x+dx-w*.5,y+dy-h*.5,w,h);
      }
    }
    g.restore();
  };
}
