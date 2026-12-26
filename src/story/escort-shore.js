import {canvas,ellipse,randomFrom} from '../engine/pixels.js';
import {field} from '../maps/tong-mon/terrain-field.js';
import {wash} from '../maps/tong-mon/inlay-art.js';
import {GRASS,FOREST,PATH,WATER,cell} from '../maps/van-moc/layout.js';
import {paintPlanTile,span} from '../maps/van-moc/terrain.js';
import {flag} from '../maps/van-moc/old-road.js';
import {prepareScenery,drawTree,contact} from '../maps/van-moc/trees.js';
import {forestLight,leafShadows} from '../maps/van-moc/forest-light.js';
import {drawWater} from '../maps/van-moc/water-art.js';
import {lotus} from '../maps/van-moc/banks.js';
import {drawShorePlants} from '../maps/lien-vu/foliage.js';
import {createGorge} from '../maps/van-moc/gorge.js';
import {bank,centre} from '../maps/van-moc/spring.js';
import {escortExit,escortWidth,laneAt,laneHalf,onLane} from './escort-stage.js';
import {drawFixture} from '../maps/van-moc/courts.js';

export const shore={left:-60,top:-196,width:escortWidth+220,height:976};
const scale=1.6,ox=96,oy=320,width=span*9,height=span*5;
const point=(x,y)=>[ox+scale*x,oy+scale*y];
const bounds={x:0,y:0,width,height};
const lightsAtStops=[escortExit-63,450,820,1120,1493].map(x=>({x,y:laneAt(x)-58}));
let cachedShore;

function ground(x,y){
  const noise=field(x/83,y/66,801)-.5,grain=field(x/27,y/19,131)-.5;
  const offset=Math.abs(y-laneAt(x));
  if(onLane(x,y))return offset<43+noise*34+grain*17?PATH:GRASS;
  const north=52+19*Math.cos(x/77)+noise*49;
  const south=597+18*Math.sin(x/94)+noise*43;
  const distance=Math.min(y-north,south-y,x-52,1514-x)+grain*19;
  if(distance<0)return distance<-47?FOREST:GRASS;
  return WATER;
}

function survey(){
  const cols=width/cell,rows=height/cell,mask=new Uint8Array(cols*rows);
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)
    mask[j*cols+i]=ground((i*cell-ox)/scale,(j*cell-oy)/scale);
  const at=(x,y)=>x<0||y<0||x>=width||y>=height?FOREST:mask[(y>>3)*cols+(x>>3)];
  const rays=[[97,377,true],[356,530],[606,285],[826,572,true],[1080,322],[1342,551,true],[1500,234]];
  return {at,camps:[],patches:new Map(),rays:rays.map(([x,y,w])=>[...point(x,y),w])};
}

function causeway(g,rand){
  const tones=['#7c816c','#918b72','#8d927c','#7a836f','#797f6f'];
  for(const row of [-2,-1,0,1,2]){
    for(let x=47+rand()*22;x<1540;){
      const step=16+rand()*17;
      x+=step/2;
      const wear=field(x/85,row/2,123);
      if(wear>.05+.17*Math.abs(row)){
        const drift=rand()*3-1.5;
        const at=(u,v)=>[x+u,laneAt(x+u)+v+drift];
        flag(g,at,row*12,5.8,step*.48,1.6,tones,rand);
      }
      x+=step/2;
    }
  }
  for(let i=0;i<1600;i++){
    const x=rand()*1560,y=laneAt(x)+(rand()<.5?-1:1)*(21+rand()*64);
    if(field(x/56,y/31,631)<.49)continue;
    ellipse(g,'#233f34a3',x+1,y+1,2.4,1.2);
    ellipse(g,i%3?'#63844c':'#a5ae5e',x,y,1.9,.8);
    if(rand()<.07)drawShorePlants(g,x,y,.18+rand()*.22,i+48);
  }
}

function verge(g,grid,rand){
  for(const [x,y,w,h,count] of [
    [88,169,48,57,38],[304,204,82,41,45],[521,104,103,33,34],[692,171,72,29,26],
    [1000,110,52,22,30],[1246,143,90,27,43],[1434,190,59,48,36],
    [191,499,93,44,45],[408,552,114,34,49],[615,501,82,35,16],[809,452,82,46,52],
    [973,544,42,24,22],[1188,490,102,39,51],[1424,522,114,39,56]]){
    for(let i=0;i<count;i++){
      const r=Math.sqrt(rand()),a=rand()*Math.PI*2;
      const [u,v]=point(x+Math.cos(a)*w*r,y+Math.sin(a)*h*r);
      if(grid.at(u,v)===WATER&&grid.at(u,v+10)===WATER)
        lotus(g,u,v,4+rand()*7,rand()<.26,rand()<.74);
    }
  }
  const trees=[];
  for(const [x,y,w,h,n] of [[24,29,150,36,16],[514,22,138,29,13],[1147,15,114,27,10],
    [1507,13,152,62,13],[40,649,177,40,21],[362,697,149,64,20],[746,665,174,39,18],
    [1043,679,144,42,14],[1400,659,186,44,25],[1580,391,46,210,27],[2,457,35,112,9],[1670,278,62,320,63],[1708,660,85,88,17]]){
    for(let i=0;i<n;i++){
      const [u,v]=point(x+(rand()*2-1)*w,y+(rand()*2-1)*h);
      const size=89+rand()*90;
      if(grid.at(u,v)===WATER||v>oy+96*scale&&v-size<oy+548*scale&&u>ox+57*scale&&u<ox+1523*scale)continue;
      trees.push({x:u,y:v,size,variant:1+i%3,kind:i%5===1?'fern':i%2?'jade':'pine'});
    }
  }
  for(const p of prepareScenery(trees,{})){
    contact(g,p);drawTree(g,p,{x:-400,y:-400},0,true);
  }
}

function build(){
  const grid=survey(),sheet=canvas(width,height),g=sheet.getContext('2d');
  const rand=randomFrom(486);
  for(let y=0;y<height;y+=span)for(let x=0;x<width;x+=span){
    const tile=paintPlanTile(x,y,canvas,undefined,grid);
    g.drawImage(tile,x,y,span,span);tile.width=0;
  }
  const gorge=createGorge(x=>(bank(x)-bank(centre))*.55);
  const [gx,gy]=point(795,75);
  g.save();g.translate(gx-centre,gy-bank(centre));
  gorge.drawGorge(g,{x:970,y:1620,width:1400,height:920},3);
  g.restore();
  verge(g,grid,rand);
  g.save();g.translate(ox,oy);g.scale(scale,scale);
  causeway(g,rand);
  g.restore();
  leafShadows(g,bounds,3);
  g.fillStyle='#071d2e45';g.fillRect(0,0,width,height);
  forestLight(g,bounds,3,true,grid);
  return {sheet,grid,gorge,gx,gy};
}

export function createFerry(){
  const {sheet,grid,gorge,gx,gy}=cachedShore??=build();
  function draw(g,time,still){
    g.save();
    g.imageSmoothingEnabled=true;
    g.scale(1/scale,1/scale);g.translate(-ox,-oy);
    g.drawImage(sheet,0,0);
    const transform=g.getTransform();
    const view={x:-transform.e/transform.a,y:-transform.f/transform.d,
      width:g.canvas.width/transform.a,height:g.canvas.height/transform.d};
    drawWater(g,view,time,still,grid.at,undefined,grid);
    g.translate(gx-centre,gy-bank(centre));
    gorge.drawFalls(g,time,still);
    g.restore();
  }
  function lights(g,time,still,ward){
    return lightsAtStops.map(({x,y})=>({y,draw(){
      g.save();
      g.translate(x,y);g.scale(.65,.65);
      drawFixture(g,{kind:'lamp',x:0,y:0},0,true);
      g.restore();
      if(Math.abs(ward.x-x)<90){
        g.save();g.globalAlpha*=still?.4:.4+.1*Math.sin(time*3);
        wash(g,x,y-35,37,38,'#ffc96e');
        g.restore();
      }
    }}));
  }
  return {draw,lights};
}
