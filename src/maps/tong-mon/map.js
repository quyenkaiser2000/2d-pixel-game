import {omen} from '../encounter-signs.js';
import {moonGate} from '../../story/moon-stage.js';
import {drawMoonSeal} from './moon-seal.js';
import {createTransitArray} from './transit-array.js';
import {graphics} from '../../engine/graphics.js';
import {drawMountainGateLight,drawMountainLamp} from './gate-art.js';
import {sectMarkers} from './minimap.js';
import {inTowerGrounds,towerHall,towerKeeper,towerLamps,towerStatues,towerSolidAt,towerRailBounds,towerOffset} from '../../tower/site.js';
import {drawTowerSite} from '../../tower/site-art.js';
import {towerSprite} from '../../tower/pagoda.js';
import {drawTowerLight,drawTowerRails} from '../../tower/court.js';
import {towerGroves,towerGroveObstacles} from '../../tower/groves.js';
import {statueImage} from '../../tower/statues.js';
import {centeredView} from '../../engine/player-camera.js';
import {mountZoomTarget} from '../mount-camera.js';
import {createViewZoom} from '../../engine/view-zoom.js';
import {deerFormationDepth} from '../../characters/deer-art.js';
import {drawAwakeningReturn,drawAwakeningSky,ritualFrame} from './awakening-art.js';
import {drawSpiritStone} from './spirit-crystal.js';
import {canvasViewport, clamp, ellipse, pixel, polygon, randomFrom} from '../../engine/pixels.js';
import {plantBend} from '../../effects/plant-motion.js';
import {breezeAt} from '../../effects/mountain-air.js';
import {createTrainingTargets, drawTarget, drawTrainingDamage} from '../../npcs/training-target.js';
import {createForestEffects} from './forest-effects.js';
import {forestObject,plantSacredTrees,sacredPlantings,sacredTreeSigns,wildTree} from './forest-layout.js';
import {sealGroves,sealPlanting} from './seal-groves.js';
import {ascentGroves,ascentTrees} from './ascent-groves.js';
import {canGrowWildPlant} from './planting-layout.js';
import {drawHuyetFrontQi} from './huyet-phong.js';
import {drawGroveFrontQi} from './sacred-tree-qi.js';
import {createSectWater,drawSwordPonds,drawSwordWaterfall,fitSwordCascade} from './water-art.js';
import {drawMoonSheen} from './moon-lake.js';
import {createSealMotion,drawSealAltar,drawSealRune,sealAltar} from './seal-altar.js';
import {runeHeight} from './seal-stone-art.js';
import {drawSealLight,drawSealPaving,sealArrayVisible} from './seal-array.js';
import {drawSealGate,drawThresholdLight} from './seal-gate-art.js';
import {drawSealWard,drawWallLights,sealWardObjects} from './seal-wards.js';
import {drawGateCutaway,drawGreatGate} from './great-gate-art.js';
import {createGateMotion} from './gate-doors.js';
import {drawCourtBanner} from './gate-flags.js';
import {courtBrazierHeight,drawBrazierGround,drawSectBrazier,
  ritualBrazierHeight,stairBrazierHeight} from './stair-brazier.js';
import {ascentBlocks,ascentShelves,ascentLamps,ascentY,entranceCourt,overlapsAscent} from './ascent-layout.js';
import {slideAlongBridge} from './bridges.js';
import {traceWalk} from '../../engine/walk-collision.js';
import {buildingSprite,drawEntranceBase,drawEntranceUpper,drawGuide,drawPillarLantern,
  drawSacredTreeSign,drawSign,guideSprite} from './art.js';
import {createJourney,getJourneyState} from './activities.js';
import {retreatEntrance} from '../cultivation-retreat.js';
import {createSceneryCollision,gateFootings} from './scenery-collision.js';
import {behindIslandHall,islandCompoundSolidAt,islandCourts,islandMarkers,islandPoolMonuments,
  islandStructures,islandWaterAt,libraryHallFootprintAt,libraryStairFlights,sealContact,sealPlaza,sealStairBraziers,
  swordHallFootprintAt,swordPlaza,swordStairFlights,
  nearIslandWalk,onIslandCourt,onSwordBed,slideAlongLibraryStair} from './island-layout.js';
import {drawIslandMarker,drawPoolMonument} from './island-art.js';
import {herbHallFlights,herbHallFootprintAt,herbHallSolidAt,onHerbHallCourt} from './herb-hall-layout.js';
import {kilnJars} from './kiln-jars.js';
import {drawMedicineKiln,medicineKiln} from './medicine-kiln.js';
import {drawHerbCascades,herbCascades} from './herb-island-effects.js';
import {herbGroveObstacles,herbGroves} from './herb-island-groves.js';
import {groveCover,shedPetals} from './grove-tree-art.js';
import {herbGardenSolidAt} from './herb-garden-layout.js';
import {drawGardenHerb} from './herb-garden-art.js';
import {drawSmallBuilding} from './small-building-art.js';
import {canStartAlchemyTraining} from '../../quests/chapter-one.js';
import {createRockModels,placeRock,valleyRockSprite} from './rock-art.js';
import {herbKiln,herbOutcrops,sealOutcrops,valleySceneryAt,valleySolidAt} from './valley-layout.js';
import {astrolabe,moonGroves,moonIslet,moonLights,moonSolidAt,moonStairs,moonTerrainMargin,moonWalkableAt} from './moon-layout.js';
import {drawMoonPavilionBase,drawMoonPavilionUpper,drawMoonPorchRail} from './moon-pavilion.js';
import {moonGarden} from './moon-groves.js';
import {archiveGarden,archiveGroves,archiveRocks,archiveStones} from './tang-van-groves.js';
import {drawArchiveLantern} from './tang-van-lantern.js';
import {drawMoonLantern,moonLanternHeight} from './moon-lantern-art.js';
import {drawAstrolabe,drawAstrolabeLight} from './astrolabe-art.js';
import {createLand,danElder,guides,herbGarden,herbs,mapHeight,mapWidth,runeLocations,spiritStone,
  signs,sites,spawn,stairAt,stairTreadAt,trainingLocations,tangShift,zoneAt} from './layout.js';
import {createTerrainOverview,createTerrainPainter,terrainNoise} from './terrain.js';
import {createSectAmbience} from './ambience.js';
import {drawCourtPonds} from './court-ponds.js';
import {drawSwordStele,swordGarden,swordGardenSolidAt,swordGroveObstacles} from './van-kiem-garden.js';
import {drawSwordImpacts} from './van-kiem-court.js';
import {drawHerbHallLight} from './herb-court-art.js';
import {drawHerbLanterns} from './herb-lanterns.js';
import {drawHerbBanners} from './herb-banners.js';
import {drawSwordHallLight} from './van-kiem-hall.js';
import {drawArchiveHallEffects} from './tang-van-cac-art.js';
import {drawArenaImpact} from './court-arena.js';
import {drawStepLight} from './court-inlays.js';
import {courtGardenSolidAt} from './court-gardens.js';
import {createSectAtmosphere} from './atmosphere.js';
import {drawRitualArray} from './ritual-array.js';
import {drawPlazaPillar,drawRitualTablet,plazaPillars} from './plaza-art.js';
import {drawCitadelCourtLantern} from './citadel-court-art.js';
import {citadelFraming,drawCitadel} from './thien-mon-hall.js';
import {braziers,citadelCourtLanterns,citadelFlights,citadelSolidAt,courtAxis,galleries,arenaTargets,gardenTrees,greatGateY,hallCliff,hitsArenaEdge,hitsPavilionBase,
  grounds,inRitualWater,insideCourt,lowerCourt,plazaObstacles,courtBanners,courtLamps,courtStairs,ritualBrazierSolidAt,ritualTablet,skywalk,terraces} from './plaza-layout.js';

const tranUyenBraziers=[
  ...sealPlaza.braziers.map(([x,y],index)=>({type:'seal-brazier',x,y,h:courtBrazierHeight,phase:index*22})),
  ...sealStairBraziers.map(brazier=>({...brazier,h:stairBrazierHeight}))
];
const ritualBraziers=braziers.map(item=>({...item,h:ritualBrazierHeight}));
const sectBraziers=[...tranUyenBraziers,...ritualBraziers];
// Leave the travel pin on open paving in front of the water.
const retreatSign={...retreatEntrance,y:retreatEntrance.y+10,mountain:true,singlePost:true};
const courtObstacles=[...plazaObstacles,{x:retreatSign.x-6,y:retreatSign.y-4,w:12,h:6}];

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

function onAscentShelf({x,y}) {
  return ascentShelves.some(([sx,sy,r,drop,scale])=>
    Math.abs(x-sx)<r+12 && y>=sy-(scale?65:18) && y<=sy+drop+14);
}

function spawnObjects(land,atlases) {
  const random=randomFrom(15377),thin=randomFrom(7168);
  const rocks=rockModels??=createRockModels();
  const sideGalleries=galleries.map(bounds=>({
    type:'gallery',x:bounds.x+bounds.w/2,y:bounds.y+bounds.h,bounds
  }));
  const objects=[...sites,...islandStructures,...sideGalleries].map(site=>({...site,...buildingSprite(site,atlases)}));
  const cultivated=(x,y)=>moonTerrainMargin(x,y)>-12 || terraces.some(terrace=>insideCourt(x,y,terrace,36)) ||
    inTowerGrounds(x,y) ||
    insideCourt(x,y,herbGarden,18) ||
    onIslandCourt(x,y,36,true) || islandWaterAt(x,y,24) || behindIslandHall(x,y) ||
    (x>605 && x<978 && y>735 && y<1034) || (x>479 && x<1053 && y>1415 && y<1695) ||
    (x>2374+tangShift && x<2727+tangShift && y>525 && y<722) || (x>2420 && x<3340 && y>1000 && y<1780) ||
    (x>1440 && x<1970 && y>greatGateY-119 && y<greatGateY+56) || insideCourt(x,y,entranceCourt,15) ||
    (Math.abs(x-1700)<108 && y>greatGateY-4);
  function addPlant(x,y,biome,size,type,form,keep=true) {
    const count=type==='tree'?11:rocks[biome].length;
    const variant=Math.floor(random()*count);
    const widthScale=.79+random()*.42;
    // Keep the same random stream outside the hand-planted groves.
    if(!keep || biome===2 || biome===3 || biome===4) return;
    if(type==='tree') {
      if((biome===0 && y>greatGateY) || !canGrowWildPlant(land,x,y,13)) return;
      objects.push(wildTree(x,y,biome,form??variant,size,widthScale));
      return;
    }
    objects.push(placeRock(rocks[biome][form??variant],x,y,size,widthScale));
  }
  for(let y=55;y<mapHeight;y+=45) for(let x=40;x<mapWidth;x+=44) {
    const px=x+(random()-.5)*35,py=y+(random()-.5)*32;
    const margin=land.plantingMarginAt(px,py);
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
    [1505,ascentY(1965),0,1.14],[1858,ascentY(1959),0,1.16],[1540,ascentY(1912),0,1],[1862,ascentY(1928),0,.91],
    [1144,1083,1,.78],[2256,1083,1,.84],
    [1169,733,1,1.03],[2159,749,1,.94],[1188,624,1,1.16],[2209,686,1,.95],
    [1262,475,1,1.28],[1360,400,1,1.09],[1956,418,1,1.19],[2082,450,1,1.30],
    [1415,346,1,1.24],[1585,334,1,.94],[1795,314,1,1.17],[1969,360,1,.98],
    [470,700,2,1.2,1],[1100,705,2,1.15,3],[440,860,2,1.05,0],[1110,840,2,1.0,2],[455,1020,2,.95,4],[1085,1000,2,.9,1],
    [520,560,2,1.25,0],[620,505,2,1.3,2],[950,505,2,1.28,1],[1050,560,2,1.22,3],[700,470,2,1.1,4],[870,475,2,1.12,0],
    [380,760,2,1.0,2],
    [2393+tangShift,587,4,1,5],[2734+tangShift,655,4,1.18,7],[2394+tangShift,698,4,.98,9],[2619+tangShift,740,4,.82,5]
  ]) addPlant(x,y,biome,size,'tree',form);
  for(const [x,y,size] of [[2614,1630,.54],[2950,1728,.63],[3102,1662,.74],[3201,1564,.51]]) addPlant(x,y,5,size,'rock');
  for(const [x,y,size] of [[1394,428,2.8],[1283,492,2.15],[1458,342,2.2],
    [1610,320,2.4],[1865,321,2.5],[1989,381,2.6],[2113,516,2.4],[2169,653,1.37],
    [1222,709,1.66],[1350,438,1.57]]) addPlant(x,y,1,size,'rock');
  for(const [x,y,size,form] of [[1348,659,.65,2],[1366,654,.30,4],[2046,632,.64,1]]) {
    objects.push({...placeRock(rocks[1][form],x,y,size),gardenStone:true});
  }
  for(const {x,y,seed,size=1.12} of gardenTrees) {
    objects.push({...forestObject(x,y,'silver','mature',seed,size*.92),gardenTree:true});
  }
  objects.push(...courtLamps,...courtBanners);
  objects.push(...plazaPillars(),...citadelCourtLanterns,astrolabe,
    ...tranUyenBraziers,...sealWardObjects(),
    sealAltar,
    ...swordPlaza.spouts.flatMap(sp=>[
      {type:'waterfall',spout:true,source:sp,x:sp.x,y:sp.wall+8,w:5,length:sp.edge-sp.wall-8,h:14},
      fitSwordCascade(land,sp)]),
    ...ascentLamps.map(([x,y])=>({type:'lamp',x,y,mountain:true,h:80})),
    ...moonLights.map(([x,y])=>({type:'moon-light',x,y,h:moonLanternHeight})),
    ...islandMarkers.map(marker=>({...marker,type:'island-marker'})),
    ...islandPoolMonuments.map(monument=>({...monument,type:'pool-monument'})),
    {...ritualTablet,type:'ritual-tablet'},
    ...ritualBraziers,
    ...signs.map(item=>({...item,type:'sign'})),
    {...danElder,type:'guide',image:atlases?.danElder,tile:0,w:44,h:50},
    ...guides.map(item=>guideSprite({...item,type:'guide'},atlases?.sectGuides)),
    ...herbs.map(item=>({...item,type:'herb'})));
  objects.push(towerSprite(),towerKeeper,...towerStatues,...towerLamps);
  return objects;
}

function rockFits(land,{x,y,footprint:{rx,ry}}) {
  for(let i=0;i<16;i++) {
    const angle=i*Math.PI/8,px=x+Math.cos(angle)*(rx+4),py=y+Math.sin(angle)*(ry+3);
    if(land.marginAt(px,py)<6 || land.onRoad(px,py) || land.nearBridge(px,py)) return false;
  }
  return !land.onRoad(x,y) && land.marginAt(x,y)>=8;
}

export function createSectWalkability(land=createLand(),scenerySolidAt=createSceneryCollision([
  ...sites,...towerGroveObstacles,...swordGroveObstacles,...herbGroveObstacles,...ascentTrees,...sealPlanting,...moonGroves,
  ...archiveGroves,...archiveStones,
  ...sacredPlantings.map(tree=>({...tree,type:'tree'}))
])) {
  return function canWalk(x,y) {
    if(x<14 || y<14 || x>mapWidth-14 || y>mapHeight-14) return false;
    if(ascentBlocks(x,y) || towerSolidAt(x,y) || swordGardenSolidAt(x,y)) return false;
    if(land.bridgeRailAt(x,y)) return false;
    const edgeInset=y>ascentY(2090) && Math.abs(x-spawn[0])<410 ? 1.5 : 5;
    if(!land.bridgeAt(x,y) && !(moonWalkableAt(x,y,land.crossings) ?? (land.marginAt(x,y)>=edgeInset))) return false;
    if(herbGardenSolidAt(x,y) || valleySolidAt(x,y) || scenerySolidAt(x,y)) return false;
    if(citadelSolidAt(x,y)) return false;
    if(insideCourt(x,y,grounds,50) &&
      (inRitualWater(x,y) || ritualBrazierSolidAt(x,y) || hitsArenaEdge(x,y) || hitsPavilionBase(x,y) ||
       courtGardenSolidAt(x,y) || courtObstacles.some(wall=>insideCourt(x,y,wall)))) return false;
    if(moonSolidAt(x,y) || islandCompoundSolidAt(x,y) || islandWaterAt(x,y,4) || onSwordBed(x,y,2) ||
      islandMarkers.some(marker=>{
        if(marker.theme!=='library') return Math.abs(x-marker.x)<9 && Math.abs(y-marker.y)<5;
        const dx=Math.abs(x-marker.x)/marker.scale,dy=Math.abs(y-marker.y)/marker.scale;
        return dx<=10 && dy<=6 && dx+dy<=13;
      })) return false;
    return !herbHallSolidAt(x,y);
  }
}

export function createMap(ctx,atlases) {
  // World scenery animates independently of camera and combat motion.
  const reducedScenery=false;
  const cliffImage=atlases?.sectHallMountain;
  const land=createLand(), painter=createTerrainPainter(land,cliffImage,{preload:true,herbSheet:atlases?.herbTerrain});
  const sealMotion=createSealMotion();
  const transit=createTransitArray();
  let state=getJourneyState();
  let journey;
  // Reserve the curved approaches for both mature trees and late understory.
  const onCourtPath=(x,y)=>y>ascentY(1940) && y<ascentY(2100) && Math.abs(x-spawn[0])<(y<ascentY(2055)?226:184);
  const scenery=spawnObjects(land,atlases).filter(item=>{
    const {type,x,y,w,h,anchor}=item;
    if(item.gardenTree) return true;
    if(type!=='rock' && type!=='tree') return true;
    if(onAscentShelf(item) || onCourtPath(x,y)) return false;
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
  objects.push(...sacredTreeSigns,...ascentGroves(),...towerGroves(land),...moonGarden(),...archiveGarden(),...archiveRocks(rockModels[4]),
    ...swordGarden(rockModels[2]),...herbGroves(rockModels[3]));
  objects.push(medicineKiln(herbKiln),...kilnJars(herbKiln),...herbOutcrops.map(rock=>valleyRockSprite(rock,false)),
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
  const ambience=createSectAmbience(land);
  const atmosphere=createSectAtmosphere(land,objects);
  const waterSurfaces=createSectWater(moonPavilion);
  const herbFalls=herbCascades(land);
  const forestEffects=createForestEffects(land,objects);
  const greatMaple=objects.find(item=>item.huyetPhong);
  const greatGroves=objects.filter(item=>item.drawCanopyBody && !item.huyetPhong);
  const [moonStair]=moonStairs;
  const hallLeft=hall.x-hall.w/2, hallBottom=hall.y+hall.anchor;
  const training=createTrainingTargets(trainingLocations,'sword');
  const runes=createTrainingTargets(runeLocations);
  const sparring=createTrainingTargets(arenaTargets);
  const trainingPosts=[...training,...runes,...sparring];
  for(const [runeIndex,rune] of runes.entries()) Object.assign(rune,{type:'rune',runeIndex,h:runeHeight});
  objects.push(...training,...runes,...sparring,spiritStone,retreatSign,transit.air);
  objects.sort((a,b)=>a.y-b.y);
  const guideObjects=objects.filter(({type,id})=>['guide','spirit-stone'].includes(type) || id===retreatEntrance.id);
  const canWalk=createSectWalkability(land,scenerySolidAt);

  function slideAlong(x,y,dx,dy) {
    const bridge=land.bridgeAt(x,y);
    if(bridge) return slideAlongBridge(bridge,x,y,dx,dy);
    const step=slideAlongLibraryStair(x,y,dx,dy);
    if(step && !traceWalk(canWalk,x,y,step[0]-x,step[1]-y,1).blocked) return step;
  }

  function drawObject(item,hero,effects,time,bounds) {
    const {x,y,type}=item;
    if(type==='herb') {
      if(state.herbs.has(item.id) && !(hero.player && canStartAlchemyTraining(hero.player))) return;
      drawGardenHerb(ctx,item,time,effects.reducedEffects.matches);
    } else if(type==='sky-tower' || type==='tower-keeper' || type==='tower-statue' || type==='tower-lamp') {
      drawTowerSite(ctx,item,hero,atlases?.sectGuides,time,reducedScenery,statueImage);
    } else if(type==='guide') {
      if(journey?.guideOmen(item.id)) omen(ctx,item.id,x,y,time,effects.reducedEffects.matches);
      // The archive keeper stands directly on the two-way stair approach.
      // Let the player pass behind the robe without losing their silhouette.
      if(item.id==='librarian' && hero.y<y) {
        const overlap=clamp((29-Math.abs(hero.x-x))/16,0,1)*clamp((item.h+3-y+hero.y)/17,0,1);
        ctx.save();
        ctx.globalAlpha*=1-.76*overlap;
        drawGuide(ctx,item,time,effects.reducedEffects.matches);
        ctx.restore();
      } else drawGuide(ctx,item,time,effects.reducedEffects.matches);
    }
    else if(type==='target') drawTarget(ctx,item,effects.reducedEffects.matches);
    else if(type==='rune') drawSealRune(ctx,item,hero,sealMotion,time,reducedScenery);
    else if(type==='transit-light') transit.drawAir(ctx,time,reducedScenery);
    else if(type==='sign') drawSign(ctx,item);
    else if(type==='sacred-tree-sign') drawSacredTreeSign(ctx,item,hero);
    else if(type==='lamp' && item.mountain) drawMountainLamp(ctx,item,time,reducedScenery);
    else if(type==='court-lamp') drawMountainLamp(ctx,item,time,effects.reducedEffects.matches);
    else if(type==='court-banner') drawCourtBanner(ctx,item,time,effects.reducedEffects.matches);
    else if(type==='lamp') drawPillarLantern(ctx,x,y);
    else if(type==='citadel-court-lantern') drawCitadelCourtLantern(ctx,item,time,effects.reducedEffects.matches);
    else if(type==='sword-stele') drawSwordStele(ctx,hero,time,effects.reducedEffects.matches);
    else if(type==='plaza-pillar') drawPlazaPillar(ctx,item);
    else if(type==='moon-light') drawMoonLantern(ctx,item,time,effects.reducedEffects.matches,hero);
    else if(type==='island-marker' && item.theme==='library') drawArchiveLantern(ctx,item,time,effects.reducedEffects.matches,hero);
    else if(type==='island-marker') drawIslandMarker(ctx,item,effects.reducedEffects.matches?0:time,graphics.light);
    else if(type==='pool-monument') drawPoolMonument(ctx,item,time,effects.reducedEffects.matches || !graphics.water,hero);
    else if(type==='herb-kiln') drawMedicineKiln(ctx,item,time,effects.reducedEffects.matches || !graphics.light,hero,graphics.particles);
    else if(item.roofImage) drawSmallBuilding(ctx,item,hero,time,effects.reducedEffects.matches);
    else if(type==='waterfall') drawSwordWaterfall(ctx,item,time,effects.reducedEffects.matches || !graphics.water);
    else if(type==='seal-altar') drawSealAltar(ctx,hero,sealMotion.lighting(reducedScenery),time);
    else if(type==='seal') drawSealGate(ctx,item,hero,sealMotion.lighting(reducedScenery),time);
    else if(type==='seal-ward') drawSealWard(ctx,item,hero,sealMotion.lighting(reducedScenery),time);
    else if(type==='seal-brazier' || type==='stair-brazier' || type==='ritual-brazier') {
      drawSectBrazier(ctx,item,time,reducedScenery,hero);
    }
    else if(item===moonPavilion) {
      // The projecting eaves overhang the narrow path beside each wing.
      const overlap=clamp((item.w/2+6-Math.abs(x-hero.x))/22,0,1)*
        clamp((moonStair.top-hero.y)/11,0,1);
      drawMoonPavilionUpper(ctx,item,time,effects.reducedEffects.matches || !graphics.light,hero,overlap);
    }
    else if(projectedHalls.has(item)) {
      const footprint=projectedHalls.get(item).footprintAt(hero.x);
      const depth=(footprint?.back ?? y)-hero.y;
      // At the apothecary the path touches the back wall. Keep the player
      // visible right up to it, but do not fade from the island to the north.
      const behind=item===herbHall || item===libraryHall
        ? clamp(depth/18+(footprint?1:0),0,1)*clamp((hero.y-(y-item.h)-5)/20,0,1)
        : clamp(depth/18,0,1)*clamp((item.h-depth-5)/20,0,1);
      const cover=clamp((item.w/2-Math.abs(x-hero.x))/25,0,1)*behind;
      ctx.save();
      ctx.globalAlpha*=1-cover*.62;
      if(item===herbHall || item===libraryHall) ctx.imageSmoothingEnabled=true;
      ctx.drawImage(item.image,x-item.w/2,y+item.anchor-item.h,item.w,item.h);
      if(item===swordHall) drawSwordHallLight(ctx,x,time,effects.reducedEffects.matches,bounds);
      else if(item===libraryHall) drawArchiveHallEffects(ctx,item,time,effects.reducedEffects.matches);
      else if(item===herbHall) {
        const reduced=effects.reducedEffects.matches;
        if(graphics.light) drawHerbHallLight(ctx,time,reduced,bounds);
        drawHerbBanners(ctx,time,reduced,bounds);
        drawHerbLanterns(ctx,time,reduced,bounds,graphics.light,graphics.particles);
      }
      ctx.restore();
    }
    else if(item===greatGate) drawGreatGate(ctx,item,hero,time,effects.reducedEffects.matches);
    else if(item.entranceLayers) {
      const depth=y-hero.y, side=Math.abs(hero.x-x)/item.w;
      const clearDepth=type==='gate'?18:0;
      const cover=clamp((.35-side)/.12,0,1)*clamp((depth-clearDepth)/18,0,1)*
        clamp((item.h-depth-8)/22,0,1);
      if(type==='gate' && cover>0) {
        drawEntranceBase(ctx,item);
        drawGateCutaway(ctx,item,item.entranceLayers.upper,hero,cover);
      } else if(cover>0) {
        drawEntranceBase(ctx,item);
        drawEntranceUpper(ctx,item,1-.58*cover);
      } else ctx.drawImage(item.image,x-item.w/2,y+item.anchor-item.h,item.w,item.h);
      if(type==='gate' && item.style==='small') drawMountainGateLight(ctx,item,time,reducedScenery,cover);
    }
    else if(type==='astrolabe') {
      const depth=y-hero.y;
      const cover=clamp((item.w/2+12-Math.abs(x-hero.x))/16,0,1)*clamp(depth/10,0,1)*clamp((item.h-depth)/23,0,1);
      drawAstrolabe(ctx,item,time,effects.reducedEffects.matches,hero,cover,journey?.astrolabePhase());
    }
    else if(type==='ritual-tablet') drawRitualTablet(ctx,item);
    else if(item.drawCanopyBody) {
      const px=hero.x-x,py=hero.y-y;
      ctx.save();
      ctx.translate(x,y);
      ctx.imageSmoothingEnabled=false;
      item.drawCanopyBody(ctx,px,py,time,reducedScenery || !graphics.foliage);
      if(graphics.treeAura) {
        if(item.huyetPhong) drawHuyetFrontQi(ctx,px,py,time,reducedScenery);
        else drawGroveFrontQi(ctx,item,px,py,time);
      }
      ctx.restore();
    }
    else {
      const {image,w,h,age}=item;
      const anchor=item.anchor ?? (type==='tree'?7:8)*item.size;
      const grove=Boolean(item.crownPads);
      const plant=graphics.foliage && (type==='tree' || type==='shrub') &&
        !(grove && effects.reducedEffects.matches);
      const flex=age==='sacred'?.009:grove?.015:.03;
      const breeze=plant?breezeAt(x,y,time)*flex:0;
      const lean=plant?breeze+plantBend(item,reducedScenery)*(age==='sacred'?.072:.135):0;
      ctx.save();
      if(y>hero.y && (grove || y-h<hero.y-15)) {
        const cover=grove?groveCover(item,hero):
          clamp((w*.46-Math.abs(hero.x-x-(item.coverOffset??0)))/(w*.14),0,1);
        ctx.globalAlpha=1-cover*(type==='tree'?.67:.46);
      }
      ctx.translate(x,y);
      ctx.imageSmoothingEnabled=grove?ctx.getTransform().a*w<image.width:
        type==='kiln-jar' && ctx.getTransform().a<3;
      if(lean) ctx.transform(1,0,-lean,1,0,0);
      ctx.drawImage(image,-w/2,anchor-h,w,h);
      if(grove && plant) shedPetals(ctx,item,time,graphics.particles);
      ctx.restore();
    }
  }

  const shadowObjects=objects.filter(({type})=>
    type==='tree' || type==='rock' || type==='valley-rock' || type==='gate' || type==='seal' || type==='bell-arch');
  // Scenery anchors stay fixed even while leaves, cloth and lights move.
  // Retain painter order and the original overhang of each sprite.
  const sceneryBounds=objects.map(item=>{
    const margin=item.drawCanopyBody?Math.max(-item.spriteLeft,item.w+item.spriteLeft)+85:
      Math.max(80,(item.w ?? item.bounds?.w ?? 0)/2);
    const overhang=item.drawCanopyBody?item.anchor+12:item.type==='waterfall'?item.length+14:item.overhang??14;
    const above=item.drawCanopyBody?item.h-item.anchor+40:item.h ?? item.bounds?.h ?? 60;
    return {item,left:item.x-margin,right:item.x+margin,top:item.y-above,bottom:item.y+overhang};
  });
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
    const gateMotion=createGateMotion();
    const overlay=ctx.canvas.parentElement;
    const medallion=overlay?.querySelector('#hud-cultivation');
    const location=overlay?.querySelector('.hud-location');
    let safeFeet=.75,safeRoof=.04,swordFeet=.83;
    function measureFraming() {
      if(!medallion) return;
      const box=ctx.canvas.getBoundingClientRect();
      const height=Math.min(box.height,box.width*ctx.canvas.height/ctx.canvas.width);
      if(height<=0) return;
      const top=box.top+(box.height-height)/2;
      const freeHeight=medallion.getBoundingClientRect().top-top-10;
      safeFeet=clamp(freeHeight/height,.44,.75);
      swordFeet=clamp(freeHeight/height,.44,.83);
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
    function framing(viewport) {
      const central=clamp(1-Math.max(0,Math.abs(hero.x-courtAxis)-180)/245,0,1);
      const reveal=central*clamp((greatGateY+166-hero.y)/120,0,1)*clamp((hero.y-lowerCourt.y)/126,0,1);
      // Look into the open square as the player crosses the threshold. Reserve
      // the same clearance above the skill bar as the view of the main hall.
      const focus=reveal*clamp((greatGateY+64-hero.y)/132,0,1)*
        clamp((hero.y-greatGateY+316)/215,0,1);
      const gateLook=Math.min(78/viewport.height,clamp(safeFeet-.5,0,.13))*focus*focus*(3-2*focus);
      const courtZoom=clamp(viewport.width/(lowerCourt.w+48),.74,.83);
      const inCourt=central*clamp((greatGateY-hero.y)/170,0,1)*clamp((hero.y-440)/180,0,1);
      const atMoon=clamp(1-Math.max(0,Math.abs(hero.x-moonIslet.x)-180)/165,0,1)*
        clamp((850-hero.y)/110,0,1)*clamp((hero.y-475)/180,0,1);
      const {atHall,lookUp,hallZoom,northLimit}=citadelFraming(viewport,hall,hero.y,central,safeFeet,safeRoof);
      const atIsland=Math.max(...Object.values(islandCourts).map(court=>clamp(1-Math.max(0,
        Math.hypot(hero.x-court.x,hero.y-court.y)-100)/260,0,1)));
      const gardenCenterY=herbGarden.y+herbGarden.h/2;
      const atGarden=clamp(1-Math.max(0,Math.abs(hero.x-herbGarden.axis)-100)/130,0,1)*
        clamp(1-Math.max(0,Math.abs(hero.y-gardenCenterY)-100)/110,0,1);
      const atMaple=greatMaple?clamp((322-Math.hypot(hero.x-greatMaple.x,hero.y-greatMaple.y))/205,0,1):0;
      const groveDistance=greatGroves.reduce((nearest,{x,y})=>
        Math.min(nearest,Math.hypot((hero.x-x)*.86,hero.y-y+60)),Infinity);
      const atGrove=clamp((310-groveDistance)/200,0,1);
      const baseZoom=1-Math.max(reveal*(1-courtZoom),inCourt*.12,atMoon*.23,atHall*.40,atIsland*.29,atGarden*.18,atMaple*.25,atGrove*.28);
      const atSword=clamp((288-Math.abs(hero.x-swordHall.x))/146,0,1)*
        clamp((939-hero.y)/136,0,1)*clamp((hero.y-550)/102,0,1);
      // Reveal the sword above the ridge as the player climbs, keeping feet
      // above the actual HUD and respecting the map's normal zoom floor.
      const climb=clamp((swordStairFlights.at(-1).bottom-hero.y)/130,0,1);
      const swordLook=clamp(swordFeet-.5,0,.23+.10*climb*climb*(3-2*climb))*atSword*atSword*(3-2*atSword);
      const atLibrary=clamp((247-Math.abs(hero.x-libraryHall.x))/150,0,1)*
        clamp((libraryHall.y+184-hero.y)/115,0,1)*clamp((hero.y-410)/74,0,1);
      const archiveLook=clamp(safeFeet-.5,0,.23)*atLibrary*atLibrary*(3-2*atLibrary);
      const atHerbHall=clamp((251-Math.abs(hero.x-herbHall.x))/142,0,1)*
        clamp((herbHall.y+161-hero.y)/115,0,1)*clamp((hero.y-herbHall.y+113)/62,0,1);
      const herbLook=clamp(safeFeet-.5,0,.23)*atHerbHall*atHerbHall*(3-2*atHerbHall);
      const atGreatGate=central*clamp((greatGateY+177-hero.y)/99,0,1)*clamp((hero.y-greatGateY+118)/84,0,1);
      // Leave headroom for the halo on the final flight of steps.
      const gateZoom=viewport.height*.48/Math.max(1,hero.y-greatGateY+greatGate.h-greatGate.anchor);
      const atTower=clamp((300-Math.hypot(hero.x-towerHall.x,hero.y-towerHall.y-55))/145,0,1);
      // The three podiums are part of the view on arrival. Frame the whole
      // scene between the map header and the action prompt while approaching.
      const towerRoof=towerHall.y+towerHall.anchor-towerHall.h;
      const towerTop=medallion?Math.max(.10,safeRoof):safeRoof;
      const towerBottom=medallion?Math.min(.69,safeFeet):.86;
      const towerSpan=Math.max(hero.y,towerStatues[0].y+25)-towerRoof;
      // The southern map edge limits how far the camera can pull back.
      const towerZoom=viewport.height*Math.max((towerBottom-towerTop)/towerSpan,
        (1-towerTop)/(mapHeight-towerRoof));
      const zoomForRoof=({y,h,anchor})=>viewport.height*(safeFeet-safeRoof)/Math.max(1,hero.y-(y+anchor-h));
      const atPavilion=clamp((259-Math.abs(hero.x-moonPavilion.x))/130,0,1)*
        clamp((668-hero.y)/95,0,1)*clamp((hero.y-415)/80,0,1);
      const moonLook=clamp(safeFeet-.5,0,.21)*atPavilion*atPavilion*(3-2*atPavilion);
      const fitted=baseZoom+(Math.min(baseZoom,hallZoom)-baseZoom)*atHall+
        (Math.min(baseZoom,zoomForRoof(moonPavilion),viewport.width/(moonPavilion.w+48))-baseZoom)*atPavilion+
        (Math.min(baseZoom,zoomForRoof(swordHall),viewport.width/(swordHall.w+90))-baseZoom)*atSword+
        (Math.min(baseZoom,zoomForRoof(libraryHall),viewport.width/(libraryHall.w+64))-baseZoom)*atLibrary+
        (Math.min(baseZoom,zoomForRoof(herbHall),viewport.width/(herbHall.w+48))-baseZoom)*atHerbHall+
        (Math.min(baseZoom,gateZoom,viewport.width*.92/greatGate.w)-baseZoom)*atGreatGate+
        (Math.min(baseZoom,Math.max(.31,towerZoom))-baseZoom)*atTower;
      // At the seal the interaction is at the south gate, a full court away
      // from the flame. Ease into the composition on approach, before ignition.
      const atSeal=state.runeHits?.size===runes.length || state.sealed ?
        clamp((142-Math.hypot(hero.x-sealContact.x,hero.y-sealContact.y))/90,0,1) : 0;
      const groundDepth=deerFormationDepth(hero.mounted);
      const sealSpan=hero.y-sealAltar.y+sealAltar.h+groundDepth;
      const sealZoom=Math.max(.5,Math.min(viewport.width/420,viewport.height*(safeFeet-.06)/Math.max(1,sealSpan)));
      return {scene:fitted+atSeal*(Math.min(fitted,sealZoom)-fitted),northLimit,lookUp:Math.max(lookUp,gateLook,swordLook,herbLook,moonLook,archiveLook)};
    }
    // Many overlapping zones frame this map, so the view eases slowly and only
    // zooms back in once the hero has clearly left a zone (see view-zoom.js).
    const viewZoom=createViewZoom({response:4});
    let region;
    const nearby=[],shadows=[];
    function updateRegion(x,y,w,h) {
      if(region && x>=region.left && y>=region.top && x+w<=region.right && y+h<=region.bottom) return;
      const left=x-96,right=x+w+96,top=y-96,bottom=y+h+96;
      region={left,right,top,bottom};
      nearby.length=shadows.length=0;
      for(const box of sceneryBounds) {
        if(box.item===spiritStone || (box.right>=left && box.left<=right && box.bottom>=top && box.top<=bottom))
          nearby.push(box);
      }
      for(const item of shadowObjects) {
        if(item.x>=left-65 && item.x<=right+65 && item.y>=top-6 && item.y<=bottom+38) shadows.push(item);
      }
    }
    let lastFootX=hero.x,lastFootY=hero.y,headingX=0,headingY=-1;

    return function draw(dt,time) {
      greatGate.open=gateMotion(hero.x-greatGate.x,hero.y-greatGate.y,dt,effects.reducedEffects.matches);
      const movementX=hero.x-lastFootX,movementY=hero.y-lastFootY;
      lastFootX=hero.x;
      lastFootY=hero.y;
      if(movementX || movementY) {
        headingX=movementX;
        headingY=movementY;
      }
      let lift=0;
      const stair=hero.stride && movementY && !effects.reducedEffects.matches && stairAt(hero.x,hero.y);
      const onCourtStep=stair && courtStairs.includes(stair);
      const tread=stair && stairTreadAt(stair,hero.y);
      if(stair) {
        const {top,end,riser}=tread;
        const phase=stair.reverse?hero.y-top:end-hero.y;
        const ascending=stair.reverse?movementY>0:movementY<0;
        if(onCourtStep) {
          const stride=clamp(phase/(end-top),0,1);
          if(!hero.jumpHeight && !hero.mounted) lift=riser*(ascending?.65:.4)*Math.sin(Math.PI*stride)**2;
        } else lift=(ascending?4.8:2.5)*Math.sin(Math.PI*clamp(phase/riser,0,1));
      }
      const viewport=canvasViewport(ctx);
      const {scene,northLimit,lookUp}=framing(viewport);
      const currentZoom=viewZoom({scene,mount:mountZoomTarget(hero),user:manualZoom(),
        fit:Math.max(viewport.width/mapWidth,viewport.height/mapHeight),dt,reduced:effects.reducedEffects.matches});
      const width=viewport.width/currentZoom,height=viewport.height/currentZoom;
      const density=ctx.canvas.width/viewport.width*currentZoom;
      // Leave headroom for the floating stone while keeping the player and
      // the front seal in view. Keep the wheel zoom and the hall framing intact.
      const distanceToStone=Math.hypot(hero.x-spiritStone.x,hero.y-spiritStone.y);
      const approach=clamp((148-distanceToStone)/108,0,1);
      const headroom=clamp(41+(hero.y-spiritStone.y)*.6,0,height*clamp(safeFeet-.5,0,.16));
      const offset=Math.max(height*lookUp,headroom*approach*approach*(3-2*approach));
      const focus=offset?{x:hero.x,y:hero.y-offset}:hero;
      const {cx,cy}=centeredView(focus,width,height,mapWidth,mapHeight,density,northLimit);

      ctx.save();
      ctx.imageSmoothingEnabled=false;
      ctx.setTransform(density,0,0,density,-Math.round(cx*density),-Math.round(cy*density));
      painter.drawGround(ctx,cx,cy,width,height,headingX,headingY);
      const stillWater=effects.reducedEffects.matches || !graphics.water;
      drawSwordPonds(ctx,cx,cy,width,height,time,stillWater);
      const rails=towerRailBounds;
      if(cx<rails.x+rails.w && cx+width>rails.x && cy<rails.y+rails.h && cy+height>rails.y) drawTowerRails(ctx);
      ambience.drawGround(ctx,cx,cy,width,height,time,reducedScenery,effects.reducedEffects.matches);
      if(onCourtStep) drawStepLight(ctx,hero,stair,tread);
      if(!effects.reducedEffects.matches) {
        if(cx<1000 && cx+width>570 && cy<900 && cy+height>820) drawSwordImpacts(ctx,training);
        for(const target of sparring) if(target.recoil>0) drawArenaImpact(ctx,target);
      }
      drawCourtPonds(ctx,cx,cy,width,height,time,stillWater,hero);
      waterSurfaces(ctx,cx,cy,width,height,time,stillWater);
      const bounds={x:cx,y:cy,width,height};
      drawHerbCascades(ctx,herbFalls,bounds,time,effects.reducedEffects.matches || !graphics.water);
      const inSealCourt=sealArrayVisible(bounds);
      if(inSealCourt) drawSealPaving(ctx);
      const sky=atmosphere.frame(time,reducedScenery);
      atmosphere.drawGround(ctx,bounds,sky);
      if(graphics.light) drawMoonSheen(ctx,bounds,time,effects.reducedEffects.matches || !graphics.water);
      if(cx<2450+towerOffset.x && cx+width>1945+towerOffset.x && cy<1900+towerOffset.y &&
        cy+height>1510+towerOffset.y) drawTowerLight(ctx,hero,time,reducedScenery);
      const awakeningAge=journey?.awakeningAge();
      const ritualVisible=spiritStone.x>=cx-112 && spiritStone.x<=cx+width+112 &&
        spiritStone.y>=cy-82 && spiritStone.y<=cy+height+190;
      const rite=(ritualVisible || awakeningAge!==undefined) ? ritualFrame(time,effects.reducedEffects.matches,
        awakeningAge,hero.player?.spiritRoots,distanceToStone) : undefined;
      if(ritualVisible) drawRitualArray(ctx,rite);
      if(graphics.light && !effects.reducedEffects.matches && journey?.astrolabePhase()) {
        drawAstrolabeLight(ctx,journey.astrolabePhase());
      }
      sealMotion.update(time,state.runeHits,journey?.sealTouchCount());
      if(cx<3078 && cx+width>2612 && cy<1630 && cy+height>1196) {
        drawWallLights(ctx,sealMotion.lighting(reducedScenery),time);
      }
      transit.draw(ctx,bounds,time,reducedScenery);
      if(inSealCourt) drawSealLight(ctx,sealMotion.lighting(reducedScenery),time);
      if(sealContact.x>cx-52 && sealContact.x<cx+width+52 && sealContact.y>cy-24 && sealContact.y<cy+height+24) {
        drawThresholdLight(ctx,sealMotion.lighting(reducedScenery));
      }
      for(const item of sectBraziers) {
        if(item.x>cx-56 && item.x<cx+width+56 && item.y>cy-16 && item.y<cy+height+16) {
          drawBrazierGround(ctx,item,time,reducedScenery);
        }
      }
      if(cx<hallLeft+hall.w && cx+width>hallLeft && cy<citadelFlights.at(-1).bottom+4 && cy+height>hallBottom-hall.h) {
        drawCitadel(ctx,hall,hero,time,effects.reducedEffects.matches);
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
      // The entire upper façade is behind the threshold, including the
      // stair and the two exposed paths outside the retaining walls.
      const inFrontOfMoonHall=hero.y>=moonStair.top && hero.y<=moonStair.bottom &&
        Math.abs(hero.x-moonStair.x)<moonPavilion.w/2+8;
      if(Math.abs(moonPavilion.x-(cx+width/2))<width/2+moonPavilion.w/2 &&
          cy<moonPavilion.y+moonPavilion.anchor && cy+height>moonPavilion.y-80) {
        drawMoonPavilionBase(ctx,moonPavilion);
        if(inFrontOfMoonHall) drawMoonPavilionUpper(ctx,moonPavilion,time,effects.reducedEffects.matches || !graphics.light);
      }
      forestEffects(ctx,cx,cy,width,height,time,reducedScenery);
      updateRegion(cx,cy,width,height);
      if(graphics.shadows) for(const item of shadows) {
        if(item.x>=cx-65 && item.x<cx+width+65 && item.y>=cy-6 && item.y<cy+height+38) {
          drawSceneryShadow(item,sky);
        }
      }
      if(Math.abs(moonGate.x-cx-width/2)<width/2+60 && Math.abs(moonGate.y-cy-height/2)<height/2+60)
        drawMoonSeal(ctx,moonGate,journey?.moonOpen(),time,effects.reducedEffects.matches);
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
      if(awakeningAge!==undefined && Math.abs(cx+width/2-spiritStone.x)<width/2+112 &&
          spiritStone.y>cy-30 && spiritStone.y-660<cy+height) {
        drawAwakeningSky(ctx,spiritStone.x,spiritStone.y,rite);
      }
      actor.drawDashGhosts();
      // During the rite the recipient stays in front, even when approaching
      // from the northern steps. Normally the stone follows the map's Y sort.
      const receiving=awakeningAge!==undefined && distanceToStone<66;
      if(receiving) drawSpiritStone(ctx,spiritStone.x,spiritStone.y,rite);
      const drawPlayer=()=>{
        // Draw the hall after the trees behind it, then the player on its porch.
        if(porchHall) drawObject(porchHall,hero,effects,time,bounds);
        actor.drawAfterimages();
        actor.drawHero(lift,receiving ? {hideNameplate:true} : undefined);
        if(inFrontOfMoonHall) drawMoonPorchRail(ctx,hero);
      };
      let heroDrawn=false;
      for(const {item,left,right,top,bottom} of nearby) {
        if(item===hall || (item===moonPavilion && inFrontOfMoonHall) || item===porchHall) continue;
        if(!heroDrawn && item.y>hero.y) {drawPlayer();heroDrawn=true;}
        if(item===spiritStone) {
          if(ritualVisible && !receiving) {
            const depth=item.y-hero.y;
            const cover=clamp((43-Math.abs(item.x-hero.x))/24,0,1)*
              clamp(depth/14,0,1)*clamp((item.h-depth)/24,0,1);
            drawSpiritStone(ctx,item.x,item.y,rite,cover);
          }
          continue;
        }
        if(right<cx || left>cx+width || bottom<cy || top>cy+height) continue;
        drawObject(item,hero,effects,time,bounds);
      }
      if(!heroDrawn) drawPlayer();
      if(awakeningAge!==undefined) drawAwakeningReturn(ctx,spiritStone.x,spiritStone.y,hero,rite);
      atmosphere.drawAir(ctx,bounds,sky,hero);
      effects.drawCombatMotes();
      effects.drawPowder();
      // Keep the glyph above scenery and at a consistent size as the camera zooms.
      const markerMargin=25/currentZoom;
      for(const {id,x,y,h=43} of guideObjects) {
        const head=y-h-5;
        if(x<cx-markerMargin || x>cx+width+markerMargin || head<cy || head>cy+height+markerMargin) continue;
        const marker=journey?.questMarker?.(id);
        if(!marker) continue;
        // Shift the prompt toward the keeper's shoulder when climbing
        // through its normal screen position, clear of the player's head.
        const shift=id==='librarian'?clamp((45-Math.abs(hero.x-x))/19,0,1)*
          clamp((y+14-hero.y)/22,0,1)*clamp((hero.y-head+markerMargin+20)/23,0,1):0;
        drawQuestMarker(ctx,x-shift*(21+markerMargin*.48),head+shift*14,marker,currentZoom);
      }
      drawTrainingDamage(ctx,trainingPosts,effects.reducedEffects.matches);
      ctx.restore();
    };
  }

  return {
    startTransit:transit.start,
    title:'Tông Môn',mapWidth,mapHeight,spawn,zoneAt,objects,trainingPosts,canWalk,slideAlong,terrainNoise,
    awakeningInProgress:()=>journey?.awakeningAge() !== undefined,
    touchSpiritStone:(x,y)=>journey?.touchStone(x,y),
    chapterDestination:id=>journey?.chapterDestination?.(id),
    openChapterDialogue:id=>journey?.openChapterDialogue?.(id),
    npcTopics:id=>journey?.npcTopics(id) ?? [],
    trackedChapterWork:()=>journey?.trackedChapterWork?.(),
    chapterWorkProgress:id=>journey?.chapterWorkProgress(id),
    minimapMarkers:sectMarkers,
    createOverview:()=>atlases?.sectOverview ?? (overview??=createTerrainOverview(land)),
    leavesFootprint:canWalk,emitsDashDust:canWalk,createRenderer,
    dispose() {
      framingObserver?.disconnect();
      ctx.canvas.parentElement?.querySelector('#interact')?.removeAttribute('data-tower-hint');
      painter.dispose();
      waterSurfaces.dispose();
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
