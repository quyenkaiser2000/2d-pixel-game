import {details} from './wilderness.js';
import {courts,paintCourt,courtPad} from './court.js';
import {canvas} from '../../engine/pixels.js';
import {createDungeonTiles} from '../dungeon-tiles.js';
import {field} from '../tong-mon/terrain-field.js';
import {ridgeHeight,ledgeDepth,shadeRock} from './escarpment.js';
import {soil} from './soil.js';
import {landscape,cell,cols,rows,mapWidth,mapHeight,plans,flights,paths,roadRadius,fork,valley,altar,kindAt,ROCK,WATER} from './layout.js';
import {heightAt,rise} from './elevation.js';

export {paintCourt};
export const span=320;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;

function sample(v,k,u,t){
  const a=v[k]+(v[k+1]-v[k])*u;
  return a+(v[k+cols]+(v[k+cols+1]-v[k+cols])*u-a)*t;
}

// Bake in screen-aligned world tiles. Sweep each column once, recording the
// inverse ground projection for the collision/soil samples and the visible
// cliff height for lighting. Only the latter may fold over itself.
const bleed=12,step=4,cliffRise=360;
function projectSurface(left,top,n,{distance,north}){
  const z=new Float32Array(n*n),lift=new Float32Array(n*n);
  for(let i=0;i<n;i++){
    const x=left+2*(i-bleed),u=clamp(x/cell,0,cols-1.001),ix=Math.floor(u);
    let old=0,previous=0;
    for(let j=-step;j<=2*n+rise+cliffRise+step;j+=step){
      const y=top+j-2*bleed,v=clamp(y/cell,0,rows-1.001),k=Math.floor(v),t=v-k,key=k*cols+ix;
      const base=heightAt(x,y);
      const from=j-step-previous,to=j-base;
      const stop=Math.min(n,Math.ceil(to/2));
      for(let p=Math.max(0,Math.ceil(from/2));p<stop;p++){
        lift[p*n+i]=previous+(base-previous)*(2*p-from)/(to-from);
      }
      previous=base;
      const d=sample(distance,key,u-ix,t)-4;
      let h=base;
      if(d>0){
        const limit=sample(north,key,u-ix,t)-4;
        h+=Math.min(ridgeHeight(x,y,d),Math.max(0,Math.min(limit*.55,18+Math.max(0,limit-130)*.75)));
      }
      const end=j-h,start=j-step-old;
      const a=Math.max(0,Math.round(start/2)),b=Math.min(n,Math.round(end/2));
      if(a<b){
        const slope=(h-old)/(end-start);
        for(let p=a;p<b;p++){
          z[p*n+i]=old+slope*(2*p+1-start);
        }
      }
      old=h;
    }
  }
  return {z,lift};
}

// Like Xích Diễm, project in world coordinates. Extend the margin's zero
// contour into the unsurveyed interior instead of using its -900 sentinel.
let relief;
function ridgeField(bank){
  if(relief)return relief;
  const distance=new Uint16Array(bank.length),north=new Uint16Array(bank.length);
  for(let k=0;k<bank.length;k++)if(bank[k]<6){
    distance[k]=4096;
    north[k]=k<cols?4096:north[k-cols]+cell;
  }
  for(const dir of [1,-1]){
    const dy=dir*cols;
    for(let k=dir>0?cols:distance.length-cols-1;k>=0&&k<distance.length;k+=dir){
      if(!distance[k])continue;
      const x=k%cols;
      distance[k]=Math.min(distance[k],distance[k-dy]+cell,
        (dir>0?x>0:x<cols-1)?distance[k-dir]+cell:4096,
        x?distance[k-dy-1]+11:4096,x<cols-1?distance[k-dy+1]+11:4096);
    }
  }
  return relief={distance,north,drop:ledgeDepth(north)};
}

// Broad lighting and local colour describe the valley before the masonry,
// cliff ledges and groups of low plants are drawn at native resolution.
export function paintTile(left,top,surface=canvas) {
  const n=span/2,base=surface(n,n),g=base.getContext('2d');
  const {margin,road,shore,props}=landscape();
  const ridge=ridgeField(margin),stride=n+2*bleed;
  const {z:zMap,lift}=projectSurface(left,top,stride,ridge);
  const pixels=g.createImageData(n,n), d=pixels.data;
  // A tile entirely in the abyss needs no soil or vegetation shadow maps.
  let ground;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const idx=(j+bleed)*stride+i+bleed,level=lift[idx]/rise;
    const x=left+i*2,y=top+j*2+lift[idx],z=(j*n+i)*4;
    const u=clamp(x/cell,0,cols-1.001),v=clamp(y/cell,0,rows-1.001);
    const col=Math.floor(u),row=Math.floor(v),k=row*cols+col,a=u-col,b=v-row;
    const m=sample(margin,k,a,b);
    if(m<6){
      shadeRock(d,z,zMap,idx,stride,x,top+j*2,y,sample(ridge.distance,k,a,b),sample(ridge.drop,k,a,b),level);
    }else{
      const wet=sample(shore,k,a,b);
      if(wet>=0){d[z]=14;d[z+1]=75;d[z+2]=86;}
      else{
        ground??=soil(left,top,stride,bleed,lift,props);
        const back=sample(margin,Math.max(0,row-5)*cols+col,a,b);
        ground(d,z,idx,x,y,m,sample(road,k,a,b),wet,back);
      }
    }
    d[z+3]=255;
  }
  g.putImageData(pixels,0,0);
  const tile=surface(span,span),brush=tile.getContext('2d');
  brush.imageSmoothingEnabled=false;
  brush.drawImage(base,0,0,span,span);
  brush.translate(-left,-top);
  details(brush,left,top,span);
  return tile;
}

export function createGround(){
  // A plateau is level across its steps. Keep the original court key for
  // worker lookups and shift the entire image by the height of its centre.
  const plazas=courts.map(([x,y,w,h])=>[x,y,w,h,heightAt(x,y)]);
  const tiles=createDungeonTiles('kiem-trung',span,paintTile,60,courts);
  const draw=(g,{x,y,width,height})=>{
    const {a,d,e,f}=g.getTransform();
    const X=u=>(Math.round(a*u+e)-e)/a,Y=v=>(Math.round(d*v+f)-f)/d;
    tiles(g,x,y,width,height,(ctx,image,u,v)=>{
      const left=X(u),top=Y(v);
      ctx.drawImage(image,left,top,X(u+span)-left,Y(v+span)-top);
    });
    for(const [u,v,w,h,lift] of plazas){
      const rx=w+courtPad,ry=h+courtPad;
      if(u+rx<x||u-rx>x+width||v-lift+ry<y||v-lift-ry>y+height)continue;
      const image=tiles.court(u,v,w,h,paintCourt);
      g.save();g.imageSmoothingEnabled=true;
      g.drawImage(image,u-rx,v-lift-ry,2*rx,2*ry);
      g.restore();
    }
  };
  draw.dispose=tiles.dispose;
  return draw;
}

// Keep the overview in simulation space so routes, targets and clicks share
// cells. Use relief and temperature, rather than Y-displacement, for altitude.
export function overview() {
  const scale=.25, map=canvas(mapWidth*scale,mapHeight*scale), g=map.getContext('2d');
  // Compute the relief once per 8px survey cell. Draw roads at full overview
  // resolution so bends and the short last steps have a clean silhouette.
  const terrain=canvas(cols,rows),brush=terrain.getContext('2d');
  const image=brush.createImageData(cols,rows), d=image.data;
  for (let j=0,z=0;j<rows;j++) for (let i=0;i<cols;i++,z+=4) {
    const x=i*cell, y=j*cell, kind=kindAt(x,y), broad=field(x/88,y/60,811);
    const level=heightAt(x,y)/rise;
    const below=kind===ROCK && kindAt(x,Math.min(mapHeight,y+64))!==ROCK;
    const shade=broad*19+level*14;
    const [r,gr,b]=kind===ROCK?(below?[68+shade,77+shade,91+shade]:[10+shade*.42,23+shade*.38,37+shade*.33]):
      kind===WATER?[41,143,150]:
      Math.hypot((x-valley[1])/930,(y-valley[2])/580)<1?[78+shade,64+shade,60+shade]:
      [25+level*26+shade,61+shade,78-level*19+shade];
    d[z]=r; d[z+1]=gr; d[z+2]=b; d[z+3]=255;
  }
  brush.putImageData(image,0,0);
  // Project the same chamfered landings as the tile renderer, including the
  // off-centre approaches. The world scale also applies to the minimap.
  g.save();
  g.scale(scale,scale);
  g.drawImage(terrain,-cell/2,-cell/2,cols*cell,rows*cell);
  const shortcut=paths[7];
  g.save();g.lineJoin='round';
  g.strokeStyle='#d6b780';g.lineWidth=2*roadRadius;
  for(const route of paths){
    if(route===shortcut)continue;
    g.beginPath();
    for(const [x,y] of route)g.lineTo(x,y);
    g.stroke();
  }
  g.beginPath();g.arc(...fork,0,2*Math.PI);g.fillStyle='#d6b780';g.fill();
  for(const r of [1,.62]){
    g.beginPath();g.ellipse(altar.x,altar.y,altar.rx*r,altar.ry*r,0,0,2*Math.PI);
    g.fillStyle='#376e74';g.fill();
    g.strokeStyle='#e7c483';g.lineWidth=15;g.stroke();
  }
  g.beginPath();
  for(const [x,y] of shortcut)g.lineTo(x,y);
  g.strokeStyle='#25565b';g.lineWidth=2*roadRadius;g.stroke();
  g.setLineDash([62,30]);g.lineWidth=41;g.strokeStyle='#99ebd7';g.stroke();
  g.restore();
  for(const [x,y,w,h,cut,r,dy,tone] of plans){
    g.beginPath();
    for(const [u,v] of [[-w+cut,-h],[w-cut,-h],[w,-h+cut/2],[w,h-cut/2],
      [w-cut,h],[-w+cut,h],[-w,h-cut/2],[-w,-h+cut/2]])g.lineTo(x+u,y+v);
    g.closePath();g.fillStyle='#3b495e';g.fill();
    g.lineWidth=7;g.strokeStyle='#be9c69';g.stroke();
    g.beginPath();g.ellipse(x,y+dy,r,r*.55,0,0,2*Math.PI);
    g.strokeStyle=tone;g.stroke();
  }
  for(const court of flights)for(const {x,y,dx,dy,half,run} of court){
    g.save();g.translate(x,y);g.rotate(Math.atan2(dy,dx));
    g.fillStyle='#6e777c';g.fillRect(-6,-half,run+6,2*half);
    g.fillStyle='#e5d2a9';
    for(let i=0;i<3;i++)g.fillRect(i*run/3,-half,6,2*half);
    g.restore();
  }
  g.restore();
  for (const {kind,x,y} of landscape().props) {
    const size={great:5,cairn:5,stele:3,lamp:2,forge:16,tomb:16,gate:10}[kind];
    if (!size) continue;
    g.fillStyle='#10121b'; g.fillRect(x*scale-size/2-1,y*scale-size-1,size+2,size+2);
    g.fillStyle=kind==='lamp'?'#7ff0dd':kind==='great'||kind==='cairn'?'#c4d2d6':'#d8b264'; g.fillRect(x*scale-size/2,y*scale-size,size,size);
  }
  return map;
}
