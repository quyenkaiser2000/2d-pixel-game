import {sectMarkers} from './minimap.js';
import {towerHall,towerKeeper,towerStatues,towerSolidAt} from '../../tower/site.js';
import {drawTowerSite,towerSprite} from '../../tower/site-art.js';
import {statueImage} from '../../tower/statues.js';
import {cameraRecoil} from '../../effects/sword-response.js';
import {mountZoomTarget} from '../mount-camera.js';
import {deerFormationDepth} from '../../characters/deer-art.js';
import { drawAwakeningSky, drawSpiritStone } from './awakening-art.js';
import {canvasViewport, clamp, ellipse, pixel, polygon, randomFrom} from '../../engine/pixels.js';
import {plantBend} from '../../effects/plant-motion.js';
import {breezeAt} from '../../effects/mountain-air.js';
import {createTrainingTargets, drawTarget, drawTrainingDamage} from '../../npcs/training-target.js';
import {createForestEffects} from './forest-effects.js';
import {forestObject,plantSacredTrees,sacredTreeSigns,understory,wildTree} from './forest-layout.js';
import {sealGroves} from './seal-groves.js';
import {canGrowWildPlant} from './planting-layout.js';
import {drawHuyetFrontQi} from './huyet-phong.js';
import {drawGroveFrontQi} from './sacred-tree-qi.js';
import {drawKoi} from './van-kiem-art.js';
import {createSectWater,drawSwordWaterfall,fitSwordCascade} from './water-art.js';
import {createSealMotion,drawSealAltar,drawSealRune,sealAltar} from './seal-altar.js';
import {runeHeight} from './seal-stone-art.js';
import {drawSealLight,drawSealPaving,sealArrayVisible} from './seal-array.js';
import {drawSealGate,drawThresholdLight} from './seal-gate-art.js';
import {drawSealWard,drawWallLights,sealWardObjects} from './seal-wards.js';
import {drawGreatGateRoof} from './great-gate-art.js';
import {courtBrazierHeight,drawBrazierGround,drawSectBrazier,
  ritualBrazierHeight,stairBrazierHeight} from './stair-brazier.js';
import {ascentBlocks,ascentLamps,entranceCourt,overlapsAscent} from './ascent-layout.js';
import {slideAlongBridge} from './bridges.js';
import {buildingSprite,drawBanner,drawEntranceBase,drawEntranceUpper,drawGuide,drawPillarLantern,
  drawSacredTreeSign,drawSign,guideSprite} from './art.js';
import {createJourney,getJourneyState} from './activities.js';
import {retreatEntrance} from '../cultivation-retreat.js';
import {createSceneryCollision,gateFootings} from './scenery-collision.js';
import {behindIslandHall,islandCompoundSolidAt,islandCourts,islandMarkers,islandPoolMonuments,libraryPondLamps,
  islandStructures,islandWaterAt,libraryHallFootprintAt,libraryStairFlights,sealContact,sealPlaza,sealStairBraziers,
  swordHallFootprintAt,swordPlaza,swordStairFlights,
  nearIslandWalk,onIslandCourt,onSwordBed} from './island-layout.js';
import {drawIslandMarker,drawPoolMonument} from './island-art.js';
import {herbHallFlights,herbHallFootprintAt,herbHallSolidAt,onHerbHallCourt} from './herb-hall-layout.js';
import {herbGardenSolidAt} from './herb-garden-layout.js';
import {drawGardenHerb} from './herb-garden-art.js';
import {drawSmallBuilding} from './small-building-art.js';
import {canStartAlchemyTraining} from '../../quests/chapter-one.js';
import {herbKilnSprite} from './valley-art.js';
import {createRockModels,placeRock,valleyRockSprite} from './rock-art.js';
import {herbKiln,herbOutcrops,sealOutcrops,valleySceneryAt,valleySolidAt} from './valley-layout.js';
import {astrolabe,moonGroves,moonIslet,moonLights,moonSolidAt,moonStairs,moonTerrainMargin,moonWalkableAt} from './moon-layout.js';
import {drawMoonPavilionBase,drawMoonPavilionUpper} from './moon-art.js';
import {drawMoonLantern,moonLanternHeight} from './moon-lantern-art.js';
import {drawAstrolabe} from './astrolabe-art.js';
import {createLand,guides,herbGarden,herbs,mapHeight,mapWidth,runeLocations,spiritStone,
  signs,sites,spawn,stairAt,stairPitch,stairRiserHeight,trainingLocations,tangShift} from './layout.js';
import {createTerrainOverview,createTerrainPainter,terrainNoise} from './terrain.js';
import {createSectAmbience} from './ambience.js';
import {createSectAtmosphere} from './atmosphere.js';
import {drawRitualArray} from './ritual-array.js';
import {drawPlazaPillar,drawRitualTablet,plazaPillars} from './plaza-art.js';
import {drawCitadelCourtLantern} from './citadel-court-art.js';
import {drawCitadelRails} from './citadel-ground.js';
import {drawCitadelLights} from './thien-mon-hall.js';
import {braziers,citadelCourtLanterns,citadelSolidAt,courtAxis,galleries,gardens,gardenTrees,greatGateY,hallCliff,hitsArenaEdge,hitsPavilionBase,
  inRitualWater,insideCourt,plazaObstacles,ring,ritualBrazierSolidAt,ritualTablet,skywalk,terraces} from './plaza-layout.js';

const tranUyenBraziers=[
  ...sealPlaza.braziers.map(([x,y],index)=>({type:'seal-brazier',x,y,h:courtBrazierHeight,phase:index*22})),
  ...sealStairBraziers.map(brazier=>({...brazier,h:stairBrazierHeight}))
];
const ritualBraziers=braziers.map(item=>({...item,h:ritualBrazierHeight}));
const sectBraziers=[...tranUyenBraziers,...ritualBraziers];

function lampPairs(x,y,gap) {
  return [-gap,gap].map(dx=>({type:'lamp',x:x+dx,y}));
}

function drawQuestMarker(ctx,x,head,marker,zoom) {
  const offer=marker==='!';
  const rim=offer?'#d5a561':'#75bca5';
  const ink=offer?'#ffe8a5':'#c7ffe6';
  ctx.save();
  ctx.translate(x,head);
  ctx.scale(1/zoom,1/zoom);
  pixel(ctx,-8,-25,16,20,'#102027');
  pixel(ctx,-10,-22,20,14,'#102027');
  pixel(ctx,-4,-6,8,3,'#102027');
  pixel(ctx,-2,-3,4,2,'#102027');
  pixel(ctx,-7,-24,14,18,rim);
  pixel(ctx,-9,-21,18,12,rim);
  pixel(ctx,-3,-7,6,3,rim);
  pixel(ctx,-6,-23,12,16,'#1a343b');
  pixel(ctx,-8,-20,16,10,'#1a343b');
  if(offer) {
    pixel(ctx,-2,-21,4,6,ink);
    pixel(ctx,-1,-15,2,2,ink);
  } else {
    pixel(ctx,-2,-21,5,2,ink);
    pixel(ctx,-4,-19,2,2,ink);
    pixel(ctx,2,-19,2,4,ink);
    pixel(ctx,-1,-16,4,2,ink);
    pixel(ctx,-2,-15,2,2,ink);
  }
  pixel(ctx,-2,-11,4,3,ink);
  ctx.restore();
}

let rockModels,overview;

function spawnObjects(land,atlases) {
  const random=randomFrom(15377),thin=randomFrom(7168);
  const rocks=rockModels??=createRockModels();
  const sideGalleries=galleries.map(bounds=>({
    type:'gallery',x:bounds.x+bounds.w/2,y:bounds.y+bounds.h,bounds
  }));
  const objects=[...sites,...islandStructures,...sideGalleries].map(site=>({...site,...buildingSprite(site,atlases)}));
  const cultivated=(x,y)=>moonTerrainMargin(x,y)>-12 || terraces.some(terrace=>insideCourt(x,y,terrace,36)) ||
    (x>1980 && x<2400 && y>1515 && y<1860) ||
    insideCourt(x,y,herbGarden,18) ||
    onIslandCourt(x,y,36) || islandWaterAt(x,y,24) || behindIslandHall(x,y) ||
    (x>605 && x<978 && y>735 && y<1034) || (x>479 && x<1053 && y>1415 && y<1695) ||
    (x>2374+tangShift && x<2727+tangShift && y>525 && y<722) || (x>2420 && x<3340 && y>1000 && y<1780) ||
    (x>1440 && x<1970 && y>1215 && y<1390) || insideCourt(x,y,entranceCourt,15) ||
    (Math.abs(x-1700)<108 && y>1330);
  function addPlant(x,y,biome,size,type,form,keep=true) {
    const count=type==='tree'?11:rocks[biome].length;
    const variant=Math.floor(random()*count);
    const widthScale=.79+random()*.42;
    if(!keep) return;
    if(type==='tree') {
      if(!canGrowWildPlant(land,x,y,13)) return;
      objects.push(wildTree(x,y,biome,form??variant,size,widthScale));
      return;
    }
    objects.push(placeRock(rocks[biome][form??variant],x,y,size,widthScale));
  }
  for(let y=55;y<mapHeight;y+=45) for(let x=40;x<mapWidth;x+=44) {
    const px=x+(random()-.5)*35,py=y+(random()-.5)*32;
    const margin=land.marginAt(px,py);
    if(margin<10 || cultivated(px,py) || land.onRoad(px,py)) continue;
    const biome=land.biomeAt(px,py);
    if(biome===6) continue;
    const grove=(Math.sin(px*.015+Math.cos(py*.013)*2)*Math.cos(py*.018-px*.003)+1)/2;
    const density=biome===5?.33+grove*.29:.30+grove*.58;
    if(random()<density) {
      const roll=random();
      if(biome===5 && roll<.48) continue;
      const type=roll<.19?'rock':'tree';
      addPlant(px,py,biome,.42+random()*.56,type,undefined,type==='rock' || thin()<.60);
    }
  }
  // Rock shelves on either side of the lower circuit, clear of the two approaches.
  for(const [x,y,size] of [[2451,1340,.87],[2478,1332,.38],[2500,1519,.69],
    [2523,1529,.32],[3219,1231,.96],[3192,1238,.47]]) addPlant(x,y,5,size,'rock');
  for(const [x,y,biome,size,form] of [
    [1505,1965,0,1.14],[1858,1959,0,1.16],[1540,1912,0,1],[1862,1928,0,.91],
    [1266,1327,1,.93],[2134,1327,1,1.02],[1144,1083,1,.78],[2256,1083,1,.84],
    [1169,733,1,1.03],[2159,749,1,.94],[1188,624,1,1.16],[2209,686,1,.95],
    [1262,475,1,1.28],[1360,400,1,1.09],[1956,418,1,1.19],[2082,450,1,1.30],
    [1415,346,1,1.24],[1585,334,1,.94],[1795,314,1,1.17],[1969,360,1,.98],
    [470,700,2,1.2,1],[1100,705,2,1.15,3],[440,860,2,1.05,0],[1110,840,2,1.0,2],[455,1020,2,.95,4],[1085,1000,2,.9,1],
    [520,560,2,1.25,0],[620,505,2,1.3,2],[950,505,2,1.28,1],[1050,560,2,1.22,3],[700,470,2,1.1,4],[870,475,2,1.12,0],
    [380,760,2,1.0,2],
    [486,1479,3,.92],[487,1536,3,.76],[952,1680,3,1.1],[617,1696,3,1.12],
    [2393+tangShift,587,4,1,5],[2734+tangShift,655,4,1.18,7],[2394+tangShift,698,4,.98,9],[2619+tangShift,740,4,.82,5]
  ]) addPlant(x,y,biome,size,'tree',form);
  for(const [x,y,size] of [[2614,1630,.54],[2950,1728,.63],[3102,1662,.74],[3201,1564,.51]]) addPlant(x,y,5,size,'rock');
  for(const [x,y,size] of [[1394,428,2.8],[1283,492,2.15],[1458,342,2.2],
    [1610,320,2.4],[1865,321,2.5],[1989,381,2.6],[2113,516,2.4],[2169,653,1.37],
    [1222,709,1.66],[1350,438,1.57]]) addPlant(x,y,1,size,'rock');
  for(const [x,y,size,form] of [[1348,659,.65,2],[1366,654,.30,4],[2046,632,.64,1]]) {
    objects.push({...placeRock(rocks[1][form],x,y,size),gardenStone:true});
  }
  for(const {x,y,seed,size=1.12} of [...gardenTrees,...moonGroves]) {
    objects.push({...forestObject(x,y,'silver','mature',seed,size*.92),gardenTree:true});
  }
  for(const [x,y,kind,size] of [[2022,1702,'jade',.81],[2360,1702,'jade',.89],
    [2022,1732,'gold',.46],[2359,1730,'gold',.51]]) {
    objects.push({...forestObject(x,y,kind,'mature',x+y,size),gardenTree:true});
  }
  for(const [x,y,gap] of [
    [courtAxis,1352,112],[courtAxis,1268,157],[courtAxis,1188,85],
  ]) objects.push(...lampPairs(x,y,gap));
  for(const [x,y] of [...libraryPondLamps,[3469,549],[3421,677]]) objects.push({type:'lamp',x,y});
  for(const [x,y] of [[497,878],[497,960],[1073,878],[1073,960],[730,1092],[840,1092],[630,850],[940,850],[640,985],[930,985]]) objects.push({type:'lamp',x,y});
  for(const [x,y] of [[1438,1180],[1962,1180],[1361,720],[2039,720],[612,912],[958,912]]) {
    objects.push({type:'banner',x,y});
  }
  objects.push(...plazaPillars(),...citadelCourtLanterns,astrolabe,
    ...tranUyenBraziers,...sealWardObjects(),
    sealAltar,
    ...swordPlaza.spouts.flatMap(sp=>[
      {type:'waterfall',spout:true,x:sp.x,y:sp.wall+8,w:5,length:sp.pool.y-sp.wall-8,h:10},
      fitSwordCascade(land,sp)]),
    ...[[600,800,34,10,0,.5,'kohaku'],[972,800,34,10,2,-.45,'gold'],[556,998,22,8,1,.6,'red'],
      [1012,998,22,8,3,-.55,'kohaku'],[620,806,30,9,4,-.4,'red']]
      .map(([cx,cy,ax,ay,phase,speed,color])=>({type:'koi',x:cx,y:cy-60,cx,cy,ax,ay,phase,speed,color,w:120})),
    ...ascentLamps.map(([x,y])=>({type:'lamp',x,y})),
    ...moonLights.map(([x,y])=>({type:'moon-light',x,y,h:moonLanternHeight})),
    ...islandMarkers.map(marker=>({...marker,type:'island-marker'})),
    ...islandPoolMonuments.map(monument=>({...monument,type:'pool-monument'})),
    {...ritualTablet,type:'ritual-tablet'},
    ...ritualBraziers,
    {type:'sign',x:ring.x+66,y:ring.y+99,text:'Võ đài luyện kiếm'},
    {type:'sign',x:1295,y:1067,text:'Vườn tĩnh tu'},
    ...signs.map(item=>({...item,type:'sign'})),
    ...guides.map(item=>guideSprite({...item,type:'guide'},atlases?.sectGuides)),
    ...herbs.map(item=>({...item,type:'herb'})));
  objects.push(towerSprite(),towerKeeper,...towerStatues);
  return objects;
}

function rockFits(land,{x,y,footprint:{rx,ry}}) {
  for(let i=0;i<16;i++) {
    const angle=i*Math.PI/8,px=x+Math.cos(angle)*(rx+4),py=y+Math.sin(angle)*(ry+3);
    if(land.marginAt(px,py)<6 || land.onRoad(px,py) || land.nearBridge(px,py)) return false;
  }
  return !land.onRoad(x,y) && land.marginAt(x,y)>=8;
}

export function createSectWalkability(land=createLand(),scenerySolidAt=createSceneryCollision(sites)) {
  return function canWalk(x,y) {
    if(x<14 || y<14 || x>mapWidth-14 || y>mapHeight-14) return false;
    if(ascentBlocks(x,y) || towerSolidAt(x,y)) return false;
    if(land.bridgeRailAt(x,y)) return false;
    if(!land.bridgeAt(x,y) && !(moonWalkableAt(x,y,land.crossings) ?? (land.marginAt(x,y)>=5))) return false;
    if(herbGardenSolidAt(x,y) || valleySolidAt(x,y) || scenerySolidAt(x,y)) return false;
    if(inRitualWater(x,y) || ritualBrazierSolidAt(x,y) || hitsArenaEdge(x,y) || hitsPavilionBase(x,y) || citadelSolidAt(x,y) ||
        plazaObstacles.some(wall=>insideCourt(x,y,wall))) return false;
    if(gardens.some(({x:left,y:top,w,h})=>
      ((x-left-w/2)/(w/2-5))**2+((y-top-h/2)/(h/2-5))**2<1)) return false;
    if(moonSolidAt(x,y) || islandCompoundSolidAt(x,y) || islandWaterAt(x,y,4) || onSwordBed(x,y,2) ||
      islandMarkers.some(marker=>Math.abs(x-marker.x)<9 && Math.abs(y-marker.y)<5)) return false;
    return !herbHallSolidAt(x,y);
  }
}

export function createMap(ctx,atlases) {
  const cliffImage=atlases?.sectHallMountain;
  const land=createLand(), painter=createTerrainPainter(land,cliffImage,{preload:true});
  const sealMotion=createSealMotion();
  let state=getJourneyState();
  let journey;
  const scenery=spawnObjects(land,atlases).filter(item=>{
    const {type,x,y,w,h,anchor}=item;
    if(item.gardenTree) return true;
    if(type!=='rock' && type!=='tree') return true;
    if(overlapsAscent(x-w*.47,y-h*.85,x+w*.47,y+anchor+3)) return false;
    if(type==='rock' && !rockFits(land,item)) return false;
    if(valleySceneryAt(x,y)) return false;
    if(onHerbHallCourt(x,y,type==='tree'?21:7)) return false;
    if(land.marginAt(x,y)<0 && moonWalkableAt(x,y,land.crossings)!==true) return false;
    if(insideCourt(x,y,herbGarden,18)) return false;
    if(y>herbGarden.y+herbGarden.h && y<herbGarden.y+herbGarden.h+(type==='tree'?86:57) &&
      Math.abs(x-herbGarden.axis)<39) return false;
    if(land.nearBridge(x,y)) return false;
    if(islandWaterAt(x,y,22) || islandWaterAt(x,y-38,22) || onSwordBed(x,y,16) || onSwordBed(x,y-45,16) || onIslandCourt(x,y,16) || onIslandCourt(x,y-45,10) || behindIslandHall(x,y) || nearIslandWalk(x,y)) return false;
    if(type==='rock' && !item.gardenStone && terraces.some(terrace=>insideCourt(x,y,terrace))) return false;
    if(cliffImage && y<546 && x>=hallCliff.x && x<=hallCliff.x+hallCliff.w) return false;
    if(type==='tree' && x>2180 && x<=skywalk.west.x+skywalk.west.w && y<718 && y>skywalk.y) return false;
    return !insideCourt(x,y,skywalk.west,31) && !insideCourt(x,y,skywalk.east,12);
  });
  const objects=plantSacredTrees([...scenery,...sealGroves(land)],atlases);
  objects.push(...understory(land,objects),...sacredTreeSigns);
  objects.push(herbKilnSprite(herbKiln),...herbOutcrops.map(rock=>valleyRockSprite(rock,false)),
    ...sealOutcrops.map(rock=>valleyRockSprite(rock,true)));
  const scenerySolidAt=createSceneryCollision(objects);
  const hall=objects.find(item=>item.style==='citadel');
  const greatGate=objects.find(item=>item.type==='gate' && item.style==='great');
  const swordHall=objects.find(item=>item.style==='sword' && item.compound);
  const libraryHall=objects.find(item=>item.style==='library' && item.compound);
  const herbHall=objects.find(item=>item.style==='herb');
  const projectedHalls=new Map([
    [swordHall,{footprintAt:swordHallFootprintAt,porch:swordStairFlights[0]}],
    [libraryHall,{footprintAt:libraryHallFootprintAt,porch:libraryStairFlights[0]}],
    [herbHall,{footprintAt:herbHallFootprintAt,porch:herbHallFlights[0]}]
  ]);
  const moonPavilion=objects.find(item=>item.style==='moon');
  const ambience=createSectAmbience();
  const atmosphere=createSectAtmosphere(land,objects);
  const waterSurfaces=createSectWater(moonPavilion);
  const forestEffects=createForestEffects(land,objects);
  const greatMaple=objects.find(item=>item.huyetPhong);
  const greatGroves=objects.filter(item=>item.drawCanopyBody && !item.huyetPhong);
  const [moonStair]=moonStairs;
  const hallLeft=hall.x-hall.w/2, hallBottom=hall.y+hall.anchor;
  const training=createTrainingTargets(trainingLocations);
  const runes=createTrainingTargets(runeLocations);
  const sparring=createTrainingTargets([[ring.x-59,ring.y-12],[ring.x+59,ring.y-12],[ring.x,ring.y+37]]);
  const trainingPosts=[...training,...runes,...sparring];
  for(const [runeIndex,rune] of runes.entries()) Object.assign(rune,{type:'rune',runeIndex,h:runeHeight});
  objects.push(...training,...runes,...sparring,spiritStone,retreatEntrance);
  objects.sort((a,b)=>a.y-b.y);
  const guideObjects=objects.filter(({type,id})=>['guide','spirit-stone'].includes(type) || id===retreatEntrance.id);
  const canWalk=createSectWalkability(land,scenerySolidAt);

  function slideAlong(x,y,dx,dy) {
    const bridge=land.bridgeAt(x,y);
    if(bridge) return slideAlongBridge(bridge,x,y,dx,dy);
  }

  function drawObject(item,hero,effects,time) {
    const {x,y,type}=item;
    if(type==='herb') {
      if(state.herbs.has(item.id) && !(hero.player && canStartAlchemyTraining(hero.player))) return;
      drawGardenHerb(ctx,item,time,effects.reducedEffects.matches);
    } else if(type==='sky-tower' || type==='tower-keeper' || type==='tower-statue') {
      drawTowerSite(ctx,item,hero,atlases?.sectGuides,time,effects.reducedEffects.matches,statueImage);
    } else if(type==='guide') drawGuide(ctx,item,time,effects.reducedEffects.matches);
    else if(type==='spirit-stone') {
      drawSpiritStone(ctx,atlases?.spiritStone,atlases?.spiritSmoke,x,y,time,effects.reducedEffects.matches,hero.player.spiritRoots.awakened,journey?.awakeningAge());
    }
    else if(type==='target') drawTarget(ctx,item,effects.reducedEffects.matches);
    else if(type==='rune') drawSealRune(ctx,item,hero,sealMotion,time,effects.reducedEffects.matches);
    else if(type==='sign') drawSign(ctx,item);
    else if(type==='sacred-tree-sign') drawSacredTreeSign(ctx,item,hero);
    else if(type==='lamp') drawPillarLantern(ctx,x,y);
    else if(type==='citadel-court-lantern') drawCitadelCourtLantern(ctx,item,time,effects.reducedEffects.matches);
    else if(type==='banner') drawBanner(ctx,x,y,item.muted);
    else if(type==='plaza-pillar') drawPlazaPillar(ctx,item);
    else if(type==='moon-light') drawMoonLantern(ctx,item,time,effects.reducedEffects.matches);
    else if(type==='island-marker') drawIslandMarker(ctx,item);
    else if(type==='pool-monument') drawPoolMonument(ctx,item,time,effects.reducedEffects.matches,atlases?.herbFountain);
    else if(item.roofImage) drawSmallBuilding(ctx,item,hero);
    else if(type==='waterfall') drawSwordWaterfall(ctx,item,atlases,time,effects.reducedEffects.matches);
    else if(type==='koi') drawKoi(ctx,item,time,effects.reducedEffects.matches);
    else if(type==='seal-altar') drawSealAltar(ctx,hero,sealMotion.lighting(effects.reducedEffects.matches),time);
    else if(type==='seal') drawSealGate(ctx,item,hero,sealMotion.lighting(effects.reducedEffects.matches),time);
    else if(type==='seal-ward') drawSealWard(ctx,item,hero,sealMotion.lighting(effects.reducedEffects.matches),time);
    else if(type==='seal-brazier' || type==='stair-brazier' || type==='ritual-brazier') {
      drawSectBrazier(ctx,item,time,effects.reducedEffects.matches,hero);
    }
    else if(item===moonPavilion) drawMoonPavilionUpper(ctx,item);
    else if(projectedHalls.has(item)) {
      const depth=(projectedHalls.get(item).footprintAt(hero.x)?.back ?? y)-hero.y;
      const cover=clamp((item.w/2-Math.abs(x-hero.x))/25,0,1)*
        clamp(depth/18,0,1)*clamp((item.h-depth-5)/20,0,1);
      ctx.save();
      ctx.globalAlpha*=1-cover*.62;
      ctx.drawImage(item.image,x-item.w/2,y+item.anchor-item.h,item.w,item.h);
      ctx.restore();
    }
    else if(item.entranceLayers) {
      const depth=y-hero.y, side=Math.abs(hero.x-x)/item.w;
      const clearDepth=type==='gate'?(item===greatGate?25:18):0;
      const cover=clamp((.35-side)/.12,0,1)*clamp((depth-clearDepth)/(item===greatGate?22:18),0,1)*
        clamp((item.h-depth-8)/22,0,1);
      if(item===greatGate && cover>0) {
        drawEntranceBase(ctx,item);
        drawGreatGateRoof(ctx,item,hero,cover);
      } else if(cover>0) {
        drawEntranceBase(ctx,item);
        drawEntranceUpper(ctx,item,1-.58*cover);
      } else ctx.drawImage(item.image,x-item.w/2,y+item.anchor-item.h,item.w,item.h);
    }
    else if(type==='astrolabe') {
      const depth=y-hero.y;
      const cover=clamp((item.w/2-Math.abs(x-hero.x))/16,0,1)*clamp(depth/12,0,1)*clamp((item.h-depth)/23,0,1);
      drawAstrolabe(ctx,item,time,effects.reducedEffects.matches,1-cover*.62);
    }
    else if(type==='ritual-tablet') drawRitualTablet(ctx,item);
    else if(item.drawCanopyBody) {
      const px=hero.x-x,py=hero.y-y;
      ctx.save();
      ctx.translate(x,y);
      ctx.imageSmoothingEnabled=false;
      const reduced=effects.reducedEffects.matches;
      item.drawCanopyBody(ctx,px,py,time,reduced);
      if(item.huyetPhong) drawHuyetFrontQi(ctx,px,py,time,reduced);
      else if(!reduced) drawGroveFrontQi(ctx,item,px,py,time);
      ctx.restore();
    }
    else {
      const {image,w,h,age}=item;
      const anchor=item.anchor ?? (type==='tree'?7:8)*item.size;
      const plant=type==='tree' || type==='shrub',reduced=effects.reducedEffects.matches;
      const breeze=plant && !reduced?breezeAt(x,y,time)*(age==='sacred'?.009:.03):0;
      const lean=plant?breeze+plantBend(item,reduced)*(age==='sacred'?.072:.135):0;
      ctx.save();
      if(y>hero.y && y-h<hero.y-15) {
        const cover=clamp((w*.46-Math.abs(hero.x-x))/(w*.14),0,1);
        ctx.globalAlpha=1-cover*(type==='tree'?.67:.46);
      }
      ctx.translate(x,y);
      ctx.imageSmoothingEnabled=false;
      if(lean) ctx.transform(1,0,-lean,1,0,0);
      ctx.drawImage(image,-w/2,anchor-h,w,h);
      ctx.restore();
    }
  }

  const shadowObjects=objects.filter(({type})=>
    type==='tree' || type==='rock' || type==='valley-rock' || type==='gate' || type==='seal' || type==='bell-arch');
  const treePoints=[[-5,2],[9,-2],[20,0],[18,4],[33,5],[29,8],[54,14],
    [48,21],[38,20],[33,16],[22,15],[12,10],[4,6]];
  const onTop=(x,y)=>moonWalkableAt(x,y,land.crossings) ?? land.marginAt(x,y)>2;
  const treeShadows=new Map(shadowObjects.filter(({type})=>type==='tree').map(item=>{
    const {x,y,size,age}=item;
    const reach=size*(age==='sacred'?1.6:age==='ancient'?1.17:1);
    const points=treePoints.map(([a,b])=>{
      let span=1;
      while(span>.125 && !onTop(x+a*reach*span,y+b*reach*span)) span/=2;
      return [x+a*reach*span,y+b*reach*span];
    });
    return [item,{points,radius:Math.min(10*reach,Math.max(3,land.marginAt(x,y)))}];
  }));

  function drawSceneryShadow(item,sky) {
    const {x,y,size,type,style,w,width}=item;
    if(type==='tree') {
      const {points,radius}=treeShadows.get(item);
      ctx.globalAlpha=sky.sunlightAt(x,y)**2;
      polygon(ctx,'#283d3b43',points);
      ctx.globalAlpha=1;
      ellipse(ctx,'#24382c65',x+2,y+1,radius,3.4*size);
    } else if(item.footprint && (type==='rock' || type==='valley-rock')) {
      const {rx,ry}=item.footprint;
      ellipse(ctx,'#283b3852',x+rx*.30,y+ry*.27,rx*1.15,ry*.91);
      ellipse(ctx,'#21383174',x+rx*.07,y+ry*.14,rx*.94,ry*.72);
    } else if(type==='gate' || type==='seal') {
      for(const foot of gateFootings({x,y,type,style,width})) {
        const footY=style==='great'?foot.y+foot.ry*.72:y+1;
        ellipse(ctx,'#222c365c',foot.x+3,footY,foot.rx*1.17,Math.max(3,foot.ry*.43));
      }
    } else if(type==='bell-arch') {
      for(const side of [-1,1]) ellipse(ctx,'#2f3f4652',x+side*w*.30,y+1,w*.105,4);
    }
  }

  let framingObserver;
  function createRenderer({hero,feet},actor,effects,manualZoom=()=>1) {
    const overlay=ctx.canvas.parentElement;
    const medallion=overlay?.querySelector('#hud-cultivation');
    const location=overlay?.querySelector('.hud-location');
    let safeFeet=.75,safeRoof=.04;
    function measureFraming() {
      if(!medallion) return;
      const box=ctx.canvas.getBoundingClientRect();
      const height=Math.min(box.height,box.width*ctx.canvas.height/ctx.canvas.width);
      if(height<=0) return;
      const top=box.top+(box.height-height)/2;
      const freeHeight=medallion.getBoundingClientRect().top-top-10;
      safeFeet=clamp(freeHeight/height,.44,.75);
      if(location) safeRoof=clamp((location.getBoundingClientRect().bottom-top+8)/height,.04,.23);
    }
    measureFraming();
    if(medallion && typeof ResizeObserver==='function') {
      framingObserver?.disconnect();
      framingObserver=new ResizeObserver(measureFraming);
      framingObserver.observe(ctx.canvas);
      framingObserver.observe(medallion);
      if(location) framingObserver.observe(location);
    }
    function framing(viewport, userZoom) {
      const central=clamp(1-Math.max(0,Math.abs(hero.x-courtAxis)-180)/245,0,1);
      const reveal=central*clamp((1500-hero.y)/120,0,1)*clamp((hero.y-1180)/105,0,1);
      const inCourt=central*clamp((greatGateY-hero.y)/170,0,1)*clamp((hero.y-440)/180,0,1);
      const atMoon=clamp(1-Math.max(0,Math.abs(hero.x-moonIslet.x)-180)/165,0,1)*
        clamp((850-hero.y)/110,0,1)*clamp((hero.y-475)/180,0,1);
      const atHall=central*clamp((777-hero.y)/130,0,1);
      const atIsland=Math.max(...Object.values(islandCourts).map(court=>clamp(1-Math.max(0,
        Math.hypot(hero.x-court.x,hero.y-court.y)-100)/260,0,1)));
      const gardenCenterY=herbGarden.y+herbGarden.h/2;
      const atGarden=clamp(1-Math.max(0,Math.abs(hero.x-herbGarden.axis)-100)/130,0,1)*
        clamp(1-Math.max(0,Math.abs(hero.y-gardenCenterY)-100)/110,0,1);
      const atMaple=greatMaple?clamp((322-Math.hypot(hero.x-greatMaple.x,hero.y-greatMaple.y))/205,0,1):0;
      const groveDistance=greatGroves.reduce((nearest,{x,y})=>
        Math.min(nearest,Math.hypot((hero.x-x)*.86,hero.y-y+60)),Infinity);
      const atGrove=clamp((310-groveDistance)/200,0,1);
      const baseZoom=1-Math.max(reveal*.13,inCourt*.12,atMoon*.23,atHall*.40,atIsland*.29,atGarden*.18,atMaple*.25,atGrove*.28);
      const hallRoof=hallBottom-hall.h;
      const hallZoom=Math.min(viewport.width*.91/hall.w,viewport.height*(safeFeet-safeRoof)/Math.max(1,hero.y-hallRoof));
      const atSword=clamp((160-Math.abs(hero.x-swordHall.x))/110,0,1)*
        clamp((895-hero.y)/119,0,1)*clamp((hero.y-605)/55,0,1);
      const atLibrary=clamp((148-Math.abs(hero.x-libraryHall.x))/106,0,1)*
        clamp((637-hero.y)/98,0,1)*clamp((hero.y-431)/50,0,1);
      const atHerbHall=clamp((215-Math.abs(hero.x-herbHall.x))/142,0,1)*
        clamp((herbHall.y+135-hero.y)/78,0,1)*clamp((hero.y-herbHall.y+83)/44,0,1);
      const atGreatGate=central*clamp((greatGateY+145-hero.y)/108,0,1)*clamp((hero.y-greatGateY+118)/84,0,1);
      const atTower=clamp((263-Math.hypot(hero.x-towerHall.x,hero.y-towerHall.y-55))/135,0,1);
      const zoomForRoof=({y,h,anchor})=>viewport.height*(safeFeet-safeRoof)/Math.max(1,hero.y-(y+anchor-h));
      const fitted=baseZoom+(Math.min(baseZoom,hallZoom)-baseZoom)*atHall+
        (Math.min(baseZoom,zoomForRoof(swordHall))-baseZoom)*atSword+
        (Math.min(baseZoom,zoomForRoof(libraryHall))-baseZoom)*atLibrary+
        (Math.min(baseZoom,zoomForRoof(herbHall))-baseZoom)*atHerbHall+
        (Math.min(baseZoom,zoomForRoof(greatGate),viewport.width*.87/greatGate.w)-baseZoom)*atGreatGate+
        (Math.min(baseZoom,Math.max(.36,zoomForRoof(towerHall)))-baseZoom)*atTower;
      // At the seal the interaction is at the south gate, a full court away
      // from the flame. Ease into the composition on approach, before ignition.
      const atSeal=state.runeHits?.size===runes.length || state.sealed ?
        clamp((142-Math.hypot(hero.x-sealContact.x,hero.y-sealContact.y))/90,0,1) : 0;
      const groundDepth=deerFormationDepth(hero.mounted);
      const sealSpan=hero.y-sealAltar.y+sealAltar.h+groundDepth;
      const sealZoom=Math.max(.5,Math.min(viewport.width/420,viewport.height*(safeFeet-.06)/Math.max(1,sealSpan)));
      const zoom=Math.max(viewport.width/mapWidth,viewport.height/mapHeight,
        (fitted+atSeal*(Math.min(fitted,sealZoom)-fitted))*mountZoomTarget(hero)*userZoom);
      const lead=32+reveal*39+inCourt*24+atHall*182+atIsland*46+atMaple*61+atSword*95+
        atLibrary*89+atHerbHall*103+atGreatGate*70+atTower*135+Math.max(atMoon*91,atGrove*96);
      const arrival=clamp((hero.x-2200)/140,0,1)*clamp((2520-hero.x)/181,0,1)*
        clamp((hero.y-526)/53,0,1)*clamp((747-hero.y)/85,0,1);
      const eastLead=arrival*Math.min(118,viewport.width*.15/zoom);
      const height=viewport.height/zoom;
      const hallLead=hero.y-hallRoof-(.5-safeRoof)*height;
      const sealLead=sealSpan-groundDepth-.44*height;
      const towerLead=hero.y-towerHall.y+towerHall.h-towerHall.anchor-(.5-safeRoof)*height;
      const lookAhead=Math.min(lead+Math.max(0,hallLead-lead)*atHall+Math.max(0,sealLead-lead)*atSeal+Math.max(0,towerLead-lead)*atTower,
        (safeFeet-.5)*height-groundDepth);
      return {zoom,eastLead,lookAhead,groundDepth,northLimit:-78*atHall};
    }
    const viewport=canvasViewport(ctx);
    const opening=framing(viewport,manualZoom(0,effects.reducedEffects.matches));
    const initialW=viewport.width/opening.zoom, initialH=viewport.height/opening.zoom;
    const camera={x:clamp(hero.x-initialW/2+opening.eastLead,0,mapWidth-initialW),
      y:clamp(hero.y-initialH/2-opening.lookAhead,opening.northLimit,mapHeight-initialH),zoom:opening.zoom};
    let lastFootX=hero.x,lastFootY=hero.y,headingX=0,headingY=-1;

    return function draw(dt,time) {
      const movementX=hero.x-lastFootX,movementY=hero.y-lastFootY;
      lastFootX=hero.x;
      lastFootY=hero.y;
      if(movementX || movementY) {
        headingX=movementX;
        headingY=movementY;
      }
      let lift=0;
      if(hero.stride && movementY && !effects.reducedEffects.matches) {
        const stair=stairAt(hero.x,hero.y);
        if(stair) {
          const pitch=stairPitch(stair),offset=hero.y-stair.top;
          const row=Math.floor(offset/pitch),top=stair.top+Math.round(row*pitch);
          const end=stair.top+Math.round((row+1)*pitch),phase=stair.reverse?hero.y-top:end-hero.y;
          const contact=clamp(phase/stairRiserHeight(end-top),0,1);
          const ascending=stair.reverse?movementY>0:movementY<0;
          lift=(ascending?4.8:2.5)*Math.sin(Math.PI*contact);
        }
      }
      const viewport=canvasViewport(ctx);
      const reduced=effects.reducedEffects.matches;
      const {zoom,eastLead,lookAhead,groundDepth,northLimit}=framing(viewport,manualZoom(dt,reduced));
      const ease=reduced ? 1 : -Math.expm1(-dt*5);
      camera.zoom=Math.max(viewport.width/mapWidth,viewport.height/mapHeight,camera.zoom+(zoom-camera.zoom)*ease);
      const width=viewport.width/camera.zoom,height=viewport.height/camera.zoom;
      const cxTarget=clamp(hero.x-width/2+eastLead,0,mapWidth-width);
      const cyTarget=clamp(hero.y-height/2-lookAhead,northLimit,mapHeight-height);
      // Nhân vật ở ngoài khung hình (vừa truyền tống về, khôi phục vị trí) thì nhảy camera tới luôn, không trượt qua cả map.
      const jumped=Math.abs(cxTarget-camera.x)>width || Math.abs(cyTarget-camera.y)>height;
      camera.x+=jumped?cxTarget-camera.x:(cxTarget-camera.x)*ease;
      camera.y+=jumped?cyTarget-camera.y:(cyTarget-camera.y)*ease;
      // At the hall the composition leads the player without pushing their feet into the hotbar.
      camera.y=Math.max(camera.y,Math.min(mapHeight-height,hero.y-height*safeFeet+groundDepth));
      const density=ctx.canvas.width/viewport.width*camera.zoom;
      const recoil=cameraRecoil(effects,density,'sect');
      const cx=clamp(Math.round((camera.x+recoil.x)*density)/density,0,mapWidth-width);
      const cy=clamp(Math.round((camera.y+recoil.y)*density)/density,northLimit,mapHeight-height);

      ctx.save();
      ctx.imageSmoothingEnabled=false;
      ctx.setTransform(density,0,0,density,-Math.round(cx*density),-Math.round(cy*density));
      painter.drawGround(ctx,cx,cy,width,height,headingX,headingY);
      ambience.drawGround(ctx,cx,cy,width,height,time,reduced);
      waterSurfaces(ctx,cx,cy,width,height,time,reduced);
      const bounds={x:cx,y:cy,width,height};
      const inSealCourt=sealArrayVisible(bounds);
      if(inSealCourt) drawSealPaving(ctx);
      const sky=atmosphere.frame(time,reduced);
      atmosphere.drawGround(ctx,bounds,sky);
      const awakeningAge=journey?.awakeningAge();
      if(spiritStone.x>cx-96 && spiritStone.x<cx+width+96 && spiritStone.y>cy-75 && spiritStone.y<cy+height+65) {
        drawRitualArray(ctx,time,reduced,awakeningAge);
      }
      sealMotion.update(time,state.runeHits,journey?.sealTouchCount());
      if(cx<3078 && cx+width>2612 && cy<1630 && cy+height>1196) {
        drawWallLights(ctx,sealMotion.lighting(reduced),time);
      }
      if(inSealCourt) drawSealLight(ctx,sealMotion.lighting(reduced),time);
      if(sealContact.x>cx-52 && sealContact.x<cx+width+52 && sealContact.y>cy-24 && sealContact.y<cy+height+24) {
        drawThresholdLight(ctx,sealMotion.lighting(reduced));
      }
      for(const item of sectBraziers) {
        if(item.x>cx-56 && item.x<cx+width+56 && item.y>cy-16 && item.y<cy+height+16) {
          drawBrazierGround(ctx,item,time,reduced);
        }
      }
      if(cx<hallLeft+hall.w && cx+width>hallLeft && cy<hallBottom && cy+height>hallBottom-hall.h) {
        ctx.drawImage(hall.image,hallLeft,hallBottom-hall.h,hall.w,hall.h);
        drawCitadelLights(ctx,hall,time,reduced);
        drawCitadelRails(ctx);
      }
      let porchHall;
      for(const [item,{footprintAt,porch}] of projectedHalls) {
        const side=Math.abs(hero.x-item.x);
        if(hero.y<item.y && side<item.w/2+10 &&
          (hero.y>=(footprintAt(hero.x)?.front ?? item.y) || (hero.y>=porch.top && side<porch.width/2))) {
          porchHall=item;
          break;
        }
      }
      const onMoonStair=hero.y>=moonStair.top && hero.y<=moonStair.bottom &&
        Math.abs(hero.x-moonStair.x)<moonStair.width/2-3;
      if(Math.abs(moonPavilion.x-(cx+width/2))<width/2+moonPavilion.w/2 &&
          cy<moonPavilion.y+moonPavilion.anchor && cy+height>moonPavilion.y-80) {
        drawMoonPavilionBase(ctx,moonPavilion);
        if(onMoonStair) drawMoonPavilionUpper(ctx,moonPavilion);
      }
      forestEffects(ctx,cx,cy,width,height,time,reduced);
      for(const item of shadowObjects) {
        if(item.x>=cx-65 && item.x<cx+width+65 && item.y>=cy-6 && item.y<cy+height+38) {
          drawSceneryShadow(item,sky);
        }
      }
      effects.drawExposedGround(cx,cy,width,height);
      effects.drawWaterRipples();
      for(const wave of effects.windWaves) if(wave.age<wave.life) effects.traceSnow(wave);
      for(const foot of feet) {
        foot.age+=dt;
        if(foot.age<5) {
          ctx.globalAlpha=(1-foot.age/5)*.51;
          pixel(ctx,foot.x,foot.y,3,2,'#64786e');
        }
      }
      ctx.globalAlpha=1;
      atmosphere.drawWisps(ctx,bounds,sky);
      if(awakeningAge!==undefined && Math.abs(cx+width/2-spiritStone.x)<width/2+76 &&
          spiritStone.y>cy && spiritStone.y-654<cy+height) {
        drawAwakeningSky(ctx,atlases?.spiritSmoke,spiritStone.x,spiritStone.y,awakeningAge,reduced);
      }
      actor.drawDashGhosts();
      const drawPlayer=()=>{
        // Draw the hall after the trees behind it, then the player on its porch.
        if(porchHall) drawObject(porchHall,hero,effects,time);
        actor.drawAfterimages();
        actor.drawHero(lift);
      };
      let heroDrawn=false;
      for(const item of objects) {
        if(item===hall || (item===moonPavilion && onMoonStair) || item===porchHall) continue;
        if(!heroDrawn && item.y>hero.y) {drawPlayer();heroDrawn=true;}
        const margin=item.drawCanopyBody?Math.max(-item.spriteLeft,item.w+item.spriteLeft)+85:
          Math.max(80,(item.w ?? item.bounds?.w ?? 0)/2);
        const overhang=item.drawCanopyBody?item.anchor+12:item.type==='waterfall'?item.length+14:item.overhang??14;
        const above=item.drawCanopyBody?item.h-item.anchor+40:item.h ?? item.bounds?.h ?? 60;
        if(item.x<cx-margin || item.x>cx+width+margin || item.y<cy-overhang || item.y>cy+height+above) continue;
        drawObject(item,hero,effects,time);
      }
      if(!heroDrawn) drawPlayer();
      atmosphere.drawAir(ctx,bounds,sky,hero);
      effects.drawCombatMotes();
      effects.drawPowder();
      // Keep the glyph above scenery and at a consistent size as the camera zooms.
      const markerMargin=25/camera.zoom;
      for(const {id,x,y,h=43} of guideObjects) {
        const head=y-h-5;
        if(x<cx-markerMargin || x>cx+width+markerMargin || head<cy || head>cy+height+markerMargin) continue;
        const marker=journey?.questMarker?.(id);
        if(marker) drawQuestMarker(ctx,x,head,marker,camera.zoom);
      }
      drawTrainingDamage(ctx,trainingPosts,reduced);
      ctx.restore();
    };
  }

  return {
    title:'Tông Môn',mapWidth,mapHeight,spawn,objects,trainingPosts,canWalk,slideAlong,terrainNoise,
    awakeningInProgress:()=>journey?.awakeningAge() !== undefined,
    touchSpiritStone:(x,y)=>journey?.touchStone(x,y),
    chapterDestination:id=>journey?.chapterDestination?.(id),
    openChapterDialogue:id=>journey?.openChapterDialogue?.(id),
    trackedChapterWork:()=>journey?.trackedChapterWork?.(),
    chapterWorkProgress:id=>journey?.chapterWorkProgress(id),
    minimapMarkers:sectMarkers,
    createOverview:()=>atlases?.sectOverview ?? (overview??=createTerrainOverview(land)),
    leavesFootprint:canWalk,emitsDashDust:canWalk,createRenderer,
    dispose() {
      framingObserver?.disconnect();
      painter.dispose();
    },
    createActivities:({hero},hud)=>{
      if(hero.player) state=getJourneyState(hero.player);
      journey=createJourney(state,hero,hud,training,runes);
      return journey;
    },
    environment:{
      palette:{
        cloudLight:['#c6cfaf','#d9dbb1'],cloudShadow:'#657964',cloudMid:'#9ba688',
        traceDark:'#657b68',traceMid:'#92a18a',traceLight:'#dce2bf',traceGrain:'#b9c49c',
        dustShadow:'#738473',dustLight:'#e3e8c7'
      },
      showsGroundTrace:canWalk,showsWindTrace:canWalk,emitsWindDust:canWalk,
      rippleOrigin:()=>undefined,showsRipple:()=>false
    }
  };
}
