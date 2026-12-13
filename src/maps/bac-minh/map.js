import {cameraRecoil} from '../../effects/sword-response.js';
import {canvas, canvasViewport, clamp, ellipse} from '../../engine/pixels.js';
import {createMountZoom} from '../mount-camera.js';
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
    let camera, arenaBlend, closeView;
    const mountZoom=createMountZoom(hero);
    const boss=createKunBossRenderer(atlases,effects.reducedEffects);
    return (dt,time)=>{
      const view=canvasViewport(ctx);
      const inArena=Number(inKunWaters(hero.x,hero.y));
      arenaBlend ??= inArena;
      const frameEase=effects.reducedEffects.matches?1:-Math.expm1(-4*dt);
      arenaBlend+=(inArena-arenaBlend)*frameEase;
      const close=smooth((hero.x-kunArena.left-265)/350)
        *(1-smooth((Math.abs(hero.y-kunBoss.home.y)-313)/160));
      closeView ??= close;
      closeView+=(close-closeView)*frameEase;
      const travelZoom=Math.min(view.width/920,view.height/528)*mountZoom(dt);
      const arenaZoom=Math.min(view.width/(kunArena.right-kunArena.left),view.height/(kunArena.bottom-kunArena.top))
        *(1+.28*closeView);
      const userZoom=manualZoom(dt,effects.reducedEffects.matches);
      const zoom=Math.max((travelZoom+(arenaZoom-travelZoom)*arenaBlend)*userZoom,
        view.width/mapWidth,view.height/mapHeight);
      const width=view.width/zoom, height=view.height/zoom;
      const density=ctx.canvas.width/width;
      const stageX=(kunArena.left+kunArena.right)/2;
      const stageY=(kunArena.top+kunArena.bottom)/2;
      const fixedX=stageX+(kunBoss.home.x-width*.19-stageX)*closeView;
      const fixedY=stageY+(kunBoss.home.y+height*.014-stageY)*closeView;
      const roamingX=hero.x+width*.10, roamingY=hero.y-height*.02;
      const aimX=roamingX+(fixedX-roamingX)*arenaBlend;
      const aimY=roamingY+(fixedY-roamingY)*arenaBlend;
      camera ??= {x:aimX,y:aimY};
      const ease=effects.reducedEffects.matches?1:-Math.expm1(-8*dt);
      camera.x+=(aimX-camera.x)*ease;
      camera.y+=(aimY-camera.y)*ease;
      const centerX=userZoom>1 ? clamp(camera.x,hero.x-width*.40,hero.x+width*.40) : camera.x;
      const centerY=userZoom>1 ? clamp(camera.y,hero.y-height*.37,hero.y+height*.37) : camera.y;
      const recoil=cameraRecoil(effects,density);
      const x=clamp(Math.round((centerX-width/2+recoil.x)*density)/density,0,mapWidth-width);
      const y=clamp(Math.round((centerY-height/2+recoil.y)*density)/density,0,mapHeight-height);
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
