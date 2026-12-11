import {canvas,detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {arc,beveled,diamond,outline,path,wash} from './inlay-art.js';
import {sealPlaza,sealStairBrazierBase} from './island-layout.js';
import {ritualBrazierBase} from './plaza-layout.js';

// The PixelFX atlas packs color, aerial light, and the floor glow in each cell.
const width=112,height=148,columns=12,floorTop=128,floorHeight=height-floorTop;
const originX=56,originY=136,cellHeight=height*2+floorHeight,frameCount=90;
export const stairBrazierHeight=originY;
const courtScale=.67,courtLift=9;
export const courtBrazierHeight=Math.ceil(originY*courtScale+courtLift);
const ritualScale=.61,ritualLift=20;
export const ritualBrazierHeight=Math.ceil(originY*ritualScale+ritualLift);

const lotusX=26,lotusY=38;

function createLotus() {
  const rear=canvas(52,48),front=canvas(52,48);
  const back=rear.getContext('2d'),near=front.getContext('2d');
  back.translate(lotusX,lotusY);
  near.translate(lotusX,lotusY);

  const {rx,ry}=sealStairBrazierBase;
  ellipse(back,'#211a2b80',2,3,rx+2,ry+2);
  polygon(back,'#342c40',beveled(0,2,rx,ry,3));
  polygon(back,'#817087',beveled(0,-1,rx,ry,3));
  polygon(back,'#554759',beveled(0,-2,rx-2,ry-1,3));
  polygon(back,'#45364c',[[-14,-4],[-10,-8],[-8,-18],[8,-18],[11,-7],[14,-4],[9,0],[-9,0]]);
  polygon(back,'#796582',[[-14,-4],[-10,-8],[-8,-18],[-4,-18],[-5,-7],[-8,-3]]);
  polygon(back,'#5e4a66',[[-5,-7],[-4,-18],[5,-18],[7,-7],[5,-3],[-6,-3]]);
  polygon(back,'#342b3d',[[-4,-15],[4,-15],[5,-7],[0,-4],[-5,-7]]);
  diamond(back,0,-10,2,4,'#9f5e51');
  detailLine(back,0,-14,0,-6,'#ffd488');
  detailLine(back,-2,-9,2,-9,'#d39263');
  detailLine(back,-11,-3,-7,-3,'#b29b9c');
  detailLine(back,7,-3,11,-3,'#81697b');

  // The far petals sit behind the original burning coals.
  ellipse(back,'#352638',0,-25,18,5);
  for(const side of [-1,1]) {
    const mirror=points=>points.map(([x,y])=>[x*side,y]);
    polygon(back,'#6a5164',mirror([[1,-25],[5,-33],[9,-35],[12,-32],[11,-26],[7,-23]]));
    polygon(back,'#836172',mirror([[8,-25],[13,-31],[18,-32],[21,-28],[17,-24],[12,-22]]));
    detailLine(back,side*9,-35,side*6,-29,'#c9916e');
    detailLine(back,side*18,-32,side*14,-27,'#c59975');
  }
  ellipse(back,'#422631',0,-25,14,2.8);

  // The near petals hold the coal bed, with worn bronze edges lit from within.
  polygon(near,'#342735',[[-21,-27],[-13,-24],[-5,-24],[0,-23],[5,-24],[13,-24],[21,-27],
    [20,-23],[16,-18],[10,-15],[4,-14],[-4,-14],[-10,-15],[-16,-18],[-20,-23]]);
  for(const side of [-1,1]) {
    const mirror=points=>points.map(([x,y])=>[x*side,y]);
    polygon(near,side<0?'#987153':'#775442',mirror([[21,-27],[17,-23],[12,-22],[7,-17],[12,-16],[17,-19],[20,-23]]));
    polygon(near,side<0?'#a67d5b':'#89644f',mirror([[13,-26],[10,-23],[6,-22],[3,-17],[8,-15],[12,-18],[14,-22]]));
    detailLine(near,side*21,-27,side*16,-23,'#d0a076');
    detailLine(near,side*13,-26,side*9,-21,'#ebbb88');
  }
  polygon(near,'#b5865f',[[0,-24],[-4,-21],[-5,-18],[0,-14],[5,-18],[4,-21]]);
  polygon(near,'#7e5748',[[0,-23],[0,-15],[5,-18],[4,-21]]);
  detailLine(near,0,-24,-2,-20,'#f2ca99');
  pixel(near,-1,-19,1,1,'#e2b280');
  return {rear,front};
}

function createCourtBrazier() {
  const rear=canvas(52,48),front=canvas(52,48);
  const back=rear.getContext('2d'),near=front.getContext('2d');
  back.translate(lotusX,lotusY);
  near.translate(lotusX,lotusY);

  ellipse(back,'#241b2b99',2,2,15,5);
  polygon(back,'#3a3044',beveled(0,1,15,6,4));
  polygon(back,'#8f8398',beveled(0,-2,15,5,4));
  polygon(back,'#60526e',beveled(0,-3,12,4,3));
  detailLine(back,-10,1,8,1,'#746580');
  detailLine(back,-9,3,-3,3,'#4d425a');
  polygon(back,'#43384d',[[-9,-4],[-6,-18],[6,-18],[10,-4],[6,-2],[-6,-2]]);
  polygon(back,'#8e7b91',[[-9,-4],[-6,-18],[-2,-18],[-3,-6],[-5,-3]]);
  polygon(back,'#6a5870',[[-3,-6],[-2,-17],[4,-17],[5,-7],[2,-4]]);
  diamond(back,.5,-11,3,4,'#44374e');
  diamond(back,.5,-11,1.6,2.7,'#c58a62');
  pixel(back,0,-12,1,2,'#ebbc8a');

  // The coal bed sits behind the raised front lip of the bronze bowl.
  polygon(back,'#503448',beveled(0,-23,15,5,4));
  polygon(back,'#a57a59',beveled(0,-25,15,4,4));
  polygon(back,'#40232b',beveled(0,-25,12,3,3));
  detailLine(back,-10,-28,8,-28,'#ce9c72');
  pixel(back,-8,-25,3,1,'#8f483a');
  pixel(back,5,-26,2,1,'#b96444');

  polygon(near,'#4a303c',[[-15,-24],[-10,-22],[10,-22],[15,-24],[12,-20],[7,-16],[-7,-16],[-12,-20]]);
  polygon(near,'#9a6a51',[[-13,-22],[-8,-20],[8,-20],[12,-22],[8,-17],[-8,-17]]);
  detailLine(near,-13,-23,-8,-21,'#e5b47d');
  detailLine(near,-8,-21,8,-21,'#dda477');
  detailLine(near,8,-21,13,-23,'#bd875c');
  diamond(near,0,-19,2,2,'#d29c71');
  return {rear,front};
}

function createRitualBrazier() {
  const rear=canvas(54,58),front=canvas(54,58),anchorX=27,anchorY=49;
  const back=rear.getContext('2d'),near=front.getContext('2d');
  back.translate(anchorX,anchorY);
  near.translate(anchorX,anchorY);
  const {rx,ry,cut}=ritualBrazierBase;
  const random=randomFrom(64383);
  ellipse(back,'#26323779',2,3,rx+6,ry+2);
  const foot=beveled(0,0,rx,ry,cut),cap=beveled(0,-5,rx,ry,cut);
  polygon(back,'#344248',foot);
  polygon(back,'#59646a',[cap[2],cap[3],cap[4],cap[5],foot[5],foot[4],foot[3],foot[2]]);
  polygon(back,'#929889',cap);
  outline(back,cap.slice(3,7),'#b1b7a5',1,false);
  back.save();
  path(back,[...cap.slice(0,4),...foot.slice(3,6),...cap.slice(5)]);
  back.clip();
  const grain=['#c3c2a85a','#444f4b56','#82946d83','#58686160'];
  for(let i=0;i<34;i++) {
    const px=-rx+random()*rx*2,py=-8+random()*14;
    pixel(back,px,py,1+random()*2,1,grain[i%grain.length]);
  }
  back.restore();
  polygon(back,'#586665',beveled(0,-9,12,5,3));
  polygon(back,'#9c9e87',beveled(0,-10,11,4,2.5));
  detailLine(back,-8,2,-5,0,'#343c40');
  detailLine(back,-5,0,-2,-1,'#b0ad9257');
  detailLine(back,6,4,8,1,'#464e4e');
  pixel(back,-10,-8,3,1,'#a2a18d');
  pixel(back,7,-4,2,1,'#656f66');

  // An octagonal shaft with a recessed jade inlay and worn cloud relief.
  polygon(back,'#37454a',[[-11,-12],[-8,-16],[-8,-28],[-11,-31],[11,-31],[8,-28],
    [8,-16],[11,-12],[7,-8],[-7,-8]]);
  polygon(back,'#879087',[[-11,-12],[-8,-16],[-8,-28],[-5,-29],[-5,-16],[-7,-10]]);
  polygon(back,'#646f6d',[[-5,-29],[5,-29],[5,-16],[7,-10],[-7,-10],[-5,-16]]);
  polygon(back,'#485354',[[5,-29],[8,-28],[8,-16],[11,-12],[7,-10],[5,-16]]);
  detailLine(back,-6,-26,-6,-16,'#b1afa0');
  detailLine(back,5,-25,5,-19,'#38474b');
  pixel(back,-7,-19,2,1,'#626e61');
  pixel(back,6,-16,2,1,'#717d73');
  detailLine(back,-4,-27,-1,-26,'#445356');
  polygon(back,'#414e51',[[-4,-26],[4,-26],[4,-16],[0,-13],[-4,-16]]);
  diamond(back,0,-21,2.6,4.3,'#76948b');
  diamond(back,0,-21,1.4,2.3,'#a9c7ad');
  pixel(back,0,-23,1,1,'#e2d6a8');
  for(const side of [-1,1]) {
    const cloud=[[side*3,-14],[side*5,-14],[side*7,-12],[side*9,-12]];
    outline(back,cloud,'#374547',2,false);
    outline(back,cloud.map(([x,y])=>[x,y-1]),'#9d9f88',1,false);
  }

  // The back rim and its curled ears sit behind the coals.
  polygon(back,'#59554b',beveled(0,-30,12,4,3));
  outline(back,beveled(0,-31,11,3,3),'#ad8960');
  ellipse(back,'#3b3233',0,-36,16,5.5);
  arc(back,0,-36,15,5,Math.PI,Math.PI*2,'#ba9066',1.6);
  ellipse(back,'#422b27',0,-35.6,12.3,3.4);
  for(const side of [-1,1]) {
    const mirror=points=>points.map(([x,y])=>[x*side,y]);
    polygon(back,'#5b453e',mirror([[12,-36],[16,-39],[20,-43],[21,-39],[18,-35],[15,-33]]));
    outline(back,mirror([[13,-37],[17,-39],[20,-42],[20,-39],[17,-36]]),'#c3976d',1.1,false);
    pixel(back,side*18-.5,-40,1,1,'#e4b780');
  }

  polygon(near,'#473b3b',[[-16,-35],[-11,-32],[11,-32],[16,-35],[14,-30],[8,-27],[-8,-27],[-14,-30]]);
  polygon(near,'#926b50',[[-15,-34],[-10,-31],[10,-31],[15,-34],[12,-30],[6,-28],[-6,-28],[-12,-30]]);
  arc(near,0,-35.3,15,4.6,.15,Math.PI-.15,'#d8ac76',1.15);
  detailLine(near,-12,-31,-8,-29,'#e9be86');
  detailLine(near,7,-30,11,-31,'#654c41');
  diamond(near,0,-30,2.8,1.7,'#544541');
  pixel(near,0,-30,1,1,'#d8b480');
  return {rear,front,anchorX,anchorY};
}

const fixtures={
  'stair-brazier':{scale:1,lift:0,light:1,height:142,reach:74,build:createLotus},
  'seal-brazier':{scale:courtScale,lift:courtLift,light:.78,height:courtBrazierHeight+6,reach:56,build:createCourtBrazier},
  'ritual-brazier':{scale:ritualScale,lift:ritualLift,light:.62,height:ritualBrazierHeight,reach:43,build:createRitualBrazier}
};

function frameAt(item,time,reduced) {
  const index=(reduced?0:Math.floor(time*30)+item.phase)%frameCount;
  return {sx:index%columns*width,sy:Math.floor(index/columns)*cellHeight};
}

export function drawRitualBrazierGround(ctx,item,sheet,time,reduced) {
  const {x,y}=item;
  const {sx,sy}=frameAt(item,time,reduced);
  const top=y+(floorTop-originY)*ritualScale;
  ctx.save();
  const pulse=reduced?.79:.81+.12*Math.sin(time*2.6+item.phase*.17);
  ctx.globalAlpha*=pulse;
  wash(ctx,x+1,y+2,28,14,'#e8a35a45');
  if(sheet) {
    ctx.beginPath();
    ctx.ellipse(x,y+2,26,13,0,0,Math.PI*2);
    ctx.clip();
    ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha*=.55;
    ctx.drawImage(sheet,sx,sy+height*2,width,floorHeight,x-originX*ritualScale,top,
      width*ritualScale,floorHeight*ritualScale);
  }
  ctx.restore();
}

export function drawTranUyenBrazierGround(ctx,item,sheet,time,reduced) {
  const {sx,sy}=frameAt(item,time,reduced);
  const inCourt=item.type==='seal-brazier',scale=inCourt?courtScale:1;
  const x=item.x-originX*scale,top=item.y+(floorTop-originY)*scale;
  ctx.save();
  if(inCourt) {
    const {x,y,rx,ry,chamfer}=sealPlaza;
    path(ctx,beveled(x,y,rx,ry,chamfer));
    ctx.globalAlpha*=.75;
  } else {
    ctx.beginPath();
    ctx.rect(x,top,width,sealPlaza.terrace.face-top);
  }
  ctx.clip();
  ctx.globalCompositeOperation='lighter';
  ctx.drawImage(sheet,sx,sy+height*2,width,floorHeight,x,top,width*scale,floorHeight*scale);
  ctx.restore();
}

function drawFire(ctx,sheet,sx,sy,x,y,fixture) {
  const {rear,front,anchorX=lotusX,anchorY=lotusY}=fixture.art??=fixture.build();
  const {scale,lift,light}=fixture;
  const left=x-anchorX,top=y-anchorY;
  const flameX=Math.round(x-originX*scale),flameY=Math.round(y-originY*scale-lift);
  ctx.drawImage(rear,left,top);
  if(!sheet) {
    const coal=y+Math.round(-25*scale-lift);
    polygon(ctx,'#d67643',[[x-8,coal],[x-5,coal-8],[x-3,coal-20],
      [x+3,coal-12],[x+6,coal-15],[x+9,coal-2],[x+4,coal+1]]);
    polygon(ctx,'#ffdf8c',[[x-5,coal],[x-1,coal-13],[x+5,coal-4],[x+3,coal+1]]);
    ctx.drawImage(front,left,top);
    return;
  }
  ctx.drawImage(sheet,sx,sy,width,height,flameX,flameY,width*scale,height*scale);
  ctx.drawImage(front,left,top);
  ctx.save();
  ctx.globalCompositeOperation='lighter';
  ctx.globalAlpha*=light;
  ctx.drawImage(sheet,sx,sy+height,width,height,flameX,flameY,width*scale,height*scale);
  ctx.restore();
}

let maskedFire;
export function drawSectBrazier(ctx,item,sheet,time,reduced,hero) {
  const {sx,sy}=frameAt(item,time,reduced),fixture=fixtures[item.type];
  const dx=hero.x-item.x,dy=hero.y-item.y;
  if(dy>=0 || dy< -fixture.height || Math.abs(dx)>fixture.reach) {
    drawFire(ctx,sheet,sx,sy,item.x,item.y,fixture);
    return;
  }
  // Soften only the overlap when a player is behind the flame.
  maskedFire??=canvas(width,height);
  const layer=maskedFire.getContext('2d');
  layer.imageSmoothingEnabled=false;
  layer.clearRect(0,0,width,height);
  drawFire(layer,sheet,sx,sy,originX,originY,fixture);
  layer.save();
  layer.translate(originX+dx,originY+dy-24-(hero.jumpHeight??0));
  layer.scale(21,35);
  layer.globalCompositeOperation='destination-out';
  const mask=layer.createRadialGradient(0,0,.28,0,0,1);
  mask.addColorStop(0,'#000000ed');
  mask.addColorStop(.60,'#0000009c');
  mask.addColorStop(.82,'#00000038');
  mask.addColorStop(1,'#00000000');
  layer.fillStyle=mask;
  layer.fillRect(-1,-1,2,2);
  layer.restore();
  ctx.drawImage(maskedFire,item.x-originX,item.y-originY);
}

export const drawTranUyenBrazier=drawSectBrazier;
