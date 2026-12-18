import {field} from './terrain-field.js';
import {bellArch,courtAxis,courtCrossings,courtSigns,courtStairs,gatePavilions,greatGateWidth,greatGateY,insideCourt,
  hallRidge,mainHallWidth,mainHallY,plazaExtension,ritual,skywalk,terraces} from './plaza-layout.js';

import {bridgeDistance,buildBridge,fitBridgeToBanks,onBridgeRail} from './bridges.js';
import {moonFlight,moonIslet,moonPavilion,moonTerrainMargin} from './moon-layout.js';
import {islandCompounds,libraryExit,libraryGardenSteps,libraryStairFlights,sealGate,sealNorthStair,sealTerraceStair,stairHalfWidthAt,
  swordExitStair,swordStairFlights} from './island-layout.js';
import {ascentFlights,ascentLandings,ascentY,climb,entranceGateY,entranceSteps} from './ascent-layout.js';
import {herbHall,herbHallFlights} from './herb-hall-layout.js';
import {herbGarden,herbGardenTiers} from './herb-garden-layout.js';
import {towerRidge,towerStair} from '../../tower/site.js';

export {climb} from './ascent-layout.js';
export {herbBeds,herbBedAt,herbChannels,herbGarden,herbs,herbSupply} from './herb-garden-layout.js';

export const mapWidth=4210;
// The southern cliff and cloud sea leave room to center the arrival camera.
export const mapHeight=2560+plazaExtension;
export const spawn=[1700,ascentY(1986)];
export const tangShift=800;

export const peaks=[
  {id:'thien-mon',name:'Thiên Môn Phong',x:1700,y:900,rx:507,ry:530,color:'#b4c998'},
  {id:'van-kiem',name:'Vấn Kiếm Phong',x:728,y:805,rx:427,ry:345},
  {id:'linh-duoc',name:'Linh Dược Phong',x:692,y:1575,rx:495,ry:330},
  {id:'tang-van',name:'Tàng Vân Phong',x:3395,y:565,rx:448,ry:335},
  {id:'tran-uyen',name:'Trấn Uyên Phong',x:2875,y:1375,rx:470,ry:392}
];

const {west,east,y:crossingY,width:crossingWidth}=skywalk;
const skywalkStart=west.x+20,skywalkEnd=east.x+east.w-20;
export const bridges=[
  {id:'thong-thien',label:'Cầu Thanh Mộc',points:[courtCrossings.tower,[towerRidge.x-120,towerRidge.y-35]],
    bend:[[courtCrossings.tower[0],greatGateY+100],[towerRidge.x-171,towerRidge.y-235]],width:48,entries:[null,null]},
  {id:'west',label:'Cầu Vấn Kiếm',points:[[1012,916],[1195,913]],bend:[[1078,941],[1132,916]],width:48,
    entries:['meadow',null]},
  {id:'southwest',label:'Cầu Linh Dược',points:[[1040,1380],courtCrossings.herb],bend:[[1102,1337],[1140,1254]],width:46,
    entries:['herb',null]},
  {id:'west-loop',label:'Cầu Dược Cốc',points:[[785,1150],[760,1290]],bend:[[785,1190],[735,1245]],width:42,
    entries:['meadow','herb']},
  {id:'library',label:'Cầu Nguyệt Đài',points:[[2208,963],[2432,805]],
    bend:[[2321,963],[2336,861]],width:46,entries:[null,null],moonBank:'end'},
  {id:'moon-link',label:'Cầu Tàng Vân',points:[[2790,627],[3008,702]],bend:[[2882,604],[2926,699]],width:48,
    entries:[null,'library'],moonBank:'start'},
  {id:'shortcut',label:'Hành lang Thiên Vân',points:[[skywalkStart,crossingY],[skywalkEnd,crossingY]],
    bend:[[west.x+west.w,crossingY],[east.x,crossingY]],width:crossingWidth,entries:[null,null]},
  {id:'eastern',label:'Cầu Trấn Uyên',points:[courtCrossings.seal,[2590,1130]],bend:[[2274,1181],[2438,1200]],width:52,
    entries:[null,'seal'],endApron:true},
  {id:'east-loop',label:'Cầu Vân Uyên',points:[[2674+tangShift,790],[2726,1089]],bend:[[3490,975],[3032,1016]],width:44,
    entries:['library','seal']}
].map(buildBridge);

export const roads=[
  {points:[[courtAxis,greatGateY+24],[courtAxis,mainHallY]],width:79,stone:true},
  {points:[[1475,886],[1241,912],[1170,912]],width:26,stone:true},
  {points:[[1530,1297],[1330,1297],courtCrossings.herb],width:29,stone:true},
  {points:[[2122,961],[2221,963]],width:24,stone:true},
  {points:[[1990,1183],courtCrossings.seal],width:26,stone:true},
  {points:[[1012,916],[918,921],[785,921],[785,1150]],width:30},
  // The two bridges meet above the planting terraces. Both ends of the
  // central aisle lead to the same circuit without crossing the beds.
  {points:[[1040,1380],[973,1406],[919,1424],[845,1427],[766,1431],[herbGarden.axis,1465]],
    width:26,surface:'herb',approach:'southwest'},
  {points:[[760,1290],[749,1330],[751,1374],[733,1417],[herbGarden.axis,1465],[herbGarden.axis,herbGarden.y+35]],
    width:25,surface:'herb',approach:'west-loop'},
  {points:[[herbGarden.axis,1465],[643,1463],[574,1470],[558,1497],[550,1503],[herbHall.x,1503],
    [herbHall.x,herbHallFlights.at(-1).bottom]],width:23,surface:'herb'},
  {points:[[herbHall.x,1503],[herbHall.x,1539],[444,1539],[380,1539],[317,1567],[279,1612],[276,1658],
    [334,1699],[412,1746],[482,1793],[591,1829],[herbGarden.axis,1832],[herbGarden.axis,herbGarden.y+herbGarden.h-9]],
    width:18,surface:'herb',trail:true,loop:'spring'},
  {points:[[919,1424],[941,1465],[942,1515],[921,1582],[908,1650],[910,1717],[911,1761],[897,1796],
    [853,1809],[770,1830],[herbGarden.axis,1832]],width:17,surface:'herb',trail:true,loop:'orchard'},
  {points:[[3008,702],[3022,702],[3474,716],[3474,779],[2674+tangShift,790]],width:20,surface:'library'},
  {points:[[3474,716],[3500,636],[3500,555]],width:25,surface:'library'},
  {points:[[3143,706],[3141,591],[3150,521],[3190,519],[3278,519],[3357,519],[3388,546],[3415,576],[3500,576]],width:16,surface:'library'},
  {points:[[3121,591],[3141,591]],width:15,surface:'library'},
  {points:[[3474,716],[3593,710],[3635,710],[3654,725.6]],width:15,surface:'library'},
  {id:'archive-circuit',points:[[3121,591],[3067,591],[3040,564],[3044,490],[3106,440],[3174,405],[3270,388],
    [3438,366],[3628,380],[3742,449],[3767,585],[3750,654],[3715,695],[3721,722],[3699,736],[3670,736],[3654,725.6]],
    width:19,surface:'library'},
  {points:[[2590,1130],[2670,1112],[2750,1116],[2810,1145],[2838,1180],[2845,1212]],width:31,surface:'seal'},
  {points:[[2726,1089],[2752,1110],[2770,1124]],width:28,surface:'seal'}
];

export const stairs=[
  ...ascentFlights,entranceSteps,
  ...courtStairs,moonFlight,...swordStairFlights,swordExitStair,...libraryStairFlights,libraryExit,libraryGardenSteps,...herbHallFlights,
  ...herbGardenTiers.map(({stair})=>stair),
  sealTerraceStair,sealNorthStair,towerStair
];

export function stairAt(x,y) {
  return stairs.find(stair=>y>=stair.top && y<stair.bottom &&
    Math.abs(x-stair.x)<stairHalfWidthAt(stair,y));
}

export function stairPitch({top,bottom,run}) {
  const length=bottom-top;
  return length/Math.max(1,Math.round(length/run));
}

export const stairRiserHeight=pitch=>Math.min(pitch-1,Math.max(2,Math.round(pitch*.42)));

// Match the rounded boundaries used by drawMasonryFlight, including flights
// whose length is not an integer multiple of the requested tread depth.
export function stairTreadAt(stair,y) {
  const pitch=stairPitch(stair),offset=y-stair.top;
  const row=Math.ceil((Math.floor(offset)+.5)/pitch)-1;
  const top=stair.top+Math.round(row*pitch),end=stair.top+Math.round((row+1)*pitch);
  const riser=stairRiserHeight(end-top);
  return {top,end,riser,nose:stair.reverse?top+riser:end-riser};
}

export const sites=[
  {type:'gate',x:1700,y:entranceGateY,width:226,style:'small',name:'Sơn Môn'},
  {type:'gate',x:courtAxis,y:greatGateY,width:greatGateWidth,style:'great',name:'Tông Môn'},
  {type:'hall',x:courtAxis,y:mainHallY,width:mainHallWidth,style:'citadel',name:'Thiên Môn Điện'},
  ...gatePavilions,
  bellArch,
  moonPavilion,
  islandCompounds.sword.hall,
  herbHall,
  islandCompounds.library.hall,
  sealGate
];

export const guides=[
  {id:'escort',name:'Đệ tử dẫn đường',x:1795,y:ascentY(1970),style:'jade'},
  {id:'smith',name:'Thợ rèn Tần Thiết',x:931,y:955,style:'gold'},
  {id:'trainer',name:'Kiếm sư',x:662,y:943,style:'red'},
  {id:'elder',name:'Trưởng lão',x:1740,y:602,style:'gold'},
  {id:'herbalist',name:'Dược sư',x:herbHall.x+118,y:herbHall.y+27,style:'jade'},
  {id:'librarian',name:'Thủ các',x:3490,y:573,style:'violet'},
  {id:'instructor',name:'Giáo tập Nội môn',x:1780,y:931,style:'gold'},
  {id:'warden',name:'Hộ pháp',x:sealGate.x-116,y:sealGate.y+3,style:'red'}
];
export const spiritStone = {id:'spirit-stone', type:'spirit-stone', x:ritual.x, y:ritual.y, h:136, w:118, label:'Đá Thử Linh'};
export const interactionRadius = 38;
export const danElder={id:'dan-elder',name:'Trưởng lão Đan Phòng',style:'gold',x:450,y:1485};
export const nearDanElder=(map,point)=>map==='tong-mon' && point && Math.hypot(point.x-danElder.x,point.y-danElder.y)<interactionRadius;
export const trainingLocations=[[690,868],[785,852],[880,868]];
export const runeLocations=[[2740,1330],[2950,1330],[2845,1462]];

export const signs=[
  {x:981,y:953,text:'Xưởng rèn',mountain:true,singlePost:true},
  {x:1585,y:ascentY(2122),text:'↑ Đường lên Tông Môn',mountain:true},
  {x:1496,y:ascentY(1790),text:'← Bậc Tùng Nhai',mountain:true,singlePost:true},
  {x:1550,y:ascentY(1480),text:'Vọng Vân →',mountain:true},
  ...courtSigns,
  {x:3045,y:675,text:'← Nguyệt Đài',mountain:true,singlePost:true},
  {x:3401,y:795,text:'↓ Trấn Uyên',mountain:true,singlePost:true},
  {x:840,y:1136,text:'↓ Linh Dược',mountain:true,singlePost:true},
  {x:herbGarden.axis+112,y:1358,text:'↓ Vườn Linh Dược',mountain:true,singlePost:true}
];

const foothills={id:'foothills',name:'Sơn môn',x:1700,y:ascentY(2001),rx:393,ry:163};
const southShelf={...foothills,y:ascentY(2024),rx:415,ry:186};
const ridgePockets=[
  towerRidge,
  {id:'van-kiem',x:1000,y:1035,rx:135,ry:92},
  {id:'van-kiem',x:575,y:1060,rx:160,ry:85},
  {id:'van-kiem',x:785,y:1105,rx:190,ry:78},
  {id:'foothills',x:1648,y:ascentY(1873),rx:240,ry:137},
  {id:'foothills',x:1536,y:ascentY(1638),rx:169,ry:209},
  {id:'foothills',x:1622,y:ascentY(1504),rx:200,ry:105},
  {id:'foothills',x:1710,y:ascentY(1407),rx:119,ry:116},
  {id:'thien-mon',x:1530,y:490,rx:255,ry:214},
  {id:'thien-mon',x:1840,y:422,rx:260,ry:204},
  hallRidge,
  {id:'thien-mon',x:2019,y:595,rx:174,ry:187},
  {id:'thien-mon',x:1700,y:ascentY(1302),rx:225,ry:143},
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
  const xs=points.map(([x])=>x), ys=points.map(([,y])=>y);
  return {width,sections:segments(points),left:Math.min(...xs)-width,right:Math.max(...xs)+width,
    top:Math.min(...ys)-width,bottom:Math.max(...ys)+width};
});
function inBand(x,y,band,padding=0) {
  return x>=band.left-padding && x<=band.right+padding && y>=band.top-padding && y<=band.bottom+padding;
}

const stoneGround=[...terraces.map(bounds=>({bounds,biome:1,rough:true})),
  ...ascentLandings.map(bounds=>({bounds,biome:0})),
  {bounds:west,biome:1},{bounds:east,biome:6}];

function mountainDistance(x,y,form) {
  const {x:cx,y:cy,rx,ry}=form;
  // Keep the ravine open opposite the west wall. The southeast spur
  // broadens gradually to support the root bed and the tree's nameplate.
  const eastBank=form.id==='linh-duoc' && x>cx;
  const recess=eastBank ? 42*Math.max(0,1-((y-1540)/166)**2)**2 : 0;
  const spur=eastBank ? 102*Math.max(0,1-((y-1795)/151)**2)**2 : 0;
  const dx=(x-cx)/(rx-recess+spur),dy=(y-cy)/ry;
  if (Math.abs(dx)>1.4 || Math.abs(dy)>1.4) return -80;
  const ridgeY=form.id==='foothills' ? y-plazaExtension : y;
  const ridge=Math.sin(x*.026+ridgeY*.015)*.021+Math.sin(x*.047-ridgeY*.031)*.017;
  return (1-Math.hypot(dx,dy)+ridge)*Math.min(rx,ry);
}

const landStep=5, landColumns=Math.ceil(mapWidth/landStep)+1,landRows=Math.ceil(mapHeight/landStep)+1;
let landRaster;
function buildLandRaster() {
  const step=landStep,columns=landColumns,rows=landRows;
  const margins=new Int16Array(columns*rows), biomes=new Uint8Array(margins.length);
  const plantingMargins=new Map();
  const forms=[foothills,...peaks,...ridgePockets];
  const indices=new Map([foothills,...peaks,{id:'moon'}].map((peak,i)=>[peak.id,i]));
  for(let row=0;row<rows;row++) for(let col=0;col<columns;col++) {
    const x=col*step,y=row*step;
    // Sample erosion in the original mountain coordinates to keep the cliff silhouette.
    const localY=y-plazaExtension;
    let margin=-80, biome=0;
    for (const form of forms) {
      const distance=mountainDistance(x,y,form);
      // Blend the eastern shoulders of the two landings into the narrow ridge.
      if(form.id==='foothills' && biome===0 && x>1630 && x<1850 && localY>1510 && localY<1810) {
        const influence=Math.min(1,(x-1630)/55,(1850-x)/55,(localY-1510)/60,(1810-localY)/55);
        const radius=68*influence;
        const overlap=Math.max(0,radius-Math.abs(distance-margin));
        margin=Math.max(margin,distance)+overlap*overlap/(4*radius);
      } else if (distance>margin) {margin=distance;biome=indices.get(form.id);}
    }
    const bankMargin=margin;
    if(localY>1830 && x>1240 && x<2160) margin=Math.max(margin,mountainDistance(x,y,southShelf));
    if(biome===0 && localY>1350 && x>1270 && x<2130 && Math.abs(margin)<36) {
      const blend=Math.min(1,(36-Math.abs(margin))/23,(localY-1350)/70,(x-1270)/45,(2130-x)/45);
      const spur=(field(x/68,localY/53,861)-.46)*24;
      const notch=field((x+localY*.38)/24,localY/23,862);
      const rubble=(field(x/11,localY/12,863)-.5)*4;
      margin+=blend*(spur+5-10*notch+rubble);
    }
    const erodedMargin=margin;
    const lunar=moonTerrainMargin(x,y);
    if(lunar>margin) {margin=lunar;biome=indices.get('moon');}
    for(const {bounds:{x:left,y:top,w,h},biome:surface,rough} of stoneGround) {
      const dx=Math.max(left-x,x-left-w), dy=Math.max(top-y,y-top-h);
      if(dx>22 || dy>22) continue;
      const outside=Math.hypot(Math.max(0,dx),Math.max(0,dy));
      const rim=rough?12+Math.sin(x*.09+y*.074)*4+Math.sin(x*.16-y*.13)*2:2;
      const distance=rim-outside-Math.min(Math.max(dx,dy),0);
      if(distance>margin) {margin=distance;biome=surface;}
    }
    for (const band of bands) {
      if (!inBand(x,y,band,10)) continue;
      const edge=band.width+10-distanceToPath(x,y,band.sections);
      if (edge>margin) margin=edge;
    }
    const index=row*columns+col;
    // Keep the seeded scenery sequence stable across bank edits.
    if(erodedMargin!==bankMargin && margin===erodedMargin) plantingMargins.set(index,Math.round(bankMargin));
    margins[index]=Math.round(margin);
    biomes[index]=biome;
  }
  return {margins,biomes,plantingMargins};
}

export function createLand(raster=landRaster??=buildLandRaster()) {
  const {margins,biomes}=raster;
  const step=landStep,columns=landColumns,rows=landRows;
  function indexAt(x,y) {
    return Math.min(rows-1,Math.max(0,Math.round(y/step)))*columns+
      Math.min(columns-1,Math.max(0,Math.round(x/step)));
  }
  function marginAt(x,y,planting=false) {
    const px=Math.min(columns-1,Math.max(0,x/step)),py=Math.min(rows-1,Math.max(0,y/step));
    const col=Math.min(columns-2,Math.floor(px)), row=Math.min(rows-2,Math.floor(py));
    const xBlend=px-col,yBlend=py-row, i=row*columns+col;
    if(planting && raster.plantingMargins) {
      const sample=j=>raster.plantingMargins.get(j)??margins[j];
      return (sample(i)*(1-xBlend)+sample(i+1)*xBlend)*(1-yBlend)+
        (sample(i+columns)*(1-xBlend)+sample(i+columns+1)*xBlend)*yBlend;
    }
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
    marginAt:(x,y)=>marginAt(x,y),
    plantingMarginAt:(x,y)=>marginAt(x,y,true),
    // Structured clone sends these immutable samples to the terrain worker.
    raster,
    crossings,
    biomeAt:(x,y)=>biomes[indexAt(x,y)],
    onRoad:(x,y,padding=9)=>bands.some(band=>inBand(x,y,band,padding) && distanceToPath(x,y,band.sections)<band.width+padding),
    bridgeAt:(x,y)=>bridgeAt(x,y,(bridge,{side})=>side<bridge.width/2-7),
    bridgeRailAt:(x,y)=>bridgeAt(x,y,(bridge,contact)=>onBridgeRail(bridge,contact)),
    nearBridge:(x,y)=>bridgeAt(x,y,(bridge,{side})=>side<bridge.width/2+16)
  };
}

export function zoneAt(x,y) {
  if(mountainDistance(x,y,towerRidge)>-5) return 'Thông Thiên Tháp';
  if(moonTerrainMargin(x,y)>-2) return moonIslet.name;
  if(terraces.some(terrace=>insideCourt(x,y,terrace,18))) return 'Thiên Môn Phong';
  if (y>ascentY(1880) && x>1320 && x<2040) return 'Sơn môn';
  if (y>ascentY(1370) && y<=ascentY(1880) && x>1340 && x<1900) return 'Bậc đá lên núi';
  for (const peak of peaks) {
    if (mountainDistance(x,y,peak)>-5) return peak.name;
  }
  return 'Tông Môn';
}
