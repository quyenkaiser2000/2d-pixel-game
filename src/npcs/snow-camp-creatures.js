import {canvas, clamp, detailLine, ellipse, pixel, polygon} from '../engine/pixels.js';

const spriteWidth=44;
const spriteHeight=31;
const footX=21;
const footY=26;
const shadow='#344e665d';
const atlas=new Map();

function drawRat(ctx, stride) {
  const outline='#252737';
  const fur='#51465a';
  const claws='#816d7a';
  const leg=stride?-2:0;

  detailLine(ctx,-9,-7,-14,-8,'#353245',2);
  detailLine(ctx,-14,-8,-19,-5,'#353245',2);
  detailLine(ctx,-19,-5,-19,-2,'#353245',2);
  detailLine(ctx,-19,-2,-15,0,'#534658');
  detailLine(ctx,-15,0,-12,-1,'#967986');
  pixel(ctx,-8-leg,-2,5,3,outline);
  pixel(ctx,4+leg,-2,5,3,outline);
  pixel(ctx,-7-leg,0,4,1,claws);
  pixel(ctx,5+leg,0,4,1,claws);
  polygon(ctx,outline,[[-12,-7],[-13,-11],[-9,-16],[-2,-17],[4,-13],
    [9,-14],[12,-10],[16,-8],[16,-6],[12,-4],[7,-5],[3,-3],[-8,-3]]);
  polygon(ctx,fur,[[-11,-8],[-11,-11],[-8,-15],[-2,-15],[5,-11],[9,-12],
    [11,-9],[14,-8],[11,-6],[7,-7],[2,-5],[-8,-5]]);
  polygon(ctx,'#6d6175',[[-10,-12],[-7,-15],[-2,-16],[3,-12],[0,-10],[-5,-11],[-8,-9]]);
  polygon(ctx,outline,[[1,-12],[1,-17],[3,-19],[6,-17],[6,-13]]);
  pixel(ctx,2,-17,3,4,'#9e6979');
  pixel(ctx,8,-11,2,2,'#efaf73');
  pixel(ctx,15,-8,2,2,'#282936');
  pixel(ctx,13,-5,2,1,'#d9b7a7');
}

function drawBeetle(ctx, stride) {
  const outline='#1b3446';
  const joint='#608092';
  const foot=stride?2:0;
  for(const [x,y,dx,dy] of [[-8,-13,-5,-5],[-4,-14,-2,-6],[1,-14,3,-5],
    [-8,-8,-4,7],[-3,-7,-2,8],[3,-7,3,7]]) {
    detailLine(ctx,x,y,x+dx,y+dy,outline,3);
    pixel(ctx,x+dx+(dy>0?foot:-foot),y+dy,3,2,joint);
  }
  polygon(ctx,outline,[[-12,-16],[-8,-20],[-1,-21],[6,-18],[8,-14],[11,-14],
    [14,-11],[14,-8],[11,-6],[7,-6],[3,-3],[-6,-4],[-11,-7],[-13,-12]]);
  polygon(ctx,'#4a7691',[[-11,-15],[-7,-19],[-1,-19],[5,-17],[7,-12],[4,-6],[-3,-5],[-9,-7],[-11,-11]]);
  polygon(ctx,'#79a9bf',[[-10,-15],[-6,-18],[-1,-18],[3,-16],[4,-13],
    [0,-12],[-4,-13],[-10,-11]]);
  detailLine(ctx,-11,-11,3,-12,'#28475e');
  pixel(ctx,-7,-17,4,2,'#bee3e7');
  pixel(ctx,-9,-14,2,1,'#d1eaf0');
  polygon(ctx,'#395874',[[7,-13],[11,-13],[13,-11],[13,-9],[11,-8],[7,-8]]);
  detailLine(ctx,12,-12,17,-15,'#37516a',2);
  detailLine(ctx,12,-9,17,-7,'#37516a',2);
  pixel(ctx,10,-12,2,1,'#c2f1e6');
  pixel(ctx,10,-9,2,1,'#c2f1e6');
}

function drawBoar(ctx, stride) {
  const outline='#352c32';
  const hoof='#393039';
  const leg=stride?2:0;
  pixel(ctx,-11+leg,-4,5,5,outline);
  pixel(ctx,-11+leg,0,4,2,hoof);
  pixel(ctx,5-leg,-5,5,6,outline);
  pixel(ctx,5-leg,0,4,2,hoof);
  detailLine(ctx,-12,-14,-17,-13,outline,2);
  pixel(ctx,-18,-15,2,3,'#674c48');
  polygon(ctx,outline,[[-16,-8],[-14,-15],[-9,-20],[-5,-20],[-3,-22],[0,-21],
    [2,-23],[4,-22],[7,-22],[8,-17],[11,-17],[14,-13],[19,-11],[19,-7],
    [15,-5],[10,-5],[5,-3],[-9,-3],[-14,-5]]);
  polygon(ctx,'#72524a',[[-14,-9],[-12,-15],[-8,-19],[-4,-19],[-1,-20],
    [3,-20],[7,-18],[9,-14],[13,-13],[17,-10],[16,-7],[11,-7],[5,-5],[-9,-5],[-13,-6]]);
  polygon(ctx,'#987060',[[-13,-13],[-9,-17],[-4,-19],[3,-19],[7,-16],
    [6,-14],[1,-13],[-4,-15],[-11,-10]]);
  polygon(ctx,'#50413f',[[0,-18],[1,-21],[4,-22],[6,-20],[5,-17],[2,-14]]);
  pixel(ctx,2,-20,2,4,'#865f58');
  pixel(ctx,-7,-14,2,1,'#c19a78');
  pixel(ctx,-9,-11,2,1,'#ad886e');
  pixel(ctx,8,-14,2,2,'#f1c17d');
  pixel(ctx,15,-11,4,4,'#9d7167');
  pixel(ctx,17,-10,1,2,outline);
  polygon(ctx,'#dfc7a5',[[11,-7],[14,-7],[16,-10],[16,-7],[14,-5],[11,-5]]);
}

const creatureArt={
  'han-nha-thu': {draw:drawRat, r:12, height:20},
  'tuyet-dinh-trung': {draw:drawBeetle, r:13, height:22},
  'suong-bi-tru': {draw:drawBoar, r:16, height:24}
};

function spriteFor(draw, stride) {
  const bitmap=canvas(spriteWidth,spriteHeight);
  const brush=bitmap.getContext('2d');
  brush.translate(footX,footY);
  draw(brush,stride);

  const flash=canvas(spriteWidth,spriteHeight);
  const flashBrush=flash.getContext('2d');
  flashBrush.drawImage(bitmap,0,0);
  flashBrush.globalCompositeOperation='source-atop';
  flashBrush.fillStyle='#fff5da91';
  flashBrush.fillRect(0,0,spriteWidth,spriteHeight);
  return {bitmap,flash};
}

function artFrames(campId, art) {
  if(!atlas.has(campId)) atlas.set(campId,[spriteFor(art.draw,false),spriteFor(art.draw,true)]);
  return atlas.get(campId);
}

function drawNameplate(ctx, mob, x, y, height, targeted) {
  const baseline=y-height-8;
  ctx.font='700 8px system-ui, sans-serif';
  ctx.textAlign='center';
  const width=Math.max(35, Math.ceil(ctx.measureText(mob.name).width)+10);
  const hp=clamp(mob.hp/mob.maxHp,0,1);
  pixel(ctx,x-width/2,baseline-8,width,14,'#152938ed');
  pixel(ctx,x-width/2,baseline-8,width,1,targeted?'#c6a473':'#587683');
  ctx.fillStyle=targeted?'#ffe4ad':'#e3ebe2';
  ctx.fillText(mob.name,x,baseline);
  pixel(ctx,x-width/2+3,baseline+2,width-6,2,'#3a4a53');
  if(hp>0) pixel(ctx,x-width/2+3,baseline+2,Math.max(1,(width-6)*hp),2,targeted?'#ec9d7d':'#cb7f73');
}

export function drawSnowCampCreature(ctx, mob, project, time, {showLabel=false,targeted=false}={}) {
  const art=creatureArt[mob.campId];
  const down=mob.state==='down';
  if(!art || (mob.hp<=0 && !down)) return;
  const [x,y]=project(mob.x,mob.y);
  const walking=mob.moving ?? (mob.state==='chase' || mob.state==='return');
  const stride=walking?Math.floor(mob.gait===undefined?time*8:mob.gait/5)%2:0;
  const {bitmap,flash}=artFrames(mob.campId,art)[stride];
  const windup=mob.state==='windup';
  const strike=mob.state==='strike';
  const face=mob.faceX<0?-1:1;
  const hit=mob.hurt>0;
  const age=mob.age ?? 0;
  const fade=down?clamp(age/.36,0,1):0;
  const pounce=strike?Math.max(0,1-age/.18):0;
  const image=mob.hurt>.08 || (down && fade<.16)?flash:bitmap;

  ctx.save();
  ctx.globalAlpha*=1-fade;
  ellipse(ctx,shadow,x,y+1,art.r,3);
  if(!down && (windup || targeted)) {
    ctx.beginPath();
    ctx.ellipse(x,y+2,art.r+4,5,0,0,Math.PI*2);
    ctx.strokeStyle=windup?'#c67548':'#8b6741';
    ctx.lineWidth=windup?1.8:1.3;
    ctx.stroke();
  }
  ctx.save();
  ctx.imageSmoothingEnabled=false;
  ctx.translate(x+face*(4*pounce-(hit?1:0)),y+(windup?2:0)-stride-2*pounce);
  ctx.scale(face,windup?.91:1);
  ctx.drawImage(image,-footX,-footY);
  ctx.restore();

  if(down) {
    for(const [dx,dy,spread] of [[-3,-11,-6],[3,-6,6],[-8,-7,-7],[5,-10,7],[-1,-16,1]]) {
      pixel(ctx,x+dx+fade*spread,y+dy-fade*7,2,2,'#b5dfdb');
    }
  } else if(showLabel || targeted) drawNameplate(ctx,mob,x,y,art.height,targeted);
  else if(mob.hp<mob.maxHp) {
    pixel(ctx,x-11,y-art.height-6,22,3,'#233845');
    pixel(ctx,x-10,y-art.height-5,Math.max(1,20*mob.hp/mob.maxHp),1,'#c97f71');
  }
  ctx.restore();
}
