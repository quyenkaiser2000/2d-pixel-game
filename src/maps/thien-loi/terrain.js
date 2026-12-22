import {createDungeonTiles} from '../dungeon-tiles.js';
import {projectGroundTile} from '../../engine/elevation.js';
import {terrainHeightAt,rockBounds} from './elevation.js';
import {cliffFaces,stoneRim} from './crags.js';
import {drawLakeBank} from './lakeshore.js';
import {crossings} from './crossings.js';
import {uplands} from './uplands.js';
import {drawVerge} from './verge.js';
import {canvas,ellipse,clamp,polygon} from '../../engine/pixels.js';
import {field} from '../tong-mon/terrain-field.js';
import {arc,TAU,diamond,outline,beveled} from '../tong-mon/inlay-art.js';
import {surveyWays,wayField,forks,pitch} from './road-plan.js';
import {pave} from './pilgrim-road.js';
import {landscape,courts,cols,rows,cell,LAND,ROAD,POOL} from './layout.js';

const span=320;
const pool=[19,56,104];
const blend=(a,b,t)=>a+(b-a)*t;

// Use the native pixel grid at the coast, including the last land pixel
// underneath a bridge. The field farther inland keeps its 2px brush.
let roads;
function paintPlanTile(left,top,surface=canvas){
  const land=landscape(),{at,bank}=land;
  roads??=surveyWays(land.bridges);
  const s=span/2,img=surface(span,span),g=img.getContext('2d');
  const {distance,courses}=wayField(roads,left,top,span);
  const profile=uplands(left,top,span,land,distance);
  const pixels=g.createImageData(span,span),d=pixels.data;
  for(let i=0;i<s;i++){
    const x=left+i*2;
    for(let j=0;j<s;j++){
      const y=top+j*2,u=x-x%8,v=y-y%8;
      const nw=bank(u,v),ne=bank(u+8,v),sw=bank(u,v+8),se=bank(u+8,v+8);
      const fx=(x-u)/8,fy=(y-v)/8;
      const a0=blend(nw,ne,fx),a1=blend(sw,se,fx),m=blend(a0,a1,fy);
      if(m<0&&Math.max(nw,ne,sw,se)<0)continue;
      const k=at(x,y),a=(j*span+i)*8;
      if(k===POOL){
        // The inner bank casts shade on its northern face, with a narrow
        // illuminated undercut opposite. The depth tint follows both bowls.
        const shore=(dx,dy)=>at(x+dx,y+dy)===LAND;
        const shade=shore(0,-16)?-23:shore(0,12)?26:0;
        const rim=shore(-6,0)||shore(6,0)||shore(0,-6)||shore(0,6);
        const depth=clamp(Math.hypot((x-7304)/340,(y-3032)/304),0,1);
        const caustic=field(x/42,y/6,19);
        const glint=(field(x/105,y/68,238)-.5)*22+shade+Math.floor(caustic*5)*4;
        d[a]=pool[0]+glint+(rim?39:0);
        d[a+1]=pool[1]+glint+depth**3*58+(rim?45:0);
        d[a+2]=pool[2]+glint+depth*39+(rim?27:0);
      }else profile(d,a,x,y);
      d[a+3]=255;
      for(let c=0;c<4;c++)d[a+c+4]=d[a+c+4*span]=d[a+c+4*span+4]=d[a+c];
      if(m<42){
        const dx=blend(ne-nw,se-sw,fy)/8,dy=(a1-a0)/8;
        for(let q=0;q<4;q++){
          const du=q&1,dv=q>>1,idx=a+4*(du+dv*span);
          const margin=m+dx*du+dy*dv+du*dv*(nw+se-sw-ne)/64;
          if(margin<0)d[idx+3]=0;
          else if(k!==POOL&&k!==ROAD)stoneRim(d,idx,x+du,y+dv,margin,dx,dy);
        }
      }
    }
  }
  cliffFaces(d,left,top,span);
  g.putImageData(pixels,0,0);g.translate(-left,-top);
  pave(g,left,top,span,courses);
  drawVerge(g,left,top,span,land,distance);
  drawLakeBank(g,left,top,span);
  return img;
}

// Only rows crossing a flight need a larger raster. The crest and foot of a
// shared tile edge use exactly the same backing pixel even at fractional zoom.
export function paintTile(x,y,surface=canvas){
  const raw=paintPlanTile(x,y,surface);
  const {high,low}=rockBounds(x,y,span,span);
  if(high===low)return raw;
  return projectGroundTile(raw,x,y,span,surface,{
    surfaceHeightAt:(u,v)=>terrainHeightAt(u,v)-low,maxRise:high-low
  });
}
export function createGround(){
  const tiles=createDungeonTiles('thien-loi',span,paintTile,72,courts);
  const decks=crossings(landscape().bridges);
  function draw(g,{x,y,width,height},view,t){
    const scale=g.getTransform().a,snap=v=>Math.round(v*scale)/scale;
    tiles(g,x,y,width,height,(ctx,img,u,v)=>{
      const {high,low}=rockBounds(u,v,span,span);
      const left=snap(u),top=snap(v-high);
      const bottom=snap(v+span-low);
      ctx.drawImage(img,left,top,snap(u+span)-left,bottom-top);
    });
    decks(g,view,t);
  }
  draw.court=tiles.court;
  draw.front=decks.front;
  draw.dispose=tiles.dispose;
  return draw;
}

export function overview(){
  const img=canvas(cols,rows),g=img.getContext('2d'),{grid,bank,props,bridges}=landscape();
  const pixels=g.createImageData(cols,rows),d=pixels.data;
  const colors=[[23,26,57],[64,79,107],[151,155,183],[51,158,205],[236,201,140]];
  for(let i=0;i<grid.length;i++){
    const x=i%cols*cell,y=Math.floor(i/cols)*cell,k=grid[i];
    const tone=field(x/278,y/133,80);
    const light=(k===0?(bank(x,y-80)>=0?-12:0):
      terrainHeightAt(x,y)*.05+(bank(x,y)<14&&k===1?32:0))+(tone-.5)*(k===1?36:16);
    for(let c=0;c<3;c++)d[i*4+c]=colors[k][c]+light;
    d[i*4+3]=255;
  }
  g.putImageData(pixels,0,0);g.scale(1/cell,1/cell);
  for(const b of bridges){
    const path=Array.from({length:24},(_,i)=>{
      const {x,y}=b.along(b.start+(b.end-b.start)*i/23);
      return [x,y];
    });
    outline(g,path,'#524263',b.width+4,false);
    outline(g,path,'#e7c388',b.width-12,false);
    outline(g,path,'#827b96',b.width-38,false);
  }
  for(const [x,y,r] of forks){
    ellipse(g,'#293555',x,y,r,r*pitch);
    arc(g,x,y,r-8,(r-8)*pitch,0,TAU,'#eac185',10);
    diamond(g,x,y,r*.43,r*.26,'#9de3ee');
  }
  for(const [x,y,w,h] of courts){
    const rim=beveled(x,y,w,h,h*.42);
    polygon(g,'#363755',rim);outline(g,rim,'#c3a678',10);
    arc(g,x,y,h*.95,h*.65,0,TAU,'#a3cfef',9);
    diamond(g,x,y,51,42,'#ffe2ac');
  }
  for(const {x,y,kind,w} of props){
    if(kind==='pine'||kind==='maple'||kind==='peak'){
      const r=w*.29;
      ellipse(g,'#161d396b',x+8,y+4,r,r*.62);
      if(kind==='peak')diamond(g,x,y-28,r*.78,r*1.4,'#8986c9');
      else {
        ellipse(g,kind==='maple'?'#83588b':'#194652',x,y-18,r,r*.8);
        ellipse(g,kind==='maple'?'#cdabe5':'#578585',x-8,y-33,r*.78,r*.46);
      }
    }else if(['gate','seal','dragon','tower','hall','drum'].includes(kind)){
      const r=kind==='dragon'?w*.9:w*.51;
      for(let i=0;i<(kind==='gate'?1:2);i++){
        const u=r*(1-i*.26),v=y-36-i*61;
        const roof=[[x-u,v-35],[x-u*.56,v-19],[x,v-70],[x+u*.56,v-19],[x+u,v-35],
          [x+u*.83,v+21],[x-u*.83,v+21]];
        polygon(g,'#191d46',roof);outline(g,roof,'#ebb983',9);
      }
    }
  }
  return img;
}
