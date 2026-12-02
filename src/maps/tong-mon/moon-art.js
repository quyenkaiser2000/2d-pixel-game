import {detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {astrolabe,moonBasin,moonPavilion,moonWalkways} from './moon-layout.js';
import {skywalk} from './plaza-layout.js';

export const moonArtBounds={x:2206,y:420,w:700,h:675};

function stoneTiles(ctx,x,y,rx,ry,seed) {
  const random=randomFrom(seed);
  pixel(ctx,x-rx,y-ry,rx*2,ry*2,'#93bfc5');
  for(let j=-ry,row=0;j<ry;j+=13,row++) for(let i=-rx+(row%2?0:-22);i<rx;i+=44) {
    const colors=['#a7ccd0','#b0d1d3','#9ec4ce','#a5cad0'];
    pixel(ctx,x+i,y+j,43,12,colors[Math.floor(random()*colors.length)]);
    pixel(ctx,x+i,y+j,43,1,'#e0eeea99');
    pixel(ctx,x+i+3+random()*33,y+j+5+random()*5,3,1,'#739da365');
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

function moonTerrace(ctx,x,y) {
  const {x:bankX,y:bankY,h:bankHeight}=skywalk.east;
  const bottom=bankY+bankHeight, top=bankY+5;
  const bank=[[bankX,top+5],[bankX+24,top],[bankX+63,top+8],
    [bankX+63,bottom-8],[bankX+22,bottom-1],[bankX,bottom-7]];
  const {x:hallX,y:hallY,width}=moonPavilion,left=hallX-width/2,right=hallX+width/2;
  const forecourt=[[left+4,hallY-18],[right-4,hallY-18],[right-12,hallY+9],
    [right-37,hallY+14],[left+37,hallY+14],[left+12,hallY+9]];
  polygon(ctx,'#466d84',bank.map(([px,py])=>[px,py+7]));
  polygon(ctx,'#466d84',forecourt.map(([px,py])=>[px,py+5]));
  ellipse(ctx,'#304f6d',x+3,y+9,296,177);
  ellipse(ctx,'#6b92a9',x,y+3,295,173);

  // The landing shares the same tile courses as the ring.
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x,y,290,170,0,0,Math.PI*2);
  for(const edge of [bank,forecourt]) {
    ctx.moveTo(...edge[0]);
    for(const point of edge.slice(1)) ctx.lineTo(...point);
    ctx.closePath();
  }
  ctx.clip();
  stoneTiles(ctx,x,y,312,170,18792);
  ctx.restore();
}

function facets(ctx,x,y,size,seed) {
  const random=randomFrom(seed);
  const ridge=[[-1,-.18],[-.91,.13],[-.67,.35],[-.47,.53],[-.21,1.2],[.04,.99],
    [.3,.78],[.58,.49],[.8,.32],[1,-.18]];
  const shades=['#526f94','#7399b6','#456789','#537e9b','#638caf','#315575'];
  const place=points=>points.map(([dx,dy])=>[x+dx*size,y+dy*size]);
  polygon(ctx,'#355773',place(ridge));
  for(let i=0;i<ridge.length-2;i++) {
    const a=ridge[i],b=ridge[i+1];
    const peak=[(a[0]+b[0])*.42,-.15+random()*.23];
    polygon(ctx,shades[i%shades.length],place([a,b,peak]));
  }
  for(let i=0;i<12;i++) {
    const px=(random()-.5)*1.33, py=.14+random()*.29;
    detailLine(ctx,x+px*size,y+py*size,x+px*size-7,y+py*size+14,'#aec3d24c');
  }
}

function stoneWalk(ctx,{x,y,w,h}) {
  pixel(ctx,x+3,y+5,w,h,'#26485d80');
  pixel(ctx,x,y,w,h,'#688da0');
  pixel(ctx,x+3,y+2,w-6,h-4,'#c7dfdb');
  if(w>h) {
    for(let i=6;i<w-5;i+=13) pixel(ctx,x+i,y+5,1,h-10,'#93b6bf');
    pixel(ctx,x+3,y+6,w-6,2,'#acaa89');
    pixel(ctx,x+3,y+h-8,w-6,2,'#acaa89');
  } else {
    for(let i=6;i<h-5;i+=13) pixel(ctx,x+5,y+i,w-10,1,'#93b6bf');
    pixel(ctx,x+6,y+3,2,h-6,'#acaa89');
    pixel(ctx,x+w-8,y+3,2,h-6,'#acaa89');
  }
}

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

export function drawMoonGround(ctx) {
  const {x,y,rx,ry,deckX,deckY}=moonBasin;
  facets(ctx,2413,800,118,7168);
  facets(ctx,2566,837,118,7181);
  facets(ctx,2707,805,114,7187);

  moonTerrace(ctx,x,y);
  ellipse(ctx,'#688fa3',x,y,rx+16,ry+14);
  ellipse(ctx,'#c5dada',x,y-2,rx+9,ry+9);
  ellipse(ctx,'#345b77',x,y,rx+3,ry+3);
  ellipse(ctx,'#284966',x,y+2,rx,ry);
  ellipse(ctx,'#396987',x,y+9,rx-10,ry-13);
  const random=randomFrom(71415);
  for(let i=0;i<145;i++) {
    const a=random()*Math.PI*2,r=.6+random()*.35;
    const px=x+Math.cos(a)*(rx-8)*r,py=y+Math.sin(a)*(ry-8)*r;
    pixel(ctx,px,py,3+random()*9,1,i%3?'#72a8b694':'#c8dfcf7d');
  }
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x,y,rx+16,ry+14,0,0,Math.PI*2);
  ctx.clip();
  for(const walkway of moonWalkways) stoneWalk(ctx,walkway);
  ctx.restore();
  ellipse(ctx,'#315974',x+3,y+8,deckX+3,deckY+5);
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
