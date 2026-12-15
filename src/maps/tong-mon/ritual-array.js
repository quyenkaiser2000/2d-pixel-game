import {clamp,detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {awakeningDuration,awakeningReleaseAt} from './awakening-art.js';
import {arc,beveled,diamond,outline,path,TAU,wash} from './inlay-art.js';
import {ritual} from './plaza-layout.js';
import {artFrame,artTime,createArtCache} from '../../engine/art-cache.js';

const {x,y}=ritual;
const centerY=y+5;
const plate=beveled(x,centerY,93,68,29);
const terrace=beveled(x,centerY,88,63,27);
const chamber=beveled(x,centerY,82,57,25);
const ringX=63,ringY=43;
const colors=[
  ['#977044','#e0b270','#ffe6a8'], ['#466e50','#91d596','#d4ffd1'],
  ['#3b687e','#86d9df','#c9f5ff'], ['#8e514c','#e08f78','#ffe0b2'],
  ['#6c5461','#c9a1d0','#f7d7ee']
];
const glyphs=[
  [[[-3,-2],[0,-4],[3,-2]],[[0,-4],[0,3],[-2,4]], [[-3,0],[3,0]]],
  [[[-3,-3],[3,-3],[3,-1]], [[-2,-1],[-2,3],[3,3]], [[0,-1],[1,1],[3,0]]],
  [[[0,-4],[-3,0],[0,4],[3,0],[0,-4]], [[0,-1],[0,1]]],
  [[[-3,-3],[3,-3]], [[0,-3],[0,3],[3,3]], [[-2,-1],[-3,2]]],
  [[[-3,1],[-1,-3],[2,-4]], [[-2,3],[3,2],[2,0],[0,0]]],
  [[[-3,3],[-3,-2],[2,-2]], [[2,-4],[2,3]], [[-1,1],[3,1]]],
  [[[-3,-3],[-1,-1],[2,-3]], [[-2,0],[2,0],[3,3],[-2,3]]],
  [[[-3,-2],[3,-2]], [[-1,-4],[-1,4]], [[1,0],[3,1],[2,4]]]
];

const onRing=(a,rx=ringX,ry=ringY)=>[x+Math.cos(a)*rx,centerY+Math.sin(a)*ry];
const stones=Array.from({length:8},(_,i)=>{
  const angle=TAU*i/8-Math.PI/2;
  return {angle,point:onRing(angle,76,52),glyph:glyphs[i]};
});
const nodes=colors.map((tones,i)=>{
  const angle=TAU*i/5-Math.PI/2;
  return {angle,point:onRing(angle,40,26),tones};
});

function traceGlyph(ctx,[px,py],glyph,color) {
  for(const stroke of glyph) outline(ctx,stroke.map(([dx,dy])=>[px+dx,py+dy]),color,1,false);
}

function etch(ctx,points,metal,closed=true) {
  outline(ctx,points,'#141f28',3,closed);
  outline(ctx,points,metal,1,closed);
}

function vein(ctx,px,py,dx,dy) {
  const crack=[[px,py],[px+dx*.25,py+dy*.48],[px+dx*.57,py+dy*.38],[px+dx,py+dy]];
  outline(ctx,crack,'#182a2a',1.2,false);
  outline(ctx,crack.map(([a,b])=>[a,b+1]),'#7892866e',.9,false);
}

export function drawRitualPlatform(ctx) {
  polygon(ctx,'#34434572',plate.map(([px,py])=>[px+2,py+5]));
  polygon(ctx,'#263338',plate.map(([px,py])=>[px,py+3]));
  polygon(ctx,'#516762',plate);
  outline(ctx,plate,'#2f4446',2);
  outline(ctx,plate.slice(3,7),'#778d7d',1,false);
  polygon(ctx,'#2e4243',terrace);
  outline(ctx,terrace,'#b29362',1.3);

  const sectors=['#3e5752','#435b53','#344d4c','#304748','#3c5551','#3e5652','#394f4b','#465952'];
  for(let i=0;i<8;i++) {
    const next=(i+1)%8;
    polygon(ctx,sectors[i],[terrace[i],terrace[next],chamber[next],chamber[i]]);
    detailLine(ctx,...terrace[i],...chamber[i],'#233738');
  }
  for(const side of [-1,1]) for(const top of [-1,1]) {
    const cloud=[[34,58],[42,58],[48,55],[45,52],[41,53],[44,54],[53,55],[59,52]]
      .map(([dx,dy])=>[x+side*dx,centerY+top*dy]);
    etch(ctx,cloud,'#a89b72',false);
  }
  etch(ctx,chamber,'#a88a5f');
  const floor=beveled(x,centerY,79,54,24);
  polygon(ctx,'#203638',floor);
  ctx.save();
  path(ctx,floor);
  ctx.clip();
  wash(ctx,x-25,centerY-22,102,78,'#577f7766');
  wash(ctx,x+33,centerY+26,88,64,'#111c32a3');
  const random=randomFrom(87593);
  for(let i=0;i<8;i++) {
    const py=centerY-64+i*17;
    pixel(ctx,x-84,py,168,1,'#152a2c83');
    pixel(ctx,x-84,py+1,168,1,'#89ad942d');
    for(let col=0;col<6;col++) pixel(ctx,x-94+col*34+i%2*17,py+2,1,15,'#152a2c65');
  }
  for(let i=0;i<185;i++) {
    const px=x-79+random()*158,py=centerY-54+random()*108;
    pixel(ctx,px,py,1+random()*3,1,i%3?'#a3bc9e28':'#12282b98');
  }
  for(const [dx,dy,m,n] of [[-70,-27,15,7],[57,-36,-14,9],[-69,27,13,12],[67,24,-17,10]]) {
    vein(ctx,x+dx,centerY+dy,m,n);
  }
  ctx.restore();

  arc(ctx,x,centerY,ringX+5,ringY+4,0,TAU,'#15272c',3);
  arc(ctx,x,centerY,ringX+5,ringY+4,0,TAU,'#938566',1);
  arc(ctx,x,centerY,ringX,ringY,0,TAU,'#557d72',1.25);
  arc(ctx,x,centerY,ringX-7,ringY-5,0,TAU,'#6f8b7d',1);
  for(let i=0;i<40;i++) {
    const a=i*TAU/40;
    detailLine(ctx,...onRing(a,ringX-4,ringY-3),...onRing(a,ringX-7,ringY-5),i%5===0?'#d2b980':'#6d8a78');
  }
  for(const {angle,point:[px,py],glyph} of stones) {
    const [ax,ay]=onRing(angle,ringX+2,ringY+2);
    detailLine(ctx,ax,ay,px,py,'#b09e77');
    diamond(ctx,px,py,8,8,'#12292b');
    diamond(ctx,px,py-1,7,7,'#988361');
    diamond(ctx,px,py-1,6,6,'#2c4748');
    traceGlyph(ctx,[px,py-1],glyph,'#b5d3a8');
  }

  const star=[0,2,4,1,3].map(index=>nodes[index].point);
  etch(ctx,star,'#5c8d82');
  arc(ctx,x,centerY,41,27,0,TAU,'#394e53',2);
  for(const {point:[px,py],tones} of nodes) {
    detailLine(ctx,px,py,x,centerY,'#617b79');
    diamond(ctx,px,py+1,7,5,'#162b34');
    diamond(ctx,px,py,6,4,tones[0]);
    diamond(ctx,px,py-1,4.2,2.8,tones[1]);
    pixel(ctx,px-1,py-2,2,1,tones[2]);
  }

  ellipse(ctx,'#14242a',x,centerY+2,24,15);
  arc(ctx,x,centerY,22,13,0,TAU,'#94865e',1.2);
  ellipse(ctx,'#35615d',x,centerY,17,9);
  for(let i=0;i<8;i++) {
    const a=i*TAU/8,dx=Math.cos(a),dy=Math.sin(a);
    const tip=[x+dx*17,centerY+dy*10];
    polygon(ctx,i%2?'#557c72':'#79968a',[[x,centerY],[x+dx*8-dy*3,centerY+dy*5+dx*2],tip,
      [x+dx*8+dy*3,centerY+dy*5-dx*2]]);
  }
  diamond(ctx,x,centerY,5,3,'#bde4bd');
}

function pulseAt(age) {
  if(age===undefined || age<awakeningReleaseAt || age>=awakeningDuration) return 0;
  const decay=(age-awakeningReleaseAt)/(awakeningDuration-awakeningReleaseAt);
  return Math.min(1,decay/.09)*(1-decay)**1.1;
}

function groundWisps(ctx,time,power) {
  for(let i=0;i<5;i++) {
    const angle=time*.37+i*TAU/5;
    const tint=i%2?'#74c8bc':'#b0a7cb';
    const opacity=.29+.14*Math.sin(time*.95+i*1.93)+power*.18;
    ctx.globalAlpha=opacity;
    for(let j=0;j<4;j++) {
      const a=angle-j*.057;
      const [px,py]=onRing(a,ringX-j*1.1,ringY-j*1.3);
      wash(ctx,px,py-2,7+j*2,3+j*.6,tint+'6c');
      if(j<2) pixel(ctx,px,py-2,2-j,1,tint);
    }
  }
  ctx.globalAlpha=1;
}

// Outside an awakening the array only drifts and breathes. It is redrawn into
// a copy a few times a second; an awakening is drawn live so its burst stays smooth.
const idleCache=createArtCache({left:x-86,top:centerY-61,width:172,height:122});

export function drawRitualArray(ctx,time,reduced,age) {
  if(reduced && age===undefined) return;
  if(age===undefined) {
    const frame=artFrame(time);
    idleCache(ctx,frame,g=>drawArray(g,artTime(frame),reduced,age));
    return;
  }
  drawArray(ctx,time,reduced,age);
}

function drawArray(ctx,time,reduced,age) {
  const gather=age===undefined?0:clamp(age/awakeningReleaseAt,0,1);
  const pulse=pulseAt(age);
  const power=age===undefined?0:gather*(age<awakeningReleaseAt?1:clamp((awakeningDuration-age)/1.1,0,1));
  ctx.save();
  path(ctx,chamber);
  ctx.clip();

  if(!reduced) {
    groundWisps(ctx,time,power);
    const lead=time*.65+gather*1.2;
    for(let i=0;i<4;i++) {
      const angle=lead+i*TAU/4,length=.32+power*.25;
      arc(ctx,x,centerY,ringX,ringY,angle,angle+length,'#68d6c986',2);
      arc(ctx,x,centerY,ringX,ringY,angle+length*.42,angle+length,'#d1f3cbbb',.9);
      const [px,py]=onRing(angle+length);
      pixel(ctx,px-1,py,2,1,'#f5ffdf');
    }
    for(let i=0;i<5;i++) {
      const angle=-time*.43+i*TAU/5;
      arc(ctx,x,centerY,ringX-7,ringY-5,angle,angle+.12,'#baa6d5a8',1);
    }
    if(power>0) {
      ctx.globalAlpha=power*.56;
      for(const {angle} of stones) {
        arc(ctx,x,centerY,ringX+5,ringY+4,angle-.17,angle+.17,'#b7e5b7',1.25);
      }
      ctx.globalAlpha=1;
    }
  }

  const clock=reduced?0:time;
  for(const [i,{angle,point:[px,py],glyph}] of stones.entries()) {
    const waking=clamp(gather*1.6-i*.10,0,1);
    const breathe=.19+.16*(1+Math.cos(clock*1.6-angle));
    ctx.globalAlpha=Math.min(.94,breathe+waking*power*.48+pulse*.27);
    if(!reduced) wash(ctx,px,py-1,12+pulse*5,9+pulse*3,'#95e3c779');
    traceGlyph(ctx,[px,py-1],glyph,'#edffe0');
  }
  ctx.globalAlpha=1;

  for(const [i,{point:[px,py],tones}] of nodes.entries()) {
    const phase=clock*1.78-i*1.21;
    const intensity=Math.min(1,.28+.18*Math.sin(phase)+power*.31+pulse*.5);
    ctx.globalAlpha=intensity;
    wash(ctx,px,py,11+pulse*5,7+pulse*3,tones[1]+'a0');
    diamond(ctx,px,py-1,3,2,tones[2]);
    if(!reduced && power>0) {
      const travel=(age*1.4+i/5)%1;
      const tx=px+(x-px)*travel,ty=py+(centerY-py)*travel;
      detailLine(ctx,px,py,tx,ty,tones[1]+'97');
      pixel(ctx,tx-1,ty,3,1,tones[2]);
    }
  }
  ctx.globalAlpha=1;
  wash(ctx,x,centerY,25+pulse*15,15+pulse*8,'#a4ffc855');
  if(pulse>0 && !reduced) {
    const expanding=clamp((age-awakeningReleaseAt)/.92,0,1);
    ctx.globalAlpha=pulse*.56;
    arc(ctx,x,centerY,20+57*expanding,11+42*expanding,0,TAU,'#d8f9d6',1.8);
  }
  ctx.restore();
}
