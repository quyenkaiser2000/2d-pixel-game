import {drawBasalt} from '../maps/xich-diem/basalt.js';
import {canvas,randomFrom} from '../engine/pixels.js';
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

// Cụm bazan ở tiền cảnh và sau các thác. Dựng một lần cùng lòng hồ.
function cliffs(g){
  const rng=randomFrom(1729),rocks=[];
  for(const side of [-1,1]){
    for(let i=0;i<27;i++){
      const w=98+rng()*143;
      rocks.push([cx+side*(461+w*.4+rng()*166),rng()*918-160,w,78+rng()*155]);
    }
    for(let i=0;i<15;i++){
      const d=70+rng()*550;
      rocks.push([cx+side*d,13+Math.abs(d-100)*.18-rng()*87,86+rng()*117,102+rng()*144]);
      rocks.push([cx+side*d,779+rng()*65-d*.15,92+rng()*120,71+rng()*56]);
    }
  }
  rocks.sort((a,b)=>a[1]-b[1]);
  for(const [x,y,width,size] of rocks){
    g.save();
    g.translate(x,y);
    drawBasalt(g,{width,size,variant:Math.floor(rng()*8)},0);
    g.restore();
  }
  g.save();
  g.translate(cx,cy);
  g.scale(1,.68);
  const shade=g.createRadialGradient(0,0,300,0,0,735);
  shade.addColorStop(0,'#14091800');
  shade.addColorStop(.5,'#14081966');
  shade.addColorStop(1,'#090615ed');
  g.fillStyle=shade;
  g.fillRect(-800,-900,1600,1800);
  g.restore();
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
  g.translate(ox,oy);
  cliffs(g);
  return terrain;
}
