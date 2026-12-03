const stair=(x,top,bottom,width)=>({x,top,bottom,width,run:15,worn:true,ascent:true});

export const entranceCourt={x:1545,y:1909,w:310,h:101};
export const ascentFlights=[stair(1700,1839,1940,88),stair(1558,1532,1783,94),stair(1700,1357,1474,102)];
export const ascentLandings=[
  {x:1495,y:1474,w:271,h:58,exits:[1700,1558],name:'Vọng Vân'},
  {x:1492,y:1783,w:271,h:56,exits:[1558,1700],name:'Tùng Nhai'}
];
export const climb=[
  [1700,1942],[1700,1807],[1558,1807],[1558,1501],[1700,1501],[1700,1357]
];
export const ascentLamps=[[1572,1988],[1828,1988]];

export function overlapsAscent(left,top,right,bottom) {
  return [entranceCourt,...ascentLandings,...ascentFlights.map(({x,width,top,bottom})=>
    ({x:x-width/2-12,y:top,w:width+24,h:bottom-top}))].some(({x,y,w,h})=>
      left<x+w && right>x && top<y+h && bottom>y);
}

export function landingRails({x,y,w,h,exits}) {
  return [[y+4,exits[0]],[y+h-9,exits[1]]].flatMap(([py,gap])=>
    [[x+13,gap-56],[gap+56,x+w-13]].filter(([a,b])=>b-a>=12).map(([a,b])=>({a,b,y:py})));
}

export function inAscentLanding(x,y,pad=0) {
  return ascentLandings.some(landing=>x>=landing.x-pad && x<=landing.x+landing.w+pad &&
    y>=landing.y-pad && y<=landing.y+landing.h+pad);
}

export function onAscent(x,y) {
  if(ascentFlights.some(stair=>y>=stair.top && y<=stair.bottom && Math.abs(x-stair.x)<stair.width/2)) {
    return true;
  }
  return inAscentLanding(x,y);
}

export function ascentBlocks(x,y) {
  for(const landing of ascentLandings) {
    if(y<landing.y || y>landing.y+landing.h || x<landing.x || x>landing.x+landing.w) continue;
    if(landingRails(landing).some(rail=>x>=rail.a && x<=rail.b && y>=rail.y && y<=rail.y+4)) return true;
    if(!inAscentLanding(x,y,-8) &&
      !landing.exits.some((exit,index)=>Math.abs(x-exit)<42 &&
        Math.abs(y-(landing.y+(index?landing.h:0)))<=8)) return true;
  }
  if(y>1383 && y<1880 && x>1305 && x<1940) return !onAscent(x,y);
  return ascentFlights.some(stair=>y>=stair.top && y<stair.bottom && !inAscentLanding(x,y) &&
    Math.abs(Math.abs(x-stair.x)-stair.width/2-4)<5);
}
