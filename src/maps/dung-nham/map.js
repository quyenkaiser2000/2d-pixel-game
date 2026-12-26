import {mountZoomTarget} from '../mount-camera.js';
import {createViewZoom} from '../../engine/view-zoom.js';
import {centeredView} from '../../engine/player-camera.js';
import {canvas,canvasViewport} from '../../engine/pixels.js';
import {createAtmosphere} from './atmosphere.js';
import {createBasaltIsland} from './basalt-island.js';
import {createLakeClip} from './terrain.js';
import {createCombatSiteScenery} from './combat-site-scenery.js';
import {
  caldera,canWalk,combatSites,isMagma,lavaMapId,magmaBubbles,magmaChannels,mapHeight,mapWidth,spawn,zoneAt
} from './expedition-layout.js';
import {createLava} from './lava.js';
import {createCraterStory,drawSleepingTurtle} from './story.js';
import {drawEntranceFires,paintVolcanicRange} from './volcanic-range.js';
import {createWaterfall} from './waterfall.js';
import {drawStoryMark} from '../story-props.js';

export function createMap(ctx,{sleepingTurtle}) {
  const atmosphere=createAtmosphere();
  const basin={x:caldera.x+100,y:caldera.y+60,width:915,height:775};
  const lava=createLava({channels:magmaChannels,bubbleSites:magmaBubbles,isLiquid:isMagma});
  const island=createBasaltIsland();
  const drawWaterfall=createWaterfall();
  const siteScenery=createCombatSiteScenery();
  const drawTerrain=paintVolcanicRange();
  const clipLake=createLakeClip();
  let story;

  function drawGround(g,bounds,time,hero,reduced) {
    const right=bounds.x+bounds.width, bottom=bounds.y+bounds.height;
    const x=Math.max(0,Math.floor(bounds.x)), y=Math.max(0,Math.floor(bounds.y));
    const width=Math.min(mapWidth,Math.ceil(right))-x;
    const height=Math.min(mapHeight,Math.ceil(bottom))-y;
    drawTerrain(g,x,y,width,height);
    drawEntranceFires(g,bounds,time,reduced);
    if (bounds.x>=basin.x+basin.width || right<=basin.x ||
        bounds.y>=basin.y+basin.height || bottom<=basin.y) return;
    g.save();
    clipLake(g);
    lava.streams(g,time,bounds);
    if (!reduced) {
      lava.bubbles(g,time,hero,false,Boolean(hero),bounds);
      island.drawSurface(g,bounds,time);
    }
    g.restore();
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
      for (const mark of story?.markers()??[]) drawStoryMark(ctx,mark,mark.x,mark.y,Math.hypot(hero.x-mark.x,hero.y-mark.y)<29);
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
