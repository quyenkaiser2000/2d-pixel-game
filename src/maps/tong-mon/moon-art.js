import {cutBasin} from './plaza-art.js';
import {connectorFlags} from './bridge-art.js';
import {bridgeDistance} from './bridges.js';
import {detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {moonBasin,moonBridgeLanding,moonForecourt,moonGroves,moonPavilion,moonStairs,moonTerrace,moonWalkways,
  moonWestLanding} from './moon-layout.js';
import {insideCourt,skywalk} from './plaza-layout.js';

export const moonArtBounds={x:2206,y:420,w:700,h:675};

const moonSlabs=[[151,174,188],[162,185,194],[147,169,186],[156,178,189]];

function westBankStone(x,y) {
  const {east}=skywalk;
  return Math.max(0,1-Math.hypot((x-east.x-26)/150,(y-skywalk.y)/104));
}

function stoneTiles(ctx,x,y,rx,ry,seed) {
  const random=randomFrom(seed);
  pixel(ctx,x-rx,y-ry,rx*2,ry*2,'#768e9b');
  for(let j=-ry,row=0;j<ry;j+=16,row++) for(let i=-rx+(row%2?0:-24);i<rx;i+=48) {
    const index=Math.floor(random()*moonSlabs.length);
    const neutral=westBankStone(x+i+24,y+j+8);
    const color=moonSlabs[index].map((channel,n)=>Math.round(channel+(connectorFlags[index][n]-channel)*neutral));
    pixel(ctx,x+i,y+j,47,15,`rgb(${color.join(',')})`);
    pixel(ctx,x+i,y+j,47,1,'#edf0df72');
    pixel(ctx,x+i+2,y+j+13,44,2,'#526c7e47');
    pixel(ctx,x+i+45,y+j+1,1,13,'#526c7e43');
    pixel(ctx,x+i+3+random()*35,y+j+5+random()*6,4,1,'#5c797d67');
    if((Math.floor((x+i)/48)*3+row*5+index)%4===0){
      pixel(ctx,x+i+12,y+j+6,7,1,'#cfdbd980');
      pixel(ctx,x+i+26,y+j+10,4,1,'#647f8b8c');
      pixel(ctx,x+i+27,y+j+11,3,1,'#647f8b4d');
    }
  }
}

function pointAt(x,y,rx,ry,angle,drop=0) {
  return [x+Math.cos(angle)*rx,y+Math.sin(angle)*ry+drop];
}

function outlinePath(ctx,outline) {
  ctx.moveTo(...outline[0]);
  for(const point of outline.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
}

function retainingFace(ctx,x,y,rx,ry) {
  const courses=['#8396a1','#677f92','#536e82'];
  for(let course=2;course>=0;course--) {
    const top=course*5-1,bottom=top+5.5;
    const count=38;
    for(let i=0;i<count;i++) {
      const a=Math.PI*i/count,b=Math.PI*(i+1)/count;
      const depth=angle=>Math.sin(angle)**.45;
      const stone=(angle,drop)=>pointAt(x,y,rx+.5,ry,angle,drop*depth(angle));
      polygon(ctx,courses[course],[stone(a,top),stone(b,top),stone(b,bottom),stone(a,bottom)]);
      if(i>0) {
        const joint=Math.PI*(i+course*.29)/count;
        detailLine(ctx,...stone(joint,top+.9),...stone(joint,bottom),'#415e718d');
      }
      if((i+course)%4===0) detailLine(ctx,...stone(a+.033,top+1),...stone(b-.025,top+1),'#aebcbb6b');
      if(course===0 && i%3===1) {
        const center=stone((a+b)/2,top+3);
        pixel(ctx,...center,3,1,'#637a89');
      }
    }
  }
}

function rimCap(ctx,x,y,rx,ry,extensions) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x-rx-10,y-ry-10,rx*2+20,ry*2+20);
  for(const outline of extensions) outlinePath(ctx,outline);
  ctx.clip('evenodd');
  const count=83;
  const shades=['#c6ceca','#bac6c5','#b2c3c4','#c2cac4'];
  for(let i=0;i<count;i++) {
    const a=2*Math.PI*i/count,b=2*Math.PI*(i+1)/count;
    const edge=angle=>pointAt(x,y,rx,ry,angle);
    const inside=angle=>pointAt(x,y,rx-4.5,ry-4.2,angle);
    polygon(ctx,shades[i%shades.length],[edge(a),edge(b),inside(b),inside(a)]);
    detailLine(ctx,...edge(a),...inside(a),'#607d888c');
    if(i%3===0) detailLine(ctx,...inside(a),...inside(b),'#ecedda8c');
  }
  ctx.restore();
}

function drawMoonTerrace(ctx,crossings) {
  const {x,y,rx,ry}=moonTerrace;
  const landings=crossings.filter(bridge=>bridge.moonBank).map(moonBridgeLanding);
  const extensions=[moonWestLanding,moonForecourt,...landings];
  ellipse(ctx,'#38566d',x,y+8,rx+4,ry+2);
  ellipse(ctx,'#6c94a6',x,y+3,rx+3,ry+1);
  retainingFace(ctx,x,y,rx,ry);
  for(const edge of [moonWestLanding,...landings]) {
    polygon(ctx,'#465f73',edge.map(([px,py])=>[px,py+10]));
    polygon(ctx,'#78909c',edge.map(([px,py])=>[px,py+5]));
  }

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
  for(const edge of extensions) {
    const winding=edge.reduce((area,[px,py],i)=>{
      const [u,v]=edge[(i+1)%edge.length];
      return area+px*v-u*py;
    },0);
    const outline=winding>=0?edge:[...edge].reverse();
    outlinePath(ctx,outline);
  }
  ctx.clip();
  stoneTiles(ctx,x,y,312,202,18792);
  ctx.restore();
  rimCap(ctx,x,y,rx,ry,extensions);
}

function drawMoonFooting(ctx) {
  const {x,y,width}=moonPavilion;
  const foot=y-30;
  const contact=ctx.createLinearGradient(0,foot-5,0,foot+28);
  contact.addColorStop(0,'#2c445b8c');
  contact.addColorStop(.38,'#354e6260');
  contact.addColorStop(1,'#354e6200');
  for(const side of [-1,1]){
    const edge=x+side*(width/2-7),inner=x+side*53;
    polygon(ctx,contact,[[edge,foot-5],[inner,foot-5],[inner+2,foot+25],[edge+4,foot+22]]);
  }
  const step=ctx.createLinearGradient(0,y,0,y+11);
  step.addColorStop(0,'#3e596d7c');
  step.addColorStop(1,'#3e596d00');
  polygon(ctx,step,[[x-43,y],[x+43,y],[x+47,y+11],[x-48,y+11]]);
}

function drawMoonCliff(ctx) {
  const random=randomFrom(7168);
  const {x,y,rx,ry}=moonTerrace;
  const shades=['#496477','#56748a','#3f5a72','#506b80','#627b8e','#435d75'];
  const rim=[],faces=[];
  const sections=24;
  for(let i=0;i<=sections;i++){
    const a=i*Math.PI/sections,depth=Math.sin(a)**.6;
    const u=x+Math.cos(a)*rx,v=y+Math.sin(a)*ry;
    rim.push([u,v-2]);
    faces.push([u+(random()-.5)*28*depth,v+depth*(55+random()*70)]);
  }
  polygon(ctx,'#344f68',[...rim,...[...faces].reverse()]);
  for(let i=1;i<rim.length;i++){
    const [ax,ay]=rim[i-1],[bx,by]=rim[i],[ex,ey]=faces[i-1],[fx,fy]=faces[i];
    const shoulder=[bx+(fx-bx)*.34-3,by+(fy-by)*.34];
    const scar=[ax+(ex-ax)*.56+5,ay+(ey-ay)*.56];
    const face=[[ax,ay],[bx,by],shoulder,[fx,fy],[ex,ey],scar];
    polygon(ctx,shades[i%shades.length],face);
    ctx.save();
    ctx.clip();
    polygon(ctx,'#7d929945',[[ax+2,ay+13],[bx-8,by+12],shoulder,[fx-9,fy-7],scar]);
    polygon(ctx,'#273f5668',[[bx-2,by+12],shoulder,[fx,fy],[fx-9,fy-4],[shoulder[0]-9,shoulder[1]+7]]);
    detailLine(ctx,ax+3,ay+15,scar[0]+2,scar[1]-2,'#acbac045');
    detailLine(ctx,bx-2,by+15,...shoulder,'#374f655b',2);
    const center=(ax+bx)*.5,top=(ay+by)*.5;
    for(let mark=0;mark<8;mark++) {
      const u=center+(random()-.5)*Math.abs(ax-bx),v=top+13+random()*82;
      pixel(ctx,u,v,1+random()*2,2+random()*6,mark%3?'#95aaaf3f':'#293f576b');
    }
    ctx.restore();
  }
}

function drawPavilionSlice(ctx,item,upper) {
  const {image,x,y,w,h,anchor}=item;
  const left=x-w/2,top=y+anchor-h;
  const cut=moonStairs[0].top;
  const sliceY=upper?top:Math.max(cut,top);
  const sliceBottom=upper?Math.min(cut,y+anchor):y+anchor;
  if(sliceBottom<=sliceY) return;
  const ratio=image.height/h;
  ctx.drawImage(image,0,(sliceY-top)*ratio,image.width,(sliceBottom-sliceY)*ratio,
    left,sliceY,w,sliceBottom-sliceY);
}

export const drawMoonPavilionBase=(ctx,item)=>drawPavilionSlice(ctx,item,false);
export const drawMoonPavilionUpper=(ctx,item)=>drawPavilionSlice(ctx,item,true);

function ringStroke(ctx,x,y,rx,ry,color,width) {
  ctx.beginPath();
  ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
  ctx.strokeStyle=color;
  ctx.lineWidth=width;
  ctx.stroke();
}

function waterReflections(ctx,{x,y,rx,ry,deckX,deckY}) {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x,y,rx-5,ry-5,0,0,Math.PI*2);
  ctx.clip();
  function outside(inside) {
    ctx.beginPath();
    ctx.rect(x-rx-12,y-ry-12,2*rx+24,2*ry+24);
    inside();
    ctx.clip('evenodd');
  }
  outside(()=>ctx.ellipse(x,y,deckX+6,deckY+6,0,0,Math.PI*2));
  for(const box of moonWalkways) outside(()=>ctx.rect(box.x-6,box.y-6,box.w+12,box.h+12));

  const light=ctx.createLinearGradient(0,y-ry,0,y+ry);
  light.addColorStop(0,'#adc8cc60');
  light.addColorStop(.29,'#78a7b83b');
  light.addColorStop(.60,'#1a52772b');
  light.addColorStop(1,'#172e5878');
  ctx.fillStyle=light;
  ctx.fillRect(x-rx,y-ry,rx*2,ry*2);
  const random=randomFrom(87433);
  for(let i=0;i<214;i++) {
    const px=x-rx+random()*rx*2,py=y-ry+random()*(ry*2);
    const w=2+random()**2*17;
    pixel(ctx,px,py,w,1,i%3?'#bfdee333':'#163b6651');
    if(i%5===0) pixel(ctx,px+2,py+2,w*.45,1,'#cce8e641');
  }
  for(const side of [-1,1]) for(let i=0;i<13;i++) {
    const px=x+side*(65+i*8.5),py=y-ry+25+i*3.3;
    pixel(ctx,px-5,py,9+random()*14,1,'#dfd5a64a');
    pixel(ctx,px,py+2,2+random()*8,1,'#e5e1bd52');
  }
  ctx.restore();
}

function basinJoints(ctx,{x,y,rx,ry,deckX,deckY}) {
  for(const [width,depth,side] of [[rx+2,ry+2,-1],[deckX+3,deckY+3,1]]) {
    for(let i=0;i<58;i++) {
      const angle=2*Math.PI*i/58;
      const [u,v]=pointAt(x,y,width,depth,angle);
      if(moonWalkways.some(walk=>u>=walk.x-4&&u<=walk.x+walk.w+4&&v>=walk.y-4&&v<=walk.y+walk.h+4)) continue;
      const inset=pointAt(x,y,width+side*3,depth+side*3,angle);
      detailLine(ctx,u,v,...inset,'#567686a4');
      if(i%3===0) pixel(ctx,u-1,v-1,3,1,'#eff0d7a0');
    }
  }
}

function terraceInlay(ctx,{x,y,deckX,deckY}) {
  for(const {x:left,y:top,w,h} of moonWalkways) {
    const northSouth=h>w, l=left+(northSouth?17:9), r=left+w-(northSouth?17:9);
    const t=top+(northSouth?8:9), b=top+h-(northSouth?8:9);
    if(northSouth) {
      for(const xx of [l,r]) detailLine(ctx,xx,t,xx,b,'#c2c5ae8e');
    } else {
      for(const yy of [t,b]) detailLine(ctx,l,yy,r,yy,'#c2c5ae8e');
    }
  }

  const outerX=deckX-14,outerY=deckY-11;
  ringStroke(ctx,x,y,outerX,outerY,'#627f90',6);
  ringStroke(ctx,x,y,outerX,outerY,'#aeb9aa',4);
  ringStroke(ctx,x,y,outerX-3,outerY-3,'#e3d8aa',1);
  ringStroke(ctx,x,y,60,34,'#6a8797',5);
  ringStroke(ctx,x,y,60,34,'#d0c69f',2);
  ringStroke(ctx,x,y,48,26,'#b2cacc88',1);
  ellipse(ctx,'#94b1ba7d',x,y,46,25);
  for(let i=0;i<32;i++) {
    const angle=2*Math.PI*i/32;
    const outer=pointAt(x,y,outerX-5,outerY-5,angle);
    const tip=pointAt(x,y,outerX-(i%4?12:26),outerY-(i%4?10:20),angle);
    detailLine(ctx,...outer,...tip,i%4?'#607c8d98':'#d6ccab',i%4?1:2);
    if(i%4===0) {
      const [u,v]=pointAt(x,y,outerX+1,outerY+1,angle);
      polygon(ctx,'#819591',[[u-10,v],[u,v-5],[u+10,v],[u,v+5]]);
      polygon(ctx,'#e4ddb5',[[u-6,v],[u,v-3],[u+7,v],[u,v+3]]);
    }
  }
}

function groveBeds(ctx,crossings) {
  const {x,y,rx,ry}=moonTerrace;
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x,y,rx-6,ry-6,0,0,Math.PI*2);
  ctx.clip();
  for(const {x:cx,y:cy,size} of moonGroves) {
    if(insideCourt(cx,cy,skywalk.east,12) || crossings.some(bridge=>
      bridgeDistance(bridge,cx,cy).side<bridge.width/2+16)) continue;
    const bed=(width,height,drop=0)=>[[-.68,-1],[.68,-1],[1,-.5],[1,.51],[.68,1],[-.68,1],[-1,.51],[-1,-.5]]
      .map(([u,v])=>[cx+u*width*size,cy+v*height*size+drop]);
    polygon(ctx,'#304f6260',bed(18,9,4));
    polygon(ctx,'#688496',bed(17,9.5,2));
    polygon(ctx,'#b6c4bd',bed(17,9));
    polygon(ctx,'#667770',bed(13.5,6.5));
    polygon(ctx,'#89998a',bed(11.5,5,-1));
    pixel(ctx,cx-8,cy+3,3,1,'#b0ba9e');
    pixel(ctx,cx+6,cy-3,3,1,'#536765');
  }
  ctx.restore();
}

function drawPavilionAprons(ctx,marginAt) {
  const random=randomFrom(61243);
  for(const side of [-1,1]) {
    for(const [off,y,rx,ry] of [[233,480,33,21],[257,521,21,25],[242,552,27,13]]) {
      const cx=moonPavilion.x+side*off;
      for(let i=0;i<34;i++){
        const angle=random()*Math.PI*2,distance=Math.sqrt(random());
        const x=cx+Math.cos(angle)*rx*distance,py=y+Math.sin(angle)*ry*distance;
        if(marginAt(x,py)<7) continue;
        const r=2+random()*4;
        polygon(ctx,'#53758659',[[x-r,py],[x-r*.5,py-2],[x+r*.65,py-2],[x+r,py+1],[x+r*.4,py+3],[x-r*.6,py+2]]);
        pixel(ctx,x-r*.55,py-1,r,1,'#c0c8bc96');
        if(i%4!==0) continue;
        for(const stem of [-1,1]) {
          detailLine(ctx,x,py+1,x+stem*3,py-4,'#57766f');
          pixel(ctx,x+stem*3,py-4,2,1,'#a8ba9b');
        }
      }
    }
  }
}

export function drawMoonGround(ctx,crossings,marginAt) {
  const {x,y,rx,ry,deckX,deckY}=moonBasin;
  drawPavilionAprons(ctx,marginAt);
  drawMoonCliff(ctx);
  drawMoonTerrace(ctx,crossings);
  drawMoonFooting(ctx);
  cutBasin(ctx,{x,y,rx:rx+4,ry:ry+4,deckX,deckY,bridges:moonWalkways},
    {gap:[67,90,109],top:[203,219,219],cheek:[136,163,176],shade:[29,55,79],
      water:([r,g,b])=>[r-7,g-4,b+20]});
  waterReflections(ctx,moonBasin);
  basinJoints(ctx,moonBasin);
  terraceInlay(ctx,moonBasin);
  groveBeds(ctx,crossings);
}

export function drawMoonLight(ctx,{x,y}) {
  ellipse(ctx,'#304c6064',x+4,y+2,13,4);
  polygon(ctx,'#577589',[[x-8,y-5],[x+8,y-5],[x+8,y-1],[x+5,y+2],[x-7,y+1]]);
  polygon(ctx,'#a1b8bc',[[x-8,y-5],[x-5,y-8],[x+5,y-8],[x+8,y-5],[x+5,y-4],[x-7,y-4]]);
  pixel(ctx,x-7,y-5,13,1,'#c3d1c8');
  pixel(ctx,x-4,y-24,8,17,'#7b9aa8');
  pixel(ctx,x-4,y-24,2,16,'#b6c9c8');
  pixel(ctx,x+2,y-23,2,16,'#537185');
  pixel(ctx,x-5,y-26,10,3,'#a3b5b0');
  ellipse(ctx,'#eed89937',x,y-30,13,8);
  pixel(ctx,x-5,y-36,10,10,'#c9b386');
  pixel(ctx,x-3,y-34,6,6,'#ffecb3');
  polygon(ctx,'#425e72',[[x-10,y-36],[x-5,y-39],[x,y-45],[x+6,y-40],[x+10,y-36]]);
  detailLine(ctx,x-5,y-39,x,y-43,'#8ba8ae');
  detailLine(ctx,x-8,y-36,x+8,y-36,'#a9b8ab');
}

export function drawAstrolabe(ctx,{x,y},time,reducedMotion) {
  ellipse(ctx,'#4a617678',x+4,y+6,34,11);
  ellipse(ctx,'#506b7e',x,y+3,30,10);
  ellipse(ctx,'#8ea3ab',x,y+1,30,10);
  ellipse(ctx,'#c7cec0',x,y-1,28,9);
  ellipse(ctx,'#607f8f',x,y-3,24,7);
  ellipse(ctx,'#a09771',x,y-4,15,5.5);
  ellipse(ctx,'#405e74',x,y-4,12,4.6);
  detailLine(ctx,x-19,y+5,x+16,y+5,'#abbbb8');
  polygon(ctx,'#658398',[[x-6,y-3],[x+6,y-3],[x+11,y-30],[x-11,y-30]]);
  polygon(ctx,'#98b1b7',[[x-10,y-27],[x-7,y-29],[x-3,y-4],[x-6,y-4]]);
  polygon(ctx,'#527487',[[x+7,y-28],[x+10,y-29],[x+6,y-4],[x+3,y-4]]);
  pixel(ctx,x-10,y-31,20,4,'#c3ac81');
  pixel(ctx,x-9,y-31,18,1,'#e9d6ae');
  const cy=y-61, phase=reducedMotion?.5:time*.65;
  const light=ctx.createRadialGradient(x,cy,3,x,cy,48);
  light.addColorStop(0,'#daf9ff5c');light.addColorStop(.56,'#72cbe331');light.addColorStop(1,'#5bb9d900');
  ctx.fillStyle=light;
  ctx.fillRect(x-50,cy-50,100,100);
  const orbit=(rx,ry,tilt,color,width)=>{
    ctx.beginPath();
    ctx.ellipse(x,cy,rx,ry,tilt,0,2*Math.PI);
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  };
  orbit(46,37,0,'#3c5971',4);
  orbit(45,37,0,'#e5d0a1',2);
  orbit(41,34,0,'#8b8d76',1);
  orbit(43,15,-.4,'#646c65',3);
  orbit(43,15,-.4,'#d3bd8f',1.4);
  orbit(38,13,.7+Math.sin(phase)*.26,'#e8ddb3',2);
  orbit(35,17,-.95,'#a9e3e2',1);
  for(let i=0;i<8;i++) {
    const a=i*Math.PI/4;
    const [u,v]=pointAt(x,cy,45,37,a);
    pixel(ctx,u-1,v-1,3,3,i%2?'#a29f82':'#f1dfab');
  }
  polygon(ctx,'#ddf5ec',[[x,cy-15],[x+10,cy-4],[x+7,cy+8],[x,cy+14],[x-8,cy+7],[x-10,cy-3]]);
  polygon(ctx,'#8bc6d5',[[x,cy-15],[x+10,cy-4],[x,cy+14],[x+2,cy-4]]);
  pixel(ctx,x-2,cy-6,4,9,'#fff3bf');
  for(let i=0;i<7;i++) {
    const a=phase+i*.9;
    const r=19+i*3;
    pixel(ctx,x+Math.cos(a)*r,cy+Math.sin(a)*r*.57,2,2,i%2?'#d5f3e7':'#ffe8a0');
  }
}
