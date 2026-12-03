import {detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {connectorFlags} from './bridge-art.js';
import {bridgeDistance} from './bridges.js';
import {moonBank,moonBridgeLanding,moonForecourt,moonGroves,moonLake,moonObservatory,moonPavilion,moonStairs,
  moonTerrainMargin,moonWestLanding} from './moon-layout.js';
import {insideCourt,skywalk} from './plaza-layout.js';

export const moonArtBounds={x:2205,y:427,w:740,h:625};

const stones=[[150,177,190],[163,189,199],[141,168,184],[154,181,193],[159,183,193]];
const cliffFaces=['#536c82','#48637e','#617e92','#506983','#648099','#4e687e'];

function outlinePath(ctx,points) {
  ctx.moveTo(...points[0]);
  for(const point of points.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
}

function positiveWinding(points) {
  const area=points.reduce((sum,[x,y],i)=>{
    const [nextX,nextY]=points[(i+1)%points.length];
    return sum+x*nextY-y*nextX;
  },0);
  return area>0?points:[...points].reverse();
}

function pavedBanks(crossings) {
  return [moonBank,moonWestLanding,...crossings.filter(bridge=>bridge.moonBank).map(moonBridgeLanding)];
}

function steppedSegment(a,b,fn,spacing) {
  const dx=b[0]-a[0],dy=b[1]-a[1],count=Math.max(1,Math.ceil(Math.hypot(dx,dy)/spacing));
  for(let i=0;i<count;i++) fn([a[0]+dx*i/count,a[1]+dy*i/count],
    [a[0]+dx*(i+1)/count,a[1]+dy*(i+1)/count],i);
}

function dryRim(ctx,outlines,marginAt) {
  const land=positiveWinding(outlines[0]);
  const random=randomFrom(23840);
  function contact(x,y) { return !marginAt || marginAt(x,y)<=1; }
  for(let i=0;i<land.length;i++) {
    const a=land[i],b=land[(i+1)%land.length];
    if(b[0]>=a[0]) continue;
    steppedSegment(a,b,([x,y],[u,v],n)=>{
      const d=24+random()*77,shift=2+random()*9;
      const groundX=(x+u)*.5,groundY=(y+v)*.5;
      if(!contact(groundX,groundY+26)) return;
      const face=[[x,y+4],[u,v+4],[u+shift*.42,v+d*.82],[u-shift,v+d+12],
        [x-shift,y+d+8],[x+shift*.31,y+d*.47]];
      polygon(ctx,cliffFaces[(i+n)%cliffFaces.length],face);
      ctx.save();
      ctx.clip();
      polygon(ctx,'#728da059',[[x+1,y+11],[u+2,v+11],[u+shift*.42,v+d*.82],[u+2,v+d+8],
        [x-4,y+d*.5]]);
      polygon(ctx,'#2e465f75',[[x-1,y+18],[x+shift*.31,y+d*.47],[x-shift,y+d+8],[x+1,y+d+11],
        [x+shift*.7,y+d*.49]]);
      detailLine(ctx,u+1,v+14,u+2,v+d*.67,'#314b6585');
      for(let j=0;j<6;j++) {
        const px=u+random()*(x-u),py=v+10+random()*d;
        pixel(ctx,px,py,1+random()*2,2+random()*8,j%3?'#97adba44':'#314a5f5f');
      }
      ctx.restore();
    },31);
  }

  for(const outline of outlines) {
    const boundary=positiveWinding(outline);
    for(let i=0;i<boundary.length;i++) {
      const a=boundary[i],b=boundary[(i+1)%boundary.length];
      if(b[0]>=a[0]) continue;
      const length=Math.hypot(a[0]-b[0],a[1]-b[1]),drop=4+12*(a[0]-b[0])/length;
      steppedSegment(a,b,([x,y],[u,v],n)=>{
        if(!contact((x+u)/2,(y+v)/2+drop)) return;
        polygon(ctx,n%3?'#8197a2':'#8a9da7',[[x,y],[u,v],[u,v+drop],[x,y+drop]]);
        detailLine(ctx,x,y+drop*.46,u,v+drop*.46,'#516d84');
        detailLine(ctx,x,y+drop*.46+1,u,v+drop*.46+1,'#acbdbc50');
        detailLine(ctx,x,y+drop*.5,x,y+drop,'#527084');
      },18);
    }
  }
}

function bridgeBlend(x,y) {
  return Math.max(0,1-Math.hypot((x-skywalk.east.x-38)/154,(y-skywalk.y)/102));
}

function terracePaving(ctx,outlines) {
  const {x,y,w,h}=moonArtBounds;
  const random=randomFrom(82799);
  ctx.save();
  ctx.beginPath();
  for(const outline of outlines) outlinePath(ctx,positiveWinding(outline));
  ctx.clip();
  pixel(ctx,x,y,w,h,'#647f94');
  for(let py=y+8,row=0;py<=883;py+=17,row++) {
    for(let px=x+(row%2?-23:0);px<x+w;px+=47) {
      const i=Math.floor(random()*stones.length),from=stones[i],near=connectorFlags[i%connectorFlags.length];
      const blend=bridgeBlend(px+23,py+8);
      const values=from.map((value,n)=>Math.round(value+(near[n]-value)*blend));
      pixel(ctx,px,py,46,16,`rgb(${values.join(',')})`);
      pixel(ctx,px+1,py,44,1,'#e7ede481');
      pixel(ctx,px+1,py+14,43,2,'#506b7e41');
      pixel(ctx,px+44,py+1,2,14,'#4a65754b');
      pixel(ctx,px+3+random()*33,py+4+random()*8,3+random()*3,1,'#57778766');
      if((i+row)%3===0) {
        pixel(ctx,px+11,py+6,5,1,'#d8e0d763');
        pixel(ctx,px+24,py+10,3,1,'#60778477');
      }
    }
  }
  ctx.restore();
}

function drawBankCap(ctx) {
  ctx.save();
  ctx.beginPath();
  outlinePath(ctx,moonBank);
  ctx.clip();
  ctx.beginPath();
  outlinePath(ctx,moonBank);
  ctx.lineJoin='bevel';
  ctx.strokeStyle='#6b8899';
  ctx.lineWidth=11;
  ctx.stroke();
  ctx.strokeStyle='#b9c8c7';
  ctx.lineWidth=6;
  ctx.stroke();
  for(let i=0;i<moonBank.length;i++) {
    const a=moonBank[i],b=moonBank[(i+1)%moonBank.length];
    if(b[0]>=a[0]) continue;
    steppedSegment(a,b,([x,y],[u,v],n)=>{
      if(n%3===1) detailLine(ctx,x,y-2,u,v-2,'#dbe0cf9a');
      detailLine(ctx,x,y-4,x,y,'#5c788a7d');
    },16);
  }
  ctx.restore();
}

function lakeShore(ctx) {
  ctx.save();
  ctx.beginPath();
  outlinePath(ctx,moonLake);
  ctx.clip();
  const light=ctx.createLinearGradient(0,566,0,748);
  light.addColorStop(0,'#587f97');
  light.addColorStop(.31,'#387493');
  light.addColorStop(.65,'#2d6387');
  light.addColorStop(1,'#173f65');
  ctx.fillStyle=light;
  ctx.fillRect(2390,560,343,198);

  ctx.beginPath();
  outlinePath(ctx,moonLake);
  ctx.lineJoin='bevel';
  for(const [width,color] of [[48,'#83a5a13c'],[29,'#82aeb358'],[16,'#416980b8'],[7,'#b7cdcc'],[2,'#e1e8dc']]) {
    ctx.lineWidth=width;
    ctx.strokeStyle=color;
    ctx.stroke();
  }

  const random=randomFrom(650527);
  for(let i=0;i<315;i++) {
    const x=2394+random()*333,y=562+random()*188;
    const pen=2+random()**2*20;
    pixel(ctx,x,y,pen,1,i%5?'#afd2d33c':'#1d4e7359');
    if(i%11===0) pixel(ctx,x+3,y+3,pen*.5,1,'#cce8e74b');
  }
  // Short warm reflections sit below the pavilion's lit frontage.
  for(let i=0;i<56;i++) {
    const x=2579+random()*116,y=593+random()**1.6*64;
    pixel(ctx,x,y,3+random()*11,1,i%3?'#ddc58c52':'#b8d3cf46');
  }
  for(let i=0;i<moonLake.length;i++) {
    const a=moonLake[i],b=moonLake[(i+1)%moonLake.length];
    if(b[0]<a[0]) continue;
    steppedSegment(a,b,([x,y],[u,v],n)=>{
      polygon(ctx,n%3?'#617f96a6':'#7897a699',[[x,y+4],[u,v+4],[u,v+11],[x,y+11]]);
      detailLine(ctx,x,y+4,u,v+4,'#c7d6d2');
      detailLine(ctx,x,y+10,u,v+10,'#2c5776c9');
      detailLine(ctx,x,y+5,x,y+9,'#496c84');
    },17);
  }
  ctx.restore();
}

function pavilionGround(ctx) {
  const {x,y,width}=moonPavilion;
  const apron=ctx.createLinearGradient(0,y-26,0,y+28);
  apron.addColorStop(0,'#344e6888');
  apron.addColorStop(.48,'#3451685a');
  apron.addColorStop(1,'#344e6800');
  polygon(ctx,apron,moonForecourt);
  const stairs=moonStairs[0];
  const edge=width/2-2;
  const plinth=[[x-edge,y-33],[x+edge,y-33],[x+edge,y-8],[x+edge-9,y+5],
    [x+edge-14,y+9],[x-edge+14,y+9],[x-edge+7,y+4],[x-edge,y-6]];
  const contact=ctx.createLinearGradient(0,y+5,0,y+19);
  contact.addColorStop(0,'#425f775f');
  contact.addColorStop(1,'#425f7700');
  polygon(ctx,contact,[[x-edge+5,y+5],[x+edge-5,y+5],[x+edge+2,y+18],[x-edge+4,y+18]]);
  const random=randomFrom(4259);
  ctx.save();
  ctx.beginPath();
  outlinePath(ctx,plinth);
  ctx.clip();
  pixel(ctx,x-edge,y-33,edge*2,43,'#556b84');
  for(let row=0;row<6;row++) {
    const start=x-edge-27+(row%2)*17, top=y-33+row*7;
    for(let px=start;px<x+edge;px+=33) {
      const tone=stones[Math.floor(random()*stones.length)];
      pixel(ctx,px,top,32,7,`rgb(${tone.map(value=>Math.round(value*.88)).join(',')})`);
      pixel(ctx,px+1,top,31,1,'#d9e0d286');
      pixel(ctx,px+1,top+6,30,1,'#3f5a7475');
      pixel(ctx,px+4+random()*19,top+2+random()*3,5,1,'#4f687c7c');
    }
  }
  pixel(ctx,x-edge,y-29,edge*2,7,'#49607d');
  pixel(ctx,x-edge,y-21,edge*2,1,'#afbbbe9b');
  pixel(ctx,x-edge,y+6,edge*2,1,'#a8babf');
  pixel(ctx,x-edge,y+8,edge*2,2,'#4f657d');
  ctx.restore();
  const runner=ctx.createLinearGradient(0,y,0,y+15);
  runner.addColorStop(0,'#3c52666a');
  runner.addColorStop(1,'#3c526600');
  polygon(ctx,runner,[[x-stairs.width/2-7,y],[x+stairs.width/2+7,y],
    [x+stairs.width/2+16,y+15],[x-stairs.width/2-10,y+15]]);
}

function quietOrnament(ctx,crossings) {
  const {x,y,rx,ry}=moonObservatory;
  for(const [radius,depth,color] of [[rx,ry,'#65878e'],[rx-3,ry-3,'#b9bdab'],
    [rx-5,ry-5,'#7e9aa5'],[rx-12,ry-9,'#9aafb0'],[rx-16,ry-12,'#67899a']]) {
    ellipse(ctx,color,x,y,radius,depth);
  }
  for(let i=0;i<40;i++) {
    const angle=i*Math.PI/20,u=Math.cos(angle),v=Math.sin(angle);
    detailLine(ctx,x+u*(rx-5),y+v*(ry-5),x+u*(rx-(i%5?9:13)),y+v*(ry-(i%5?8:12)),
      i%5?'#52778e88':'#e5d4a3d4');
  }

  for(const {x:cx,y:cy,size} of moonGroves) {
    if(insideCourt(cx,cy,skywalk.east,12) || crossings.some(bridge=>
      bridgeDistance(bridge,cx,cy).side<bridge.width/2+16) || moonTerrainMargin(cx,cy)<16) continue;
    const bed=(width,height,drop=0)=>[[-.68,-1],[.68,-1],[1,-.5],[1,.51],[.68,1],[-.68,1],[-1,.51],[-1,-.5]]
      .map(([u,v])=>[cx+u*width*size,cy+v*height*size+drop]);
    polygon(ctx,'#304f6260',bed(18,10,4));
    polygon(ctx,'#688496',bed(17,9.5,2));
    polygon(ctx,'#b6c4bd',bed(17,9));
    polygon(ctx,'#667770',bed(13.5,6.5));
    polygon(ctx,'#89998a',bed(11.5,5,-1));
    pixel(ctx,cx-8,cy+3,3,1,'#b0ba9e');
    pixel(ctx,cx+6,cy-3,3,1,'#536765');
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

export function drawMoonOverview(ctx,crossings) {
  for(const outline of pavedBanks(crossings)) polygon(ctx,'#a0b9be',outline);
  polygon(ctx,'#356c8e',moonLake);
  ellipse(ctx,'#d2cfab',moonObservatory.x,moonObservatory.y,moonObservatory.rx,moonObservatory.ry);
}

export function drawMoonGround(ctx,crossings,marginAt) {
  const outlines=pavedBanks(crossings);
  dryRim(ctx,outlines,marginAt);
  terracePaving(ctx,outlines);
  drawBankCap(ctx);
  // Floor tiles on all three approach landings cover the terrace rim at their join.
  terracePaving(ctx,outlines.slice(1));
  lakeShore(ctx);
  pavilionGround(ctx);
  quietOrnament(ctx,crossings);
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

export function drawAstrolabe(ctx,{x,y},time,reducedMotion,ringOpacity=1) {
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
  ctx.save();
  ctx.globalAlpha*=ringOpacity;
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
    const u=x+Math.cos(a)*45,v=cy+Math.sin(a)*37;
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
  ctx.restore();
}
