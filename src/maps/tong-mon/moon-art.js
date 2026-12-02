import {cutBasin} from './plaza-art.js';
import {detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {astrolabe,moonBasin,moonBridgeLanding,moonForecourt,moonPavilion,moonStairs,moonTerrace,moonWalkways,
  moonWestLanding} from './moon-layout.js';
import {skywalk} from './plaza-layout.js';

export const moonArtBounds={x:2206,y:420,w:700,h:675};

const moonSlabs=[[167,204,208],[176,209,211],[158,196,206],[165,202,208]];
const bridgeSlabs=[[168,182,181],[177,189,186],[158,174,177],[169,184,182]];

function westBankStone(x,y) {
  const {east}=skywalk;
  return Math.max(0,1-Math.hypot((x-east.x-6)/165,(y-skywalk.y)/102));
}

function stoneTiles(ctx,x,y,rx,ry,seed) {
  const random=randomFrom(seed);
  pixel(ctx,x-rx,y-ry,rx*2,ry*2,'#93bfc5');
  for(let j=-ry,row=0;j<ry;j+=13,row++) for(let i=-rx+(row%2?0:-22);i<rx;i+=44) {
    const index=Math.floor(random()*moonSlabs.length);
    const neutral=westBankStone(x+i+22,y+j+6);
    const color=moonSlabs[index].map((channel,n)=>Math.round(channel+(bridgeSlabs[index][n]-channel)*neutral));
    pixel(ctx,x+i,y+j,43,12,`rgb(${color.join(',')})`);
    pixel(ctx,x+i,y+j,43,1,'#e0eeea99');
    pixel(ctx,x+i+2,y+j+11,39,1,'#57798337');
    pixel(ctx,x+i+3+random()*33,y+j+5+random()*5,3,1,'#739da365');
    if((Math.floor((x+i)/44)*3+row*5+index)%4===0){
      pixel(ctx,x+i+12,y+j+4,6,1,'#d5ded979');
      pixel(ctx,x+i+23,y+j+8,3,1,'#6d858771');
    }
  }
}

function curvedStone(ctx,x,y,rx,ry,seed) {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
  ctx.clip();
  stoneTiles(ctx,x,y,rx,ry,seed);
  ctx.restore();
}

function drawMoonTerrace(ctx,crossings) {
  const {x,y,rx,ry}=moonTerrace;
  const landings=crossings.filter(bridge=>bridge.moonBank).map(moonBridgeLanding);
  const extensions=[moonWestLanding,moonForecourt,...landings];
  ellipse(ctx,'#38566d',x,y+8,rx+4,ry+2);
  ellipse(ctx,'#6c94a6',x,y+3,rx+3,ry+1);
  for(const edge of [moonWestLanding,...landings]) {
    polygon(ctx,'#466d84',edge.map(([px,py])=>[px,py+5]));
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
    ctx.moveTo(...outline[0]);
    for(const point of outline.slice(1)) ctx.lineTo(...point);
    ctx.closePath();
  }
  ctx.clip();
  stoneTiles(ctx,x,y,312,196,18792);
  ctx.restore();
}

function drawMoonFooting(ctx) {
  const {x,y,width}=moonPavilion;
  const foot=y-30;
  const contact=ctx.createLinearGradient(0,foot-5,0,foot+10);
  contact.addColorStop(0,'#354e628c');
  contact.addColorStop(1,'#354e6200');
  for(const side of [-1,1]){
    const edge=x+side*(width/2-7),inner=x+side*53;
    polygon(ctx,contact,[[edge,foot-5],[inner,foot-5],[inner,foot+10],[edge-side*4,foot+9]]);
  }
  const step=ctx.createLinearGradient(0,y,0,y+11);
  step.addColorStop(0,'#3e596d7c');
  step.addColorStop(1,'#3e596d00');
  polygon(ctx,step,[[x-43,y],[x+43,y],[x+47,y+11],[x-48,y+11]]);
}

function drawMoonCliff(ctx) {
  const random=randomFrom(7168);
  const {x,y,rx,ry}=moonTerrace;
  const shades=['#496984','#597a94','#3f617b','#50758c','#64839a','#385b76'];
  const rim=[],faces=[];
  const sections=24;
  for(let i=0;i<=sections;i++){
    const a=i*Math.PI/sections,depth=Math.sin(a)**.6;
    const u=x+Math.cos(a)*rx,v=y+Math.sin(a)*ry;
    rim.push([u,v-2]);
    faces.push([u+(random()-.5)*27*depth,v+depth*(42+random()*66)]);
  }
  polygon(ctx,'#365774',[...rim,...[...faces].reverse()]);
  for(let i=1;i<rim.length;i++){
    const [ax,ay]=rim[i-1],[bx,by]=rim[i],[ex,ey]=faces[i-1],[fx,fy]=faces[i];
    const middle=[(bx+fx)*.5,(by+fy)*.5];
    polygon(ctx,shades[i%shades.length],[[ax,ay],[bx,by],middle,[fx,fy],[ex,ey]]);
    detailLine(ctx,bx,by,...middle,'#304f66a0',2);
    const x=(ax+bx)*.5,y=(ay+by)*.5+9;
    detailLine(ctx,x,y,x-3,y+6+random()*16,'#a4bbc332');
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

function jewelFrame(ctx,x,y,rx,ry) {
  ctx.beginPath();
  ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
  ctx.strokeStyle='#e5debe';
  ctx.lineWidth=2;
  ctx.stroke();
  for(let i=0;i<12;i++) {
    const a=i*Math.PI/6,px=x+Math.cos(a)*rx,py=y+Math.sin(a)*ry;
    polygon(ctx,'#a49e83',[[px-9,py],[px,py-5],[px+9,py],[px,py+4]]);
    polygon(ctx,'#e5e5c7',[[px-6,py],[px,py-3],[px+5,py],[px,py+2]]);
  }
}

export function drawMoonGround(ctx,crossings) {
  const {x,y,rx,ry,deckX,deckY}=moonBasin;
  drawMoonCliff(ctx);
  drawMoonTerrace(ctx,crossings);
  drawMoonFooting(ctx);
  cutBasin(ctx,{x,y,rx:rx+4,ry:ry+4,deckX,deckY,bridges:moonWalkways},
    {gap:[80,104,122],top:[214,230,232],cheek:[150,176,186],shade:[30,56,84],water:([r,g,b])=>[r-4,g+2,b+30]});
  ellipse(ctx,'#3159745e',x+3,y+8,deckX+3,deckY+4);
  ellipse(ctx,'#86abb8',x,y+3,deckX,deckY+2);
  curvedStone(ctx,x,y,deckX,deckY,4813);
  jewelFrame(ctx,x,y,deckX-10,deckY-8);
  jewelFrame(ctx,x,y,56,33);
  ellipse(ctx,'#72acbc4f',x+2,y-3,43,24);
  for(const a of [0,1,2,3,4,5,6,7]) {
    const phi=a*Math.PI/4,dx=Math.cos(phi),dy=Math.sin(phi);
    detailLine(ctx,x+dx*68,y+dy*40,x+dx*112,y+dy*61,'#e3e6cf85',2);
  }
}

export function drawMoonLight(ctx,{x,y},time) {
  ellipse(ctx,'#28475553',x+4,y+2,15,4);
  pixel(ctx,x-7,y-4,14,5,'#7298a9');
  pixel(ctx,x-4,y-24,8,20,'#6c8799');
  pixel(ctx,x-4,y-24,2,18,'#adc1bf');
  ellipse(ctx,'#eed89932',x,y-27,14+Math.sin(time*2+x)*1.5,8);
  pixel(ctx,x-5,y-36,10,10,'#d6c492');
  pixel(ctx,x-3,y-34,6,6,'#fff2b8');
  polygon(ctx,'#46657b',[[x-10,y-36],[x,y-45],[x+10,y-36]]);
  detailLine(ctx,x-8,y-36,x+8,y-36,'#b2b6a0',2);
}

export function drawAstrolabe(ctx,{x,y},time,reducedMotion) {
  ellipse(ctx,'#4d788f83',x+3,y+5,35,12);
  ellipse(ctx,'#557e93',x,y+1,30,11);
  ellipse(ctx,'#c2d7ce',x,y-1,30,10);
  ellipse(ctx,'#789faa',x,y-2,24,7);
  polygon(ctx,'#688ea0',[[x-6,y-3],[x+6,y-3],[x+11,y-30],[x-11,y-30]]);
  pixel(ctx,x-9,y-31,18,4,'#e5d2a4');
  const cy=y-61, phase=reducedMotion?.5:time*.65;
  const light=ctx.createRadialGradient(x,cy,3,x,cy,48);
  light.addColorStop(0,'#daf9ff72');light.addColorStop(.56,'#72cbe348');light.addColorStop(1,'#5bb9d900');
  ctx.fillStyle=light;
  ctx.fillRect(x-50,cy-50,100,100);
  const orbit=(rx,ry,tilt,color,width)=>{
    ctx.beginPath();
    ctx.ellipse(x,cy,rx,ry,tilt,0,2*Math.PI);
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  };
  orbit(46,37,0,'#759ba4',3);
  orbit(45,37,0,'#e9d8ad',1);
  orbit(43,15,-.4,'#d1c59a',2);
  orbit(38,13,.7+Math.sin(phase)*.26,'#e7dfb9',2);
  orbit(35,17,-.95,'#a9e3e2',1);
  polygon(ctx,'#ddf5ec',[[x,cy-15],[x+10,cy-4],[x+7,cy+8],[x,cy+14],[x-8,cy+7],[x-10,cy-3]]);
  polygon(ctx,'#8bc6d5',[[x,cy-15],[x+10,cy-4],[x,cy+14],[x+2,cy-4]]);
  pixel(ctx,x-2,cy-6,4,9,'#fff3bf');
  for(let i=0;i<7;i++) {
    const a=phase+i*.9;
    const r=19+i*3;
    pixel(ctx,x+Math.cos(a)*r,cy+Math.sin(a)*r*.57,2,2,i%2?'#d5f3e7':'#ffe8a0');
  }
}
