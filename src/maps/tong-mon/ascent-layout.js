const stair=(x,top,bottom,width)=>({x,top,bottom,width,run:15,worn:true,ascent:true});

export const entranceCourt={x:1545,y:1909,w:310,h:101};
export const ascentFlights=[stair(1700,1814,1942,88),stair(1558,1504,1810,94),stair(1700,1357,1506,102)];
export const ascentLandings=[
  {x:1495,y:1474,w:271,h:58,exits:[1700,1558],name:'Vọng Vân'},
  {x:1492,y:1783,w:271,h:56,exits:[1558,1700],name:'Tùng Nhai'}
];
export const climb=[
  [1700,1942],[1700,1807],[1558,1807],[1558,1501],[1700,1501],[1700,1357]
];
export const ascentLamps=[
  [1572,1988],[1828,1988],[1650,1861],[1750,1861],
  [1506,1705],[1610,1641],[1506,1555],[1758,1420]
];
export const entranceWalls=[
  {a:1518,b:1644,y:1942},{a:1756,b:1882,y:1942}
];

export function inAscentLanding(x,y,pad=0) {
  return ascentLandings.some(landing=>x>=landing.x-pad && x<=landing.x+landing.w+pad &&
    y>=landing.y-pad && y<=landing.y+landing.h+pad);
}

export function onAscent(x,y) {
  if(ascentFlights.some(stair=>y>=stair.top && y<=stair.bottom && Math.abs(x-stair.x)<stair.width/2)) {
    return true;
  }
  return inAscentLanding(x,y,-7);
}

export function ascentBlocks(x,y) {
  if(entranceWalls.some(wall=>x>=wall.a && x<=wall.b && y>=wall.y-9 && y<=wall.y+1)) return true;
  for(const landing of ascentLandings) {
    if(x<landing.x+14 || x>landing.x+landing.w-14) continue;
    if(y>=landing.y+3 && y<=landing.y+10 && Math.abs(x-landing.exits[0])>53) return true;
    const bottom=landing.y+landing.h;
    if(y>=bottom-11 && y<=bottom-5 && Math.abs(x-landing.exits[1])>53) return true;
  }
  if(y>1383 && y<1880 && x>1305 && x<1940) return !onAscent(x,y);
  return ascentFlights.some(stair=>y>=stair.top && y<stair.bottom && !inAscentLanding(x,y) &&
    Math.abs(Math.abs(x-stair.x)-stair.width/2-4)<5);
}
