import {canvas,clamp} from '../../engine/pixels.js';

const tileSize=128, samples=2, cacheLimit=48;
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

export function createTerrainDetail(source) {
  const cache=new Map();
  const {stone,ash}=createMaterials();
  const input=source.getContext('2d');
  // The archive defines the shapes and palette. A coarse color wash omits its baked square noise.
  const palette=canvas(source.width,source.height), wash=palette.getContext('2d',{willReadFrequently:true});
  wash.filter='blur(2.8px)';
  wash.drawImage(source,0,0);
  const columns=Math.ceil(source.width/tileSize), rows=Math.ceil(source.height/tileSize);

  function bakeTile(x,y,w,h) {
    const {data:original}=input.getImageData(x,y,w,h);
    const {width:colorWidth,data:colors}=wash.getImageData(x-1,y-1,w+2,h+2);
    const art=canvas(w*samples,h*samples), g=art.getContext('2d');
    const output=g.createImageData(art.width,art.height);
    const pixels=output.data;
    for (let row=0;row<art.height;row++) {
      const py=(row+.5)/samples+.5, iy=Math.floor(py), fy=py-iy;
      const baseRow=Math.floor(row/samples)*w;
      const shadeRow=iy*colorWidth;
      const toneRow=((y*samples+row)&textureMask)*textureSize;
      for (let col=0;col<art.width;col++) {
        const px=(col+.5)/samples+.5, ix=Math.floor(px), fx=px-ix;
        const src=(baseRow+Math.floor(col/samples))*4;
        const dst=(row*art.width+col)*4;
        const r=original[src], green=original[src+1], b=original[src+2];
        if (isHot(r,green,b)) {
          pixels[dst]=r;
          pixels[dst+1]=green;
          pixels[dst+2]=b;
        } else {
          const i=(shadeRow+ix)*4, below=i+colorWidth*4;
          const red=mix(mix(colors[i],colors[i+4],fx),mix(colors[below],colors[below+4],fx),fy);
          const g0=mix(mix(colors[i+1],colors[i+5],fx),mix(colors[below+1],colors[below+5],fx),fy);
          const blue=mix(mix(colors[i+2],colors[i+6],fx),mix(colors[below+2],colors[below+6],fx),fy);
          // Retain the sharp shoreline from the archive, even where its orange wash meets dark rock.
          const bleed=clamp((red-g0*1.45-18)/50,0,1);
          const rt=mix(red,r,bleed), gt=mix(g0,green,bleed), bt=mix(blue,b,bleed);
          const material=smooth(clamp((luminance(rt,gt,bt)-38)/54,0,1));
          const pattern=toneRow+((x*samples+col)&textureMask);
          const detail=mix(stone[pattern],ash[pattern],material);
          pixels[dst]=rt+detail*(.94+material*.12);
          pixels[dst+1]=gt+detail*.94;
          pixels[dst+2]=bt+detail*(.98-material*.21);
        }
        pixels[dst+3]=original[src+3];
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
    // Keep the whole visible area resident. Draw the base tile while detailed tiles warm up.
    let canBake=true;
    for (let row=top;row<bottom;row++) {
      for (let col=left;col<right;col++) {
        const x=col*tileSize, y=row*tileSize;
        const w=Math.min(source.width-x,tileSize), h=Math.min(source.height-y,tileSize);
        const key=row*columns+col;
        let tile=cache.get(key);
        if (!tile && canBake) {
          tile=bakeTile(x,y,w,h);
          canBake=false;
        }
        if (tile) {
          cache.delete(key);
          cache.set(key,tile);
          g.drawImage(tile,x,y,w,h);
        } else {
          g.drawImage(source,x,y,w,h,x,y,w,h);
        }
      }
    }
    if (cache.size<=cacheLimit) return;
    for (const key of cache.keys()) {
      const col=key%columns, row=Math.floor(key/columns);
      if (col<left || col>=right || row<top || row>=bottom) cache.delete(key);
      if (cache.size<=cacheLimit) break;
    }
  };
}
