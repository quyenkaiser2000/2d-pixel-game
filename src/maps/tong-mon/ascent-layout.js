import {stairHalfWidthAt} from './island-layout.js';
import {plazaExtension} from './plaza-layout.js';

// Translate the whole mountain approach without stretching any flight or landing.
export const ascentY=y=>y+plazaExtension;
export const ascentCheek=12;
const stair=(x,top,bottom,width)=>({x,top:ascentY(top),bottom:ascentY(bottom),width,topWidth:width-12,run:9,worn:true,ascent:true});

export const entranceCourt={x:1531,y:ascentY(1909),w:338,h:123};
export const entranceGateY=entranceCourt.y+31;
export const ascentFlights=[stair(1700,1839,1913,88),stair(1558,1532,1783,94),stair(1700,1357,1474,102)];
export const ascentLandings=[
  {x:1485,y:ascentFlights[2].bottom,w:281,h:58,exits:[1700,1558],name:'Vọng Vân'},
  {x:1472,y:ascentFlights[1].bottom,w:291,h:56,exits:[1558,1700],name:'Tùng Nhai'}
];
export const climb=[
  [1700,1942],[1700,1807],[1558,1807],[1558,1501],[1700,1501],[1700,1357]
].map(([x,y])=>[x,ascentY(y)]);
export const ascentLamps=[1562,1838].map(x=>[x,ascentY(2017)]);

export const entranceSteps={x:1700,top:ascentY(2027),bottom:ascentY(2063),width:104,topWidth:90,run:12,painted:true};
export const sideEntryY=ascentY(1963);
export const courtDrop=22;

function courtBlocks(x,y) {
  const {x:left,y:back,w,h}=entranceCourt;
  const front=back+h,dx=Math.abs(x-entranceSteps.x);
  if(y<back-4 || y>entranceSteps.bottom || x<left-4 || x>left+w+4) return false;
  if(ascentLamps.some(([px,py])=>Math.hypot((x-px)/14,(y-py+3)/7)<1)) return true;
  if(y>=front) {
    const half=stairHalfWidthAt(entranceSteps,y);
    return dx>=half && (dx<half+10 || (y<front+courtDrop && dx<w/2-14));
  }
  if(y<back+5) return dx>=ascentFlights[0].width/2;
  const gap=w/2-dx;
  if(gap<3) return Math.abs(y-sideEntryY)>12;
  return gap+Math.min(y-back,front-y)<19;
}

export function overlapsAscent(left,top,right,bottom) {
  return [entranceCourt,...ascentLandings,...ascentFlights.map(({x,width,top,bottom})=>
    ({x:x-width/2-12,y:top,w:width+24,h:bottom-top}))].some(({x,y,w,h})=>
      left<x+w && right>x && top<y+h && bottom>y);
}

export function landingRails({x,y,w,h,exits}) {
  return [[y+4,exits[0]],[y+h-9,exits[1]]].flatMap(([py,gap])=>
    [[x+17,gap-56],[gap+56,x+w-17]].filter(([a,b])=>b-a>=16).map(([a,b])=>({a,b,y:py})));
}

export function inAscentLanding(x,y,pad=0) {
  return ascentLandings.some(landing=>x>=landing.x-pad && x<=landing.x+landing.w+pad &&
    y>=landing.y-pad && y<=landing.y+landing.h+pad);
}

export function onAscent(x,y) {
  if(ascentFlights.some(stair=>y>=stair.top && y<=stair.bottom && Math.abs(x-stair.x)<stairHalfWidthAt(stair,y))) {
    return true;
  }
  return inAscentLanding(x,y);
}

export function ascentBlocks(x,y) {
  if(courtBlocks(x,y)) return true;
  for(const landing of ascentLandings) {
    if(y<landing.y || y>landing.y+landing.h || x<landing.x || x>landing.x+landing.w) continue;
    const dx=Math.min(x-landing.x,landing.x+landing.w-x);
    const dy=Math.min(y-landing.y,landing.y+landing.h-y);
    if(dx<9 || dx+dy<23) return true;
    if(landingRails(landing).some(rail=>x>=rail.a && x<=rail.b && y>=rail.y && y<=rail.y+4)) return true;
    if(!inAscentLanding(x,y,-8) &&
      !landing.exits.some((exit,index)=>Math.abs(x-exit)<42 &&
        Math.abs(y-(landing.y+(index?landing.h:0)))<=8)) return true;
  }
  if(y>ascentY(1383) && y<ascentY(1880) && x>1305 && x<1940) return !onAscent(x,y);
  return ascentFlights.some(stair=>y>=stair.top && y<stair.bottom && !inAscentLanding(x,y) &&
    Math.abs(x-stair.x)>=stairHalfWidthAt(stair,y) && Math.abs(x-stair.x)<stairHalfWidthAt(stair,y)+ascentCheek);
}

// The last two entries are the signed tree scale (outward lean) and growth habit.
export const ascentShelves=[
  [1558,1418,60,47,-.7,'cascade'],[1803,1432,35,52,.59,'cloud'],
  [1449,1518,43,73,0],[1422,1586,61,89,-1.06,'ledge'],
  [1674,1610,39,69,.61,'cloud'],[1458,1661,42,56,0],
  [1648,1671,28,51,0],[1429,1711,46,67,-.63,'spire'],
  [1470,1760,35,49,0],[1799,1799,41,68,1.04,'ledge'],
  [1450,1833,40,36,-.79,'cascade'],[1560,1850,48,23,0]
].map(([x,y,...shape])=>[x,ascentY(y),...shape]);
