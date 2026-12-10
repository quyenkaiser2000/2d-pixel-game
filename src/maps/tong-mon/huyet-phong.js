import {ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {arc,outline,TAU,wash} from './inlay-art.js';
import {drawRootQi,drawSpiritDrift} from './huyet-phong-qi.js';
import {mapleCanopy,drawFallingMapleLeaves} from './huyet-phong-canopy.js';
import {drawMapleVeins} from './huyet-phong-veins.js';
import {sacredCanopySprite} from './sacred-canopy.js';

// Coordinates of the veins and spirit trails use the full sprite's drawing grid.
const artWidth=1349,artHeight=1166;
const width=374,height=323;
const originX=790,originY=1040;
const left=-width*originX/artWidth,top=-height*originY/artHeight;

export function huyetPhongSprite(image) {
  return {...sacredCanopySprite(image,{width,height,left,top},mapleCanopy),huyetPhong:true};
}

function inSpriteGrid(ctx) {
  ctx.translate(left,top);
  ctx.scale(width/artWidth,height/artHeight);
  ctx.imageSmoothingEnabled=true;
}

export function drawHuyetFoundation(ctx,x,y,rx,ry) {
  const stones=['#54505c','#67616a','#736575','#82707b'];
  const random=randomFrom(8351);
  wash(ctx,x-12,y-2,rx*1.24,ry*1.75,'#9a6a9a56');
  ellipse(ctx,'#302932b6',x,y+2,rx,ry+4);
  for(let i=0;i<20;i++) {
    const from=i*TAU/20+.018,to=(i+1)*TAU/20-.018;
    const at=(radius,depth,a,lift=0)=>[x+Math.cos(a)*radius,y+Math.sin(a)*depth+lift];
    const a=at(rx,ry,from),b=at(rx,ry,to);
    if(i<10) polygon(ctx,'#463d4d',[a,b,at(rx,ry,to,5),at(rx,ry,from,5)]);
    polygon(ctx,stones[i%4],[a,b,at(rx-13,ry-6,to),at(rx-12,ry-6,from)]);
    for(let chip=0;chip<4;chip++) {
      const a=from+.03+random()*(to-from-.06);
      const b=Math.min(to,a+.009+random()*.025);
      outline(ctx,[at(rx-4,ry-2,a),at(rx-4,ry-2,b)],i%3?'#a288ad5c':'#d2a8c981',1,false);
    }
  }
  arc(ctx,x,y,rx+2,ry+2,.25,2.9,'#6a577b6b',1);
}

export function drawHuyetRearQi(ctx,tree,time) {
  ctx.save();
  ctx.translate(tree.x,tree.y);
  inSpriteGrid(ctx);
  drawSpiritDrift(ctx,time);
  ctx.restore();
}

export function drawHuyetFrontQi(ctx,heroX,heroY,time,reduced) {
  ctx.save();
  inSpriteGrid(ctx);
  const nearPlayer=heroY<0?{
    x:(heroX-left)*artWidth/width,
    y:(heroY-33-top)*artHeight/height
  }:undefined;
  drawMapleVeins(ctx,time,reduced,nearPlayer);
  drawRootQi(ctx,time,reduced,nearPlayer);
  if(!reduced) drawFallingMapleLeaves(ctx,time,nearPlayer);
  ctx.restore();
}
