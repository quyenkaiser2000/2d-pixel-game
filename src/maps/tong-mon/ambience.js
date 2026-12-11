import {canvas,detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {ascentFlights,ascentLamps,entranceCourt} from './ascent-layout.js';
import {beveled,outline,path,wash,TAU} from './inlay-art.js';
import {astrolabe,moonLake,moonLights,moonWaterAt} from './moon-layout.js';
import {peakInlays,peakMotes} from './peak-inlays.js';
import {ritual,ritualPondOutline,ritualPonds} from './plaza-layout.js';
import {drawRitualPlatform} from './ritual-array.js';

const gateBounds={x:1370,y:1725,w:660,h:375};
const ritualBounds={x:1395,y:825,w:610,h:305};
const moonBounds={x:2280,y:438,w:585,h:440};
const groveBanks=[[1502,1910,33],[1468,1956,22],[1501,1991,19],[1529,1882,22],
  [1858,1883,34],[1880,1943,19],[1916,1980,29],[1875,2013,20],[1765,2040,21],[1620,2060,24]];

function gardenBank(ctx,land,x,y,radius,seed) {
  const random=randomFrom(seed);
  for(let i=0;i<58;i++) {
    const a=random()*TAU,d=Math.sqrt(random())*radius;
    const px=x+Math.cos(a)*d,py=y+Math.sin(a)*d*.74;
    if(land.marginAt(px,py)<7 || land.onRoad(px,py)) continue;
    const size=2+random()*4;
    ellipse(ctx,'#203f30a0',px+1,py+1,size+2,2);
    detailLine(ctx,px,py,px-size*.5,py-size,'#376748',2);
    detailLine(ctx,px,py,px+size*.65,py-size*.7,'#91ac65');
    pixel(ctx,px-1,py-size*.55,2,2,'#bdd184');
    if(i%6!==0) continue;
    pixel(ctx,px-2,py-size-1,4,2,'#ce9952');
    pixel(ctx,px,py-size-2,2,2,'#ffe39c');
  }
}

function drawGateGround(ctx,land) {
  const {x,y,w,h}=entranceCourt;
  wash(ctx,1510,1955,152,132,'#163f3d85');
  wash(ctx,1910,1960,140,139,'#163f3d85');
  for(const [i,[px,py,radius]] of groveBanks.entries()) gardenBank(ctx,land,px,py,radius,4181+i*41);

  const apron=beveled(x+w/2,y+h*.50,w/2-9,h/2-7,13);
  outline(ctx,apron,'#243f3d80',3);
  outline(ctx,beveled(x+w/2,y+h*.50,w/2-13,h/2-10,12),'#e2c68a78');

  const runner=beveled(1700,1973,43,26,9);
  polygon(ctx,'#274b466c',runner);
  outline(ctx,runner,'#cdb478b0',2);
  outline(ctx,beveled(1700,1973,39,22,8),'#d8c99856');
  const crest=[[1700,1956],[1728,1973],[1700,1990],[1672,1973]];
  polygon(ctx,'#315954',crest);
  outline(ctx,crest,'#e6c98a',1.5);
  outline(ctx,[[1687,1974],[1695,1968],[1700,1971],[1707,1964],[1714,1974],[1700,1980]],'#f0d69c',1.5,false);
  for(const side of [-1,1]) {
    for(let n=0;n<4;n++) {
      const px=1700+side*(55+16*n),py=1973;
      outline(ctx,[[px-5,py],[px,py-3],[px+5,py],[px,py+3]],'#cfba82b0');
    }
  }
  for(const flight of ascentFlights) {
    if(flight.top<gateBounds.y) continue;
    const {x:axis,top,bottom,width}=flight;
    for(const side of [-1,1]) {
      const edge=axis+side*(width/2-6);
      pixel(ctx,edge-1,top,3,bottom-top,'#3959549c');
      pixel(ctx,edge,top,1,bottom-top,'#deca927f');
    }
  }
  for(const [px,py] of ascentLamps) wash(ctx,px,py,44,20,'#eab66c9a');
  wash(ctx,1670,1944,41,27,'#efbd737f');
  wash(ctx,1730,1944,41,27,'#efbd737f');
}

function waterRim(ctx,pond) {
  outline(ctx,ritualPondOutline(pond,3),'#293f41a8',3);
  outline(ctx,ritualPondOutline(pond,5),'#c2af79ba');
  ctx.save();
  path(ctx,ritualPondOutline(pond,7));
  ctx.clip();
  wash(ctx,pond.x-28,pond.y-65,105,136,'#479d95a0');
  wash(ctx,pond.x+40,pond.y+39,92,118,'#101e475d');
  const random=randomFrom(pond.x);
  for(let i=0;i<33;i++) {
    const x=pond.x-64+random()*128,y=pond.y-93+random()*186;
    detailLine(ctx,x-2,y+2,x+6+random()*20,y,i%3?'#a4dfc83f':'#d4e9bc50');
  }
  ctx.restore();
}

function drawRitualGround(ctx) {
  const {x}=ritual;
  for(const pond of ritualPonds) waterRim(ctx,pond);
  for(const side of [-1,1]) {
    const px=x+side*97;
    pixel(ctx,px-3,868,6,206,'#5b77735c');
    pixel(ctx,px,868,1,206,'#f1d08d9c');
    for(const py of [887,923,1020,1056]) {
      const tile=beveled(px,py,7,5,3);
      polygon(ctx,'#3c646270',tile);
      outline(ctx,tile,'#c6b586');
    }
  }
  drawRitualPlatform(ctx);
}

function drawMoonGround(ctx) {
  ctx.save();
  path(ctx,moonLake);
  ctx.clip();
  wash(ctx,2572,624,182,122,'#1b355dbe');
  wash(ctx,2654,626,108,113,'#9cbdf04f');
  const random=randomFrom(6931);
  for(let i=0;i<88;i++) {
    const px=2414+random()*304,py=579+random()*161;
    if(!moonWaterAt(px,py)) continue;
    pixel(ctx,px,py,3+random()*17,1,i%5?'#a2c8e149':'#d6e5ed80');
  }
  ctx.restore();
  outline(ctx,moonLake,'#cde0dd90',1.4);
  for(const [px,py] of moonLights) wash(ctx,px,py,24,12,'#f3d69f7d');
  wash(ctx,astrolabe.x,astrolabe.y-61,47,46,'#83d8ef79');
  for(const [px,py] of [[2428,690],[2676,714],[2710,668],[2474,591]]) {
    for(let i=0;i<3;i++) {
      const tx=px+i*6,ty=py+Math.sin(i*3)*4;
      ellipse(ctx,'#2c606c',tx,ty,4,2);
      ellipse(ctx,'#85b3ad',tx-1,ty-1,3,1);
      if(i===1) {
        pixel(ctx,tx-2,ty-4,4,2,'#d6bdda');
        pixel(ctx,tx,ty-5,1,2,'#f4eadf');
      }
    }
  }
}

function motes(ctx,x,y,rx,ry,color,count,time) {
  ctx.save();
  for(let i=0;i<count;i++) {
    const a=i*2.399,r=Math.sqrt((i+1)/count);
    const px=x+Math.cos(a)*rx*r+Math.sin(time*.54+a)*8;
    const py=y+Math.sin(a)*ry*r+Math.sin(time*.85+a)*5;
    ctx.globalAlpha=.23+.34*(.5+.5*Math.sin(a+time*.85));
    pixel(ctx,px,py,i%7===0?2:1,1,color);
    if(i%7===0) pixel(ctx,px-1,py-1,1,3,color+'75');
  }
  ctx.restore();
}

function overlaps(view,bounds) {
  return view.x<bounds.x+bounds.w && view.x+view.w>bounds.x &&
    view.y<bounds.y+bounds.h && view.y+view.h>bounds.y;
}

export function createSectAmbience(land) {
  const layers=[
    ...peakInlays,
    {bounds:gateBounds,paint:ctx=>drawGateGround(ctx,land)},
    {bounds:ritualBounds,paint:drawRitualGround},
    {bounds:moonBounds,paint:drawMoonGround}
  ].map(layer=>({...layer,image:null}));
  const particles=[...peakMotes,[1702,1940,178,82,'#fff2ad',21],[2580,629,245,133,'#d9f8ff',23]]
    .map(spec=>{
      const [x,y,rx,ry]=spec;
      return {spec,bounds:{x:x-rx-8,y:y-ry-5,w:2*rx+16,h:2*ry+10}};
    });
  function drawGround(ctx,x,y,w,h,time,reduced) {
    const view={x,y,w,h};
    for(const layer of layers) {
      const {bounds}=layer;
      if(!overlaps(view,bounds)) continue;
      if(!layer.image) {
        layer.image=canvas(bounds.w,bounds.h);
        const art=layer.image.getContext('2d');
        art.translate(-bounds.x,-bounds.y);
        layer.paint(art);
      }
      ctx.drawImage(layer.image,bounds.x,bounds.y);
      if(!reduced) layer.motion?.(ctx,time);
    }
    if(reduced) return;
    for(const {spec,bounds} of particles) {
      if(overlaps(view,bounds)) motes(ctx,...spec,time);
    }
  }
  return {drawGround};
}
