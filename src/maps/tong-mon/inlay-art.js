import {detailLine,ellipse,pixel,polygon} from '../../engine/pixels.js';

export const TAU=Math.PI*2;

export function path(ctx,points,closed=true) {
  ctx.beginPath();
  for(const [x,y] of points) ctx.lineTo(x,y);
  if(closed) ctx.closePath();
}

export function outline(ctx,points,color,width=1,closed=true) {
  path(ctx,points,closed);
  ctx.strokeStyle=color;
  ctx.lineWidth=width;
  ctx.stroke();
}

export function beveled(x,y,rx,ry,cut) {
  return [[x-rx+cut,y-ry],[x+rx-cut,y-ry],[x+rx,y-ry+cut],[x+rx,y+ry-cut],
    [x+rx-cut,y+ry],[x-rx+cut,y+ry],[x-rx,y+ry-cut],[x-rx,y-ry+cut]];
}

export function wash(ctx,x,y,rx,ry,color) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(rx,ry);
  const gradient=ctx.createRadialGradient(0,0,0,0,0,1);
  gradient.addColorStop(0,color);
  gradient.addColorStop(1,'transparent');
  ctx.fillStyle=gradient;
  ctx.fillRect(-1,-1,2,2);
  ctx.restore();
}

export function arc(ctx,x,y,rx,ry,start,end,color,width=1) {
  ctx.beginPath();
  ctx.ellipse(x,y,rx,ry,0,start,end);
  ctx.strokeStyle=color;
  ctx.lineWidth=width;
  ctx.stroke();
}

export function diamond(ctx,x,y,rx,ry,color) {
  polygon(ctx,color,[[x,y-ry],[x+rx,y],[x,y+ry],[x-rx,y]]);
}

export function sealInlay(ctx,x,y,rx,ry,colors,ticks=8) {
  const [stone,edge,metal,light]=colors;
  ellipse(ctx,stone,x,y,rx,ry);
  arc(ctx,x,y,rx,ry,0,TAU,edge,3);
  arc(ctx,x,y,rx-2,ry-2,0,TAU,metal,1.3);
  arc(ctx,x,y,rx*.76,ry*.76,0,TAU,metal);
  for(let i=0;i<ticks;i++) {
    const a=i*TAU/ticks,dx=Math.cos(a),dy=Math.sin(a);
    const px=x+dx*rx,py=y+dy*ry;
    detailLine(ctx,px,py,x+dx*rx*.80,y+dy*ry*.80,metal);
    diamond(ctx,x+dx*rx*.87,y+dy*ry*.87,4,3,light);
  }
}

export function poolGlints(ctx,x,y,rx,ry,random,count,color) {
  for(let i=0;i<count;i++) {
    const a=random()*TAU,r=Math.sqrt(random());
    const px=x+Math.cos(a)*r*rx,py=y+Math.sin(a)*r*ry;
    const length=3+random()*16;
    pixel(ctx,px,py,length,1,color);
    if(i%5===0) pixel(ctx,px+length*.45,py-1,2,1,'#e3f2d59a');
  }
}
