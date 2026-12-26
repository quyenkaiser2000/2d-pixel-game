import {canvas,clamp,polygon,randomFrom} from '../../engine/pixels.js';
import {paintCrater} from './terrain.js';
import {createLavaCrustSampler,lavaTemperatureColor} from './lava.js';
import {textureTerrain} from './terrain-detail.js';
import {field,fieldNode} from '../tong-mon/terrain-field.js';
import {drawBrazier} from '../xich-diem/fire-art.js';
import {wash,outline} from '../tong-mon/inlay-art.js';
import {drawBasalt} from '../xich-diem/basalt.js';
import {drawEmberTree} from '../xich-diem/ember-tree.js';
import {ASH,LAVA,RIDGE,cell} from '../xich-diem/layout.js';
import {drawBanks,magmaPixel} from '../xich-diem/magma.js';
import {drawRidges} from '../xich-diem/ridges.js';
import {isInside,isSolidLand,lavaBasin,isMagma,mapHeight,mapWidth} from './expedition-layout.js';

// The two outer fissures run below the playable shelf. The central lake
// stays in the animated caldera layer, including its original bridge.
function fissure(x,y){
  const bend=field(x/146,y/119,48)*108+field(x/41,y/39,32)*27-67;
  const west=158+y*.71-510*Math.exp(-(((y-538)/263)**2));
  const east=2069-y*.61+480*Math.exp(-(((y-557)/247)**2));
  const fork=Math.max(0,y-990)*.79;
  const width=29+field(x/161,y/186,146)*63;
  return Math.min(Math.abs(x-west+bend+fork),Math.abs(x-east+bend-fork))<width;
}

// Offset into the positive sampling domain of the shared relief renderer.
const ox=3200,oy=2400,pad=256;
function reliefGrid(){
  const cols=Math.ceil((mapWidth+2*pad)/cell),rows=Math.ceil((mapHeight+2*pad)/cell);
  const grid=new Uint8Array(cols*rows);
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const x=i*cell-pad,y=j*cell-pad;
    grid[j*cols+i]=(y>1500&&x>960&&x<1280)||isSolidLand(x,y)?ASH:
      isInside(x,y,lavaBasin)?(isMagma(x,y)?LAVA:RIDGE):
      fissure(x,y)?LAVA:RIDGE;
  }
  return (u,v)=>{
    const i=Math.round((u-ox+pad)/cell),j=Math.round((v-oy+pad)/cell);
    return i<0||j<0||i>=cols||j>=rows?RIDGE:grid[j*cols+i];
  };
}

function paintBed(g,at){
  const crust=createLavaCrustSampler();
  const image=g.createImageData(mapWidth,mapHeight),p=image.data;
  for(let y=0;y<mapHeight;y++)for(let x=0;x<mapWidth;x++){
    const kind=at(ox+x,oy+y),k=(y*mapWidth+x)*4;
    p[k+3]=255;
    if(kind===RIDGE){
      p[k]=42;p[k+1]=29;p[k+2]=42;
    }else if(kind===ASH){
      const dust=field(x/62,y/38,95)*27+field(x/13,y/7,123)*14;
      const exposure=field(x/155,y/103,45)*16;
      const drift=(dust-21)*2;
      const cool=clamp((x-1580+drift)/220,0,1)*clamp((858-y+drift)/175,0,1);
      const hot=clamp((y-881+drift)/140,0,1)*clamp((1400-y+drift)/157,0,1);
      p[k]=59-17*cool+14*hot+dust+exposure;
      p[k+1]=41+dust*.85+exposure*.85;
      p[k+2]=47+15*cool-11*hot+dust*.8+exposure;
    }else{
      const a=field(x/114,y/68,17),b=field(x/37,y/19,27);
      const lake=y<940&&x>660&&x<1580&&isInside(x,y,lavaBasin);
      const depth=lake?Math.hypot((x-1120)*.67,y-471)*.74+a*42:x+(x<1100?-y:y)*.6;
      const [r,s,t]=magmaPixel(y,depth,1,a,b,fieldNode(x,y,39));
      if(lake){
        const u=x*.52+a*8,v=y*.76+b*5;
        const heat=crust(u,v)+r*.24+s*.31+field(x/78,y/69,321)*38;
        const color=lavaTemperatureColor(heat);
        p[k]=color[0];p[k+1]=color[1];p[k+2]=color[2];
      }else{
        p[k]=r*.92;p[k+1]=s*.84;p[k+2]=t;
      }
    }
  }
  g.putImageData(image,0,0);
}

function outcrops(g,at){
  const rng=randomFrom(238),props=[];
  for(const [cx,cy,w,h] of [[481,362,122,109],[804,206,208,140],
    [1435,193,229,171],[1770,319,136,129],[2060,298,228,182],
    [150,969,204,94],[2160,983,159,170],
    [880,1502,111,76]]){
    for(let i=0;i<5;i++){
      const x=cx+(rng()-.5)*w,y=cy-rng()*74,size=h*(.4+rng()*.85);
      const width=size*(.62+rng()*.65);
      if([0,-.43,.43].every(k=>at(ox+x+k*width,oy+y)===RIDGE))
        props.push({x,y,size,width,variant:Math.floor(rng()*8)});
    }
  }
  for(const [x,y,size] of [[67,405,138],[362,329,114],[535,407,80],[1713,383,110],
    [2158,351,140],[121,791,128],[2120,803,112],[886,1394,136],[1369,1420,149],
    [1451,1462,91],[782,1328,87]]){
    if(at(x+ox,y+oy)===RIDGE)props.push({x,y,size,variant:Math.floor(rng()*12),flip:x>1100});
  }
  for(const p of props.sort((a,b)=>a.y-b.y)){
    g.save();
    g.translate(p.x,p.y);
    if(p.width)drawBasalt(g,p,0);
    else{
      // Seat the roots on a projecting shelf above the lava.
      const w=p.size*.32;
      wash(g,0,6,w*1.6,18,'#100914e6');
      polygon(g,'#231826',[[-w,0],[-w*.46,11],[w*.35,14],[w,2],[w*.4,-6]]);
      polygon(g,'#554049',[[-w,0],[-w*.6,-7],[w*.5,-8],[w,2],[w*.3,6],[-w*.6,4]]);
      outline(g,[[-w,0],[-w*.6,-7],[w*.5,-8]],'#cc7252',1,false);
      if(p.flip)g.scale(-1,1);
      drawEmberTree(g,{...p,x:p.flip?p.x+4200:p.x},0,true);
    }
    g.restore();
  }
}

export function paintVolcanicRange(){
  const terrain=canvas(mapWidth,mapHeight),at=reliefGrid();
  paintBed(terrain.getContext('2d'),at);
  const scale=2,art=canvas(mapWidth*scale,mapHeight*scale);
  const g=art.getContext('2d');
  g.scale(scale,scale);
  g.imageSmoothingEnabled=false;
  g.drawImage(terrain,0,0);
  g.save();
  g.translate(-ox,-oy);
  for(let y=0;y<mapHeight;y+=320)for(let x=0;x<mapWidth;x+=320){
    drawRidges(g,x+ox,y+oy,320,at,canvas);
    drawBanks(g,x+ox,y+oy,320,at);
  }
  g.restore();
  paintCrater(g);
  paths(g,at);
  textureTerrain(g,art.width,art.height);
  outcrops(g,at);
  const shade=g.createRadialGradient(1130,768,425,1130,768,1360);
  shade.addColorStop(0,'#10081600');
  shade.addColorStop(.65,'#10081626');
  shade.addColorStop(1,'#090514ba');
  g.fillStyle=shade;
  g.fillRect(0,0,mapWidth,mapHeight);
  for(const [x,y] of [[540,315],[1702,291],[645,1100],[1450,1268],[1077,1470]])
    wash(g,x,y,208,153,'#ff501139');
  return (ctx,x,y,w,h)=>ctx.drawImage(art,x*scale,y*scale,w*scale,h*scale,x,y,w,h);
}

// Light comes from the same side of the world around every bend.
function paver(g,rng,angle,w){
  const d=8.5+rng(),chip=1+rng()*4;
  const face=[[-d,-w+chip],[-d+chip,-w],[d-2-rng()*3,-w+1],[d,-w+2+rng()*4],
    [d-1,w-1-rng()*2],[d-4,w],[-d+2+rng()*3,w-1],[-d,w-4]];
  const lightX=Math.cos(angle)+Math.sin(angle),lightY=Math.cos(angle)-Math.sin(angle);
  polygon(g,'#231723c9',face.map(([x,y])=>[x+lightX*1.15,y+lightY*1.15]));
  polygon(g,['#79645b','#695a5c','#705c57','#574b51'][Math.floor(rng()*4)],face);
  for(let i=0;i<face.length;i++){
    const a=face[i],b=face[(i+1)%face.length];
    const lit=(b[0]-a[0])*lightY-(b[1]-a[1])*lightX;
    outline(g,[a,b],lit>0?'#ffd69d94':'#1f1420ac',.8,false);
  }
  if(rng()<.29){
    const edge=face[Math.floor(rng()*face.length)];
    outline(g,[edge,[edge[0]*.6+rng()*4-2,edge[1]*.42],[rng()*7-4,rng()*6-3]],'#261b26bd',.8,false);
  }
  for(let n=0;n<24;n++){
    g.fillStyle=n%3?'#24172b47':'#ffda9960';
    g.fillRect(rng()*12-6,(rng()-.5)*(2*w-5),rng()*1.4+.4,.55);
  }
}

// Worn paving along the three approaches; leave the fighting floors bare.
function paths(g,at){
  const rng=randomFrom(573);
  const routes=[
    [[1124,1540],[1127,1408],[1120,1278]],
    [[938,1100],[825,1073],[726,1033],[676,961],[571,925],[489,846],[395,788],[335,645]],
    [[1320,1105],[1464,1100],[1545,1041],[1589,966],[1731,923],[1890,838],[1971,654]],
    [[437,511],[554,503],[703,485],[811,530],[911,546],[1003,542],
      [1124,510],[1240,482],[1394,456],[1450,465],[1583,493],[1807,498]]
  ];
  for(const route of routes){
    let offset=0;
    for(let i=1;i<route.length;i++){
      const [x,y]=route[i-1],dx=route[i][0]-x,dy=route[i][1]-y;
      const length=Math.hypot(dx,dy);
      for(;offset<length;offset+=20){
        const u=x+dx*offset/length,v=y+dy*offset/length;
        const wear=field(u/85,v/71,29);
        g.save();
        g.translate(u,v);
        const angle=Math.atan2(dy,dx);
        g.rotate(angle);
        const span=route===routes[0]?3:1;
        for(let j=-span;j<=span;j++){
          if(rng()<.01+wear*.08+Math.abs(j)**2*.025)continue;
          const pair=j<span&&rng()<.56;
          const side=(j+(pair ? .5 : 0))*17;
          if(pair)j++;
          if(at(ox+u-side*dy/length,oy+v+side*dx/length)!==ASH)continue;
          g.save();
          g.translate(rng()*2-1,side+rng()-.5);
          g.globalAlpha=.92-wear*.25;
          paver(g,rng,angle,pair?16:7.8);
          g.restore();
        }
        g.restore();
      }
      offset-=length;
    }
  }
  for(let y=2;y<mapHeight;y+=7)for(let x=2;x<mapWidth;x+=7){
    if(at(ox+x,oy+y)!==ASH||rng()>.52)continue;
    if(x>808&&x<1420&&y>405&&y<612)continue;
    if(at(ox+x-19,oy+y)===ASH&&at(ox+x+19,oy+y)===ASH&&
       at(ox+x,oy+y+15)===ASH&&at(ox+x,oy+y-15)===ASH)continue;
    const r=1+rng()**2*7;
    polygon(g,'#261b24bb',[[x-r,y],[x-r*.6,y-r*.5],[x+r,y-1],[x+r*.6,y+r*.53],[x-r*.7,y+r*.36]]);
    polygon(g,'#b8947987',[[x-r,y],[x-r*.6,y-r*.5],[x+r,y-1],[x,y+1]]);
  }
}

export function drawEntranceFires(g,bounds,time,reduced){
  if(bounds.y+bounds.height<1290||bounds.x>1350||bounds.x+bounds.width<920)return;
  for(const [x,y] of [[1016,1433],[1250,1443]]){
    g.save();
    g.translate(x,y);
    wash(g,0,-12,92,76,'#fa532567');
    drawBrazier(g,time+x,reduced,0);
    g.restore();
  }
}
