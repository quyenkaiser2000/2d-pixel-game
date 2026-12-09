import {canvas, detailLine, ellipse, pixel, polygon, randomFrom} from '../../engine/pixels.js';
import {drawWaterfall} from '../tong-mon/van-kiem-art.js';
import {beds, cell, floorAt, gardenBridges, gardenStream, gardenStreamAt, mineRail, rooms, toWorldPoint} from './layout.js';

function samplePath(points,closed) {
  const route=[...points];
  if (closed) route.push(points[0]);
  const segments=[];
  let length=0;
  for (let i=1; i<route.length; i++) {
    const [x,y]=route[i-1], [nx,ny]=route[i];
    const size=Math.hypot(nx-x,ny-y);
    segments.push({x,y,dx:(nx-x)/size,dy:(ny-y)/size,start:length,end:length+size});
    length+=size;
  }
  return {length, segments, at(distance,side=0) {
    const d=closed ? (distance+length)%length : Math.max(0,Math.min(length,distance));
    const {x,y,dx,dy,start}=segments.find(part=>d<=part.end) ?? segments.at(-1);
    return [x+dx*(d-start)-dy*side,y+dy*(d-start)+dx*side];
  }};
}

function stroke(g,points,color,width,closed=false) {
  g.beginPath();
  for (const [x,y] of points) g.lineTo(x,y);
  if (closed) g.closePath();
  g.strokeStyle=color;
  g.lineWidth=width;
  g.lineCap='round';
  g.lineJoin='round';
  g.stroke();
}

function roundedPath(points,closed=false) {
  return points.flatMap(([x,y],i)=>{
    if (!closed && (i===0 || i===points.length-1)) return [[x,y]];
    const a=points.at(i-1), b=points[(i+1)%points.length];
    const start=[x+(a[0]-x)*.28,y+(a[1]-y)*.28];
    const end=[x+(b[0]-x)*.28,y+(b[1]-y)*.28];
    return [0,.25,.5,.75,1].map(t=>{
      const s=1-t;
      return [s*s*start[0]+2*s*t*x+t*t*end[0],s*s*start[1]+2*s*t*y+t*t*end[1]];
    });
  });
}

const streamCourse=roundedPath(gardenStream);
const river=samplePath(streamCourse,false);
const rails=samplePath(roundedPath(mineRail,true),true);
const [sourceX,sourceY]=toWorldPoint([211,639]);
const streamSource={x:sourceX,y:sourceY,w:25,length:36};

function onBridge(x,y) {
  return gardenBridges.some(bridge=>Math.abs(x-bridge.x)<bridge.w/2 &&
    y>bridge.y-bridge.h/2-3 && y<bridge.y+bridge.h/2+9);
}

function streamVisible(x,y) {
  return floorAt(x,y)===5 && !onBridge(x,y);
}

function drawStoneBridge(g,{x,y,w,h},random) {
  const left=x-w/2, right=x+w/2, top=y-h/2, bottom=y+h/2;
  // Bank pads lie under the end stones, and a dark opening leaves the stream visible.
  for(const end of [left+1,right-1]) {
    ellipse(g,'#2b4338',end,y+5,16,16);
    ellipse(g,'#707460',end,y+1,12,13);
    for(let i=0;i<10;i++) {
      const px=end-14+random()*28, py=y-15+random()*31;
      ellipse(g,i%2?'#7d856a':'#56634f',px,py,1+random()*3,1+random());
    }
  }
  polygon(g,'#2d5353',[[left,bottom-6],[right,bottom-6],[right-4,bottom+7],[x+11,bottom+10],
    [x+4,bottom+3],[x-5,bottom+3],[x-13,bottom+10],[left+4,bottom+7]]);
  polygon(g,'#4e5552',[[left,bottom-10],[right,bottom-10],[right-4,bottom+6],[x+14,bottom+7],
    [x+9,bottom+2],[x+4,bottom-1],[x-5,bottom-1],[x-11,bottom+2],[x-16,bottom+7],[left+4,bottom+6]]);
  for(const [dx,depth] of [[-25,5],[-18,6],[-11,2],[-5,-1],[4,-1],[10,2],[17,6],[25,5]]) {
    detailLine(g,x+dx,bottom-6,x+dx,bottom+depth,'#333e3d');
  }
  polygon(g,'#66716b',[[left-2,top+5],[left+7,top+2],[x-17,top],[x+21,top],[right-8,top+2],
    [right+2,top+5],[right+2,bottom-3],[right-9,bottom-1],[left+8,bottom-1],[left-2,bottom-3]]);
  for(let row=0;row<3;row++) {
    const stepY=top+4+row*6;
    for(let px=left+5-row%2*4;px<right-4;px+=12) {
      const width=Math.min(11,right-px-3);
      pixel(g,px,stepY,width,5,['#889184','#929a8b','#a0a594','#828e81'][Math.floor(random()*4)]);
      pixel(g,px+1,stepY,Math.max(1,width-2),1,'#adb1a388');
    }
  }
  for(const side of [left+2,right-7]) {
    pixel(g,side,top+4,5,h-7,'#798373');
    pixel(g,side+1,top+5,1,h-10,'#aeb09a');
  }
  for(let px=left+8;px<right-7;px+=12) {
    pixel(g,px,top,10,3,'#a8ad9a');
    pixel(g,px,bottom-4,10,3,'#959d8b');
  }
  pixel(g,x-7,bottom+5,6,1,'#7dc7be');
  pixel(g,x+3,bottom+7,7,1,'#5ea9aa');
}

export function drawGardenFloor(g,random) {
  const {x,y,rx,ry}=rooms.garden;
  g.save();
  g.beginPath();
  for(let top=Math.floor((y-ry)/cell)*cell;top<y+ry;top+=cell) {
    for(let left=Math.floor((x-rx)/cell)*cell;left<x+rx;left+=cell) {
      if(floorAt(left+cell/2,top+cell/2)===5) g.rect(left,top,cell,cell);
    }
  }
  g.clip();

  const trails=[[[331,943],[313,910],[298,881],[289,814],[287,755],[281,711],[300,677],[332,648]],
    [[125,792],[166,792],[180,758],[192,724],[210,711],[281,711]],
    [[112,853],[152,854],[180,866],[213,884],[298,881]]].map(trail=>trail.map(toWorldPoint));
  for(const trail of trails) stroke(g,trail,'#3f513a',30);
  for(const trail of trails) stroke(g,trail,'#586149',22);
  for(const trail of trails) {
    const track=samplePath(trail,false);
    for(let d=4;d<track.length;d+=4) {
      const [px,py]=track.at(d,(random()-.5)*23);
      pixel(g,px,py,2+random()*4,1,random()<.55?'#76785b':'#49523f');
    }
  }

  for (let i=0; i<3450; i++) {
    const gx=x+(random()*2-1)*rx, gy=y+(random()*2-1)*ry;
    if (floorAt(gx,gy)!==5 || gardenStreamAt(gx,gy,27) ||
      beds.some(bed=>Math.abs(gx-bed.x)<bed.w/2+8 && Math.abs(gy-bed.y)<bed.h/2+8)) continue;
    const density=Math.sin(gx*.053)*Math.cos(gy*.069)+Math.sin((gx+gy)*.024);
    if (trails.some(trail=>trail.some(([tx,ty],n)=>n>0 && nearTrail(gx,gy,trail[n-1],tx,ty)))) continue;
    if (density<-.5 && random()>.22) continue;
    const tone=i%3;
    const dark=['#354c33','#3c5537','#2e4a3a'][tone];
    const mid=['#698650','#749357','#557e58'][tone];
    const light=['#8fa76a','#9bad64','#79a170'][tone];
    ellipse(g,'#283e2c55',gx,gy+1,6+random()*5,2.1);
    for(let blade=-2;blade<=2;blade++) {
      const bx=gx+blade*2, top=gy-3-random()*5, tip=bx+blade*1.8;
      detailLine(g,bx,gy,tip,top,blade%2?mid:dark);
      pixel(g,tip,top,1,1,light);
    }
    if(i%13===0) {
      pixel(g,gx+5,gy-7,3,1,i%2?'#d4c471':'#cbd4ab');
      pixel(g,gx+6,gy-8,1,3,'#b6c891');
    }
  }

  stroke(g,streamCourse,'#344f3f',61);
  stroke(g,streamCourse,'#4b6651',52);
  stroke(g,streamCourse,'#325d51',47);
  stroke(g,streamCourse,'#184753',42);
  stroke(g,streamCourse,'#24616f',33);
  stroke(g,streamCourse,'#2b7785',20);
  stroke(g,streamCourse,'#378391',7);
  for (const [side,color] of [[-19,'#83b0a778'],[20,'#163d49a8']]) {
    const bank=[];
    for(let d=0;d<river.length;d+=6) bank.push(river.at(d,side));
    stroke(g,bank,color,2);
  }
  for(let d=3;d<river.length;d+=3) {
    const side=(random()<.5?-1:1)*(21+random()*9);
    const [px,py]=river.at(d,side);
    ellipse(g,random()<.35?'#869778':'#344e49',px,py,2+random()*4,1+random()*1.4);
    if(d%12===0) {
      const [sx,sy]=river.at(d,(random()-.5)*32);
      const width=1+random()*3;
      ellipse(g,'#153f4c66',sx+1,sy+2,width+1,1.8);
      ellipse(g,'#6ba5a158',sx,sy,width,1.3);
    }
  }
  g.restore();

  for(const bridge of gardenBridges) drawStoneBridge(g,bridge,random);
  polygon(g,'#2d423d',[[-32,5],[-24,-10],[14,-11],[32,1],[23,14],[10,17],[-23,15]]
    .map(([dx,dy])=>[sourceX+dx,sourceY+dy]));
  polygon(g,'#627066',[[-32,5],[-24,-10],[14,-11],[32,1],[24,6],[14,-1],[-15,0],[-22,10]]
    .map(([dx,dy])=>[sourceX+dx,sourceY+dy]));
  pixel(g,sourceX-22,sourceY-9,34,2,'#778c72');
  pixel(g,sourceX+17,sourceY-3,7,3,'#829076');
}

function nearTrail(x,y,[ax,ay],bx,by) {
  const dx=bx-ax,dy=by-ay;
  const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
  return Math.hypot(x-ax-t*dx,y-ay-t*dy)<8;
}

const streamRandom=randomFrom(491776);
const streamThreads=Array.from({length:43},(_,i)=>{
  const side=streamRandom()*33-16.5;
  return {d:i*river.length/43,side,speed:48-Math.abs(side)*1.17,
    length:8+streamRandom()*17,phase:streamRandom()*Math.PI*2};
});

function drawFallingWater(g,time) {
  drawWaterfall(g,streamSource,time);
  const {x,y,length}=streamSource;
  const surfaceY=y+length-1;
  for(let i=0;i<8;i++) {
    // Droplets leave the falling sheet on short ballistic arcs and disappear on impact.
    const age=(time*(.81+i*.025)+i*.231)%1;
    const side=i%2===0?-1:1;
    const px=x+side*(4+age*(7+i*.4));
    const py=surfaceY-2-i%4+age*(4+i%4)-24*age*(1-age);
    g.globalAlpha=.68*Math.sin(Math.PI*age);
    pixel(g,px,py,1+i%2,1+(age>.72?1:0),'#d9fbf7');
  }
  for(let i=0;i<3;i++) {
    const age=(time*.75+i/3)%1;
    g.globalAlpha=.57*Math.sin(Math.PI*age);
    g.beginPath();
    g.ellipse(x-1+age*3,surfaceY+3+age*8,6+age*11,1.6+age*4,0,.12,Math.PI-.1);
    g.strokeStyle='#9ce4e4';
    g.lineWidth=1.2;
    g.stroke();
  }
}

export function drawGardenWater(g,time) {
  g.save();
  for(const {d,side,speed,length,phase} of streamThreads) {
    const head=(d+time*speed)%river.length;
    const width=side*.04+Math.sin(head/26+phase)*1.25;
    const first=river.at(head-length,side+width);
    const middle=river.at(head-length*.42,side+width);
    const last=river.at(head,side+width);
    if(![first,middle,last].every(([x,y])=>streamVisible(x,y))) continue;
    g.globalAlpha=.35+.18*Math.sin(head*.071+phase);
    stroke(g,[first,middle,last],'#74c5c6',1.6);
    g.globalAlpha=.24+.17*Math.sin(head*.093+phase);
    stroke(g,[middle,last],'#d0f2e5',1);
  }
  g.globalAlpha=1;
  drawFallingWater(g,time);
  g.restore();
}

const lakeReflections=[
  {dx:-504,dy:-63,w:260,h:88,angle:-.24,phase:.08},
  {dx:482,dy:51,w:286,h:107,angle:-.22,phase:.42},
  {dx:-201,dy:201,w:289,h:73,angle:-.25,phase:.7},
  {dx:215,dy:-209,w:244,h:81,angle:-.22,phase:.84}
];
const lightFrameCount=12;
let iceLightFrames;

function paintIceLightFrames() {
  return Array.from({length:lightFrameCount},(_,index)=>{
    const w=120,h=46, art=canvas(w,h), g=art.getContext('2d');
    const light=g.createImageData(w,h);
    const phase=index/lightFrameCount*Math.PI*2;
    for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
      const u=(x+.5)/w*2-1,v=(y+.5)/h*2-1;
      const falloff=Math.max(0,1-u*u-v*v);
      const bend=u*15 + Math.sin(v*3+phase)*.74;
      const band=.5+.5*Math.sin(bend+v*2.2+Math.sin(u*8-v*3)*.57);
      const focus=.30+.70*(.5+.5*Math.cos(v*7+phase+u*6))**2;
      const i=(y*w+x)*4;
      light.data[i]=161;
      light.data[i+1]=234;
      light.data[i+2]=255;
      light.data[i+3]=falloff**2*focus*(18+band**4*49);
    }
    g.putImageData(light,0,0);
    return art;
  });
}

export function drawLakeIce(g,time,bounds) {
  const lake=rooms.lake;
  if(bounds && (bounds.left>lake.x+lake.rx || bounds.right<lake.x-lake.rx ||
      bounds.top>lake.y+lake.ry || bounds.bottom<lake.y-lake.ry)) return;
  iceLightFrames ??= paintIceLightFrames();
  g.save();
  g.imageSmoothingEnabled=true;
  // Reflected light drifts through fixed pockets in the ice, leaving the arena center clear.
  for(const {dx,dy,w,h,angle,phase} of lakeReflections) {
    const frame=((time*.11+phase)%1)*lightFrameCount;
    const before=Math.floor(frame);
    const blend=frame-before;
    g.save();
    g.translate(lake.x+dx,lake.y+dy);
    g.rotate(angle);
    g.globalAlpha=.66*(1-blend);
    g.drawImage(iceLightFrames[before],-w/2,-h/2,w,h);
    g.globalAlpha=.66*blend;
    g.drawImage(iceLightFrames[(before+1)%lightFrameCount],-w/2,-h/2,w,h);
    g.restore();
  }
  g.restore();
}

export function drawMineRails(g,random) {
  const route=rails.segments.map(({x,y})=>[x,y]);
  g.save();
  stroke(g,route,'#353145',24,true);
  stroke(g,route,'#5b4e56',17,true);
  for(let d=0;d<rails.length;d+=4) {
    const [x,y]=rails.at(d,(random()<.5?-1:1)*(8+random()*7));
    pixel(g,x,y,1+random()*3,1,random()<.45?'#8c7a78':'#494459');
  }
  for(let d=0;d<rails.length;d+=11) {
    const [lx,ly]=rails.at(d,-9), [rx,ry]=rails.at(d,9);
    detailLine(g,lx,ly,rx,ry,'#302834',4);
    detailLine(g,lx,ly,rx,ry,'#8b6753',2);
    pixel(g,lx,ly,2,2,'#b2936f');
    pixel(g,rx,ry,2,2,'#b2936f');
  }
  for(const offset of [-5,5]) {
    const line=[];
    for(let d=0;d<rails.length;d+=3) line.push(rails.at(d,offset));
    stroke(g,line,'#2b2937',4,true);
    stroke(g,line,'#baa79a',2,true);
  }
  g.restore();
}

export function drawMineCart(g,{x,y}) {
  for(const offset of [-13,13]) {
    ellipse(g,'#292635',x+offset,y-3,5,5);
    ellipse(g,'#817982',x+offset,y-3,3,3);
  }
  polygon(g,'#282736',[[x-23,y-24],[x+19,y-24],[x+23,y-17],[x+16,y-5],[x-17,y-5],[x-23,y-17]]);
  polygon(g,'#85614e',[[x-21,y-17],[x+21,y-17],[x+16,y-7],[x-16,y-7]]);
  polygon(g,'#b48b66',[[x-21,y-24],[x+17,y-24],[x+21,y-18],[x-21,y-18]]);
  pixel(g,x-17,y-22,34,3,'#49374a');
  for(const offset of [-15,11]) pixel(g,x+offset,y-17,4,10,'#4e4a54');
  pixel(g,x-18,y-13,36,1,'#b68b66');
  pixel(g,x+17,y-15,3,2,'#cec0a7');
}
