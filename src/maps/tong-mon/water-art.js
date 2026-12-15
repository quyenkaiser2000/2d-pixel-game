import {clamp,detailLine,pixel,randomFrom} from '../../engine/pixels.js';
import {arc,TAU,wash} from './inlay-art.js';
import {islandPools,libraryPondLamps,libraryPondWaterline,swordPlaza,swordPondAt,swordRunoffX} from './island-layout.js';
import {moonLake} from './moon-layout.js';
import {herbBrook,herbBrookCrossing} from './valley-layout.js';
import {herbHallCanalCrossing} from './herb-hall-layout.js';
import {drawHerbFountainRipples} from './herb-pond-art.js';
import {herbChannels,herbGardenWaterCovers} from './herb-garden-layout.js';
import {drawWaterfall as drawProceduralFall} from './van-kiem-art.js';
import {swordPalette} from './van-kiem-palette.js';

const waterColors={
  sword:['#142a55',swordPalette.ice,'#e1f6ff'],
  jade:['#133e49','#7dc4b3','#d5f8df'],
  herb:['#214740','#83bba0','#ebf9ca'],
  library:['#283852','#a4b8dd','#e3e8f4'],
  moon:['#172b52','#8ec1e2','#e1f3ff']
};

const cloudFall={width:64,height:158,lipX:32,lipY:6,drop:152,span:16};
const dragonJet={width:50,height:44,lipX:25,lipY:5,drop:25,span:8};
const loop=2, fps=30, columns=8;
const fraction=value=>value-Math.floor(value);

export function fitSwordCascade(land,spout) {
  const y=spout.edge,x=swordRunoffX(spout,y),w=16;
  const across=[x-w/2,x,x+w/2];
  let length=200, overCloud=false;
  for(let drop=8;drop<=length;drop+=2) {
    const air=across.every(px=>land.marginAt(px,y+drop)<1);
    if(air) overCloud=true;
    else if(overCloud) {
      length=drop;
      break;
    }
  }
  return {type:'waterfall',x,y,w,length,h:15,marginAt:land.marginAt};
}

function cascadeMask({x,y,length,marginAt}) {
  const mask=new Path2D(),reach=52;
  // Leave the lip over the source bank, then keep the drop behind the lower island.
  mask.rect(x-reach,y-15,reach*2,25);
  for(let py=y+10;py<y+length+13;py+=2) {
    let from;
    for(let px=x-reach;px<=x+reach;px+=2) {
      if(px<x+reach && marginAt(px+1,py+1)<1) from??=px;
      else if(from!==undefined) {
        mask.rect(from,py,px-from,2);
        from=undefined;
      }
    }
  }
  return mask;
}

export function drawSwordWaterfall(ctx,item,atlases,time,reduced) {
  const {x,y,w,length,spout,marginAt}=item;
  const image=spout?atlases?.swordSpout:atlases?.swordWaterfall;
  const sheet=spout?dragonJet:cloudFall;
  ctx.save();
  if(!spout) {
    if(marginAt) ctx.clip(item.airMask??=cascadeMask(item));
    wash(ctx,x,y+length*.36,17,length*.43,'#192f6475');
    // At this height the spray disappears into the cloud sea below the peaks.
    for(let i=0;i<5;i++) {
      const age=reduced?i/5:fraction(time*.36+i/5+x*.013);
      const drift=Math.sin(i*2.37)*age*26;
      const px=x+drift,py=y+length*(.79+age*.15);
      ctx.globalAlpha=.8*Math.sin(age*Math.PI);
      wash(ctx,px,py,14+age*27,5+age*10,'#d3e5ff68');
    }
    ctx.globalAlpha=1;
  }
  if(image) {
    const frame=reduced?10:Math.floor((time+x*.006)*fps)%(loop*fps);
    const sx=frame%columns*sheet.width,sy=Math.floor(frame/columns)*sheet.height;
    const scaleX=w/sheet.span,scaleY=length/sheet.drop;
    ctx.drawImage(image,sx,sy,sheet.width,sheet.height,x-sheet.lipX*scaleX,y-sheet.lipY*scaleY,
      sheet.width*scaleX,sheet.height*scaleY);
  } else {
    drawProceduralFall(ctx,item,reduced?0:time);
  }
  ctx.restore();
}

function polygonMask(outline) {
  const mask=new Path2D();
  for(const [x,y] of outline) mask.lineTo(x,y);
  mask.closePath();
  return mask;
}

// Each pool reuses just the part of the two-unit shoreline grid that its
// wavelets can touch. Include drift, the full streak and its trailing fleck.
function swordWaterMask(surface) {
  const {x,y,w,h}=swordPlaza.platform;
  const mask=new Path2D();
  const left=Math.max(x,x+2*Math.floor((surface.x-surface.rx-36-x)/2));
  const right=Math.min(x+w,surface.x+surface.rx+36);
  for(let py=y;py<y+h;py+=2) {
    if(Math.abs(py-surface.y)>surface.ry+10) continue;
    let start;
    for(let px=left;px<=right+2;px+=2) {
      if(px<right && swordPondAt(px+1,py+1)) start??=px;
      else if(start!==undefined) {
        mask.rect(start,py,px-start,2);
        start=undefined;
      }
    }
  }
  return mask;
}

function markCrest(ctx,x,y,radius,age,angle,skew,colors) {
  const [shade,light,glint]=colors;
  const radiusNow=1.5+radius*(1-(1-age)**2);
  const ry=radiusNow*skew;
  ctx.save();
  ctx.globalAlpha=Math.min(1,age*10)*(1-age)**1.5;
  arc(ctx,x,y+.9,radiusNow,ry,angle,angle+2.06,shade,2.1);
  arc(ctx,x,y,radiusNow,ry,angle-.08,angle+1.84,light,1.4);
  arc(ctx,x,y,radiusNow,ry,angle+.24,angle+.76,glint,.8);
  arc(ctx,x,y,radiusNow,ry,angle+Math.PI,angle+Math.PI+.76,light,.85);
  ctx.restore();
}

function makeSurface(spec) {
  const {x,y,rx,ry}=spec, random=randomFrom(x*17+y*159);
  const shine=Array.from({length:spec.count??18},()=>{
    const a=random()*TAU,shape=Math.sqrt(random())*.94;
    return {x:x+Math.cos(a)*rx*shape,y:y+Math.sin(a)*ry*shape,phase:random(),
      speed:.12+random()*.21,length:3+random()*(spec.wide??10)};
  });
  return {...spec,shine,colors:waterColors[spec.theme??'jade']};
}

function drawMoonReflection(ctx,pavilion,time) {
  const {image,x,y,w,h,anchor}=pavilion;
  const waterline=573, top=y+anchor-h-waterline;
  const rows=Math.ceil(h/4);
  ctx.save();
  ctx.translate(0,waterline);
  ctx.scale(1,-.82);
  for(let i=0;i<rows;i++) {
    const sy=Math.floor(i*image.height/rows),end=Math.floor((i+1)*image.height/rows);
    const swell=Math.sin(i*.29-time*1.5),chop=Math.sin(i*1.52+time*.7);
    const dx=swell*3.4+chop*1.8;
    ctx.globalAlpha=.13+(i/rows)*.17+(swell+1)*.029;
    ctx.drawImage(image,0,sy,image.width,end-sy,x-w/2+dx,top+i*h/rows,w,h/rows);
  }
  ctx.restore();
}

function drawLibraryReflections(ctx,time) {
  for(const [i,[lampX,lampY]] of libraryPondLamps.entries()) {
    const direction=i===0?1:-1;
    const x=lampX+(i===0?17:4),y=lampY+direction*10;
    wash(ctx,x,y+direction*5,12,17,'#e4bc7d48');
    for(let row=0;row<9;row++) {
      const phase=row*.81+time*1.65+i*2.3;
      const py=y+direction*row*2.2,px=x+Math.sin(phase)*2+row*(i===0?.68:-.15);
      const spread=2+row*.7+Math.sin(phase+1)*1.8;
      ctx.globalAlpha=(1-row/10)*(.49+Math.cos(phase)*.21);
      pixel(ctx,px-spread/2,py,spread,1,'#ecce9c');
      if(row%3===0) pixel(ctx,px-1,py-1,3,1,'#f8dfab');
    }
    ctx.globalAlpha=1;
  }
}

function drawSurface(ctx,surface,time,reduced) {
  const {x,y,rx,ry,outline,colors,shine,rings}=surface;
  if(!surface.mask) {
    if(surface.sword) surface.mask=swordWaterMask(surface);
    else if(outline) surface.mask=polygonMask(outline);
    else {
      surface.mask=new Path2D();
      surface.mask.ellipse(x,y,rx-2,ry-2,0,0,TAU);
    }
  }
  ctx.save();
  ctx.clip(surface.mask);
  if(surface.pavilion) drawMoonReflection(ctx,surface.pavilion,reduced?0:time);
  if(surface.theme==='library') drawLibraryReflections(ctx,reduced?0:time);
  if(reduced) {
    ctx.restore();
    return;
  }
  for(const patch of shine) {
    const age=fraction(time*patch.speed+patch.phase);
    const px=patch.x+(age-.5)*17,py=patch.y+Math.sin(age*TAU)*1.9;
    const pulse=Math.sin(Math.PI*age);
    const length=patch.length*(.4+.6*pulse);
    ctx.globalAlpha=.44*pulse*pulse;
    pixel(ctx,px,py+1,length,1,colors[0]);
    pixel(ctx,px-2,py,length,1,colors[1]);
    pixel(ctx,px+1,py,Math.max(2,length*.40),1,colors[2]);
    if(patch.phase>.77) pixel(ctx,px+length+2,py-1,length*.43,1,colors[1]);
  }
  ctx.globalAlpha=1;
  for(const [dx,dy,period,radius,phase] of rings) {
    const age=fraction(time/period+phase);
    markCrest(ctx,x+dx,y+dy,radius,age,.3+phase*2,.32,colors);
  }
  if(surface.theme==='herb') drawHerbFountainRipples(ctx,time);
  ctx.restore();
}

function prepChannel(points,halfWidth,speed,theme,covers=[]) {
  let length=0;
  const parts=points.slice(1).map(([bx,by],i)=>{
    const [x,y]=points[i],dx=bx-x,dy=by-y,span=Math.hypot(dx,dy);
    const part={x,y,ux:dx/span,uy:dy/span,from:length,to:length+span};
    length+=span;
    return part;
  });
  const random=randomFrom(parts[0].x*17+parts[0].y);
  const flecks=Array.from({length:Math.ceil(length/9)},()=>({phase:random(),lane:(random()-.5)*halfWidth}));
  const xs=points.map(([x])=>x),ys=points.map(([,y])=>y);
  const bounds={left:Math.min(...xs)-7,right:Math.max(...xs)+7,top:Math.min(...ys)-7,bottom:Math.max(...ys)+7};
  return {bounds,parts,length,speed,colors:waterColors[theme],covers,flecks};
}

function drawCurrent(ctx,channel,time) {
  const {parts,length,speed,colors,covers,flecks}=channel;
  ctx.save();
  for(const {phase,lane} of flecks) {
    const age=fraction(time*speed/length+phase),distance=age*length;
    const part=parts.find(item=>distance<item.to);
    const along=distance-part.from;
    if(along<2 || part.to-distance<2) continue;
    const {ux,uy}=part,x=part.x+ux*along-uy*lane,y=part.y+uy*along+ux*lane;
    const tail=Math.min(5,along-1),head=Math.min(3,part.to-distance-1);
    const ax=x-ux*tail,ay=y-uy*tail,bx=x+ux*head,by=y+uy*head;
    if(covers.some(({x,y,w,h})=>Math.max(ax,bx)>=x && Math.min(ax,bx)<=x+w &&
      Math.max(ay,by)>=y-1 && Math.min(ay,by)<=y+h+1)) continue;
    ctx.globalAlpha=(.34+.30*phase)*clamp(Math.min(distance,length-distance)/8,0,1);
    detailLine(ctx,ax,ay,bx,by,colors[1]);
    pixel(ctx,x,y,1,1,colors[2]);
  }
  ctx.restore();
}

export function createSectWater(pavilion) {
  const surfaces=[
    {x:2561,y:657,rx:163,ry:92,outline:moonLake,theme:'moon',count:40,wide:19,pavilion,
      rings:[[-79,-28,7.1,45,.16],[52,27,8.8,51,.54],[108,-17,5.9,34,.74]]},
    ...islandPools.map(pond=>pond.theme==='herb'
      ? {...pond,count:14,wide:8,rings:[]}
      : {...pond,outline:libraryPondWaterline,count:16,wide:9,rings:[[-22,-9,7.5,29,.22],[25,30,9.1,27,.61]]}),
    ...[[600,804],[970,804],[594,989],[978,988]].map(([x,y])=>({x,y,rx:78,ry:53,sword:true,theme:'sword',
      count:19,rings:[[2,-2,4.5,24,x*.001]]})),
    ...swordPlaza.spouts.map(({pool})=>({...pool,theme:'sword',count:6,wide:5,rings:[[0,0,1.15,13,.2],[0,0,1.15,13,.66]]}))
  ].map(makeSurface);
  const channels=[prepChannel(herbBrook,6,28,'herb',[herbBrookCrossing]),
    ...herbChannels.map(({points,width},i)=>prepChannel(points,(width-2)*.45,i<3?17:11,'herb',
      i===0?[herbHallCanalCrossing]:herbGardenWaterCovers)),
    ...swordPlaza.spouts.map(spout=>{
    const {pool,edge}=spout;
    const points=Array.from({length:Math.ceil((edge-pool.y)/8)+1},(_,i)=>{
      const y=Math.min(edge,pool.y+i*8);
      return [swordRunoffX(spout,y),y];
    });
    return prepChannel(points,6,52,'sword');
  })];
  return (ctx,x,y,w,h,time,reduced)=>{
    for(const surface of surfaces) {
      if(reduced && !surface.pavilion && surface.theme!=='library') continue;
      const {x:px,y:py,rx,ry}=surface;
      if(px+rx<x || px-rx>x+w || py+ry<y || py-ry>y+h) continue;
      drawSurface(ctx,surface,time,reduced);
    }
    if(reduced) return;
    for(const channel of channels) {
      const {left,right,top,bottom}=channel.bounds;
      if(right>=x && left<=x+w && bottom>=y && top<=y+h) drawCurrent(ctx,channel,time);
    }
  };
}
