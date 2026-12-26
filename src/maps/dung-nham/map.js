import {mountZoomTarget} from '../mount-camera.js';
import {createViewZoom} from '../../engine/view-zoom.js';
import {centeredView} from '../../engine/player-camera.js';
import {canvas,canvasViewport,clamp} from '../../engine/pixels.js';
import {createAtmosphere} from './atmosphere.js';
import {createBasaltIsland} from './basalt-island.js';
import {createBridgeLight} from './bridge-light.js';
import {createCombatSiteScenery} from './combat-site-scenery.js';
import {
  caldera,canWalk,combatSites,isMagma,lavaMapId,magmaBubbles,magmaChannels,mapHeight,mapWidth,spawn,zoneAt
} from './expedition-layout.js';
import {createLava} from './lava.js';
import {createCraterStory,drawSleepingTurtle} from './story.js';
import {createReadableTerrain} from './terrain.js';
import {createTerrainDetail} from './terrain-detail.js';
import {createWaterfall} from './waterfall.js';
import {drawStoryMark} from '../story-props.js';

// The new lava reaches only into this strip below the archived caldera.
const extension=[
  [798,736],[842,727],[891,735],[944,749],[1002,760],[1050,771],[1112,774],
  [1171,766],[1230,763],[1291,750],[1351,741],[1415,723],[1467,725],
  [1463,756],[1434,782],[1402,794],[1384,826],[1347,835],[1316,859],
  [1273,869],[1233,890],[1186,892],[1144,913],[1101,908],[1070,918],
  [1024,902],[979,903],[940,884],[897,885],[867,862],[833,850],
  [810,825],[787,803],[782,776]
];

export function createMap(ctx,{calderaOriginal,sleepingTurtle}) {
  const atmosphere=createAtmosphere();
  const basin={x:caldera.x+100,y:caldera.y+60,width:915,height:775};
  const lava=createLava({
    width:mapWidth,height:mapHeight,channels:magmaChannels,bubbleSites:magmaBubbles,isLiquid:isMagma,
    surfaceBounds:basin
  });
  const terrain=createReadableTerrain(calderaOriginal);
  const island=createBasaltIsland(calderaOriginal);
  const drawBridgeLight=createBridgeLight(calderaOriginal,caldera);
  const drawWaterfall=createWaterfall();
  const siteScenery=createCombatSiteScenery(terrain);
  const drawTerrainDetail=createTerrainDetail(terrain);

  const liquid=canvas(basin.width,basin.height), layer=liquid.getContext('2d');
  const mask=canvas(basin.width,basin.height), stencil=mask.getContext('2d',{willReadFrequently:true});
  stencil.drawImage(calderaOriginal,basin.x,basin.y,basin.width,basin.height,0,0,basin.width,basin.height);
  const original=stencil.getImageData(0,0,basin.width,basin.height);
  stencil.clearRect(0,0,basin.width,basin.height);
  stencil.save();
  stencil.translate(-basin.x,-basin.y);
  stencil.beginPath();
  for (const [x,y] of extension) stencil.lineTo(x,y);
  stencil.closePath();
  stencil.fill();
  stencil.restore();
  const coverage=stencil.getImageData(0,0,basin.width,basin.height);
  for (let i=0;i<coverage.data.length;i+=4) {
    const r=original.data[i], g=original.data[i+1], b=original.data[i+2];
    const existing=r>101 && r>g*1.36 && r>b*1.95;
    const y=basin.y+Math.floor(i/4/basin.width);
    const blend=clamp((y-725)/58,0,1);
    const added=coverage.data[i+3]*blend;
    coverage.data[i+3]=Math.round(existing?89+added*.65:added);
  }
  stencil.putImageData(coverage,0,0);
  layer.imageSmoothingEnabled=false;
  let liquidFrame,story;

  function drawGround(g,bounds,time,hero,reduced) {
    const right=bounds.x+bounds.width, bottom=bounds.y+bounds.height;
    const x=Math.max(0,Math.floor(bounds.x)), y=Math.max(0,Math.floor(bounds.y));
    const width=Math.min(mapWidth,Math.ceil(right))-x;
    const height=Math.min(mapHeight,Math.ceil(bottom))-y;
    if (hero) drawTerrainDetail(g,bounds);
    else g.drawImage(terrain,x,y,width,height,x,y,width,height);
    if (bounds.x>=basin.x+basin.width || right<=basin.x ||
        bounds.y>=basin.y+basin.height || bottom<=basin.y) return;
    const frame=Math.floor(time*18);
    if (liquidFrame?.frame!==frame || liquidFrame.reduced!==reduced ||
        bounds.x<liquidFrame.x || bounds.y<liquidFrame.y ||
        right>liquidFrame.x+liquidFrame.width || bottom>liquidFrame.y+liquidFrame.height) {
      liquidFrame={frame,reduced,x:bounds.x-32,y:bounds.y-32,
        width:bounds.width+64,height:bounds.height+64};
      layer.clearRect(0,0,basin.width,basin.height);
      layer.save();
      layer.translate(-basin.x,-basin.y);
      lava.surface(layer,time,liquidFrame);
      lava.streams(layer,time,liquidFrame);
      if (!reduced) {
        lava.bubbles(layer,time,hero,false,Boolean(hero),liquidFrame);
        island.drawSurface(layer,liquidFrame,time);
      }
      layer.restore();
      layer.globalCompositeOperation='destination-in';
      layer.drawImage(mask,0,0);
      layer.globalCompositeOperation='source-over';
    }
    g.drawImage(liquid,basin.x,basin.y);
    drawBridgeLight(g,bounds,time);
    if (x<1174 && right>1073 && y<277 && bottom>153) drawWaterfall(g,time,reduced);
    island.draw(g,bounds,time,reduced);
  }

  function createOverview() {
    const overview=canvas(Math.round(mapWidth*.6),Math.round(mapHeight*.6));
    const g=overview.getContext('2d');
    g.imageSmoothingEnabled=false;
    g.scale(overview.width/mapWidth,overview.height/mapHeight);
    const bounds={x:0,y:0,width:mapWidth,height:mapHeight};
    drawGround(g,bounds,0,undefined,true);
    siteScenery.drawGround(g,bounds,0,true);
    siteScenery.drawProps(g,bounds);
    return overview;
  }

  function createRenderer({hero},actor,effects,manualZoom=()=>1) {
    const viewZoom=createViewZoom();
    return (dt,time)=>{
      const view=canvasViewport(ctx);
      const portrait=view.width<view.height;
      const reduced=effects.reducedEffects.matches;
      const baseZoom=portrait ? Math.max(view.width/590,view.height/748)*1.30 :
        Math.min(view.width/930,view.height/570)*1.45;
      const zoom=viewZoom({scene:baseZoom,mount:mountZoomTarget(hero),user:manualZoom(),
        fit:Math.max(view.width/mapWidth,view.height/mapHeight),dt,reduced});
      const density=zoom*ctx.canvas.width/view.width;
      const w=Math.min(mapWidth,view.width/zoom), h=Math.min(mapHeight,view.height/zoom);
      const {cx:left,cy:top}=centeredView(hero,w,h,mapWidth,mapHeight,density);
      const bounds={x:left,y:top,width:w,height:h};

      ctx.save();
      ctx.imageSmoothingEnabled=false;
      ctx.setTransform(density,0,0,density,-Math.round(left*density),-Math.round(top*density));
      ctx.fillStyle='#260d17';
      ctx.fillRect(left-2,top-2,w+4,h+4);
      drawGround(ctx,bounds,reduced?0:time,hero,reduced);
      if (story?.asleep()) drawSleepingTurtle(ctx,sleepingTurtle,time,reduced);
      siteScenery.drawGround(ctx,bounds,reduced?0:time,reduced);
      siteScenery.drawProps(ctx,bounds,-Infinity,hero.y);
      actor.drawDashGhosts();
      actor.drawAfterimages();
      actor.drawHero();
      siteScenery.drawProps(ctx,bounds,hero.y);
      if (!reduced && left<caldera.x+caldera.width && left+w>caldera.x &&
          top<caldera.y+caldera.height && top+h>caldera.y) {
        ctx.save();
        ctx.translate(caldera.x,caldera.y);
        atmosphere.drawEmbers(ctx,time);
        ctx.restore();
      }
      for (const mark of story?.markers()??[]) drawStoryMark(ctx,mark,mark.x,mark.y,true);
      effects.drawCombatMotes();
      effects.drawPowder();
      ctx.restore();
    };
  }

  const objects=combatSites.map(({name,center:[x,y]})=>({type:'area',name,x,y}));
  objects.push({type:'area',name:'Miệng núi lửa',x:caldera.x+caldera.width*.49,y:caldera.y+caldera.height*.43});

  return {
    id:lavaMapId,title:'Dung Nham',mapWidth,mapHeight,spawn,canWalk,zoneAt,
    objects,trainingPosts:[],createOverview,createRenderer,
    leavesFootprint:()=>false,emitsDashDust:()=>false,
    createActivities({hero},hud) {
      return story=createCraterStory(hero,hud);
    },
    environment:{
      palette:{
        cloudLight:['#92716a','#b69280'],cloudShadow:'#4b3539',cloudMid:'#705359',
        traceDark:'#45343d',traceMid:'#82615e',traceLight:'#bf8a71',traceGrain:'#795758',
        dustShadow:'#4e383d',dustLight:'#a17b70'
      },
      showsGroundTrace:()=>false,emitsWindDust:()=>false,showsWindTrace:()=>false,showsRipple:()=>false
    }
  };
}
