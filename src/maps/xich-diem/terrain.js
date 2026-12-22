import {createDungeonTiles} from '../dungeon-tiles.js';
import {canvas} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {createLavaFlow} from './lava-flow.js';
import {projectGroundTile} from '../../engine/elevation.js';
import {field,fieldNode} from '../tong-mon/terrain-field.js';
import {landscape,cell,cols,rows,RIDGE,ROAD,LAVA,DECK,courts} from './layout.js';
import {terrainHeightAt,surfaceHeightAt} from './elevation.js';
import {terraces} from './court-plan.js';
import {drawRidges} from './basalt.js';
import {magmaPixel,drawBanks,drawMagma} from './magma.js';
import {drawBridges,drawCourtLight,paintCourt,courtPad} from './masonry.js';
import {drawCauseway} from './causeway.js';
import {drawAsh} from './ash.js';
import {drawHabitats} from './habitats.js';
import {vents} from './throne.js';
export {paintCourt};

export const span=320;
const blend=(a,b,t)=>a+(b-a)*t;
const nodes=span/cell+1;
function sample(values,k,u,v){
  return blend(blend(values[k],values[k+1],u),blend(values[k+nodes],values[k+nodes+1],u),v);
}
// Diffuse the hot rim and the occlusion from the walls across adjacent
// floor cells. The stencil spans 9 cells east/west and 6 north/south.
// Read each cell once and reuse it for the heat, traffic and lava masks.
const padX=9,padY=6,stride=nodes+2*padX;
export function tileRelief(left,top,at){
  const tile=new Uint8Array(stride*(nodes+2*padY));
  for(let j=-padY,k=0;j<nodes+padY;j++)for(let i=-padX;i<nodes+padX;i++)
    tile[k++]=at(left+i*cell,top+j*cell);
  const light=new Float32Array(nodes*nodes),traffic=new Float32Array(nodes*nodes);
  const molten=new Uint8Array(nodes*nodes),rock=new Uint8Array(nodes*nodes);
  for(let j=0,k=0;j<nodes;j++)for(let i=0;i<nodes;i++,k++){
    const origin=(j+padY)*stride+i+padX;
    molten[k]=tile[origin]===LAVA||tile[origin]===DECK;
    rock[k]=tile[origin]===RIDGE;
    let value=0,wear=0;
    for(let v=-3;v<=3;v++)for(let u=-3;u<=3;u++){
      const d=u*u+v*v;
      if(d>10)continue;
      const kind=tile[origin+u*3+v*2*stride];
      if(kind===LAVA)value+=(11-d)*.032;
      if(kind===RIDGE)value-=(11-d)*.023;
      if(kind===ROAD||kind===DECK)wear+=11-d;
    }
    light[k]=value;
    traffic[k]=wear/191;
  }
  return {light,traffic,molten,rock};
}

// A regular noise band needs only two interpolated rows to sample any
// point. Cache the horizontal blends at lattice boundaries; Float64 keeps
// exactly the same order and precision as field(), including at tile seams.
const smooth=t=>t*t*(3-2*t);
export function tileField(left,top,dx,dy,seed){
  const width=span/2,y0=Math.floor(top/dy),height=Math.floor((top+span)/dy)-y0+2;
  const values=new Float64Array(height*width);
  for(let i=0;i<width;i++){
    const x=(left+2*i)/dx,k=Math.floor(x),u=smooth(x-k);
    for(let j=0;j<height;j++)
      values[j*width+i]=blend(fieldNode(k,y0+j,seed),fieldNode(k+1,y0+j,seed),u);
  }
  const offsets=new Uint32Array(width),weights=new Float64Array(width);
  for(let j=0;j<width;j++){
    const y=(top+2*j)/dy,k=Math.floor(y);
    offsets[j]=(k-y0)*width;
    weights[j]=smooth(y-k);
  }
  return (i,j)=>{
    const index=offsets[j/2]+i/2;
    return blend(values[index],values[index+width],weights[j/2]);
  };
}

export function paintPlanTile(left,top,surface=canvas){
  const base=surface(span,span),soil=base.getContext('2d'),{at}=landscape();
  const {light,traffic,molten,rock}=tileRelief(left,top,at);
  const broadAt=tileField(left,top,104,77,772),mediumAt=tileField(left,top,29,18,615);
  const grainAt=tileField(left,top,8,5,873);
  const mask=new Path2D();
  mask.rect(0,0,span,span);
  let start=-1;
  const pixels=soil.createImageData(span,span),d=pixels.data;
  const rgba=new Uint32Array(d.buffer,d.byteOffset,d.byteLength/4);
  for(let j=0;j<span;j+=2)for(let i=0;i<span;i+=2){
    const x=left+i,y=top+j,u=(i%cell)/cell,v=(j%cell)/cell;
    const k=Math.floor(j/cell)*nodes+Math.floor(i/cell);
    const broad=broadAt(i,j),medium=mediumAt(i,j),grain=grainAt(i,j);
    const hot=sample(molten,k,u,v);
    if(hot&&start<0)start=i;
    if(start>=0&&(!hot||i===span-2)){
      mask.rect(start,j,i-start+(hot?2:0),2);
      start=-1;
    }
    const pos=j*span+i,z=pos*4;
    let red,green,blue;
    if(hot){
      [red,green,blue]=magmaPixel(x,y,hot,broad,medium,grain);
    }else{
      // Wind-blown ash fills the hollows between cold flows. Bend the thin
      // deposits with the broad relief so their exposed edges run together.
      const flow=field(x*.009-y*.008+broad*.8,y*.026+x*.006+medium*.39+1.6*broad,61);
      const dust=field(x*.014+y*.009,y*.071-x*.012+flow*1.4+grain*.23,75);
      const crust=flow*.57+broad*.28+medium*.12+grain*.03;
      const shelf=crust<.38?-7:crust<.405?-11:crust<.423?6:crust>.64?6:0;
      const lee=dust*.51+medium*.36+grain*.13;
      const silt=lee>.61?7:lee>.55?3:lee<.32?-4:0;
      const ash=Math.floor((broad*.35+medium*.37+grain*.15+dust*.13)*9)*4-16+shelf+silt;
      const ambient=sample(light,k,u,v),heat=Math.max(0,ambient),occlusion=Math.min(0,ambient)*6;
      // Traffic polishes exposed rock, but the shoulder grades back to
      // cinders rather than tracing the edge of the coarse navigation mask.
      const wear=sample(traffic,k,u,v)*(.5+grain*.28+dust*.37);
      const soot=sample(rock,k,u,v)*.86;
      const cool=Math.max(0,Math.min(1,(4000-x)/2250));
      red=blend(66+ash+heat*15+wear*28-10*cool+occlusion,27+ash*.48,soot);
      green=blend(49+ash*.88+heat*3+wear*20+occlusion,19+ash*.46,soot);
      blue=blend(56+ash*.78+wear*13+7*cool-4*heat+occlusion*.6,34+ash*.58,soot);
    }
    d[z]=red;d[z+1]=green;d[z+2]=blue;d[z+3]=255;
    rgba[pos+1]=rgba[pos+span]=rgba[pos+span+1]=rgba[pos];
  }
  soil.putImageData(pixels,0,0);
  const image=surface(span*2,span*2),g=image.getContext('2d');
  g.imageSmoothingEnabled=false;g.scale(2,2);g.drawImage(base,0,0);
  g.save();g.clip(mask,'evenodd');g.translate(-left,-top);
  drawAsh(g,left,top,span,at);
  drawHabitats(g,left,top,span);
  drawRidges(g,left,top,span,at,surface);
  drawCauseway(g,left,top,span,at);
  g.restore();
  g.translate(-left,-top);
  drawBanks(g,left,top,span,at);
  return image;
}

// Each tile seam crosses a level landing. Only allocate the height difference
// inside this row: a flat stretch of lava needs no projection buffer at all.
export function paintTile(left,top,surface=canvas){
  const image=paintPlanTile(left,top,surface);
  const high=terrainHeightAt(left,top),low=terrainHeightAt(left,top+span);
  if(high===low)return image;
  return projectGroundTile(image,left,top,span,surface,{
    maxRise:high-low,surfaceHeightAt:(x,y)=>terrainHeightAt(x,y)-low
  });
}
export function drawGroundTile(g,image,x,y,snap,flow,t){
  const left=snap(x),top=snap(y-terrainHeightAt(x,y));
  const bottom=snap(y+span-terrainHeightAt(x,y+span));
  const w=snap(x+span)-left,h=bottom-top;
  g.drawImage(image,left,top,w,h);
  if(flow)flow(g,left,top,w,h,x,y,t,image);
}

export function createGround(){
  const tiles=createDungeonTiles('xich-diem',span,paintTile,60,courts);
  const {at}=landscape();
  const flow=createLavaFlow(at,span);
  const draw=(g,bounds,t,reduced,hall,view)=>{
    const {x,y,width,height}=bounds;
    const scale=g.getTransform().a,snap=v=>Math.round(v*scale)/scale;
    const moving=graphics.water&&!reduced;
    tiles(g,x,y,width,height,(ctx,image,u,v)=>drawGroundTile(ctx,image,u,v,snap,moving&&flow,t));
    drawMagma(g,bounds,t,reduced,at,terrainHeightAt);
    if(hall)vents(g,view,t,reduced,hall);
    for(const terrace of terraces){
      const {x:u,y:v,w,h}=terrace;
      if(u+w+courtPad<x||u-w-courtPad>x+width||v+h+courtPad<y||v-h-courtPad>y+height)continue;
      const py=v-surfaceHeightAt(u,v);
      const image=tiles.court(u,v,w,h,paintCourt);
      g.save();g.imageSmoothingEnabled=true;
      g.drawImage(image,u-w-courtPad,py-h-courtPad,2*(w+courtPad),2*(h+courtPad));
      g.restore();
      drawCourtLight(g,terrace,py,t,reduced);
    }
    drawBridges(g,bounds,t,reduced,surfaceHeightAt);
  };
  draw.dispose=()=>{flow.dispose();tiles.dispose();};
  return draw;
}
export function overview(){
  const map=canvas(cols,rows),g=map.getContext('2d'),{grid}=landscape();
  const key=['#1c1725','#544148','#b58c72','#ef561c','#f5c783'];
  for(let i=0;i<grid.length;i++){
    g.fillStyle=key[grid[i]];g.fillRect(i%cols,Math.floor(i/cols),1,1);
  }
  return map;
}
