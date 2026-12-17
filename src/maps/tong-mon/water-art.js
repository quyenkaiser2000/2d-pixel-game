import {clamp,detailLine,pixel,randomFrom} from '../../engine/pixels.js';
import {arc,TAU} from './inlay-art.js';
import {herbPond,libraryPond,swordPlaza,swordPondAt,swordRunoffX} from './island-layout.js';
import {drawArchiveWater} from './tang-van-pond.js';
import {createMoonSurface} from './moon-lake.js';
import {lakeBounds} from './moon-ripples.js';
import {herbHallCanalCrossing} from './herb-hall-layout.js';
import {drawHerbFountainRipples,drawHerbInletCurrent,herbPondLayer,herbWaterline} from './herb-pond-art.js';
import {herbChannels,herbGardenWaterCovers} from './herb-garden-layout.js';
import {drawCliffWater} from './cliff-waterfall.js';
import {drawSwordSpout} from './sword-spout.js';
import {swordPalette} from './van-kiem-palette.js';
import {drawPondKoi,pondFish} from './pond-koi.js';

// Routes are local to each pool. The southern ponds narrow considerably
// between the round training court and the rails above the spillways.
export const swordKoiPools=[
  {x:600,y:804,fish:[
    pondFish('sapphire',.84,21,.68,[
      [-43,-24],[-8,-34],[28,-24],[64,-28],[80,-18],[58,-3],[27,5],
      [-3,21],[-30,47],[-55,46],[-63,23],[-56,5],[-66,-9],[-68,-20]
    ]),
    pondFish('silver',.73,23,2.7,[
      [20,6],[-4,14],[-35,34],[-56,40],[-63,17],[-50,-4],[-56,-22],
      [-31,-35],[4,-28],[30,-12],[64,-21],[89,-27],[92,-13],[62,0]
    ])
  ]},
  {x:970,y:804,fish:[
    pondFish('silver',.91,19,4.3,[
      [-60,-27],[-19,-22],[10,-31],[48,-30],[65,-10],[54,13],[60,43],
      [34,59],[14,37],[21,12],[-13,4],[-42,-5],[-76,0],[-88,-19]
    ])
  ]},
  {x:594,y:989,fish:[
    pondFish('silver',.75,15,1.9,[
      [14,7],[27,18],[18,28],[-6,27],[-32,24],[-48,10],[-41,-10],[-14,-19],[3,-7]
    ])
  ]},
  {x:978,y:988,fish:[
    pondFish('sapphire',.76,16,5.6,[
      [24,-19],[53,-16],[61,6],[37,22],[11,17],[-24,27],[-47,22],[-24,5],[5,-3]
    ])
  ]}
];

const waterColors={
  sword:['#142a55',swordPalette.ice,'#e1f6ff'],
  jade:['#133e49','#7dc4b3','#d5f8df'],
  herb:['#214740','#83bba0','#ebf9ca']
};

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
  const edge=Array.from({length:w+1},(_,i)=>[x-w/2+i,y-1]);
  const mouth=edge.map(([u],i)=>[u,y+3.2+1.8*Math.sin(Math.PI*i/w)+.53*Math.cos(2*i)]);
  const drift=spout.x<swordPlaza.platform.x+swordPlaza.platform.w/2?-4:6;
  const launch=(x-swordRunoffX(spout,y-6))*5;
  const branches=[{crest:mouth,bank:edge,mid:x,end:y+length,drift,launch}];
  return {type:'waterfall',sword:true,x,y,w,width:w,length,h:26,edge,mouth,branches,drift,marginAt:land.marginAt};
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

export function drawSwordWaterfall(ctx,item,time,reduced) {
  if(item.spout) return drawSwordSpout(ctx,item,time,reduced);
  ctx.save();
  ctx.clip(item.airMask??=cascadeMask(item));
  drawCliffWater(ctx,item,time,reduced);
  ctx.restore();
}

function polygonMask(outline) {
  const mask=new Path2D();
  for(const [x,y] of outline) mask.lineTo(x,y);
  mask.closePath();
  return mask;
}

// Include room for the full tail swing and the wave expanding from a turn.
function swordWaterMask(surface) {
  const {x,y,w,h}=swordPlaza.platform;
  const mask=new Path2D();
  const left=Math.max(x,x+2*Math.floor((surface.x-surface.rx-36-x)/2));
  const right=Math.min(x+w,surface.x+surface.rx+36);
  for(let py=y;py<y+h;py+=2) {
    if(Math.abs(py-surface.y)>surface.ry+32) continue;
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

function drawSurface(ctx,surface,time,reduced=false) {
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
  if(surface.fish) drawPondKoi(ctx,x,y,surface.fish,reduced?surface.rest:time,reduced);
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
    // Full-length glints on the straight rills are single pixel runs.
    // Preserve the sampled ends on bends and short, fading segments.
    if((ax===bx || ay===by) && tail===5 && head===3) {
      pixel(ctx,Math.min(ax,bx),Math.min(ay,by),ax===bx?1:9,ay===by?1:9,colors[1]);
    } else detailLine(ctx,ax,ay,bx,by,colors[1]);
    pixel(ctx,x,y,1,1,colors[2]);
  }
  ctx.restore();
}

const swordSurfaces=swordKoiPools.map((pool,i)=>makeSurface({
  ...pool,rx:78,ry:53,sword:true,theme:'sword',count:19,rings:[[2,-2,4.5,24,pool.x*.001]],
  rest:[6,0,1,0][i]
}));

export function drawSwordPonds(ctx,x,y,w,h,time,reduced) {
  const p=swordPlaza.platform;
  if(x>p.x+p.w || y>p.y+p.h || x+w<p.x || y+h<p.y) return;
  for(const pond of swordSurfaces) {
    if(Math.abs(pond.x-x-w/2)>w/2+pond.rx+36 || Math.abs(pond.y-y-h/2)>h/2+pond.ry+32) continue;
    drawSurface(ctx,pond,time,reduced);
  }
}

export function createSectWater(pavilion) {
  const lake=createMoonSurface(pavilion);
  const basin=makeSurface({...herbPond,outline:herbWaterline,count:14,wide:8,rings:[]});
  // Extend the covered area to the projecting lip of the inlet.
  const intake={...herbHallCanalCrossing,w:herbHallCanalCrossing.w+2};
  const channels=herbChannels.map(({points,width,role})=>prepChannel(points,(width-2)*.45,role==='branch'?11:17,'herb',
    role==='overflow'?[intake]:herbGardenWaterCovers));
  function draw(ctx,x,y,w,h,time,reduced) {
    if(x<lakeBounds.x+lakeBounds.w && y<lakeBounds.y+lakeBounds.h &&
        x+w>lakeBounds.x && y+h>lakeBounds.y) lake.draw(ctx,time,reduced);
    const {x:u,y:v,rx,ry}=libraryPond;
    if(x<u+rx && x+w>u-rx && y<v+ry && y+h>v-ry) drawArchiveWater(ctx,time,reduced);
    if(reduced) return;
    if(Math.abs(basin.x-x-w/2)<=w/2+basin.rx && Math.abs(basin.y-y-h/2)<=h/2+basin.ry) drawSurface(ctx,basin,time);
    const pond=herbPondLayer.bounds;
    if(pond.x+pond.w>x && pond.x<x+w && pond.y+pond.h>y && pond.y<y+h) drawHerbInletCurrent(ctx,time);
    for(const channel of channels) {
      const {left,right,top,bottom}=channel.bounds;
      if(right>=x && left<=x+w && bottom>=y && top<=y+h) drawCurrent(ctx,channel,time);
    }
  }
  draw.dispose=lake.dispose;
  return draw;
}
