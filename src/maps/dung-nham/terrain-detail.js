import {clamp} from '../../engine/pixels.js';

const textureSize=1024, textureMask=textureSize-1;
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
const luminance=(r,g,b)=>r*.25+g*.64+b*.11;
const isHot=(r,g,b)=>r>101 && r>g*1.36 && r>b*1.95;

function grainAt(x,y) {
  let hash=Math.imul(x^7919,374761393)^Math.imul(y^6857,668265263);
  hash=Math.imul(hash^(hash>>>13),1274126177);
  return ((hash^(hash>>>16))>>>0)/4294967295;
}

function noise(x,y,step) {
  const px=x/step, py=y/step, ix=Math.floor(px), iy=Math.floor(py);
  const u=smooth(px-ix), v=smooth(py-iy), mask=textureSize/step-1;
  return mix(mix(grainAt(ix&mask,iy&mask),grainAt((ix+1)&mask,iy&mask),u),
    mix(grainAt(ix&mask,(iy+1)&mask),grainAt((ix+1)&mask,(iy+1)&mask),u),v);
}

function createMaterials() {
  const stone=new Float32Array(textureSize**2), ash=new Float32Array(stone.length);
  const cellSize=64, cellCount=textureSize/cellSize, cellMask=cellCount-1;
  const centers=Array.from({length:cellCount**2},(_,i)=>({
    x:.16+grainAt(i,519)*.68, y:.16+grainAt(i,731)*.68, tone:grainAt(i,842)
  }));
  for (let y=0;y<textureSize;y++) {
    for (let x=0;x<textureSize;x++) {
      const broad=noise(x,y,32), grit=noise(x+19,y-73,4);
      const fold=noise(x+197,y+251,16), drift=noise(x-75,y+300,128);
      const kink=noise(x-38,y+50,8);
      const px=(x+16*(fold-.5)+19*(drift-.5)+6*(kink-.5))/cellSize;
      const py=(y+14*(broad-.5)+6*(grit-.5))/cellSize;
      const ix=Math.floor(px), iy=Math.floor(py);
      let nearest=Infinity, second=Infinity, nx=0, ny=0, ex=0, ey=0, tone=0;
      for (let row=iy-1;row<=iy+1;row++) {
        for (let col=ix-1;col<=ix+1;col++) {
          const cell=centers[(row&cellMask)*cellCount+(col&cellMask)];
          const dx=col+cell.x-px, dy=row+cell.y-py;
          const d=dx*dx+dy*dy;
          if (d<nearest) {
            second=nearest; ex=nx; ey=ny;
            nearest=d; nx=dx; ny=dy; tone=cell.tone;
          } else if (d<second) {
            second=d; ex=dx; ey=dy;
          }
        }
      }
      const edge=(second-nearest)/Math.max(.1,2*Math.hypot(ex-nx,ey-ny));
      const split=.027+(1-fold)**3*.023;
      const cleft=1-smooth(clamp(edge/split,0,1));
      const rim=(1-smooth(clamp((edge-split)/.075,0,1)))*(1-cleft);
      const side=(ex-nx)*.6+(ey-ny)*.8;
      const strata=noise(x+y*.66,y-x*.08,8);
      const chip=broad>.44 ? (grit-.5)*15+(strata>.7?3:strata<.32?-5:0) : 0;
      const wear=mix(.47,1,clamp(fold*1.55,0,1));
      const fleck=grainAt(x+151,y+993);
      const p=y*textureSize+x;
      stone[p]=(tone-.5)*18+(broad-.5)*12+(nx*.75+ny*.9)*18+
        (fold-.5)*17+chip+(-cleft*27+rim*(side<0?22:-11))*wear+(fleck-.5)*7;
      ash[p]=(drift-.5)*13+(broad-.5)*10+(grit-.5)*10+
        (fold>.48 && drift<.59 ? -cleft*15+rim*(side<0?13:-5) : 0)+
        (fleck>.974?11:fleck<.042?-8:0);
    }
  }
  return {stone,ash};
}

// Apply the grain once, before the high-resolution stonework and foliage.
// Keep the projected ridges crisp and avoid a change in detail after entry.
export function textureTerrain(g,width,height){
  const {stone,ash}=createMaterials();
  const image=g.getImageData(0,0,width,height),p=image.data;
  for(let y=0;y<height;y++){
    const row=(y&textureMask)*textureSize;
    for(let x=0,i=y*width*4;x<width;x++,i+=4){
      if(isHot(p[i],p[i+1],p[i+2]))continue;
      const k=row+(x&textureMask);
      const t=smooth(clamp((luminance(p[i],p[i+1],p[i+2])-30)/65,0,1));
      const grain=mix(stone[k],ash[k],.36+t*.36);
      p[i]+=grain;
      p[i+1]+=grain*.92;
      p[i+2]+=grain*.84;
    }
  }
  g.putImageData(image,0,0);
}
