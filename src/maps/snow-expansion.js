import {arrivalCourt,eastStair,insideCourt,onArrivalSteps} from './snow-arrival-layout.js';
export {arrivalCourt,arrivalLamps} from './snow-arrival-layout.js';
import {bankWidth,riverX} from './snow-river.js';
import {clamp} from '../engine/pixels.js';
import {snowHuntSites,snowWildSites,chapterCamps,snowElite,sealRuin} from './snow-camp-layout.js';

export const snowWidth = 2600;
export const snowHeight = 1940;
export const riverHalfWidth = 30;
export const frozenCrossings = [112, 790, 1272, 1740];

export const snowPass = {x:1570,y:935,name:'Thiên Tuyết Quan'};
export const hotSpring = {x:2020,y:1160,rx:149,ry:75,name:'Ngọc Tuyền'};

export const landmarks = [
  {type:'shrine', x:600, y:90, rx:28, ry:13},
  {type:'outpost', x:1208, y:336, rx:54, ry:29}
];

export const trailSigns = [
  {type:'sign', x:554, y:271, boards:[['Hồ băng · Tuyết Lang','↑'],['Trạm gác','→']]},
  {type:'sign', x:518, y:123, boards:[['Miếu đá','↑'],['Hồ băng','→']]},
  {type:'sign', x:1075, y:249, boards:[['Thác băng','↑'],['Trạm gác','→']]},
  {type:'sign', x:1306, y:376, boards:[['Mỏ Hàn Tinh','→'],['Suối cạn','↓']]},
  {type:'sign', x:479, y:752, boards:[['Rừng Tùng Cổ','↓'],['Tuyết Quan','→']]},
  {type:'sign', x:1185, y:840, boards:[['Tuyết Quan','→'],['Trạm gác','↑']]},
  {type:'sign', x:1443, y:1057, boards:[['Mỏ Hàn Tinh','↑'],['Thung Bạch Chi','→'],['Tùng Cổ','←']]},
  {type:'sign', x:2325, y:939, boards:[['Ngọc Tuyền','↙'],['Bạch Chi','↓']]},
  {type:'sign', x:1275, y:1490, boards:[['Bạch Chi','→'],['Tùng Cổ','←']]}
];

const regions = [
  ...Object.values(chapterCamps).map(({sites:[s]})=>[s.name,s.x,s.y,109,83]),
  [snowElite.name,snowElite.x,snowElite.y,130,102],
  ...snowHuntSites.map(site=>[site.name,site.x,site.y,220,170]),
  ...[...snowWildSites,sealRuin].map(site=>[site.name,site.x,site.y,150,115]),
  [snowPass.name,snowPass.x,snowPass.y,203,176],
  [hotSpring.name,hotSpring.x,hotSpring.y,213,137],
  ['Đường tuần sơn',1510,1600,375,275],
  ['Vọng Tuyết Lĩnh',2240,500,315,370],
  ['Đồi Tuyết Trắng',115,138,104,81],
  ['Miếu đá',602,83,73,55],
  ['Thác đóng băng',1120,152,77,67],
  ['Trạm gác bỏ hoang',1208,336,133,91],
  ['Suối cạn',1265,646,139,154],
  ['Đường ven sông',417,788,303,110],
  ['Bờ Tây',141,298,103,107],
  ['Rừng thông',857,410,234,132]
];

export function snowLocation(x,y) {
  if(insideCourt(arrivalCourt,x,y,10) || onArrivalSteps(x,y)) return arrivalCourt.name;
  if(Math.abs(x-riverX(y))<bankWidth(y)+18) return Math.abs(y-292)<17?'Cầu tuần sơn':'Khe Sương Lam';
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

export function trailWidth(x,y) {
  return 15.6+2.15*Math.sin(.017*x+.023*y)+1.36*Math.cos(.039*x-.011*y);
}

export function snowRoutes(riverX) {
  const [north,south,ford,lower]=frozenCrossings.map(riverX);
  const bridge=riverX(292);
  return roundTurns([
    // Upper loop through the mine and the eastern flank of the pass.
    [[1259,410],[1350,391],[1453,332],[1596,325],[1673,406],[1740,543],[1850,592],
      [1967,574],[2088,478],[2133,356],[2258,357],[2379,470],[2384,589],[2326,687],[2262,775],[2268,931]],
    [[1740,543],[1712,627],[1689,707],[1583,790],[1570,872],
      [1570,935],[1570,1020],[1521,1113],[1414,1150],[1414,1232],[1359,1346],[1251,1459]],
    [[1220,812],[1335,785],[1434,807],[1570,872]],
    [[1570,1020],[1668,1024],[1810,992],[1972,976],[2080,929],[2183,901],[2268,931],
      [2304,1054],[2281,1168],[2286,1278],[2358,1440],[2347,1628]],
    [[1668,1024],[1774,1113],[1834,1214],[1888,1272],[1963,1415],[1937,1550],
      [2015,1571],[2125,1573],[2160,1609],[2161,1695],[lower+80,1740],[2091,1800],[2296,1746],[2347,1628]],
    // The long ice shelves are approached on dry land on both sides.
    [[1888,1272],[ford+55,1272],[ford-57,1272],[1751,1358],[1684,1498],
      [1568,1466],[1395,1498],[1251,1459],[1116,1470],[1061,1589],[1031,1719]],
    [[1684,1498],[1779,1511],[1783,1410],[1751,1358]],
    [[829,1684],[1031,1719],[1154,1734],[1350,1744],[1531,1679],[1684,1498]],
    [[lower+80,1740],[lower-37,1740],[1908,1812],[1814,1869],[1745,1866],[1655,1849],[1531,1679]],
    [[125,1314],[98,1517],[137,1682],[285,1762],[457,1721],[585,1696],[698,1594],[756,1618],[829,1684]],
    [[south-62,790],[552,884],[525,972],[577,1091],[530,1199],[431,1256],[310,1292],[125,1314]],
    [[530,1199],[603,1297],[758,1341],[912,1312],[976,1342],[1116,1470]],
    [[552,884],[693,910],[845,970],[936,1044],[1002,1114],[1037,1229],[976,1342]],
    [[143,801],[84,935],[107,1164],[125,1314]],
    // Arrival court, patrol bridge and woodland loop.
    [[456,316],[469,283],[487,224],[520,164],[566,148],[620,156],[674,170],[710,184]],
    [[566,148],[593,121],[600,114]],
    [[143,292],[bridge-51,292],[bridge+55,292],[347,303],[402,308],[445,316]],
    [[143,292],[106,241],[96,179],[110,145],[north-54,112],[north+53,112],[322,92],[417,111],[486,91],[553,104],[600,114]],
    [[622,156],[669,104],[744,65],[833,54],[914,59],[980,73],[1032,119],[1067,150]],
    [[930,263],[997,270],[1060,263],[1128,239],[1178,262],[1191,300]],
    [[490,316],eastStair.point(0,0),eastStair.point(1,0),[698,441],[803,480],[947,435],[1051,410],[1138,371],[1207,374]],
    [[1207,374],[1259,410],[1240,478],[1269,532],[1242,602],[1293,680],[1257,762],[1220,812]],
    [[1220,812],[1101,851],[911,835],[805,794],[south+61,790],[south-62,790],
      [460,792],[306,817],[143,801],[107,730],[108,552],[125,439],[135,353],[143,292]]
  ]);
}

// Road wear, tree clearance, paving and wheel marks all follow this line.
// Keep shared intersections and the straight approaches to crossings fixed.
function roundTurns(routes) {
  const uses=new Map();
  for(const route of routes) for(const p of route) {
    const key=p.join(',');
    uses.set(key,(uses.get(key)??0)+1);
  }
  return routes.map(route=>route.flatMap(([x,y],i)=>{
    if(!i || i===route.length-1 || uses.get(x+','+y)>1 ||
      Math.abs(x-riverX(y))<bankWidth(y)+60 || Math.abs(y-292)<12) return [[x,y]];
    const [a,b]=route[i-1],[c,d]=route[i+1];
    const l=Math.hypot(x-a,y-b),r=Math.hypot(x-c,y-d);
    const radius=Math.min(25,l*.3,r*.3);
    if(radius<6) return [[x,y]];
    return Array.from({length:5},(_,j)=>{
      const t=j/4,u=(1-t)**2*radius/l,v=t*t*radius/r;
      return [x+(a-x)*u+(c-x)*v,y+(b-y)*u+(d-y)*v];
    });
  }));
}

export function createSnowTrails(riverX) {
  const segments = snowRoutes(riverX).flatMap(route=>route.slice(1).map(([x,y],index)=>{
    const [ax,ay]=route[index], dx=x-ax, dy=y-ay;
    return {ax,ay,dx,dy,lengthSquared:dx*dx+dy*dy,
      left:Math.min(ax,x)-44,right:Math.max(ax,x)+44,
      top:Math.min(ay,y)-44,bottom:Math.max(ay,y)+44};
  }));
  // A local shortlist keeps both terrain baking and server placement independent
  // of the total number of trail segments.
  const cells=[], cols=Math.ceil(snowWidth/64);
  for(const s of segments) {
    for(let j=Math.max(0,s.top>>6);j<=s.bottom>>6;j++) {
      for(let i=Math.max(0,s.left>>6);i<=Math.min(cols-1,s.right>>6);i++) {
        (cells[j*cols+i]??=[]).push(s);
      }
    }
  }
  function distance(x,y) {
    let nearest=44*44;
    const near=cells[(y>>6)*cols+(x>>6)];
    if(!near) return 44;
    for (const segment of near) {
      if (x<segment.left || x>segment.right || y<segment.top || y>segment.bottom) continue;
      const dx=x-segment.ax, dy=y-segment.ay;
      const t=clamp((dx*segment.dx+dy*segment.dy)/segment.lengthSquared,0,1);
      nearest=Math.min(nearest,(dx-t*segment.dx)**2+(dy-t*segment.dy)**2);
    }
    return Math.sqrt(nearest);
  }
  return distance;
}
