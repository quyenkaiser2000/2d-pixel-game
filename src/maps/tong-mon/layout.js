import {bellArch,courtAxis,courtStairs,gatePavilions,greatGateY,insideCourt,
  hallRidge,mainHallWidth,mainHallY,skywalk,terraces} from './plaza-layout.js';

import {bridgeDistance,buildBridge,fitBridgeToBanks,onBridgeRail} from './bridges.js';
import {moonIslet,moonLandforms,moonPavilion,moonStairs} from './moon-layout.js';
import {islandCompounds} from './island-layout.js';

export const mapWidth=4210;
export const mapHeight=2100;
export const spawn=[1700,2020];
export const tangShift=800;

export const peaks=[
  {id:'thien-mon',name:'Thiên Môn Phong',x:1700,y:900,rx:507,ry:530,color:'#b4c998'},
  {id:'van-kiem',name:'Vấn Kiếm Phong',x:728,y:805,rx:427,ry:345},
  {id:'linh-duoc',name:'Linh Dược Phong',x:692,y:1575,rx:495,ry:330},
  {id:'tang-van',name:'Tàng Vân Phong',x:3395,y:565,rx:448,ry:335},
  {id:'tran-uyen',name:'Trấn Uyên Phong',x:2883,y:1360,rx:430,ry:360}
];

const mountainStair={x:1700,top:1358,bottom:1934,width:88,run:16,worn:true};
export const climb=[[mountainStair.x,mountainStair.bottom],[mountainStair.x,mountainStair.top]];
const {west,east,y:crossingY,width:crossingWidth}=skywalk;
const skywalkStart=west.x+20,skywalkEnd=east.x+east.w-20;
export const bridges=[
  {id:'west',label:'Cầu Vấn Kiếm',points:[[1012,916],[1195,913]],bend:[[1078,941],[1132,916]],width:48,
    entries:['meadow',null]},
  {id:'southwest',label:'Cầu Linh Dược',points:[[1040,1380],[1302,1260]],bend:[[1105,1333],[1200,1244]],width:46,
    entries:['herb',null]},
  {id:'west-loop',label:'Cầu Dược Cốc',points:[[785,1064],[760,1290]],bend:[[785,1119],[717,1221]],width:42,
    entries:['meadow','herb']},
  {id:'library',label:'Cầu Nguyệt Đài',points:[[2208,963],[2432,805]],
    bend:[[2321,963],[2336,861]],width:46,entries:[null,null],moonBank:'end'},
  {id:'moon-link',label:'Cầu Tàng Vân',points:[[2790,627],[3008,702]],bend:[[2882,604],[2926,699]],width:48,
    entries:[null,'library'],moonBank:'start'},
  {id:'shortcut',label:'Hành lang Thiên Vân',points:[[skywalkStart,crossingY],[skywalkEnd,crossingY]],
    bend:[[west.x+west.w,crossingY],[east.x,crossingY]],width:crossingWidth,entries:[null,null]},
  {id:'eastern',label:'Cầu Trấn Uyên',points:[[2098,1163],[2590,1130]],bend:[[2244,1160],[2438,1200]],width:52,
    entries:[null,'seal']},
  {id:'east-loop',label:'Cầu Vân Uyên',points:[[2674+tangShift,790],[2726,1089]],bend:[[3490,975],[3032,1016]],width:44,
    entries:['library','seal']}
].map(buildBridge);

export const roads=[
  {points:[[courtAxis,1358],[courtAxis,mainHallY]],width:79,stone:true},
  {points:[[1475,886],[1241,912],[1170,912]],width:26,stone:true},
  {points:[[1530,1217],[1360,1255],[1302,1260]],width:29,stone:true},
  {points:[[2122,961],[2221,963]],width:24,stone:true},
  {points:[[1990,1179],[2110,1162]],width:26,stone:true},
  {points:[[1012,916],[931,929],[785,918],[785,1064]],width:30},
  {points:[[1012,916],[1040,803],[1065,681],[994,614],[857,581],[671,583],[548,635],[475,825],[531,918]],width:18},
  {points:[[1040,1380],[950,1411],[891,1452],[891,1480]],width:26,surface:'herb'},
  {points:[[760,1290],[746,1390],[804,1432],[891,1452]],width:25,surface:'herb'},
  {points:[[602,1504],[682,1465],[804,1432]],width:22,surface:'herb'},
  {points:[[602,1504],[451,1476],[365,1533],[302,1661],[420,1756],[590,1792],[721,1780],[891,1757],[891,1736]],
    width:20,surface:'herb'},
  {points:[[3008,702],[2490+tangShift,746],[2510+tangShift,680],[2674+tangShift,790]],width:29,surface:'library'},
  {points:[[3080,676],[3070,569],[3130,451],[3270,397],[3438,353],[3628,357],[3742,449],[3718,600],[3545,731],[3480,750]],width:20,surface:'library'},
  {points:[[2590,1130],[2726,1089],[2820,1175],[2845,1270]],width:31,surface:'seal'},
  {points:[[2845,1388],[2744,1455],[2720,1535],[2797,1602],[2921,1640],[3082,1594],[3170,1500],[3127,1368],[3024,1329]],width:19,surface:'seal'}
];

export const stairs=[
  mountainStair,
  ...courtStairs,...moonStairs,...Object.values(islandCompounds).map(compound=>compound.stair)
];

export function stairAt(x,y) {
  return stairs.find(stair=>y>=stair.top && y<stair.bottom && Math.abs(x-stair.x)<stair.width/2);
}

export function stairPitch({top,bottom,run,painted}) {
  return painted?run:(bottom-top)/Math.max(1,Math.round((bottom-top)/run));
}

export const sites=[
  {type:'gate',x:1700,y:1940,width:184,style:'small',name:'Sơn Môn'},
  {type:'gate',x:courtAxis,y:greatGateY,width:325,style:'great',name:'Tông Môn'},
  {type:'hall',x:courtAxis,y:mainHallY,width:mainHallWidth,style:'citadel',name:'Thiên Môn Điện'},
  ...gatePavilions,
  bellArch,
  moonPavilion,
  islandCompounds.sword.hall,
  {type:'hall',x:610,y:1461,width:185,style:'herb',name:'Linh Dược Các'},
  islandCompounds.library.hall,
  {type:'seal',x:2845,y:1245,width:159,name:'Trấn Uyên'}
];

export const herbGarden={x:709,y:1456,w:364,h:293,axis:891};
const plotWidth=130,plotHeight=62;
const herbRows=[
  {id:'thanh-diep',name:'Thanh Diệp',y:1510},
  {id:'ngoc-lo',name:'Ngọc Lộ',y:1602},
  {id:'xich-chi',name:'Xích Chi',y:1694}
];
export const herbBeds=herbRows.flatMap(({y},kind)=>[-93,93].map(side=>
  ({x:herbGarden.axis+side,y,w:plotWidth,h:plotHeight,kind})));
export const herbs=herbRows.map((row,kind)=>({...row,kind,x:herbGarden.axis+(kind===1?17:-17)}));

export function herbBedAt(x,y,padding=0) {
  return herbBeds.some(bed=>Math.abs(x-bed.x)<bed.w/2+padding && Math.abs(y-bed.y)<bed.h/2+padding);
}
export const guides=[
  {id:'escort',name:'Đệ tử dẫn đường',x:1760,y:1973,style:'jade'},
  {id:'trainer',name:'Kiếm sư',x:695,y:871,style:'red'},
  {id:'elder',name:'Trưởng lão',x:1740,y:602,style:'gold'},
  {id:'herbalist',name:'Dược sư',x:595,y:1500,style:'jade'},
  {id:'librarian',name:'Thủ các',x:2535+tangShift,y:576,style:'violet'},
  {id:'warden',name:'Hộ pháp',x:2792,y:1195,style:'red'}
];
export const trainingLocations=[[752,924],[832,887],[795,980]];
export const runeLocations=[[2790,1285],[2900,1285],[2845,1354]];

export const signs=[
  {x:1618,y:2046,text:'↑ Đường lên Tông Môn'},
  {x:1765,y:1360,text:'↑ Cổng lớn'},
  {x:1197,y:895,text:'← Vấn Kiếm'},
  {x:1309,y:1265,text:'← Linh Dược'},
  {x:2196,y:927,text:'→ Nguyệt Đài · Tàng Vân'},
  {x:2078,y:1148,text:'→ Trấn Uyên'},
  {x:3025,y:679,text:'← Nguyệt Đài'},
  {x:798,y:1130,text:'↓ Linh Dược'},
  {x:854,y:1449,text:'Vườn Linh Dược'},
  {x:2748,y:1030,text:'↓ Trấn Uyên'}
];

const foothills={id:'foothills',name:'Sơn môn',x:1700,y:1990,rx:483,ry:262};
const ridgePockets=[
  {id:'foothills',x:1670,y:1730,rx:178,ry:252},
  {id:'foothills',x:1730,y:1550,rx:146,ry:215},
  {id:'thien-mon',x:1530,y:490,rx:255,ry:214},
  {id:'thien-mon',x:1840,y:422,rx:260,ry:204},
  hallRidge,
  {id:'thien-mon',x:2019,y:595,rx:174,ry:187},
  {id:'thien-mon',x:1700,y:1302,rx:225,ry:143},
  {id:'thien-mon',x:1274,y:1210,rx:106,ry:70},
  {id:'tran-uyen',x:2595,y:1133,rx:105,ry:83},
  {id:'tang-van',x:3035,y:714,rx:117,ry:95},
  {id:'van-kiem',x:775,y:1045,rx:141,ry:110}
];

export function segments(points) {
  return points.slice(1).map(([x,y],i)=>{
    const [ax,ay]=points[i], dx=x-ax,dy=y-ay,length=Math.hypot(dx,dy);
    return {ax,ay,x,y,dx,dy,length};
  });
}

function distanceToPath(x,y,sections) {
  let closest=Infinity;
  for (const {ax,ay,dx,dy,length} of sections) {
    const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/length**2));
    closest=Math.min(closest,(x-ax-dx*t)**2+(y-ay-dy*t)**2);
  }
  return Math.sqrt(closest);
}

const bands=[...roads,{points:climb,width:60}].map(({points,width})=>{
  const xs=points.map(([x])=>x), ys=points.map(([,y])=>y), reach=width+10;
  return {width,sections:segments(points),left:Math.min(...xs)-reach,right:Math.max(...xs)+reach,
    top:Math.min(...ys)-reach,bottom:Math.max(...ys)+reach};
});
function inBand(x,y,band) {
  return x>=band.left && x<=band.right && y>=band.top && y<=band.bottom;
}

const stoneGround=[...terraces.map(bounds=>({bounds,biome:1,rough:true})),
  {bounds:west,biome:1},{bounds:east,biome:6}];

function mountainDistance(x,y,form) {
  const {x:cx,y:cy,rx,ry}=form;
  const dx=(x-cx)/rx,dy=(y-cy)/ry;
  if (Math.abs(dx)>1.4 || Math.abs(dy)>1.4) return -80;
  const ridge=Math.sin(x*.026+y*.015)*.021+Math.sin(x*.047-y*.031)*.017;
  return (1-Math.hypot(dx,dy)+ridge)*Math.min(rx,ry);
}

const landStep=5, landColumns=Math.ceil(mapWidth/landStep)+1,landRows=Math.ceil(mapHeight/landStep)+1;
let landRaster;
function buildLandRaster() {
  const step=landStep,columns=landColumns,rows=landRows;
  const margins=new Int16Array(columns*rows), biomes=new Uint8Array(margins.length);
  const forms=[foothills,...peaks,...ridgePockets,...moonLandforms.map(form=>({...form,id:'moon'}))];
  const indices=new Map([foothills,...peaks,{id:'moon'}].map((peak,i)=>[peak.id,i]));
  for(let row=0;row<rows;row++) for(let col=0;col<columns;col++) {
    const x=col*step,y=row*step;
    let margin=-80, biome=0;
    for (const form of forms) {
      const distance=mountainDistance(x,y,form);
      if (distance>margin) {margin=distance;biome=indices.get(form.id);}
    }
    for(const {bounds:{x:left,y:top,w,h},biome:surface,rough} of stoneGround) {
      const dx=Math.max(left-x,x-left-w), dy=Math.max(top-y,y-top-h);
      if(dx>22 || dy>22) continue;
      const outside=Math.hypot(Math.max(0,dx),Math.max(0,dy));
      const rim=rough?12+Math.sin(x*.09+y*.074)*4+Math.sin(x*.16-y*.13)*2:2;
      const distance=rim-outside-Math.min(Math.max(dx,dy),0);
      if(distance>margin) {margin=distance;biome=surface;}
    }
    for (const band of bands) {
      if (!inBand(x,y,band)) continue;
      const edge=band.width+10-distanceToPath(x,y,band.sections);
      if (edge>margin) margin=edge;
    }
    const index=row*columns+col;
    margins[index]=Math.round(margin);
    biomes[index]=biome;
  }
  return {margins,biomes};
}

export function createLand(raster=landRaster??=buildLandRaster()) {
  const {margins,biomes}=raster;
  const step=landStep,columns=landColumns,rows=landRows;
  function indexAt(x,y) {
    return Math.min(rows-1,Math.max(0,Math.round(y/step)))*columns+
      Math.min(columns-1,Math.max(0,Math.round(x/step)));
  }
  function marginAt(x,y) {
    const px=Math.min(columns-1,Math.max(0,x/step)),py=Math.min(rows-1,Math.max(0,y/step));
    const col=Math.min(columns-2,Math.floor(px)), row=Math.min(rows-2,Math.floor(py));
    const xBlend=px-col,yBlend=py-row, i=row*columns+col;
    const near=margins[i]*(1-xBlend)+margins[i+1]*xBlend;
    const far=margins[i+columns]*(1-xBlend)+margins[i+columns+1]*xBlend;
    return near*(1-yBlend)+far*yBlend;
  }
  const crossings=bridges.map(bridge=>fitBridgeToBanks(bridge,marginAt));
  function bridgeAt(x,y,match) {
    return crossings.find(bridge=>{
      const {left,right,top,bottom}=bridge.bounds;
      return x>=left && x<=right && y>=top && y<=bottom && match(bridge,bridgeDistance(bridge,x,y));
    });
  }
  return {
    marginAt,
    // Structured clone sends these immutable samples to the terrain worker.
    raster,
    crossings,
    biomeAt:(x,y)=>biomes[indexAt(x,y)],
    onRoad:(x,y)=>bands.some(band=>inBand(x,y,band) && distanceToPath(x,y,band.sections)<band.width+9),
    bridgeAt:(x,y)=>bridgeAt(x,y,(bridge,{side})=>side<bridge.width/2-7),
    bridgeRailAt:(x,y)=>bridgeAt(x,y,(bridge,contact)=>onBridgeRail(bridge,contact)),
    nearBridge:(x,y)=>bridgeAt(x,y,(bridge,{side})=>side<bridge.width/2+16)
  };
}

export function zoneAt(x,y) {
  if(moonLandforms.some(form=>mountainDistance(x,y,form)>-2)) return moonIslet.name;
  if(terraces.some(terrace=>insideCourt(x,y,terrace,18))) return 'Thiên Môn Phong';
  if (y>1880 && x>1320 && x<2040) return 'Sơn môn';
  if (y>1370 && y<=1880 && x>1400 && x<1850) return 'Bậc đá lên núi';
  for (const peak of peaks) {
    if (mountainDistance(x,y,peak)>-5) return peak.name;
  }
  return 'Tông Môn';
}
