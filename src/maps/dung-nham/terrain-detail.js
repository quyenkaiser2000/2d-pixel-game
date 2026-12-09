import {canvas,clamp} from '../../engine/pixels.js';

const tileSize=128, samples=2, cacheLimit=32;
const textureSize=256, textureMask=textureSize-1;
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
const luminance=(r,g,b)=>(r*.25+g*.64+b*.11);
const isHot=(r,g,b)=>r>101 && r>g*1.36 && r>b*1.95;

function grainAt(x,y) {
  const hash=Math.imul(x^7919,374761393)^Math.imul(y^6857,668265263);
  return ((hash^(hash>>>13))&65535)/65535;
}

function createGrain() {
  const stone=new Float32Array(textureSize**2);
  const dust=new Float32Array(stone.length);
  function value(x,y,step) {
    const ix=Math.floor(x/step), iy=Math.floor(y/step);
    const u=smooth(x/step-ix), v=smooth(y/step-iy);
    const mask=textureSize/step-1;
    return mix(mix(grainAt(ix&mask,iy&mask),grainAt((ix+1)&mask,iy&mask),u),
      mix(grainAt(ix&mask,(iy+1)&mask),grainAt((ix+1)&mask,(iy+1)&mask),u),v);
  }
  for (let y=0;y<textureSize;y++) {
    for (let x=0;x<textureSize;x++) {
      const p=y*textureSize+x;
      const broad=value(x,y,16), relief=value(x,y,4), vein=value((x+38)&textureMask,y,32);
      const fleck=grainAt(x+151,y+993);
      const ridge=((y*3+x+vein*26)/13)%1;
      const strata=broad>.41 ? (ridge<.16 ? -6.4 : ridge<.31 ? 5.4 : 0) : 0;
      stone[p]=(broad-.5)*15+(relief-.5)*12+strata+(fleck<.055?-6.8:fleck>.92?6.3:0);
      dust[p]=(broad-.5)*11+(relief-.5)*8+(fleck>.90?6:fleck<.06?-4.6:0);
    }
  }
  return {stone,dust};
}

export function createTerrainDetail(source) {
  const cache=new Map();
  const texture=createGrain();
  const input=source.getContext('2d');
  const columns=Math.ceil(source.width/tileSize), rows=Math.ceil(source.height/tileSize);

  function bakeTile(x,y,w,h) {
    const image=input.getImageData(x-1,y-1,w+2,h+2);
    const inputWidth=image.width, inputPixels=image.data;
    const lum=new Float32Array(inputWidth*image.height);
    for (let i=0;i<lum.length;i++) lum[i]=luminance(inputPixels[i*4],inputPixels[i*4+1],inputPixels[i*4+2]);
    const art=canvas(w*samples,h*samples), g=art.getContext('2d');
    const output=g.createImageData(art.width,art.height);
    const pixels=output.data;
    for (let row=0;row<art.height;row++) {
      const iy=Math.floor(row/samples)+1;
      const wy=y*samples+row;
      const toneRow=(wy&textureMask)*textureSize;
      const dy=row%samples ? inputWidth : -inputWidth;
      for (let col=0;col<art.width;col++) {
        const ix=Math.floor(col/samples)+1;
        const wx=x*samples+col;
        const i=iy*inputWidth+ix;
        const p=i*4, rgba=(row*art.width+col)*4;
        const r=inputPixels[p], green=inputPixels[p+1], b=inputPixels[p+2];
        const dx=col%samples ? 1 : -1;
        // Refine shade transitions within a material. Strong edges remain discrete.
        const wxEdge=clamp(1-Math.abs(lum[i]-lum[i+dx])/36,0,1)*.23;
        const wyEdge=clamp(1-Math.abs(lum[i]-lum[i+dy])/36,0,1)*.23;
        const nx=(i+dx)*4, ny=(i+dy)*4;
        const grainIndex=toneRow+(wx&textureMask);
        const dust=clamp((lum[i]-46)/47,0,1);
        const hot=isHot(r,green,b);
        const grain=mix(texture.stone[grainIndex],texture.dust[grainIndex],dust)*(hot?.16:1);
        pixels[rgba]=r+(inputPixels[nx]-r)*wxEdge+(inputPixels[ny]-r)*wyEdge+grain;
        pixels[rgba+1]=green+(inputPixels[nx+1]-green)*wxEdge+(inputPixels[ny+1]-green)*wyEdge+grain*.92;
        pixels[rgba+2]=b+(inputPixels[nx+2]-b)*wxEdge+(inputPixels[ny+2]-b)*wyEdge+grain*.89;
        pixels[rgba+3]=inputPixels[p+3];
      }
    }
    g.putImageData(output,0,0);
    return art;
  }

  return function drawDetail(g,bounds) {
    const left=Math.max(0,Math.floor(bounds.x/tileSize));
    const top=Math.max(0,Math.floor(bounds.y/tileSize));
    const right=Math.min(columns,Math.ceil((bounds.x+bounds.width)/tileSize));
    const bottom=Math.min(rows,Math.ceil((bounds.y+bounds.height)/tileSize));
    for (let row=top;row<bottom;row++) {
      for (let col=left;col<right;col++) {
        const x=col*tileSize, y=row*tileSize;
        const w=Math.min(source.width-x,tileSize), h=Math.min(source.height-y,tileSize);
        const key=row*columns+col;
        const tile=cache.get(key) ?? bakeTile(x,y,w,h);
        cache.delete(key);
        cache.set(key,tile);
        if (cache.size>cacheLimit) cache.delete(cache.keys().next().value);
        g.drawImage(tile,x,y,w,h);
      }
    }
  };
}
