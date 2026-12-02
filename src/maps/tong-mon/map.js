import {clamp, ellipse, pixel, polygon, randomFrom, viewWidth, viewHeight} from '../../engine/pixels.js';
import {plantBend} from '../../effects/plant-motion.js';
import {createTrainingTargets, drawTarget} from '../../npcs/training-target.js';
import {coniferArt} from '../scenery-conifers.js';
import {buildingSprite,createRockSprite,drawBanner,drawGuide,drawHerb,drawPillarLantern,
  drawRune,drawSign,groveTreeSprite,guideSprite} from './art.js';
import {createJourney} from './activities.js';
import {atBridgeGate} from './bridges.js';
import {behindIslandHall,islandCompoundSolidAt,islandCourts,islandMarkers,islandPoolMonuments,
  islandWaterAt,nearIslandWalk,onIslandCourt} from './island-layout.js';
import {drawIslandMarker,drawPoolMonument} from './island-art.js';
import {astrolabe,moonGroves,moonIslet,moonLights,moonSolidAt} from './moon-layout.js';
import {drawAstrolabe,drawMoonLight} from './moon-art.js';
import {bridges, guides, herbs, mapHeight, mapWidth, runeLocations,
  signs, sites, spawn, stairAt, stairs, trainingLocations,tangShift,createLand} from './layout.js';
import {createTerrainPainter,terrainNoise} from './terrain.js';
import {drawBrazier,drawGallery,drawPlazaPillar,drawRitualRipples,drawRitualTablet,plazaPillars} from './plaza-art.js';
import {braziers,courtAxis,galleries,gardens,gardenTrees,greatGateY,hallCliff,hitsArenaEdge,hitsPavilionBase,
  inRitualWater,insideCourt,plazaObstacles,ring,ritual,ritualTablet,skywalk,terraces} from './plaza-layout.js';

const treePalettes=[
  ['#1f4136','#30614b','#4c8255','#79a762'],['#1e493c','#336453','#4e896b','#78a77b'],
  ['#233f49','#34545e','#517477','#719896'],['#304635','#476144','#668052','#96a76b'],
  ['#403c57','#53506e','#686384','#9284a6'],['#342f46','#4e415a','#68556e','#8b708a']
];
const pineLights=['#a6bc71','#a2c18b','#98ada3','#a5b375','#a597b2','#9f819f'];
const rockPalettes=[
  ['#58645a','#7c8c78','#a6a78c'],['#65766e','#879b8b','#b9bda5'],
  ['#526d72','#779397','#a7b6af'],['#59765b','#829878','#aabb95'],
  ['#706a83','#9692a6','#b7afbc'],['#5d526a','#80718c','#a890a7']
];

const gateBlocks=[
  ['shortcut',.52],['eastern',.34],['east-loop',.47]
].map(([id,fraction])=>atBridgeGate(bridges.find(bridge=>bridge.id===id),fraction));

function lampPairs(x,y,gap) {
  return [-gap,gap].map(dx=>({type:'lamp',x:x+dx,y}));
}

function spawnObjects(land,atlases) {
  const random=randomFrom(15377);
  const models=treePalettes.map((colors,i)=>Array.from({length:11},(_,n)=>{
    const seed=33461+i*887+n*547;
    if(n>=5 && i===2) return {image:groveTreeSprite(seed,'jade'),density:1,anchor:9};
    if(n>=4 && i===3) return {image:groveTreeSprite(seed,n%2?'autumn':'coral'),density:1,anchor:9};
    if(n>=4 && i===4) return {image:groveTreeSprite(seed,n%2?'orchid':'cloud'),density:1,anchor:9};
    if(n>=5 && i===5) return {image:groveTreeSprite(seed,n%2?'orchid':'withered'),density:1,anchor:9};
    const palette=n%2===0?colors:[colors[0],colors[1],colors[3],colors[2]];
    return {image:coniferArt(seed,false,2,{colors:palette,light:pineLights[i]}),density:2,anchor:6};
  }));
  const rocks=rockPalettes.map((colors,i)=>Array.from({length:7},(_,n)=>({
    image:createRockSprite(1873+i*267+n*601,colors),density:2,anchor:9
  })));
  const objects=sites.map(site=>({...site,...buildingSprite(site,atlases)}));
  const cultivated=(x,y)=>Math.hypot(x-moonIslet.x,y-moonIslet.y)<111 || terraces.some(terrace=>insideCourt(x,y,terrace,36)) ||
    onIslandCourt(x,y,36) || islandWaterAt(x,y,24) || behindIslandHall(x,y) ||
    (x>605 && x<978 && y>735 && y<1034) || (x>479 && x<1053 && y>1415 && y<1695) ||
    (x>2374+tangShift && x<2727+tangShift && y>525 && y<722) || (x>2670 && x<3020 && y>1195 && y<1463) ||
    (x>1440 && x<1970 && y>1215 && y<1390) || (x>1600 && x<1800 && y>1888);
  function addPlant(x,y,biome,size,type) {
    const variants=type==='tree'?models[biome]:rocks[biome];
    const {image,density,anchor}=variants[Math.floor(random()*variants.length)];
    const widthScale=.79+random()*.42;
    objects.push({type,x,y,size,image,anchor:anchor*size,w:image.width*size*widthScale/density,
      h:image.height*size/density});
  }
  for(let y=55;y<mapHeight;y+=45) for(let x=40;x<mapWidth;x+=44) {
    const px=x+(random()-.5)*35,py=y+(random()-.5)*32;
    const margin=land.marginAt(px,py);
    if(margin<10 || cultivated(px,py) || land.onRoad(px,py)) continue;
    const biome=land.biomeAt(px,py);
    if(biome===6) continue;
    if(random()<.62) {
      const type=random()<(biome===5?.48:.19)?'rock':'tree';
      addPlant(px,py,biome,.42+random()*.56,type);
    }
  }
  // Foreground crags frame the climb and drop away just before the main gate.
  const [mountainStair]=stairs;
  for(let y=mountainStair.top+40;y<1920;y+=36+random()*23) {
    for(const side of [-1,1]) {
      const x=mountainStair.x+side*(79+random()*19);
      if(land.marginAt(x,y)>=6) addPlant(x,y,0,.42+random()*.35,random()<.76?'rock':'tree');
    }
  }
  for(const [x,y,biome,size] of [
    [1505,1965,0,1.14],[1858,1959,0,1.16],[1585,1925,0,1],[1820,1941,0,.91],
    [1266,1327,1,.93],[2134,1327,1,1.02],[1144,1083,1,.78],[2256,1083,1,.84],
    [1169,733,1,1.03],[2159,749,1,.94],[1188,624,1,1.16],[2209,686,1,.95],
    [1262,475,1,1.28],[1360,400,1,1.09],[1956,418,1,1.19],[2082,450,1,1.30],
    [1415,346,1,1.24],[1585,334,1,.94],[1795,314,1,1.17],[1969,360,1,.98],
    [621,793,2,1],[969,798,2,.96],[960,1010,2,.92],[624,1008,2,.94],
    [486,1479,3,.92],[487,1536,3,.76],[952,1680,3,1.1],[617,1696,3,1.12],
    [2393+tangShift,587,4,1],[2734+tangShift,655,4,1.18],[2394+tangShift,698,4,.98],[2619+tangShift,740,4,.82],
    [2685,1229,5,1.1],[3003,1229,5,1.06],[2691,1452,5,.9],[3001,1453,5,.97]
  ]) addPlant(x,y,biome,size,'tree');
  for(const [x,y,size] of [[1394,428,2.8],[1283,492,2.15],[1458,342,2.2],
    [1610,320,2.4],[1865,321,2.5],[1989,381,2.6],[2113,516,2.4],[2169,653,1.37],
    [1222,709,1.66],[1350,438,1.57]]) addPlant(x,y,1,size,'rock');
  for(const {x,y,seed,size=1.12} of [...gardenTrees,...moonGroves]) {
    const image=groveTreeSprite(seed,'silver');
    objects.push({type:'tree',x,y,image,w:image.width*size,h:image.height*size,size,anchor:8});
  }
  for(const [x,y,gap] of [
    [1700,1957,48],[1700,1826,63],[1700,1670,63],[1700,1514,63],
    [courtAxis,1352,112],[courtAxis,1268,157],[courtAxis,1188,85],
    [courtAxis,665,108],
    [785,975,105],[785,799,147],[610,1474,60],[3330,549,139],[3330,677,91],
    [2845,1288,106],[2845,1402,99]
  ]) objects.push(...lampPairs(x,y,gap));
  for(const [x,y] of [[1438,1180],[1962,1180],[1361,720],[2039,720],[677,953],[893,953],[2705,1376],[2985,1376]]) {
    objects.push({type:'banner',x,y,muted:x>2600});
  }
  objects.push(...plazaPillars(),astrolabe,
    ...moonLights.map(([x,y])=>({type:'moon-light',x,y})),
    ...islandMarkers.map(marker=>({...marker,type:'island-marker'})),
    ...islandPoolMonuments.map(monument=>({...monument,type:'pool-monument'})),
    {...ritualTablet,type:'ritual-tablet'},
    ...galleries.map(bounds=>({type:'gallery',x:bounds.x+bounds.w/2,y:bounds.y+bounds.h,bounds})),
    ...braziers,
    {type:'sign',x:ring.x+66,y:ring.y+99,text:'Võ đài luyện kiếm'},
    {type:'sign',x:1338,y:1054,text:'Vườn tĩnh tu'},
    ...signs.map(item=>({...item,type:'sign'})),
    ...guides.map(item=>guideSprite({...item,type:'guide'},atlases?.sectGuides)),
    ...herbs.map(item=>({...item,type:'herb'})));
  return objects;
}

function drawGateBlock(ctx,gate) {
  if(gate.id==='shortcut') {
    const {x,y,w}=gate;
    const top=y-w/2+4, bottom=y+w/2-4;
    for(const end of [top,bottom]) {
      pixel(ctx,x-6,end-3,12,6,'#546d7c');
      pixel(ctx,x-4,end-14,8,13,'#778e98');
      pixel(ctx,x-5,end-16,10,3,'#c9d5ce');
    }
    pixel(ctx,x-2,top-11,4,bottom-top+3,'#354a58');
    pixel(ctx,x-2,top-10,1,bottom-top,'#a9bbc0');
    pixel(ctx,x-4,y-12,8,8,'#927d51');
    pixel(ctx,x-2,y-11,4,4,'#d4bd81');
    return;
  }
  ctx.save();
  ctx.translate(gate.x,gate.y);
  ctx.rotate(Math.atan2(gate.ty,gate.tx)+Math.PI/2);
  const w=gate.w;
  pixel(ctx,-w/2,-3,w,7,'#4d4a40');
  pixel(ctx,-w/2,-4,w,2,'#b29f76');
  for(const x of [-w/2,w/2-2]) {
    pixel(ctx,x,-12,3,16,'#5c4c3d');
    pixel(ctx,x-1,-12,5,2,'#d3b984');
  }
  ctx.restore();
}

export function createMap(ctx,atlases) {
  const cliffImage=atlases?.sectHallMountain;
  const land=createLand(), painter=createTerrainPainter(land,cliffImage);
  const state={herbs:new Set()};
  const objects=spawnObjects(land,atlases).filter(({type,x,y})=>{
    if(type!=='rock' && type!=='tree') return true;
    if(land.nearBridge(x,y)) return false;
    if(islandWaterAt(x,y,11) || onIslandCourt(x,y,16) || behindIslandHall(x,y) || nearIslandWalk(x,y)) return false;
    if(type==='rock' && terraces.some(terrace=>insideCourt(x,y,terrace))) return false;
    if(cliffImage && y<546 && x>=hallCliff.x && x<=hallCliff.x+hallCliff.w) return false;
    if(type==='tree' && x>2180 && x<=skywalk.west.x+skywalk.west.w && y<718 && y>skywalk.y) return false;
    return !insideCourt(x,y,skywalk.west,31) && !insideCourt(x,y,skywalk.east,12);
  });
  const hall=objects.find(item=>item.style==='citadel');
  const hallLeft=hall.x-hall.w/2, hallBottom=hall.y+hall.anchor;
  const training=createTrainingTargets(trainingLocations);
  const runes=createTrainingTargets(runeLocations);
  const sparring=createTrainingTargets([[ring.x-59,ring.y-12],[ring.x+59,ring.y-12],[ring.x,ring.y+37]]);
  for(const rune of runes) rune.type='rune';
  objects.push(...training,...runes,...sparring);
  objects.sort((a,b)=>a.y-b.y);
  const walls=sites.filter(site=>site.style!=='citadel' && !site.compound && (site.type==='hall' || site.type==='tower'));
  const [mountainStair]=stairs;

  function closed(gate) {
    return !(gate.id==='shortcut'?state.library:state.access);
  }

  function canWalk(x,y) {
    if(x<14 || y<14 || x>mapWidth-14 || y>mapHeight-14) return false;
    if(y>1381 && y<1882 && x>1340 && x<1880 && !stairAt(x,y)) return false;
    if(y>=mountainStair.top && y<mountainStair.bottom) {
      const side=Math.abs(x-mountainStair.x)-mountainStair.width/2;
      if(side>=0 && side<10) return false;
    }
    if(land.bridgeRailAt(x,y) || (land.marginAt(x,y)<5 && !land.bridgeAt(x,y))) return false;
    if(inRitualWater(x,y) || hitsArenaEdge(x,y) || hitsPavilionBase(x,y) ||
        plazaObstacles.some(wall=>insideCourt(x,y,wall))) return false;
    if(gardens.some(({x:left,y:top,w,h})=>
      ((x-left-w/2)/(w/2-5))**2+((y-top-h/2)/(h/2-5))**2<1)) return false;
    for(const gate of gateBlocks) {
      if(!closed(gate)) continue;
      const dx=x-gate.x,dy=y-gate.y;
      if(Math.abs(dx*gate.tx+dy*gate.ty)<8 &&
          Math.abs(-dx*gate.ty+dy*gate.tx)<gate.w/2+8) return false;
    }
    if(moonSolidAt(x,y) || islandCompoundSolidAt(x,y) || islandWaterAt(x,y,4) ||
      islandMarkers.some(marker=>Math.abs(x-marker.x)<9 && Math.abs(y-marker.y)<5)) return false;
    return !walls.some(site=>Math.abs(x-site.x)<site.width*.34 && y<site.y-5 && y>site.y-site.width*.19);
  }

  function drawObject(item,hero,effects,time) {
    const {x,y,type}=item;
    if(type==='herb') {
      if(state.herbs.has(item.id)) return;
      drawHerb(ctx,x,y,item.kind,1.16);
      ellipse(ctx,'#f1d88a43',x,y-12,5,2);
    } else if(type==='guide') drawGuide(ctx,item);
    else if(type==='target') drawTarget(ctx,item);
    else if(type==='rune') drawRune(ctx,item);
    else if(type==='sign') drawSign(ctx,item);
    else if(type==='lamp') drawPillarLantern(ctx,x,y);
    else if(type==='banner') drawBanner(ctx,x,y,item.muted);
    else if(type==='plaza-pillar') drawPlazaPillar(ctx,item);
    else if(type==='moon-light') drawMoonLight(ctx,item,time);
    else if(type==='island-marker') drawIslandMarker(ctx,item);
    else if(type==='pool-monument') drawPoolMonument(ctx,item);
    else if(type==='astrolabe') drawAstrolabe(ctx,item,time,effects.reducedEffects.matches);
    else if(type==='ritual-tablet') drawRitualTablet(ctx,item);
    else if(type==='brazier') drawBrazier(ctx,item,time,effects.reducedEffects.matches);
    else if(type==='gallery') {
      ctx.save();
      if(insideCourt(hero.x,hero.y,item.bounds,5)) ctx.globalAlpha=.23;
      drawGallery(ctx,item.bounds);
      ctx.restore();
    }
    else {
      const {image,w,h}=item;
      const anchor=item.anchor ?? (type==='tree'?7:8)*item.size;
      const lean=type==='tree'?plantBend(item,effects.reducedEffects.matches)*.18:0;
      ctx.save();
      if(y>hero.y && y-h<hero.y-15 && Math.abs(hero.x-x)<w*.36) {
        ctx.globalAlpha=type==='gate' && item.style==='great'?.20:.54;
      }
      ctx.translate(x,y);
      ctx.imageSmoothingEnabled=false;
      if(lean) ctx.transform(1,0,-lean,1,0,0);
      ctx.drawImage(image,-w/2,anchor-h,w,h);
      ctx.restore();
    }
  }

  function drawSceneryShadow({x,y,size,type,style,w}) {
    if(type==='tree') {
      const points=[[-6,1],[8,-5],[20,-10],[15,-12],[32,-19],[26,-23],[58,-34],
        [56,-23],[49,-15],[37,-9],[40,-5],[21,-2],[14,4]];
      polygon(ctx,'#223d3c48',points.map(([a,b])=>[x+a*size,y+b*size]));
      ellipse(ctx,'#2b3d365b',x+3,y+1,13*size,4*size);
    } else if(type==='rock') {
      ellipse(ctx,'#263e3649',x+7*size,y,31*size,7*size);
      ellipse(ctx,'#29413b65',x+1,y+1,17*size,3.6*size);
    } else if(style==='great' && type==='gate') {
      polygon(ctx,'#38445255',[[x-w*.46,y-4],[x+w*.38,y-4],
        [x+w*.57,y+17],[x-w*.30,y+17]]);
      ellipse(ctx,'#483b3c43',x+4,y+2,w*.4,5);
    }
  }

  function createRenderer({hero,feet},actor,effects) {
    function framing() {
      const central=clamp(1-Math.max(0,Math.abs(hero.x-courtAxis)-180)/245,0,1);
      const reveal=central*clamp((1500-hero.y)/120,0,1)*clamp((hero.y-1180)/105,0,1);
      const inCourt=central*clamp((greatGateY-hero.y)/170,0,1)*clamp((hero.y-440)/180,0,1);
      const atMoon=clamp(1-Math.max(0,Math.abs(hero.x-moonIslet.x)-180)/165,0,1)*
        clamp((850-hero.y)/110,0,1)*clamp((hero.y-475)/180,0,1);
      const atHall=central*clamp((777-hero.y)/130,0,1);
      const atIsland=Math.max(...Object.values(islandCourts).map(court=>clamp(1-Math.max(0,
        Math.hypot(hero.x-court.x,hero.y-court.y)-100)/260,0,1)));
      return {zoom:1-Math.max(reveal*.13,inCourt*.12,atMoon*.23,atHall*.40,atIsland*.29),
        lookAhead:32+reveal*39+inCourt*24+atMoon*91+atHall*182+atIsland*46};
    }
    const opening=framing(), initialW=viewWidth/opening.zoom, initialH=viewHeight/opening.zoom;
    const camera={x:clamp(hero.x-initialW/2,0,mapWidth-initialW),
      y:clamp(hero.y-initialH/2-opening.lookAhead,0,mapHeight-initialH),zoom:opening.zoom};
    let lastFootY=hero.y;

    return function draw(dt,time) {
      const movementY=hero.y-lastFootY;
      lastFootY=hero.y;
      let lift=0;
      if(hero.stride && movementY && !effects.reducedEffects.matches) {
        const stair=stairAt(hero.x,hero.y);
        if(stair) {
          const phase=((stair.bottom-hero.y)/stair.run)%1;
          // The lower edge of each tread is the riser, so the lift peaks near it.
          const contact=clamp(phase/(movementY<0?.62:.45),0,1);
          lift=(movementY<0?4.8:2.5)*Math.sin(Math.PI*contact);
        }
      }
      const {zoom,lookAhead}=framing();
      const ease=Math.min(1,dt*5);
      camera.zoom+=(zoom-camera.zoom)*ease;
      const width=viewWidth/camera.zoom,height=viewHeight/camera.zoom;
      const cxTarget=clamp(hero.x-width/2,0,mapWidth-width);
      const cyTarget=clamp(hero.y-height/2-lookAhead,0,mapHeight-height);
      camera.x+=(cxTarget-camera.x)*ease;
      camera.y+=(cyTarget-camera.y)*ease;
      const {impact}=effects;
      const shake=!effects.reducedEffects.matches && impact.age<impact.life?
        Math.sin(impact.age*49)*impact.force*(1-impact.age/impact.life)**2:0;
      const cx=Math.round(clamp(camera.x+shake,0,mapWidth-width));
      const cy=Math.round(clamp(camera.y+shake*.42,0,mapHeight-height));

      ctx.save();
      ctx.imageSmoothingEnabled=false;
      ctx.scale(camera.zoom,camera.zoom);
      ctx.translate(-cx,-cy);
      painter.drawGround(ctx,cx,cy,width,height);
      // The main stairs are part of the hall sprite and sit behind the actor.
      if(cx<hallLeft+hall.w && cx+width>hallLeft && cy<hallBottom && cy+height>hallBottom-hall.h) {
        ctx.drawImage(hall.image,hallLeft,hallBottom-hall.h,hall.w,hall.h);
      }
      if(!effects.reducedEffects.matches && Math.abs(hero.x-ritual.x)<width/2+ritual.rx &&
          Math.abs(hero.y-ritual.y)<height/2+ritual.ry+90) drawRitualRipples(ctx,time);
      for(const item of objects) {
        if(item.x>=cx-65 && item.x<cx+width+65 && item.y>=cy-6 && item.y<cy+height+38) {
          drawSceneryShadow(item);
        }
      }
      effects.drawExposedGround(cx,cy,width,height);
      effects.drawWaterRipples();
      for(const wave of effects.windWaves) if(wave.age<wave.life) effects.traceSnow(wave);
      for(const gate of gateBlocks) if(closed(gate) && gate.x>=cx-42 && gate.x<=cx+width+42 &&
          gate.y>=cy-10 && gate.y<=cy+height+10) drawGateBlock(ctx,gate);
      for(const foot of feet) {
        foot.age+=dt;
        if(foot.age<5) {
          ctx.globalAlpha=(1-foot.age/5)*.51;
          pixel(ctx,foot.x,foot.y,3,2,'#64786e');
        }
      }
      ctx.globalAlpha=1;
      actor.drawDashGhosts();
      let heroDrawn=false;
      for(const item of objects) {
        if(item===hall) continue;
        if(!heroDrawn && item.y>hero.y) {actor.drawAfterimages();actor.drawHero(lift);heroDrawn=true;}
        const margin=Math.max(80,(item.w ?? item.bounds?.w ?? 0)/2);
        if(item.x<cx-margin || item.x>cx+width+margin || item.y<cy-14 ||
            item.y>cy+height+(item.h ?? item.bounds?.h ?? 60)) continue;
        drawObject(item,hero,effects,time);
      }
      if(!heroDrawn) {actor.drawAfterimages();actor.drawHero(lift);}
      effects.drawCombatMotes();
      effects.drawPowder();
      ctx.restore();
    };
  }

  return {
    title:'Tông Môn',mapWidth,mapHeight,spawn,objects,trainingPosts:[...training,...runes,...sparring],canWalk,terrainNoise,
    leavesFootprint:canWalk,emitsDashDust:canWalk,createRenderer,
    createActivities:(character,hud)=>createJourney(state,character.hero,hud,training,runes),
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
