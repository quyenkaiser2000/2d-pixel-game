import {storySolids} from './story-layout.js';

export const mapWidth=2600;
export const mapHeight=1940;
export const spawn=[1310,1848];
export const pavilionAnchor=[407,1508];

export const cliffBase=[
  [0,262],[90,277],[182,246],[279,256],[350,226],[451,236],[552,264],[642,234],
  [738,221],[820,218],[914,244],[1007,227],[1100,224],[1214,254],[1323,227],
  [1408,233],[1474,240],[1517,230],[1572,250],[1620,227],[1667,228],[1748,244],
  [1856,261],[1960,235],[2043,259],[2134,231],[2209,246],[2316,232],[2390,232],
  [2458,265],[2531,244],[2600,263]
];

export function cliffFootAt(x) {
  const index=cliffBase.findIndex(([right])=>right>x);
  if(index===0) return cliffBase[0][1];
  if(index===-1) return cliffBase.at(-1)[1];
  const [left,y]=cliffBase[index-1],[right,next]=cliffBase[index];
  return y+(next-y)*(x-left)/(right-left);
}

// Inlets, peninsulas and shoals are shared by render, walking and water effects.
export const shoreline=[
  [23,297],[100,264],[188,266],[284,257],[388,221],[487,234],[579,258],
  [687,228],[792,215],[898,224],[961,269],[1018,310],[1124,328],[1213,309],
  [1290,275],[1347,286],[1388,315],[1436,308],[1465,277],[1482,252],[1536,219],[1648,214],[1752,236],[1854,242],
  [1959,240],[2060,256],[2198,249],[2320,245],[2475,264],[2574,299],
  [2577,424],[2558,545],[2581,659],[2569,809],[2523,877],[2479,943],[2510,1017],
  [2568,1088],[2582,1240],[2550,1370],[2579,1456],[2571,1646],[2547,1783],
  [2453,1858],[2327,1887],[2197,1882],[2085,1849],[1973,1865],[1864,1901],
  [1730,1905],[1628,1886],[1535,1864],[1467,1842],[1390,1810],[1324,1793],[1258,1804],
  [1193,1841],[1090,1882],[969,1899],[835,1887],[731,1853],[639,1850],[532,1877],
  [382,1898],[245,1887],[130,1862],[42,1786],[28,1644],[49,1511],[21,1394],
  [39,1255],[27,1101],[51,977],[28,835],[47,710],[34,587],[25,448]
];

export const islands=[
  [[291,1469],[322,1417],[369,1397],[427,1402],[468,1429],[513,1437],[557,1429],[586,1457],
    [565,1484],[507,1509],[473,1548],[428,1574],[367,1565],[324,1532]],
  [[1921,1274],[1958,1231],[2025,1225],[2078,1243],[2134,1239],[2169,1263],[2122,1294],
    [2084,1328],[2022,1352],[1968,1339],[1926,1316],[1894,1304]],
  [[871,804],[905,758],[960,736],[1023,748],[1065,779],[1124,788],[1109,826],
    [1041,836],[1000,863],[936,867],[894,844]],
  [[1653,667],[1689,638],[1754,635],[1792,651],[1823,678],[1801,707],[1743,739],
    [1683,725],[1650,702],[1628,688]]
];

export const fallsShelf=[[1280,269],[1323,249],[1370,239],[1438,239],[1483,245],
  [1465,277],[1436,308],[1388,315],[1347,286],[1290,275]];
export const dock=[[1222,1866],[1231,1826],[1264,1808],[1362,1805],[1390,1823],[1401,1869],
  [1373,1893],[1254,1893]];
export const dockSteps=[[1267,1814],[1267,1778],[1351,1778],[1351,1814]];
export const dryShapes=[...islands,dock];

export const deepChannels=[
  [[459,522],[539,451],[667,420],[785,439],[871,475],[923,513],[897,561],[810,594],[695,582],
    [618,601],[531,588]],
  [[1737,387],[1898,377],[2034,416],[2148,474],[2254,531],[2318,612],[2317,701],[2284,767],
    [2211,799],[2116,784],[2053,723],[2078,665],[2038,604],[1907,571],[1817,538],[1722,475]],
  [[1528,810],[1620,839],[1683,902],[1774,931],[1883,927],[2002,950],[2090,1010],
    [2066,1080],[1959,1119],[1842,1086],[1735,1081],[1637,1131],[1558,1109],[1511,1032],[1482,926]],
  [[219,952],[338,891],[481,872],[597,919],[633,974],[598,1033],[527,1060],[449,1058],
    [348,1083],[257,1054],[216,1031]],
  [[694,1392],[754,1339],[883,1325],[975,1347],[1044,1396],[1055,1463],[1002,1498],
    [892,1482],[805,1506],[715,1478]],
  [[1711,1574],[1830,1517],[1964,1523],[2080,1586],[2135,1647],[2090,1704],[1966,1720],
    [1850,1676],[1742,1694],[1690,1647]]
];

export const falls=[
  {x:1507,top:104,bottom:242,width:31,phase:1.3},
  {x:1572,top:57,bottom:264,width:77,phase:0},
  {x:1656,top:120,bottom:241,width:23,phase:2}
];

export const trees=[
  {kind:'willow',x:331,y:1482,scale:1.05,seed:10},
  {kind:'blossom',x:499,y:1477,scale:1.04,seed:32},
  {kind:'willow',x:1990,y:1304,scale:1.1,seed:53},
  {kind:'blossom',x:2099,y:1278,scale:.95,seed:35},
  {kind:'willow',x:956,y:813,scale:1.17,seed:37},
  {kind:'blossom',x:1010,y:804,scale:.87,seed:12},
  {kind:'willow',x:1756,y:682,scale:.92,seed:42},
  {kind:'blossom',x:1037,y:282,scale:1.05,seed:61},
  {kind:'willow',x:1167,y:292,scale:1.42,seed:19},
  {kind:'blossom',x:1240,y:276,scale:.92,seed:77},
  {kind:'willow',x:1443,y:1883,scale:1.05,seed:83},
  {kind:'blossom',x:1179,y:1887,scale:1,seed:15},
  {kind:'willow',x:2518,y:946,scale:.98,seed:50},
  {kind:'willow',x:23,y:1137,scale:.83,seed:14}
];

export function inside(x,y,points) {
  let hit=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++) {
    const [ax,ay]=points[i],[bx,by]=points[j];
    if((ay>y)!==(by>y) && x<(bx-ax)*(y-ay)/(by-ay)+ax) hit=!hit;
  }
  return hit;
}

export function waterAt(x,y) {
  return inside(x,y,shoreline) && y>=cliffFootAt(x) && !dryShapes.some(shape=>inside(x,y,shape));
}

export function waterDepthAt(x,y) {
  if(!waterAt(x,y)) return 0;
  return deepChannels.some(shape=>inside(x,y,shape)) ? 2 : 1;
}

export function movementSpeedAt(x,y) {
  const depth=waterDepthAt(x,y);
  return depth===2 ? .65 : depth===1 ? .8 : 1;
}

export function canWalk(x,y,flight=false) {
  if(x<16 || x>mapWidth-16 || y>mapHeight-14 || y<cliffFootAt(x)+4) return false;
  if(x>pavilionAnchor[0]-51 && x<pavilionAnchor[0]+51 && y>pavilionAnchor[1]-39 && y<pavilionAnchor[1]-4) return false;
  return flight===true || !(trees.some(tree=>{
    const dx=(x-tree.x)*.75,dy=y-tree.y;
    return dx*dx+dy*dy<(9*tree.scale)**2;
  }) || storySolids.some(rock=>((x-rock.x)/rock.rx)**2+((y-rock.y)/rock.ry)**2<1));
}

export function zoneAt(x,y) {
  if(y<379 && x>884 && x<1748) return 'Chân Thác Liên Vũ';
  if(y>1750 && x>1130 && x<1485) return 'Bến Liễu';
  if(x<620 && y>1350 && y<1625) return 'Bãi Vọng Liên';
  if(waterDepthAt(x,y)===2) return 'Lạch Nước Sâu';
  return 'Bãi Sen Liên Vụ';
}
