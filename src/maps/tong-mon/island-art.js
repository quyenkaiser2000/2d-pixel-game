import {detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {islandCompounds,islandCourts,islandPools,islandWaterAt,onIslandCourt} from './island-layout.js';

const themes={
  sword:{mortar:'#6b9396',tiles:['#a6c8c1','#b5d1c9','#97bcb6','#9cc2c0'],rim:'#e2d7a6',
    edge:'#325b65',inlay:'#236f7c',light:'#99eff0',flower:['#b4e1ea','#e7f6df','#65baa5']},
  herb:{mortar:'#8a825f',tiles:['#cbb68e','#d8bf93','#bbae85','#ddc9a1'],rim:'#ecdca5',
    edge:'#5b6849',inlay:'#38786c',light:'#fcdd7f',flower:['#f1ae67','#ffd68a','#db818a']},
  library:{mortar:'#83799f',tiles:['#b8aecb','#c9bdd5','#a89abc','#bbacd0'],rim:'#eed8a0',
    edge:'#5b5179',inlay:'#534780',light:'#dcafff',flower:['#eab1d9','#f6d2e8','#a79be2']},
  seal:{mortar:'#64576d',tiles:['#88738e','#9e8399','#786982','#a088a0'],rim:'#e7b478',
    edge:'#423853',inlay:'#41325f',light:'#f2a6e7',flower:['#9d84ce','#e4a3c6','#e6aa75']}
};

function ring(x,y,rx,ry,count=12,angle=Math.PI/12) {
  return Array.from({length:count},(_,i)=>{
    const a=angle+i*2*Math.PI/count;
    return [x+Math.cos(a)*rx,y+Math.sin(a)*ry];
  });
}

function mosaic(ctx,x,y,rx,ry,theme,emblem=true) {
  const rounded=theme==='sword' || theme==='library';
  const outer=ring(x,y,rx,ry,rounded?32:theme==='seal'?8:12);
  const colors=themes[theme], random=randomFrom(x*31+y*71);
  polygon(ctx,colors.edge,outer.map(([a,b])=>[a+4,b+7]));
  polygon(ctx,colors.rim,outer);
  const border=ring(x,y,rx-4,ry-4,outer.length);
  polygon(ctx,colors.edge,border);
  const face=ring(x,y,rx-10,ry-8,outer.length);
  polygon(ctx,colors.mortar,face);
  ctx.save();
  ctx.clip();
  for(let row=0;row*15<ry*2;row++) {
    const py=y-ry+15*row;
    for(let px=x-rx-24*(row%2);px<x+rx;px+=48) {
      pixel(ctx,px,py,46,14,colors.tiles[Math.floor(random()*4)]);
      pixel(ctx,px+1,py,44,1,'#fff8d969');
      pixel(ctx,px+8+random()*30,py+5+random()*6,6,1,'#34314338');
    }
  }
  ctx.restore();
  if(!emblem) return;
  const radius=theme==='herb'?31:theme==='seal'?96:75;
  const flat=radius*(theme==='herb'?.52:.64);
  polygon(ctx,colors.rim,ring(x,y,radius+5,flat+4));
  polygon(ctx,colors.edge,ring(x,y,radius+2,flat+2));
  polygon(ctx,colors.inlay,ring(x,y,radius,flat));
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(1,flat/radius);
  for(let i=0;i<12;i++) {
    ctx.save();
    ctx.rotate(i*Math.PI/6);
    polygon(ctx,i%3===0?colors.rim:colors.tiles[0],[[0,-radius+5],[5,-radius+13],[0,-radius+21],[-5,-radius+13]]);
    detailLine(ctx,0,-radius+23,0,-radius+29,colors.light);
    ctx.restore();
  }
  polygon(ctx,colors.rim,ring(0,0,radius*.46,radius*.46,8));
  polygon(ctx,colors.edge,ring(0,0,radius*.41,radius*.41,8));
  medallion(ctx,theme,radius,colors);
  ctx.restore();
}

function medallion(ctx,theme,radius,{rim,light,inlay}) {
  ctx.save();
  ctx.scale(radius/40,radius/40);
  if(theme==='sword') {
    for(const turn of [-.59,.59]) {
      ctx.save();ctx.rotate(turn);
      polygon(ctx,light,[[0,-19],[3,-11],[2,10],[-2,10],[-3,-11]]);
      detailLine(ctx,-6,8,6,8,rim,2);
      detailLine(ctx,0,8,0,16,rim,2);
      ctx.restore();
    }
  } else if(theme==='herb') {
    for(const turn of [-.68,.68]) {
      ctx.save();ctx.rotate(turn);
      polygon(ctx,light,[[0,12],[-4,7],[-4,-3],[0,-14],[5,-3],[5,7]]);
      detailLine(ctx,0,-7,0,12,inlay);
      ctx.restore();
    }
  } else if(theme==='library') {
    polygon(ctx,light,[[0,-16],[3,-4],[15,0],[3,4],[0,16],[-3,4],[-15,0],[-3,-4]]);
    ellipse(ctx,rim,0,0,2,2);
    for(const [x,y] of [[-8,-8],[8,-8],[8,8],[-8,8]]) pixel(ctx,x,y,1,1,rim);
  } else {
    polygon(ctx,rim,ring(0,0,14,14,6));
    polygon(ctx,inlay,ring(0,0,12,12,6));
    detailLine(ctx,0,-10,0,10,light,2);
    detailLine(ctx,-7,-4,7,-4,light,2);
    detailLine(ctx,-5,4,5,4,light,2);
  }
  ctx.restore();
}

function pool(ctx,{x,y,rx,ry,theme}) {
  const {rim,edge,inlay,light,flower}=themes[theme], random=randomFrom(x*17+y*23);
  ellipse(ctx,edge,x+3,y+5,rx+11,ry+9);
  ellipse(ctx,rim,x,y,rx+9,ry+7);
  ellipse(ctx,'#465d68',x,y,rx+3,ry+3);
  ellipse(ctx,inlay,x,y,rx,ry);
  ellipse(ctx,theme==='seal'?'#775999':theme==='library'?'#6b71ad':'#3bada6',x,y+3,rx-5,ry-5);
  for(let i=0;i<Math.round(rx*1.3);i++) {
    const a=random()*Math.PI*2,r=Math.sqrt(random())*.9;
    const px=x+Math.cos(a)*rx*r,py=y+Math.sin(a)*ry*r;
    pixel(ctx,px,py,3+random()*11,1,i%3?light+'77':'#ecf1d9a0');
    if(theme!=='seal' && i%8===0) {
      ellipse(ctx,theme==='library'?'#a78eac':'#558167',px,py,6,3);
      pixel(ctx,px-1,py-3,3,3,flower[i%3]);
      pixel(ctx,px-2,py-1,5,1,'#f9e4bb');
    }
  }
}

function flowerBeds(ctx,theme,patches) {
  const colors=themes[theme],random=randomFrom(patches[0][0]*73);
  for(const [x,y,rx,ry] of patches) {
    ellipse(ctx,colors.edge+'48',x,y+1,rx,ry);
    for(let i=0;i<rx*1.7;i++) {
      const a=random()*Math.PI*2,r=Math.sqrt(random());
      const px=x+Math.cos(a)*rx*r,py=y+Math.sin(a)*ry*r;
      if(islandWaterAt(px,py,12) || onIslandCourt(px,py,6)) continue;
      pixel(ctx,px,py,1,2,colors.edge);
      pixel(ctx,px-1,py-2,3,2,colors.flower[i%3]);
      if(i%4===0) pixel(ctx,px+1,py-3,1,1,colors.rim);
    }
  }
}

export function drawIslandCourt(ctx,theme,patches) {
  flowerBeds(ctx,theme,patches);
  for(const water of islandPools.filter(water=>water.theme===theme)) pool(ctx,water);
  const {x,y,rx,ry}=islandCourts[theme];
  mosaic(ctx,x,y,rx,ry,theme);
}

function paintedWalk(ctx,{x,y,w,h},colors) {
  pixel(ctx,x+2,y+5,w,h,colors.edge);
  pixel(ctx,x,y,w,h,colors.rim);
  pixel(ctx,x+3,y+3,w-6,h-6,colors.tiles[0]);
  if(w>=h) {
    for(let px=x+9;px<x+w-4;px+=14) pixel(ctx,px,y+4,1,h-8,colors.mortar);
  } else {
    for(let py=y+9;py<y+h-4;py+=12) pixel(ctx,x+4,py,w-8,1,colors.mortar);
  }
}

export function drawIslandCompound(ctx,theme,patches) {
  const {hall,court,deckX,deckY,walks}=islandCompounds[theme];
  const {x,y,rx,ry}=court, colors=themes[theme];
  flowerBeds(ctx,theme,patches);
  for(const water of islandPools.filter(water=>water.theme===theme)) pool(ctx,water);
  mosaic(ctx,x,y,rx+24,ry+16,theme,false);
  ellipse(ctx,colors.edge,x,y,rx+6,ry+5);
  ellipse(ctx,colors.rim,x,y-1,rx+3,ry+3);
  ellipse(ctx,colors.inlay,x,y,rx,ry);
  ellipse(ctx,theme==='sword'?'#286a78':'#544e85',x,y+3,rx-4,ry-5);
  const random=randomFrom(x*19);
  for(let i=0;i<240;i++) {
    const angle=random()*Math.PI*2,r=Math.sqrt(random())*.96;
    const px=x+Math.cos(angle)*rx*r,py=y+Math.sin(angle)*ry*r;
    pixel(ctx,px,py,3+random()*8,1,i%3?colors.light+'54':'#eae1c1a0');
    if(i%16===0 && theme==='sword') pixel(ctx,px,py-2,3,2,'#d8efe5');
  }
  for(const walk of walks) paintedWalk(ctx,walk,colors);
  mosaic(ctx,x,y,deckX,deckY,theme);
  const left=hall.x-hall.width/2+5, right=hall.x+hall.width/2-5, base=hall.y;
  polygon(ctx,colors.edge,[[left,base-12],[right,base-12],[right-4,base+14],[left+4,base+14]]);
  polygon(ctx,colors.tiles[1],[[left,base-17],[right,base-17],[right-3,base+8],[left+3,base+8]]);
  for(let px=left+12;px<right-10;px+=21) {
    pixel(ctx,px,base+2,1,6,colors.mortar);
    pixel(ctx,px+1,base+2,1,6,'#f4ecce7c');
  }
  detailLine(ctx,left+3,base+1,right-3,base+1,colors.mortar);
  detailLine(ctx,left+4,base+9,right-4,base+9,colors.rim,2);
  for(let px=left+13;px<right-12;px+=23) pixel(ctx,px,base+11,1,3,colors.mortar);
}

export function drawIslandMarker(ctx,{x,y,theme}) {
  const {rim,edge,tiles,light,inlay}=themes[theme];
  const tower=theme==='sword'?48:theme==='seal'?43:29;
  const platform=ring(x,y,13,7,8);
  polygon(ctx,edge,platform.map(([px,py])=>[px+3,py+3]));
  polygon(ctx,rim,platform);
  polygon(ctx,tiles[2],ring(x,y-2,10,5,8));
  polygon(ctx,edge,[[x-6,y-1],[x-8,y-tower+8],[x,y-tower],[x+8,y-tower+8],[x+6,y-1]]);
  polygon(ctx,tiles[1],[[x-5,y-3],[x-6,y-tower+8],[x,y-tower+2],[x+1,y-3]]);
  polygon(ctx,inlay,[[x+1,y-3],[x,y-tower+3],[x+6,y-tower+8],[x+5,y-3]]);
  polygon(ctx,light,[[x,y-tower+8],[x+4,y-tower+16],[x,y-tower+23],[x-3,y-tower+16]]);
  detailLine(ctx,x-6,y-6,x+5,y-6,rim);
}

export function drawPoolMonument(ctx,{x,y,theme}) {
  const {rim,edge,tiles,inlay,light}=themes[theme];
  ellipse(ctx,edge,x,y+3,31,11);
  ellipse(ctx,rim,x,y,29,10);
  ellipse(ctx,tiles[1],x,y-2,24,7);
  if(theme==='herb') {
    polygon(ctx,edge,[[x-11,y-2],[x-14,y-19],[x+14,y-19],[x+10,y-2]]);
    ellipse(ctx,rim,x,y-19,19,6);
    ellipse(ctx,inlay,x,y-19,15,3);
    ellipse(ctx,light,x,y-23,2,7);
    detailLine(ctx,x-9,y-19,x-15,y-7,'#b9f2df',2);
    detailLine(ctx,x+9,y-19,x+15,y-7,'#b9f2df',2);
    return;
  }
  const top=y-31;
  if(theme==='library') {
    for(const tilt of [-.64,.64,0]) {
      ctx.beginPath();
      ctx.ellipse(x,top,24,11,tilt,0,Math.PI*2);
      ctx.strokeStyle=tilt?rim:light;
      ctx.lineWidth=1.5;
      ctx.stroke();
    }
    polygon(ctx,light,[[x,top-8],[x+5,top],[x,top+8],[x-5,top]]);
  } else {
    polygon(ctx,edge,[[x-17,top+10],[x-20,top-6],[x-4,top-24],[x+12,top-16],
      [x+19,top+2],[x+6,top+14]]);
    polygon(ctx,tiles[0],[[x-17,top+9],[x-20,top-6],[x-4,top-24],[x+6,top-8],[x+1,top+12]]);
    detailLine(ctx,x-6,top-15,x+3,top-8,light,2);
    detailLine(ctx,x+3,top-8,x-3,top+4,light,2);
  }
}
