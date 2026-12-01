import {clamp} from '../engine/pixels.js';

export const snowWidth = 1500;
export const snowHeight = 950;
export const riverHalfWidth = 30;
export const frozenCrossings = [112, 790];

export const landmarks = [
  {type:'cave', x:112, y:120, rx:45, ry:22},
  {type:'shrine', x:600, y:90, rx:28, ry:13},
  {type:'outpost', x:1208, y:336, rx:54, ry:29}
];

export const trailSigns = [
  {type:'sign', x:482, y:291, boards:[['Hồ băng','↑'],['Trạm gác','→'],['Tuyết Lang','←']]},
  {type:'sign', x:567, y:132, boards:[['Miếu đá','↑'],['Hồ băng','→']]},
  {type:'sign', x:1075, y:249, boards:[['Thác băng','↑'],['Trạm gác','→']]},
  {type:'sign', x:177, y:231, boards:[['Hang sói','↑']]},
  {type:'sign', x:1260, y:397, boards:[['Suối cạn','↓']]}
];

const regions = [
  ['Hang Tuyết Lang',115,138,104,81],
  ['Miếu đá',602,83,73,55],
  ['Thác đóng băng',1120,152,77,67],
  ['Trạm gác bỏ hoang',1208,336,133,91],
  ['Suối cạn',1265,646,139,154],
  ['Đường ven sông',417,788,303,110],
  ['Lãnh địa Tuyết Lang',141,298,103,107],
  ['Bãi luyện kiếm',445,316,122,101],
  ['Rừng thông',857,410,234,132]
];

export function snowLocation(x,y) {
  const landmark=regions.find(([,cx,cy,rx,ry])=>((x-cx)/rx)**2+((y-cy)/ry)**2<1)?.[0];
  return landmark ?? (lakeEdge(x,y)<1.06?'Hồ đóng băng':'Rừng Tuyết');
}

export function onFrozenCrossing(y) {
  return frozenCrossings.some(crossing=>Math.abs(y-crossing)<=11);
}

export function lakeEdge(x,y) {
  if (x<620 || x>1180 || y<45 || y>295) return 2;
  const dx=(x-902+Math.sin(y*.049)*11)/246;
  const dy=(y-171+Math.sin(x*.027)*9+Math.max(0,x-1000)*.12)/101.2;
  return dx*dx+dy*dy;
}

export function dryCreekX(y) {
  return 1270+32*Math.sin((y-490)/56)+20*Math.sin(y/37);
}

export function dryCreekEdge(x,y) {
  if (y<502 || y>806 || x<1179 || x>1360) return 50;
  return Math.abs(x-dryCreekX(y))+Math.max(0,533-y,y-772)*.8;
}

export function createSnowTrails(riverX) {
  const north=riverX(frozenCrossings[0]), south=riverX(frozenCrossings[1]);
  const routes = [
    [[456,316],[469,283],[487,224],[520,164],[566,148],[620,156],[674,170],[710,184]],
    [[566,148],[593,121],[600,107]],
    [[143,292],[142,245],[137,211],[109,171],[112,145]],
    [[124,157],[166,115],[north-riverHalfWidth-15,112],[north+riverHalfWidth+15,112],[394,114],[455,98],[553,104],[600,107]],
    [[622,156],[669,104],[744,65],[833,54],[914,59],[980,73],[1032,119],[1067,150]],
    [[930,263],[997,270],[1060,263],[1128,239],[1178,262],[1191,300]],
    [[490,316],[557,309],[637,327],[741,371],[839,424],[947,435],[1051,410],[1138,371],[1207,374]],
    [[1207,374],[1259,410],[1240,478],[1269,532],[1242,602],[1293,680],[1257,762],[1220,812]],
    [[1220,812],[1101,851],[911,835],[736,797],[601,764],[460,781],
      [south+riverHalfWidth+15,790],[south-riverHalfWidth-15,790],[143,801],[107,730],[108,552],[125,439],[135,353],[143,292]]
  ];
  const segments = routes.flatMap(route=>route.slice(1).map(([x,y],index)=>{
    const [ax,ay]=route[index], dx=x-ax, dy=y-ay;
    return {ax,ay,dx,dy,lengthSquared:dx*dx+dy*dy,
      left:Math.min(ax,x)-44,right:Math.max(ax,x)+44,
      top:Math.min(ay,y)-44,bottom:Math.max(ay,y)+44};
  }));
  function distance(x,y) {
    let nearest=44*44;
    for (const segment of segments) {
      if (x<segment.left || x>segment.right || y<segment.top || y>segment.bottom) continue;
      const dx=x-segment.ax, dy=y-segment.ay;
      const t=clamp((dx*segment.dx+dy*segment.dy)/segment.lengthSquared,0,1);
      nearest=Math.min(nearest,(dx-t*segment.dx)**2+(dy-t*segment.dy)**2);
    }
    return Math.sqrt(nearest);
  }
  return distance;
}
