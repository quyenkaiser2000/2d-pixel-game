import {detailLine, ellipse, pixel, polygon, randomFrom} from '../../engine/pixels.js';

const polar=(radius,step,angle=0)=>[Math.cos(step+angle)*radius,Math.sin(step+angle)*radius];
const points=(r,count,angle=0)=>Array.from({length:count},(_,i)=>polar(r,i*Math.PI*2/count,angle));

function engravedRing(ctx,r,count,color,angle=0,width=1.2) {
  const contour=points(r,count,angle);
  ctx.beginPath();
  ctx.moveTo(...contour[0]);
  for(const point of contour.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
  ctx.lineWidth=width;
  ctx.strokeStyle=color;
  ctx.stroke();
}

function radialSlabs(ctx,outer,inner,face,rim,tones,count,angle) {
  polygon(ctx,rim,points(outer,count,angle));
  polygon(ctx,face,points(outer-2,count,angle));
  const step=Math.PI*2/count;
  for(let i=0;i<count;i++){
    const a=i*step+angle,b=a+step;
    polygon(ctx,tones[i%tones.length],[
      polar(inner+.8,a+.008),polar(outer-3,a+.007),polar(outer-3,b-.007),polar(inner+.8,b-.008)
    ]);
    detailLine(ctx,...polar(inner+2,a+.008),...polar(outer-4,a+.008),'#c3c1a346');
  }
}

function swordMark(ctx) {
  radialSlabs(ctx,80,65,'#454e4b','#acb4a7',['#839592','#8e9e99','#93a5a1','#84938d'],24,0);
  polygon(ctx,'#788d86',points(64,24));
  engravedRing(ctx,58,24,'#a8b8a5');
  engravedRing(ctx,53,24,'#4e6761');
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    const [x,y]=polar(59,a);
    polygon(ctx,'#bec8ac',[[x-3,y],[x,y-3],[x+3,y],[x,y+3]]);
  }
  polygon(ctx,'#637d73',points(36,8,Math.PI/8));
  engravedRing(ctx,33,8,'#a0b8a5',Math.PI/8);
  for(const a of [-.63,.63]){
    ctx.save();
    ctx.rotate(a);
    polygon(ctx,'#496b68',[[0,-31],[5,-17],[5,15],[-5,15],[-5,-17]]);
    polygon(ctx,'#c6d6be',[[0,-30],[3,-16],[3,13],[-3,13],[-3,-16]]);
    detailLine(ctx,0,-20,0,14,'#91ada2');
    detailLine(ctx,-9,14,9,14,'#cbbe8c',2);
    detailLine(ctx,0,14,0,23,'#45635d',3);
    pixel(ctx,-2,22,5,2,'#d1c69b');
    ctx.restore();
  }
}

function star(ctx,x,y,r,color) {
  polygon(ctx,color,[[x,y-r],[x+r*.23,y-r*.23],[x+r,y],[x+r*.23,y+r*.23],
    [x,y+r],[x-r*.23,y+r*.23],[x-r,y],[x-r*.23,y-r*.23]]);
}

function libraryMark(ctx) {
  radialSlabs(ctx,80,64,'#53515e','#c3b497',['#837c8d','#8b8592','#92909a','#777285'],16,Math.PI/16);
  polygon(ctx,'#695e73',points(64,32));
  for(const [r,w] of [[58,1.65],[52,1],[42,.9],[21,1.1]]) engravedRing(ctx,r,40,'#c3b58b',0,w);
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12;
    detailLine(ctx,...polar(i%3===0?53:55.7,a),...polar(57.6,a),'#d4c49b');
  }
  for(const tilt of [-.59,.59]){
    ctx.beginPath();
    ctx.ellipse(0,0,46,23,tilt,0,Math.PI*2);
    ctx.lineWidth=.9;
    ctx.strokeStyle='#958ba6';
    ctx.stroke();
  }
  const stars=[[-36,-15],[-22,-37],[-8,-19],[8,-29],[27,-15],[37,12],[21,30],[2,37],[-17,23],[-32,27]];
  for(let i=1;i<stars.length;i++) detailLine(ctx,...stars[i-1],...stars[i],'#c8ad935e');
  for(let i=0;i<stars.length;i++) star(ctx,...stars[i],i%3===0?4:2.5,'#e5c8ad');
  star(ctx,0,0,14,'#e5c0a9');
  ellipse(ctx,'#f5dab2',0,0,2,2);
}

function herbMark(ctx) {
  radialSlabs(ctx,36,27,'#766c58','#cbbf95',['#9b9773','#a8a27e','#b3aa88'],12,Math.PI/12);
  polygon(ctx,'#77886b',points(27,12,Math.PI/12));
  engravedRing(ctx,23,12,'#bcb88c',Math.PI/12);
  detailLine(ctx,-8,14,6,-16,'#d7c99d',2);
  for(const [x,y,d] of [[-3,2,-1],[0,-4,1],[4,-10,-1]]){
    polygon(ctx,'#b4bf94',[[x,y],[x+7*d,y-4],[x+11*d,y-9],[x+5*d,y-8],[x+1*d,y-5]]);
    detailLine(ctx,x,y,x+7*d,y-6,'#e3d5a8');
  }
}

function sealMark(ctx) {
  radialSlabs(ctx,101,85,'#41444d','#847d7f',['#625f6b','#6e6972','#655f6d'],8,Math.PI/8);
  polygon(ctx,'#53505b',points(84,8,Math.PI/8));
  for(const [r,w] of [[85,1.4],[76,1.2],[53,1.25],[32,1.7]]) engravedRing(ctx,r,8,'#b19a7e',Math.PI/8,w);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    detailLine(ctx,...polar(53,a),...polar(75,a),'#938675');
    const [x,y]=polar(65,a);
    star(ctx,x,y,5,'#b5a28b');
    star(ctx,x,y,2.4,'#c6abb6');
  }
  const random=randomFrom(82415);
  for(let i=0;i<64;i++){
    const [x,y]=polar(23+random()*58,random()*Math.PI*2);
    pixel(ctx,x,y,1+random()*3,1,i%2?'#302e3b66':'#978f9e44');
  }
}

export function drawIslandInlay(ctx,x,y,theme) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(1,theme==='herb'?.53:.65);
  if(theme==='sword') swordMark(ctx);
  else if(theme==='library') libraryMark(ctx);
  else if(theme==='herb') herbMark(ctx);
  else sealMark(ctx);
  ctx.restore();
}

export function drawRitualTracery(ctx,x,y,runes) {
  for(const [rx,ry] of runes){
    if(ry>=y) continue;
    const side=Math.sign(rx-x);
    const path=[[rx,ry],[rx,ry+9],[x+side*70,y-39],[x+side*43,y-36]];
    for(let i=1;i<path.length;i++){
      detailLine(ctx,...path[i-1],...path[i],'#494655',3);
      detailLine(ctx,...path[i-1],...path[i],'#b29a8492');
      const [px,py]=path[i];
      polygon(ctx,'#877b7299',[[px-4,py],[px,py-2],[px+4,py],[px,py+2]]);
    }
  }
}
