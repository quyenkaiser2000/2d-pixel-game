import {canvas,clamp,polygon} from '../../engine/pixels.js';
import {landPolygons,mapHeight,mapWidth} from './expedition-layout.js';

const maskScale=2;
const maskWidth=Math.ceil(mapWidth/maskScale), maskHeight=Math.ceil(mapHeight/maskScale);
const tone=(r,g,b)=>(3*r+6*g+b)/10;
const ease=(value,from,to)=>{
  const t=clamp((value-from)/(to-from),0,1);
  return t*t*(3-2*t);
};

function terrainMask(outlines) {
  const raw=canvas(maskWidth,maskHeight), drawing=raw.getContext('2d');
  drawing.scale(1/maskScale,1/maskScale);
  for (const {polygon:outline} of outlines) polygon(drawing,'#fff',outline);
  const softened=canvas(maskWidth,maskHeight), g=softened.getContext('2d',{willReadFrequently:true});
  g.filter='blur(4px)';
  g.drawImage(raw,0,0);
  return g.getImageData(0,0,maskWidth,maskHeight).data;
}

function removeArchiveMarks(pixels) {
  // A nameplate and player shadow were captured in the archived entrance image.
  for (const [x,y,width,height,offset] of [[1107,1348,53,21,24],[1088,1408,91,40,43]]) {
    for (let row=0;row<height;row++) {
      for (let col=0;col<width;col++) {
        const edge=Math.min(row,height-1-row,col,width-1-col);
        const amount=ease(edge,0,7);
        const i=((y+row)*mapWidth+x+col)*4;
        const sample=i+offset*mapWidth*4;
        for (let channel=0;channel<3;channel++) {
          pixels[i+channel]+=(pixels[sample+channel]-pixels[i+channel])*amount;
        }
      }
    }
  }
}

export function createReadableTerrain(source) {
  const art=canvas(mapWidth,mapHeight), g=art.getContext('2d',{willReadFrequently:true});
  g.drawImage(source,0,0);
  const image=g.getImageData(0,0,mapWidth,mapHeight);
  const {data}=image;
  removeArchiveMarks(data);
  const land=terrainMask(landPolygons);
  const trails=terrainMask(landPolygons.filter(({material})=>material==='trail'));
  const ridges=terrainMask(landPolygons.filter(({material})=>material==='ridge'));
  const lightness=new Uint8Array(mapWidth*mapHeight);
  for (let i=0;i<lightness.length;i++) lightness[i]=tone(data[i*4],data[i*4+1],data[i*4+2]);

  for (let y=2;y<mapHeight-2;y++) {
    const row=y*mapWidth, maskRow=Math.floor(y/maskScale)*maskWidth;
    for (let x=2;x<mapWidth-2;x++) {
      const i=row+x, p=i*4;
      const r=data[p], green=data[p+1], b=data[p+2];
      if (r>101 && r>green*1.36 && r>b*1.95) continue;
      const mask=(maskRow+Math.floor(x/maskScale))*4+3;
      const solid=land[mask]/255;
      const walkable=ease(solid,.5,.94);
      const road=ease(trails[mask]/255,.16,.87)*walkable;
      const ridge=ease(ridges[mask]/255,.2,.91)*walkable;
      const current=lightness[i];
      const nearby=(lightness[i-2]+lightness[i+2]+lightness[i-mapWidth*2]+lightness[i+mapWidth*2])*.25;
      const relief=clamp(current-nearby,-15,16);
      const cut=relief*(.35+road*.65+ridge*.24);

      // Uneven chips pick out the shoulder only where the trail borders blocked ground.
      const shoulder=ease(solid,.52,.68)*(1-ease(solid,.72,.91));
      const coarse=Math.imul((x>>2)^83,374761393)^Math.imul((y>>2)^21,668265263);
      const grain=((coarse^(coarse>>>13))&31)/31;
      const chipped=shoulder*trails[mask]/255*ease(grain,.63,.95)*14;
      const lift=walkable*5+road*(12+current*.055)+ridge*8+chipped;
      data[p]=r+cut+lift*1.08;
      data[p+1]=green+cut+lift;
      data[p+2]=b+cut+lift*.87;
    }
  }
  g.putImageData(image,0,0);
  return art;
}
