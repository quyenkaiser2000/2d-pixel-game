import {canvas, pixel, randomFrom} from '../../engine/pixels.js';
import {mapHeight, mapWidth} from './layout.js';

// Light enters through breaks in the canopy. Paint the soft penumbra once,
// then move the translucent shafts a few world pixels as the canopy sways.
function paintSunbeam() {
  const shaft=canvas(96,144), g=shaft.getContext('2d');
  const image=g.createImageData(shaft.width,shaft.height);
  for(let row=0;row<shaft.height;row++) {
    const t=(row+.5)/shaft.height;
    const fade=Math.sin(t*Math.PI)**1.35;
    for(let col=0;col<shaft.width;col++) {
      const u=((col+.5)/shaft.width-.5)/(.28+t*.22);
      const edge=Math.max(0,1-u*u);
      const bands=.52+.34*Math.cos(u*10+t*.7)+.12*Math.cos(u*22-t);
      const i=(row*shaft.width+col)*4;
      image.data[i]=255;
      image.data[i+1]=235;
      image.data[i+2]=174;
      image.data[i+3]=fade*edge*edge*bands*91;
    }
  }
  g.putImageData(image,0,0);
  return shaft;
}

const shafts=[
  {x:209,y:45,w:105,h:510}, {x:303,y:78,w:164,h:560},
  {x:515,y:128,w:68,h:384}, {x:754,y:131,w:137,h:410}
];

export function createAtmosphere() {
  const beam=paintSunbeam(), random=randomFrom(40831);
  const flecks=Array.from({length:38},()=>({
    x:random()*mapWidth,y:random()*mapHeight,phase:random(),speed:.048+random()*.05
  }));

  return function drawAir(g,bounds,time) {
    g.save();
    g.imageSmoothingEnabled=true;
    for(const {x,y,w,h} of shafts) {
      if (x-w>bounds.x+bounds.width || x+w+h*.53<bounds.x || y>bounds.y+bounds.height || y+h<bounds.y) continue;
      const sway=Math.sin(time*.23+x)*5;
      g.save();
      g.transform(1,0,.53,1,x+sway,y);
      g.globalAlpha=.6+.12*Math.sin(time*.31+y);
      g.drawImage(beam,-w/2,0,w,h);
      g.restore();
    }
    for(const {x,y,phase,speed} of flecks) {
      const age=(time*speed+phase)%1;
      const px=x+age*44+Math.sin(age*9+phase*7)*6, py=y-age*33;
      if(px<bounds.x || px>bounds.x+bounds.width || py<bounds.y || py>bounds.y+bounds.height) continue;
      g.globalAlpha=Math.sin(age*Math.PI)**2*.8;
      pixel(g,px,py,2,1,'#fff0b9');
    }
    g.restore();
  };
}
