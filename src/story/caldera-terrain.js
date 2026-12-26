import {canvas} from '../engine/pixels.js';
import {field,fieldNode} from '../maps/tong-mon/terrain-field.js';
import {drawBanks} from '../maps/xich-diem/lava-banks.js';
import {magmaPixel} from '../maps/xich-diem/magma.js';
import {drawRidges} from '../maps/xich-diem/ridges.js';
import {RIDGE,LAVA} from '../maps/xich-diem/layout.js';
import {magmaSlab} from './magma-stage.js';

export const area={left:-260,top:-190,width:1480,height:920};
const {x:cx,y:cy}=magmaSlab;

// Place the basin inside the positive grid used by the volcanic relief sampler.
const ox=3200,oy=2400;
function basinAt(u,v){
  const x=u-ox,y=v-oy;
  if(x<-320||x>1280||y<-240||y>800)return RIDGE;
  const noise=field(x/115,y/89,98)*65+field(x/31,y/27,44)*14;
  const bank=63+Math.abs(x-cx)*.28+18*Math.cos(x/45)-noise;
  const flank=440-((y-cy)/23)**2*.47+noise*.77;
  return y<bank||Math.abs(x-cx)>flank||y>634+noise?RIDGE:LAVA;
}

let terrain;
export function basin(){
  if(terrain)return terrain;
  const {width,height,left,top}=area;
  terrain=canvas(width,height);
  const g=terrain.getContext('2d'),pixels=g.createImageData(width,height);
  let k=0;
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const x=i+left,y=j+top;
    if(basinAt(x+ox,y+oy)===RIDGE){
      pixels.data[k++]=48;pixels.data[k++]=31;pixels.data[k++]=39;pixels.data[k++]=255;
      continue;
    }
    const a=field(x/114,y/68,17),b=field(x/37,y/19,27),c=fieldNode(x,y,39);
    const r=Math.hypot(x-cx,(y-cy)*1.65);
    const rgb=magmaPixel(x,Math.floor(r*.62+22*a),1,a,b,c);
    const dim=.65+.28*b;
    pixels.data[k++]=dim*rgb[0];pixels.data[k++]=dim*rgb[1];pixels.data[k++]=rgb[2];pixels.data[k++]=255;
  }
  g.putImageData(pixels,0,0);
  g.translate(-left-ox,-top-oy);
  for(let y=top;y<top+height;y+=320)for(let x=left;x<left+width;x+=320){
    drawRidges(g,x+ox,y+oy,320,basinAt,canvas);
    drawBanks(g,x+ox,y+oy,320,basinAt);
  }
  return terrain;
}
