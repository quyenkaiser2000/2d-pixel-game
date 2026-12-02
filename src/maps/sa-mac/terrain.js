import {canvas,clamp,detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {canWalk,court,gate,mapHeight,mapWidth,northExtension,oasisBank,roads,scenery} from './layout.js';
import {drawNorthRange} from './north-range.js';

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
    const silt=Math.max(0,1-Math.abs(x-197)/352)*Math.max(0,1-Math.abs(y-494-northExtension)/710);
    const rockDust=clamp((555+northExtension-y)/145,0,.73);
    const dunes=.64+.36*Math.sin(y*.015+x*.007+Math.sin(x*.018));
    const relief=spread*15+(sine*1.5+ridge*9)*dunes+terrainNoise(x,y)*3+(grain-7)*.64;
    d[i]=218+relief-silt*29-rockDust*12;
    d[i+1]=174+relief*.86-silt*33-rockDust*14;
    d[i+2]=118+relief*.68-silt*24-rockDust*5;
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
  const {x:axis,top,width,bottom}=court;
  const left=axis-width/2,right=axis+width/2;
  const outline=[[left+38,top],[right-41,top],[right-8,top+22],[right,top+71],
    [right-17,bottom-20],[right-52,bottom],[left+54,bottom],[left+11,bottom-23],
    [left,top+54],[left+9,top+24]];
  const approach=[[axis-47,bottom-1],[axis+47,bottom-1],[axis+54,gate.y+12],[axis-55,gate.y+12]];
  polygon(ctx,'#b18463',approach);
  ctx.save();
  ctx.clip();
  for(let y=bottom-1;y<gate.y+13;y+=14) {
    pixel(ctx,axis-56,y,112,13,y%3===0?'#bb946d':'#c39c74');
    pixel(ctx,axis-56,y,112,1,'#ddba91');
    for(let x=axis-57+(y%3)*11;x<axis+50;x+=36) pixel(ctx,x,y,1,12,'#a48060');
  }
  ctx.restore();
  polygon(ctx,'#927052',outline.map(([x,y])=>[x+2,y+4]));
  polygon(ctx,'#a88668',outline);
  ctx.save();
  ctx.clip();
  const random=randomFrom(13259);
  for(let row=0,y=top;y<bottom;y+=15,row++) {
    for(let x=left-(row%2)*24;x<right;x+=48) {
      const tone=['#b39170','#c5a37d','#bca083','#ceab82'][Math.floor(random()*4)];
      pixel(ctx,x,y,47,14,tone);
      pixel(ctx,x+1,y,45,1,'#ebc79c99');
      for(let n=0;n<8;n++) {
        pixel(ctx,x+random()*45,y+2+random()*10,1+random()*3,1,n%2?'#7a63472e':'#f4d1a34d');
      }
      if(random()>.49) {
        const crack=x+random()*31+5;
        detailLine(ctx,crack,y+11,crack+6,y+6,'#9b775a');
        detailLine(ctx,crack+6,y+6,crack+11,y+7,'#9b775a');
      }
    }
  }
  const middle=(top+bottom)/2;
  const inset=outline.map(([x,y])=>[axis+(x-axis)*.92,middle+(y-middle)*.89]);
  for(let i=0;i<inset.length;i++) {
    const [ax,ay]=inset[i],[bx,by]=inset[(i+1)%inset.length];
    detailLine(ctx,ax,ay,bx,by,'#947855');
    detailLine(ctx,ax,ay+2,bx,by+2,'#ebc792');
  }
  for(let i=0;i<46;i++) {
    const [x,y]=outline[i%outline.length];
    ellipse(ctx,i%3?'#d7ad7950':'#e0bc8980',x+(random()-.5)*62,y+(random()-.5)*41,
      5+random()*23,2+random()*5);
  }
  ctx.restore();
  const sealY=top+117;
  ellipse(ctx,'#ae8864',axis,sealY+1,77,34);
  ellipse(ctx,'#827d60',axis,sealY,74,32);
  ellipse(ctx,'#d1ac7d',axis,sealY-1,70,29);
  ellipse(ctx,'#8b8b70',axis,sealY-1,59,23);
  ellipse(ctx,'#aab18b',axis,sealY-1,52,20);
  ellipse(ctx,'#858a6a',axis,sealY-1,49,18);
  for(let i=0;i<12;i++) {
    const angle=i*Math.PI/6;
    const x=axis+Math.cos(angle)*56,y=sealY+Math.sin(angle)*25;
    polygon(ctx,'#ead2a0',[[x-3,y],[x,y-1.5],[x+3,y],[x,y+1.5]]);
  }
  polygon(ctx,'#d9bc84',[[axis,sealY-16],[axis+7,sealY-5],[axis+33,sealY],[axis+7,sealY+5],
    [axis,sealY+15],[axis-7,sealY+5],[axis-33,sealY],[axis-7,sealY-5]]);
  for(const side of [-1,1]) {
    const x=axis+side*178,y=bottom-77;
    const ring=[[-88,-29],[-57,-48],[57,-48],[88,-29],[88,29],[57,48],[-57,48],[-88,29]];
    polygon(ctx,'#9e795c',ring.map(([u,v])=>[x+u,y+v]));
    polygon(ctx,'#d8b287',ring.map(([u,v])=>[x+u*.96,y+v*.93]));
    polygon(ctx,'#be9b74',ring.map(([u,v])=>[x+u*.87,y+v*.8]));
    for(let v=-27;v<=28;v+=14) {
      const w=Math.abs(v)>16?125:151;
      pixel(ctx,x-w/2,y+v,w,1,'#a18468');
      for(let u=-w/2+19;u<w/2;u+=28) pixel(ctx,x+u+(v%3)*3,y+v,1,10,'#a78c6d');
    }
    for(let i=0;i<8;i++) {
      const angle=i*Math.PI/4;
      const u=x+Math.cos(angle)*59,v=y+Math.sin(angle)*26;
      polygon(ctx,'#dbc29a',[[u-4,v],[u,v-2],[u+4,v],[u,v+2]]);
    }
  }
  for(let y=bottom-14;y<bottom+20;y+=7) {
    const w=96+(y-bottom)*.35;
    pixel(ctx,axis-w/2,y,w,7,'#ac8967');
    pixel(ctx,axis-w/2,y,w,4,'#caa67c');
    pixel(ctx,axis-w/2,y,w,1,'#e5c49a');
    pixel(ctx,axis-w/2,y+6,w,1,'#8b6c52');
  }
}

function drawTuft(ctx,x,y,scale,seed) {
  const random=randomFrom(seed);
  ellipse(ctx,'#7358342e',x+5*scale,y+2,9*scale,2.7*scale);
  for(let i=0;i<8;i++) {
    const dx=(random()-.48)*20*scale, h=(4+random()*12)*scale;
    detailLine(ctx,x+dx*.23,y,x+dx,y-h,i%3===0?'#d4ae66':i%3===1?'#9a733e':'#725637');
    if(i%3===0) pixel(ctx,x+dx-1,y-h,2,2,'#ead09b');
  }
}

function rubble(ctx,x,y,scale) {
  ellipse(ctx,'#86574140',x+6*scale,y+1,11*scale,2.4*scale);
  polygon(ctx,'#9a613f',[[x-7*scale,y],[x-4*scale,y-4*scale],[x+4*scale,y-6*scale],[x+9*scale,y-2*scale],[x+6*scale,y+2]]);
  polygon(ctx,'#cb9767',[[x-7*scale,y],[x-4*scale,y-4*scale],[x+4*scale,y-6*scale],[x+6*scale,y-3*scale]]);
}

function rockApron(ctx,points,random,scale) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for(const point of points.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
  for(const [width,color] of [[53,'#b5805720'],[33,'#b5785030'],[16,'#9f6a493e'],[6,'#80533955']]) {
    ctx.lineWidth=width*scale;
    ctx.strokeStyle=color;
    ctx.stroke();
  }
  const floor=Math.max(...points.map(([,y])=>y));
  for(let i=0;i<points.length;i++) {
    const [x,y]=points[i],[nextX,nextY]=points[(i+1)%points.length];
    if(y<floor-19*scale && nextY<floor-19*scale) continue;
    const count=Math.ceil(Math.hypot(x-nextX,y-nextY)/12);
    for(let n=0;n<count;n++) {
      const t=random(),px=x+(nextX-x)*t+(random()-.5)*17,py=y+(nextY-y)*t+random()*24*scale;
      if(!canWalk(px,py)) continue;
      if(random()>.72) rubble(ctx,px,py,.38+random()*.44);
      else pixel(ctx,px,py,1+random()*3,1,random()>.5?'#93634872':'#f5cd9e87');
    }
  }
}

export function createGround() {
  const base=canvas(mapWidth,mapHeight), ctx=base.getContext('2d');
  sand(ctx);
  ctx.lineCap='round';
  ctx.lineJoin='round';
  for(const road of roads) {
    path(ctx,road,88,'#efc99318');
    path(ctx,road,62,'#f3cd9827');
    path(ctx,road,34,'#ffe0a526');
  }
  const random=randomFrom(382934);
  for(const item of scenery) for(const base of item.bases) {
    rockApron(ctx,base,random,item.kind==='deadwood'?.44:Math.min(1,item.w/205));
  }
  rockApron(ctx,oasisBank,random,.65);
  ruinPaving(ctx);
  drawNorthRange(ctx);
  for(let i=0;i<2600;i++) {
    const x=12+random()*(mapWidth-24),y=16+random()*(mapHeight-32);
    if(random()<.32 || !canWalk(x,y)) continue;
    pixel(ctx,x,y,1+random()*4,1,random()<.5?'#a77f4b5e':'#ffe4ad63');
  }
  const groves=[[194,851,91,61],[425,802,95,82],[660,684,109,72],[996,610,91,64],
    [1120,916,117,65],[1440,816,100,83],[1464,529,78,98],[1045,444,119,54],
    [441,365,104,93],[567,466,92,57],[763,420,65,61],[413,199,89,47]];
  for(const [x,y,rx,ry] of groves) for(let i=0;i<27;i++) {
    const angle=random()*Math.PI*2,r=Math.sqrt(random());
    const px=x+Math.cos(angle)*rx*r,py=y+northExtension+Math.sin(angle)*ry*r;
    if(!canWalk(px,py)) continue;
    if(i%3===0) drawTuft(ctx,px,py,.35+random()*.47,Math.round(px*13+py));
    else rubble(ctx,px,py,.35+random()*.6);
  }
  return base;
}
