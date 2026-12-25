import {randomFrom} from '../engine/pixels.js';
import {arrivalLamps,hotSpring, snowPass, trailSigns} from './snow-expansion.js';
import {seededClearings} from './snow-camp-layout.js';

// Horizontal runs describe connected outcrops. Thickness is the footprint
// on the ground plane, distinct from the height of the visible rock face.
const ranges=[
  [1820,186,215,58,238],[2078,190,220,75,301],[2315,212,196,74,254],[2528,308,149,88,324],
  [2480,789,154,68,173],[2167,654,165,54,59],
  [1446,580,136,55,115],[1364,939,135,46,89],[1754,929,120,40,114],
  [2026,1087,132,36,87],[2480,1277,160,61,148],[2245,1604,67,34,76],
  [1577,1323,141,49,118],[1200,1303,92,40,94],
  [794,684,196,56,130],[721,1128,108,48,120],[538,1486,142,44,49],
  [765,1832,222,57,118],[1328,1892,196,53,100],[2060,1650,93,32,67],
  [2446,1852,181,77,218],[10,611,49,33,68]
];

export function springRadius(x,y) {
  const u=(x-hotSpring.x)/hotSpring.rx,v=(y-hotSpring.y)/hotSpring.ry;
  const t=Math.atan2(v,u);
  return Math.sqrt(u*u+v*v)/(1+.059*Math.cos(3*t)-.052*Math.sin(5*t)+.024*Math.cos(9*t));
}

// Keep all art-dependent decisions out of generation. Both the node server
// and the browser must get exactly the same footprints, even after a rejoin.
export function valleyLayout() {
  const objects=[], solids=[];
  function add(type,x,y,rx,ry,more={}) {
    const item={type,x,y,rx,ry,...more};
    objects.push(item);
    if(rx) solids.push(item);
    return item;
  }
  for(const [x,y,rx,ry,height] of ranges) {
    add('crag',x,y,rx,ry,{height,cullWidth:rx+34,cullHeight:height+ry+56,cullBelow:ry+36});
  }
  const {x,y}=snowPass;
  add('gate',x,y,0,0,{name:snowPass.name,cullWidth:128,cullHeight:157});
  for(const side of [-1,1]) {
    solids.push({x:x+side*58,y,rx:14,ry:10});
    for(const [dx,dy] of [[52,71],[69,121]]) add('beacon',x+side*dx,y+dy,7,5);
  }
  add('area',hotSpring.x,hotSpring.y,hotSpring.rx+3,hotSpring.ry+3,
    {name:hotSpring.name,cullWidth:192,cullHeight:147,cullBelow:114});
  const trees=[
    [64,358,.92,1],[383,156,.86,-1],[970,329,.82,1],[1348,289,1.06,1],
    [683,599,1,1],[981,768,.91,-1],[364,760,1,1],[313,1240,1.18,1],
    [1750,346,.86,-1],[2101,326,1.08,1],[1502,309,.85,-1],[2311,532,1.07,-1],
    [1385,996,1.04,-1],[1750,986,.98,1],[1769,1190,.91,-1],[1885,1101,1.1,1],
    [2198,1110,1.06,1],[2111,1256,.71,1],[2257,1341,1.33,1],[2010,1408,.92,-1],
    [895,1394,1.63,1],[776,1474,.98,-1],[1109,1538,.94,1],[704,1698,1.13,-1],
    [1153,1663,.87,-1],[1728,1778,.44,-1],[2195,1699,1.13,1],[393,1695,.84,-1]
  ];
  for(const [u,v,size,lean] of trees) {
    const kind=u===895?'elder':(v>1030 && u>1700 || u===383 || u===841?'plum':'rime');
    add('frostTree',u,v,11*size,7*size,{size,kind,lean,cullWidth:146*size,cullHeight:178*size});
  }
  for(const [u,v,size] of [[1817,320,.9],[1933,298,1.6],[2019,481,.83],[1830,503,.47],
    [2051,303,.63],[1678,258,1.01],[2158,534,.81],[2485,446,1.21],[2391,852,.54],
    [1364,230,.6],[1194,189,.52],[669,639,.46],[1623,829,.41],[1647,1383,.51],[1228,1350,.45],
    [1135,992,.56],[1285,974,.75],[1301,1093,.42]]) {
    add('vein',u,v,24*size,9*size,{size,cullHeight:94*size,cullBelow:27*size});
  }
  for(const [u,v] of [...arrivalLamps,[419,754],[1284,839],[1088,462],[1691,381],
    [2013,374],[2231,932],[1942,1287],[2103,1552],[1735,1552],[1030,1478],[846,1475],
    [617,1268],[394,1766],[596,914],[650,360],[938,395]]) {
    add('beacon',u,v,6,4);
  }
  const clearings=[
    ...seededClearings.map(({x,y})=>[x,y,126,96]),[1570,958,184,177],
    [2020,1160,197,130],[1175,383,102,84],
    [640,480,34,38],[314,413,35,31],[202,290,29,42],[445,328,133,89],
    ...trailSigns.map(({x,y})=>[x,y,39,49])
  ];
  function reserved(x,y,pad=0) {
    for(const [u,v,rx,ry] of clearings) {
      if(Math.abs(x-u)<rx+pad && ((x-u)/(rx+pad))**2+((y-v)/(ry+pad))**2<1) return true;
    }
    for(const o of solids) {
      const r=o.rx+pad+16;
      if(Math.abs(x-o.x)<r && ((x-o.x)/r)**2+((y-o.y)/(o.ry+pad+12))**2<1) return true;
    }
    return false;
  }
  const sightlines=[
    ...trailSigns.map(o=>[o.x,o.y,35]),
    ...objects.filter(o=>o.type==='beacon').map(o=>[o.x,o.y,10]),
    // Reserve the projected crown, not just the root, south of each pack.
    ...seededClearings.map(o=>[o.x,o.y+55,80]),
    [235,292,59],[346,286,51],[660,188,54],[1190,408,68],[445,348,68],[600,93,32]
  ];
  function coversView(x,y,size) {
    return sightlines.some(([u,v,w])=>y>v-8 && y-v<size*101 &&
      Math.abs(x-u)<w+size*33);
  }
  return {objects,solids,reserved,coversView};
}

// Hold the horizon steady through each clearing. The wide part of the view
// starts on the approach, before the gate finial or ancient crown reaches it.
const vistas=[
  [snowPass.x,snowPass.y+66,114,90,145,.18,.145],
  [hotSpring.x,hotSpring.y+63,155,89,130,.115,.09],
  [895,1464,131,99,162,.29,.18],
  [1208,375,85,50,105,.09,.06],
  [934,168,207,104,122,.12,0],
  [1970,399,155,77,135,.115,.065]
];

export function snowFraming({x,y}) {
  let wide=0,lookUp=0;
  for(const [cx,cy,rx,ry,blend,zoom,look] of vistas) {
    const dx=Math.max(0,Math.abs(x-cx)-rx),dy=Math.max(0,Math.abs(y-cy)-ry);
    if(dx>=blend || dy>=blend) continue;
    const t=Math.max(0,1-Math.hypot(dx,dy)/blend);
    const weight=t*t*(3-2*t);
    wide=Math.max(wide,weight*zoom);
    lookUp=Math.max(lookUp,weight*look);
  }
  return {scene:1-wide,lookUp};
}

// A uniform index also keeps diagonal and mount-speed sweeps cheap.
export function obstacleQuery(obstacles,width,height) {
  const cols=Math.ceil(width/64),rows=Math.ceil(height/64);
  const bins=Array.from({length:cols*rows},()=>[]);
  for(const item of obstacles) {
    const {x,y,rx,ry}=item,margin=item.type==='area'?25:3;
    for(let j=Math.max(0,(y-ry-margin)>>6);j<=Math.min(rows-1,(y+ry+margin)>>6);j++) {
      for(let i=Math.max(0,(x-rx-margin)>>6);i<=Math.min(cols-1,(x+rx+margin)>>6);i++) {
        bins[j*cols+i].push(item);
      }
    }
  }
  return (x,y,flight)=>{
    for(const item of bins[(y>>6)*cols+(x>>6)]) {
      if(item.type==='area') {
        if(!flight && springRadius(x,y)<1.035) return true;
        continue;
      }
      if(flight && item.type==='rock') continue;
      if(((x-item.x)/(item.rx+3))**2+((y-item.y)/(item.ry+3))**2<1) return true;
    }
    return false;
  };
}

export function placeWildRocks(addRock,allowed) {
  const rand=randomFrom(8248);
  for(let i=0;i<220;i++) {
    const x=23+rand()*2544,y=38+rand()*1860;
    if(allowed(x,y)) addRock(x,y,.57+rand()*.79);
  }
}
