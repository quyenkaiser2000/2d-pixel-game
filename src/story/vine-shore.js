import {canvas,randomFrom,ellipse,pixel} from '../engine/pixels.js';
import {field} from '../maps/tong-mon/terrain-field.js';
import {cell,FOREST,GRASS,PATH,WATER} from '../maps/van-moc/layout.js';
import {paintPlanTile,span} from '../maps/van-moc/terrain.js';
import {lotus} from '../maps/van-moc/banks.js';
import {channels,sandbars} from './vine-stage.js';
import {submergedRoots} from './vine-tendrils.js';

// Terrain coordinates stay positive, including the overscan around the arena.
export const scale=1.716,ox=448,oy=304;
export const world=(x,y)=>[ox+x*scale,oy+y*scale];
const width=8*span,height=5*span;
function terrain(x,y){
  const noise=(field(x/118,y/96,101)-.5)*.27+(field(x/41,y/33,57)-.5)*.11;
  const d=1-Math.abs((x-488)/446)**3-Math.abs((y-322)/272)**3.2+noise;
  if(y>=520&&x>=606&&x<=674)return WATER;
  if(((x-196)/118)**2+((y-96)/72)**2<1+noise)return GRASS;
  if(d<=0)return d<-.62?FOREST:GRASS;
  for(const [i,b] of sandbars.entries()){
    const u=(x-b.x)/b.rx,v=(y-b.y)/b.ry;
    if(Math.abs(u)>1.2||Math.abs(v)>1.2)continue;
    const a=Math.atan2(v,u);
    const r=Math.hypot(u,v)+.065*Math.sin(a*(3+i)+i)+.045*Math.cos(7*a+3*i)
      +.12*(field(x/20,y/14,43)-.5);
    if(r<1.02)return r<.74?PATH:GRASS;
  }
  return WATER;
}

export function basinGrid(){
  const cols=width/cell,rows=height/cell,cells=new Uint8Array(cols*rows);
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)
    cells[j*cols+i]=terrain((i*cell-ox)/scale,(j*cell-oy)/scale);
  const at=(x,y)=>x<0||y<0||x>=width||y>=height?FOREST:cells[(y>>3)*cols+(x>>3)];
  const wet=(x,y)=>at(ox+x*scale,oy+y*scale)===WATER;
  return {at,wet,camps:[],patches:new Map(),width,height,
    rays:[[78,372],[312,558,true],[633,265],[755,614,true],[926,392]].map(([x,y,w])=>[...world(x,y),w])};
}

// Arc length parameterization keeps moving streaks aligned with the flood.
const streams=channels.map(({path})=>{
  let total=0;
  const parts=path.slice(1).map(([u,v],i)=>{
    const [x,y]=path[i],len=Math.hypot(u-x,v-y),start=total;
    total+=len;
    return {start,x,y,dx:(u-x)/len,dy:(v-y)/len};
  });
  return {path,total,at(d,offset){
    const p=parts.findLast(p=>p.start<=d);
    return [p.x+p.dx*(d-p.start)-p.dy*offset,p.y+p.dy*(d-p.start)+p.dx*offset];
  }};
});

export function drift(g,t){
  g.save();
  g.strokeStyle='#8ad1ce';
  for(const {at,total} of streams)for(let i=0;i<56;i++){
    const d=(t*(27+i%7)+i*62.7)%total,side=10*Math.sin(i*31+t*.3);
    g.globalAlpha=(.21+.19*Math.sin(i+t*2))*Math.min(1,d/14,(total-d)/18);
    g.lineWidth=i%3?.74:1.2;
    g.beginPath();g.moveTo(...at(d,side));g.lineTo(...at(Math.max(0,d-5-i%9),side));g.stroke();
  }
  g.restore();
}

export function pebble(g,x,y,r){
  ellipse(g,'#071d25',x+1,y+1,r*1.2,r*.77);
  ellipse(g,'#39575a',x,y,r,r*.6);
  ellipse(g,'#70887b',x-r*.16,y-r*.26,r*.74,r*.33);
  pixel(g,x-r*.51,y-r*.58,r*.52,1,'#bcc498');
}

function depths(g,grid){
  g.save();
  g.globalAlpha=.83;
  submergedRoots(g);
  g.restore();
  for(const {path,total,at} of streams){
    g.beginPath();for(const [x,y] of path)g.lineTo(x,y);
    g.lineJoin=g.lineCap='round';
    g.strokeStyle='#01132818';
    for(let w=62;w>8;w-=4){g.lineWidth=w;g.stroke();}
  }
  // The same water mask hides the submerged branches under every island.
  g.globalCompositeOperation='destination-in';
  g.beginPath();
  for(let y=0;y<height;y+=cell){
    let run=-1;
    for(let x=0;x<=width;x+=cell){
      if(grid.at(x,y)===WATER){if(run<0)run=x;}
      else if(run>=0){
        g.rect((run-ox-4)/scale,(y-oy-4)/scale,(x-run)/scale,cell/scale);
        run=-1;
      }
    }
  }
  g.fillStyle='#fff';g.fill();
  g.globalCompositeOperation='source-over';
}

export function paintShore(g,grid){
  for(let y=0;y<height;y+=span)for(let x=0;x<width;x+=span){
    const tile=paintPlanTile(x,y,canvas,undefined,grid);
    g.drawImage(tile,x,y,span,span);
    tile.width=0;
  }
  const layer=canvas(width,height),c=layer.getContext('2d');
  c.translate(ox,oy);c.scale(scale,scale);
  depths(c,grid);
  g.save();
  g.filter='blur(1px)';
  g.drawImage(layer,0,0);
  g.restore();
  const rand=randomFrom(2512);
  for(const {total,at} of streams)for(const side of [-1,1]){
    for(let d=23;d<total;d+=13+rand()*23){
      const offset=side*(21+rand()*6);
      for(let j=0;j<1+rand()*4;j++){
        const [x,y]=at(d+rand()*15,offset+rand()*5-2);
        if(grid.wet(x,y))pebble(g,...world(x,y),2+rand()*5);
      }
    }
  }
  for(const [x,y,w,h,count] of [[253,303,115,101,98],[370,228,66,34,17],[548,521,113,37,65],
    [734,533,45,25,18],[851,153,68,29,9],[78,244,24,72,11],[893,399,31,94,13],[309,567,62,12,8]]){
    for(let i=0;i<count;i++){
      const u=x+w*(rand()*2-1),v=y+h*(rand()*2-1);
      if(grid.wet(u,v)&&grid.wet(u+5,v+4)&&grid.wet(u-5,v-4))
        lotus(g,...world(u,v),3+rand()*7,rand()<.22,true);
    }
  }
}
