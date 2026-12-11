import {detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {arc,diamond,outline,TAU,wash} from './inlay-art.js';
import {herbFountain,herbPond} from './island-layout.js';

const water={
  deep:'#204957',middle:'#2e6a70',edge:'#578e80',
  dark:'#183f49',jade:'#79bbae',crest:'#a6dfcf',glint:'#e0f3da'
};
const stone={
  outline:'#424f45',joint:'#666951',dark:'#696e54',shade:'#828669',
  mid:'#a3a582',light:'#c4c3a0',rim:'#e0d7ad',moss:'#6b8251'
};
const {x:pondX,y:pondY,rx,ry}=herbPond;
const stones=36;
const point=(angle,inset=0,height=0)=>[pondX+(rx+inset)*Math.cos(angle),pondY+(ry+inset*.76)*Math.sin(angle)-height];
const inlet=angle=>angle>4.87 && angle<5.17;
const part=(a,b,inset,height)=>Array.from({length:4},(_,i)=>point(a+(b-a)*i/3,inset,height));

function shore(ctx) {
  const random=randomFrom(1861);
  for(let i=0;i<stones;i++) {
    const a=i*TAU/stones,b=(i+1)*TAU/stones,m=(a+b)/2;
    if(inlet(m)) continue;
    const near=Math.sin(m)>0;
    const outside=part(a,b,8,5),inside=part(a,b,-.5,5);
    const topColor=[stone.mid,stone.light,stone.mid,stone.shade][Math.floor(random()*4)];
    if(near) {
      const foot=part(a,b,9,0);
      polygon(ctx,stone.outline,[...outside,...foot.toReversed()]);
      const bevel=part(a+.014,b-.014,8.5,1);
      polygon(ctx,i<stones*.29?stone.dark:stone.shade,[...part(a+.014,b-.014,8,4),...bevel.toReversed()]);
      outline(ctx,foot,stone.outline,.7,false);
      if(i%3!==1) outline(ctx,part(a+.025,b-.025,8.5,2),'#b5b493',.65,false);
    } else {
      const wet=part(a,b,-1,-1);
      polygon(ctx,stone.outline,[...inside,...wet.toReversed()]);
      outline(ctx,part(a+.012,b-.012,-.9,1),stone.shade,2,false);
      if(i%4!==1) outline(ctx,part(a+.035,b-.025,-1,-.4),'#9ab8a5',.9,false);
    }
    polygon(ctx,topColor,[...outside,...inside.toReversed()]);
    outline(ctx,[outside[0],inside[0]],stone.joint,.85,false);
    outline(ctx,part(a+.014,b-.014,8,5),near?stone.light:stone.rim,.85,false);
    outline(ctx,part(a+.022,b-.022,.2,4.7),near?stone.shade:stone.outline,.75,false);
    const [px,py]=point(m,4,5);
    if(i%3!==0) {
      pixel(ctx,px-2,py-.6,2+random()*3,1,'#dbd1aa88');
      if(i%5===0) {
        pixel(ctx,px-3,py+1,5,1.8,stone.moss);
        pixel(ctx,px-1,py+1,3,1,'#98a563');
      }
    }
  }
}

function pondBed(ctx) {
  const shadow=ctx.createLinearGradient(pondX-62,pondY-32,pondX+50,pondY+58);
  shadow.addColorStop(0,'#4e5b394d');
  shadow.addColorStop(1,'#344e3c98');
  ellipse(ctx,shadow,pondX+1.8,pondY+2.8,rx+10,ry+8);
  const color=ctx.createRadialGradient(pondX+14,pondY+9,8,pondX,pondY,rx+5);
  for(const [at,tone] of [[0,water.deep],[.50,'#265b65'],[.79,water.middle],[1,water.edge]])
    color.addColorStop(at,tone);
  ellipse(ctx,color,pondX,pondY,rx+1.5,ry+1);
  ctx.save();
  ctx.clip();
  wash(ctx,pondX-26,pondY-23,69,44,'#a2c0a260');
  wash(ctx,pondX+32,pondY-19,40,22,'#b9ac6358');
  wash(ctx,pondX+42,pondY+18,38,28,'#457c8470');
  const random=randomFrom(44917);
  for(let i=0;i<46;i++) {
    const a=random()*TAU,r=.34+random()*.65;
    const x=pondX+Math.cos(a)*rx*r,y=pondY+Math.sin(a)*ry*r;
    if(r>.74) {
      ellipse(ctx,'#2d625d90',x+1,y+1,1.5+random()*3,1+random());
      pixel(ctx,x-1,y-1,1+random()*3,1,'#93be9b70');
    } else {
      pixel(ctx,x,y,2+random()*5,1,i%4===0?'#90c1ae47':'#507f7955');
    }
  }
  for(const [offset,color] of [[1,'#315858'],[3,'#75a38a7f'],[6,'#67a28b48']]) {
    arc(ctx,pondX,pondY,rx-offset,ry-offset,.17,2.88,color,1.1);
  }
  ctx.restore();
}

export function drawHerbPond(ctx) {
  pondBed(ctx);
  shore(ctx);
}

function crest(ctx,x,y,age,reach,opacity=1) {
  const radius=2+reach*(1-(1-age)**3),spread=radius*.34;
  const strength=Math.min(1,age*16)*(1-age)**1.45*opacity;
  ctx.save();
  ctx.globalAlpha*=strength;
  arc(ctx,x,y+.9,radius,spread,0,TAU,water.dark,1.6);
  arc(ctx,x,y,radius,spread,-2.94,-.30,water.jade,.9);
  arc(ctx,x,y,radius,spread,.2,2.52,water.crest,1);
  arc(ctx,x,y-.2,radius,spread,.58,1.48,water.glint,.62);
  ctx.restore();
}

const sheet={w:120,h:104,columns:8,frames:60,fps:30,centerX:60,centerY:84};
const phase=value=>value-Math.floor(value);

export function drawHerbFountain(ctx,{x,y},time,reduced,image) {
  ellipse(ctx,'#173c458c',x+1,y+2,33,12);
  if(!image) {
    ellipse(ctx,stone.outline,x,y+3,30,10);
    ellipse(ctx,stone.mid,x,y,30,10);
    ellipse(ctx,water.middle,x,y,26,8);
    return;
  }
  const frame=reduced?12:Math.floor(phase(time*sheet.fps/sheet.frames)*sheet.frames);
  const sx=frame%sheet.columns*sheet.w,sy=Math.floor(frame/sheet.columns)*sheet.h;
  const scaleX=.90,scaleY=.80;
  ctx.drawImage(image,sx,sy,sheet.w,sheet.h,
    x-sheet.centerX*scaleX,y-sheet.centerY*scaleY,sheet.w*scaleX,sheet.h*scaleY);
}

export function drawHerbFountainRipples(ctx,time) {
  const {x,y}=herbFountain;
  for(let i=0;i<3;i++) {
    const age=phase(time/2+i/3);
    crest(ctx,x,y+1,age,42,.48);
  }
  // Low highlights sit in the water instead of bleeding over the stone coping.
  for(const [dx,dy,offset] of [[-34,-18,.2],[-13,-33,.62],[39,-10,.81],[32,13,.44],[-19,26,.73]]) {
    const t=phase(time/4+offset),alpha=Math.sin(t*Math.PI)*.38;
    ctx.save();
    ctx.globalAlpha*=alpha;
    const px=pondX+dx+(t-.5)*9,py=pondY+dy;
    detailLine(ctx,px-5,py+1,px+5,py+1,water.dark,1);
    detailLine(ctx,px-4,py,px+2,py,water.crest,.7);
    diamond(ctx,px+3,py,.9,.55,water.glint);
    ctx.restore();
  }
}
