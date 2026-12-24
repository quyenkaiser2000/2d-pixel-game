import {centeredView} from '../../engine/player-camera.js';
import {canvas, canvasViewport, clamp, ellipse} from '../../engine/pixels.js';
import {mountZoomTarget} from '../mount-camera.js';
import {createViewZoom} from '../../engine/view-zoom.js';
import {canWalk, mapHeight, mapWidth, seaMapId, seaName, seaZone, spawn, waterAt} from './layout.js';
import {createSeaTerrain} from './terrain.js';
import {createKunBossRenderer} from './boss-renderer.js';
import {inKunWaters,kunArena,kunBoss} from './boss-rules.js';

function smooth(value) {
  const t=clamp(value,0,1);
  return t*t*(3-2*t);
}

export function createMap(ctx,atlases) {
  const {seaLanding}=atlases;
  const terrain=createSeaTerrain();
  const landing={x:spawn[0]-136,y:spawn[1]-84,w:306,h:306*seaLanding.height/seaLanding.width};

  function drawSurface(g,bounds,time) {
    terrain.drawGround(g,bounds);
    terrain.drawWater(g,bounds,time);
    if (landing.x+landing.w>bounds.x && landing.x<bounds.x+bounds.width &&
        landing.y+landing.h>bounds.y && landing.y<bounds.y+bounds.height) {
      ellipse(g,'#3c5b4a2b',spawn[0]+13,spawn[1]+86,129,11);
      g.drawImage(seaLanding,landing.x,landing.y,landing.w,landing.h);
    }
  }

  function createOverview() {
    const overview=canvas(mapWidth/2,mapHeight/2), g=overview.getContext('2d');
    g.imageSmoothingEnabled=false;
    g.scale(overview.width/mapWidth,overview.height/mapHeight);
    drawSurface(g,{x:0,y:0,width:mapWidth,height:mapHeight},0);
    return overview;
  }

  function createRenderer({hero},actor,effects,manualZoom=()=>1) {
    const viewZoom=createViewZoom({response:4});
    const boss=createKunBossRenderer(atlases,effects.reducedEffects,hero);
    return (dt,time)=>{
      const view=canvasViewport(ctx);
      const inArena=inKunWaters(hero.x,hero.y);
      const close=smooth((hero.x-kunArena.left-265)/350)
        *(1-smooth((Math.abs(hero.y-kunBoss.home.y)-313)/160));
      const travelZoom=Math.min(view.width/920,view.height/528);
      const arenaZoom=Math.min(view.width/(kunArena.right-kunArena.left),view.height/(kunArena.bottom-kunArena.top))
        *(1+.28*close);
      // The arena frame already shows the whole arena; the mount only widens travel.
      const zoom=viewZoom({scene:inArena?arenaZoom:travelZoom,mount:inArena?1:mountZoomTarget(hero),
        user:manualZoom(),fit:Math.max(view.width/mapWidth,view.height/mapHeight),dt,
        reduced:effects.reducedEffects.matches});
      const width=view.width/zoom, height=view.height/zoom;
      const density=ctx.canvas.width/width;
      const {cx:x,cy:y}=centeredView(hero,width,height,mapWidth,mapHeight,density);
      const bounds={x,y,width,height};
      const animationTime=effects.reducedEffects.matches?0:time;

      ctx.save();
      ctx.setTransform(density,0,0,density,-Math.round(x*density),-Math.round(y*density));
      ctx.imageSmoothingEnabled=false;
      drawSurface(ctx,bounds,animationTime);
      boss.update();
      boss.telegraph(ctx,time);
      effects.drawWaterRipples();
      if (boss.depth()<=hero.y) boss.draw(ctx,time);
      actor.drawDashGhosts();
      actor.drawAfterimages();
      actor.drawHero();
      if (boss.depth()>hero.y) boss.draw(ctx,time);
      effects.drawCombatMotes();
      effects.drawPowder();
      ctx.restore();
    };
  }

  return {
    id:seaMapId,title:seaName,mapWidth,mapHeight,spawn,canWalk,zoneAt:seaZone,
    createOverview,createRenderer,objects:[],trainingPosts:[],
    leavesFootprint:(x,y)=>!waterAt(x,y),
    environment:{
      palette:{
        cloudLight:'#c8d1b0',cloudMid:'#9da98a',cloudShadow:'#687d6a',
        traceDark:'#426775',traceMid:'#6a8f91',traceGrain:'#9dc0aa',dustShadow:'#6d745c',
        dustLight:'#dbd6ac'
      },
      rippleOrigin:(x,y)=>waterAt(x,y)?[x,y]:undefined,
      showsRipple:waterAt,showsGroundTrace:(x,y)=>!waterAt(x,y),
      showsWindTrace:waterAt,emitsWindDust:(x,y)=>!waterAt(x,y)
    }
  };
}
