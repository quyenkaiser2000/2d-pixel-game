import {canvas,clamp,detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {canWalk,mapHeight,mapWidth,roads} from './layout.js';

export function terrainNoise(x,y) {
  return Math.sin(x*.035+y*.037)*.43+Math.sin(x*.091-y*.057)*.26+Math.sin(x*.16+y*.13)*.13;
}

function sand(ctx) {
  const image=ctx.createImageData(mapWidth,mapHeight);
  const d=image.data, waveY=new Float32Array(mapHeight), waveX=new Float32Array(mapWidth);
  for(let x=0;x<mapWidth;x++) waveX[x]=Math.sin(x*.013)*2.6+Math.sin(x*.026)*.55;
  for(let y=0;y<mapHeight;y++) waveY[y]=Math.sin(y*.021)*1.6+Math.sin(y*.052)*.77;
  for(let y=0,i=0;y<mapHeight;y++) for(let x=0;x<mapWidth;x++,i+=4) {
    const spread=Math.sin(x*.004+y*.005+waveX[x]*.41)*Math.cos(y*.0075);
    const wind=x*.065+y*.175+waveX[x]+waveY[y]+Math.sin(x*.009-y*.01)*2.1;
    const sine=Math.sin(wind), ridge=Math.max(0,sine)**4;
    const grain=((Math.imul(x,773)^Math.imul(y,563)^Math.imul(x*y,73))>>>5)&15;
    const silt=Math.max(0,1-Math.abs(x-197)/352)*Math.max(0,1-Math.abs(y-494)/710);
    const rockDust=clamp((555-y)/145,0,.73);
    const relief=spread*13+sine*1.9+ridge*6+terrainNoise(x,y)*3+(grain-7)*.62;
    d[i]=219+relief-silt*33-rockDust*12;
    d[i+1]=175+relief*.87-silt*39-rockDust*14;
    d[i+2]=118+relief*.67-silt*28-rockDust*5;
    d[i+3]=255;
  }
  ctx.putImageData(image,0,0);
}

function path(ctx,points,width,color) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for(let i=1;i<points.length-1;i++) {
    const [x,y]=points[i],[a,b]=points[i+1];
    ctx.quadraticCurveTo(x,y,(x+a)/2,(y+b)/2);
  }
  ctx.lineTo(...points.at(-1));
  ctx.lineWidth=width;
  ctx.strokeStyle=color;
  ctx.stroke();
}

function ruinPaving(ctx) {
  const left=631,top=155,w=403,h=190;
  const outline=[[left+58,top],[left+w-42,top],[left+w,top+39],[left+w-12,top+h-23],
    [left+w-73,top+h],[left+51,top+h],[left,top+h-36],[left+11,top+36]];
  polygon(ctx,'#755c4f',outline.map(([x,y])=>[x+3,y+7]));
  polygon(ctx,'#aa8765',outline);
  ctx.save();
  ctx.clip();
  const random=randomFrom(13259);
  for(let row=0,y=top;y<top+h;y+=17,row++) {
    for(let x=left-(row%2)*29;x<left+w;x+=58) {
      const tone=['#b7926e','#c6a17a','#b49676','#d1aa7f'][Math.floor(random()*4)];
      pixel(ctx,x,y,57,16,tone);
      pixel(ctx,x+1,y,55,1,'#e7c093a0');
      if(random()>.62) detailLine(ctx,x+28,y+11,x+42,y+13,'#98795b');
    }
  }
  ctx.restore();
  for(const [x,y] of outline) ellipse(ctx,'#bc986d70',x,y,25,8);
  ellipse(ctx,'#ab8968',798,238,80,40);
  ellipse(ctx,'#7b7d65',798,237,71,35);
  ellipse(ctx,'#ceb082',798,237,66,31);
  ellipse(ctx,'#759083',798,237,48,24);
  polygon(ctx,'#d9bc84',[[798,218],[805,231],[832,237],[805,241],[798,256],[790,242],[765,237],[790,231]]);
  for(let y=317;y<358;y+=10) {
    const width=115+(y-317)*.4;
    pixel(ctx,849-width/2,y,width,10,'#9e795c');
    pixel(ctx,849-width/2,y,width,5,'#c2a079');
    pixel(ctx,849-width/2,y,width,1,'#e2bb8b');
    pixel(ctx,849-width/2,y+8,width,1,'#775948');
  }
}

export function drawTuft(ctx,x,y,scale,seed) {
  const random=randomFrom(seed);
  ellipse(ctx,'#7358342e',x+5*scale,y+2,9*scale,2.7*scale);
  for(let i=0;i<8;i++) {
    const dx=(random()-.48)*20*scale, h=(4+random()*12)*scale;
    detailLine(ctx,x+dx*.23,y,x+dx,y-h,i%3===0?'#d4ae66':i%3===1?'#9a733e':'#725637');
    if(i%3===0) pixel(ctx,x+dx-1,y-h,2,2,'#ead09b');
  }
}

function rubble(ctx,x,y,scale) {
  polygon(ctx,'#a27d515e',[[x-4*scale,y],[x+12*scale,y],[x+20*scale,y+4],[x+3*scale,y+5]]);
  polygon(ctx,'#967050',[[x-7*scale,y],[x-4*scale,y-4*scale],[x+4*scale,y-6*scale],[x+9*scale,y-2*scale],[x+6*scale,y+2]]);
  polygon(ctx,'#e4bc8c',[[x-7*scale,y],[x-4*scale,y-4*scale],[x+4*scale,y-6*scale],[x+6*scale,y-3*scale]]);
}

export function createGround() {
  const base=canvas(mapWidth,mapHeight), ctx=base.getContext('2d');
  sand(ctx);
  ctx.lineCap='round';
  ctx.lineJoin='round';
  for(const road of roads) {
    path(ctx,road,74,'#f4cb8d21');
    path(ctx,road,49,'#f3cb9130');
    path(ctx,road,18,'#ffe0a51e');
  }
  ruinPaving(ctx);
  const random=randomFrom(382934);
  for(let i=0;i<2600;i++) {
    const x=12+random()*(mapWidth-24),y=16+random()*(mapHeight-32);
    if(random()<.32 || !canWalk(x,y)) continue;
    pixel(ctx,x,y,1+random()*4,1,random()<.5?'#a77f4b5e':'#ffe4ad63');
  }
  const groves=[[194,851,91,61],[425,802,95,82],[660,684,109,72],[996,610,91,64],
    [1120,916,117,65],[1440,816,100,83],[1464,529,78,98],[1045,444,119,54],
    [441,365,104,93],[567,466,92,57],[763,420,65,61],[1040,172,109,53],[413,199,89,47]];
  for(const [x,y,rx,ry] of groves) for(let i=0;i<27;i++) {
    const angle=random()*Math.PI*2,r=Math.sqrt(random());
    const px=x+Math.cos(angle)*rx*r,py=y+Math.sin(angle)*ry*r;
    if(!canWalk(px,py)) continue;
    if(i%3===0) drawTuft(ctx,px,py,.35+random()*.47,Math.round(px*13+py));
    else rubble(ctx,px,py,.35+random()*.6);
  }
  return base;
}
