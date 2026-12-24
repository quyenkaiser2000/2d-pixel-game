import {milestoneLevels} from '../../characters/realm.js';
import {riteFrame} from '../../effects/breakthrough.js';
import {centeredView} from '../../engine/player-camera.js';
import {mountZoomTarget} from '../mount-camera.js';
import {createViewZoom} from '../../engine/view-zoom.js';
import {canvas, canvasViewport, pixel} from '../../engine/pixels.js';
import {retreatName} from '../cultivation-retreat.js';
import {canWalk, center, mapHeight, mapWidth, pool, spawn, waterAt} from './layout.js';
import {createTerrain, drawWaterRing} from './terrain.js';
import {createSpringLight} from './spring-light.js';
import {createAtmosphere} from './atmosphere.js';
import {createRetreatScenery} from './scenery.js';
import {createUnderwaterLife} from './water-life.js';

function drawWaterContact(g,hero,time) {
  if(hero.jumpHeight>3 || !waterAt(hero.x,hero.y)) return;
  const {x,y,meditating,stride}=hero;
  const width=meditating ? 8 : 5;
  // The reflected body breaks into short strips where the water meets the sprite.
  for(let row=1;row<12;row+=2) {
    const offset=Math.round(Math.sin(row*.8+time*3)*(row*.22));
    const half=Math.max(2,Math.round(width-row*.37));
    g.globalAlpha=.27-row*.015;
    pixel(g,x-half+offset,y+row,half*2,1,'#123d43');
    pixel(g,x+offset,y+row,half,1,meditating?'#a3d0bf':'#8fb4b4');
  }
  g.globalAlpha=.43;
  drawWaterRing(g,x,y+1,width+3,3,.27,2.87,'#a4d7c9');
  if(stride) {
    const wave=stride%14/14;
    g.globalAlpha=.62*(1-wave);
    drawWaterRing(g,x,y+4,9+wave*13,3+wave*5,.29,2.82,'#b3e3d3');
    pixel(g,x-6+wave*2,y-wave*4,2,1,'#c1eedb');
    pixel(g,x+6-wave*2,y+1-wave*5,2,1,'#b1e0d0');
  }
  g.globalAlpha=1;
}

function drawCultivation(g,hero,time) {
  const {x,y}=hero;
  for(let i=0;i<9;i++) {
    const angle=time*.55+i*Math.PI*2/9;
    const rise=(time*6+i*4)%20;
    const spread=21-rise*.39;
    g.globalAlpha=.22+Math.sin(rise*Math.PI/20)*.53;
    pixel(g,x+Math.cos(angle)*spread,y-5-rise+Math.sin(angle)*5,2,i%3===0?3:2,'#e7e4ad');
  }
  g.globalAlpha=1;
}

export function createMap(ctx) {
  const {drawWater,drawLotuses,drawPaving}=createTerrain();
  const drawSpringLight=createSpringLight();
  const drawUnderwater=createUnderwaterLife();
  const scenery=createRetreatScenery();
  const atmosphere=createAtmosphere();
  const poolSurface=new Path2D();
  poolSurface.ellipse(center.x,center.y,pool.rx,pool.ry,0,0,Math.PI*2);

  function drawBasin(g,bounds,sky,drawRipples) {
    const {time,reduced,sunlightAt}=sky;
    drawPaving(g,bounds);
    g.save();
    g.clip(poolSurface);
    drawWater(g);
    drawUnderwater(g,time);
    drawLotuses(g,time);
    g.restore();

    atmosphere.drawGround(g,bounds,sky);

    g.save();
    g.clip(poolSurface);
    drawSpringLight(g,bounds,time,reduced,sunlightAt);
    atmosphere.drawSurface(g,sky);
    scenery.drawWaterLights(g,bounds,time);
    drawRipples?.();
    g.restore();
    scenery.drawGround(g,bounds,sky);
    atmosphere.drawWisps(g,bounds,sky);
  }

  function createOverview() {
    const overview=canvas(mapWidth,mapHeight), g=overview.getContext('2d');
    g.imageSmoothingEnabled=false;
    g.scale(overview.width/mapWidth,overview.height/mapHeight);
    const bounds={x:0,y:0,width:mapWidth,height:mapHeight};
    const sky=atmosphere.frame(0,true);
    drawBasin(g,bounds,sky);
    scenery.drawObjects(g,bounds,0,true);
    atmosphere.drawAir(g,bounds,sky);
    return overview;
  }

  function createRenderer({hero},actor,effects,manualZoom=()=>1) {
    const viewZoom=createViewZoom();

    return (dt,time)=>{
      const view=canvasViewport(ctx), portrait=view.width<view.height;
      const compact=!portrait && ctx.canvas.clientHeight<480;
      const usableWidth=view.width*(portrait ? 1.46 : 1.23);
      const usableHeight=view.height*(compact ? .855 : .87);
      const poolZoom=Math.min(usableWidth/(pool.rx*2),usableHeight/(pool.ry*2));
      const normalZoom=viewZoom({scene:poolZoom,mount:mountZoomTarget(hero),user:manualZoom(),
        fit:Math.max(view.width/mapWidth,view.height/mapHeight),dt,reduced:effects.reducedEffects.matches});
      const rite=riteFrame(hero.cultivationRite,performance.now()/1000,effects.reducedEffects.matches);
      const focus=rite && !rite.reduced && milestoneLevels.includes(rite.stage) ? rite.power : 0;
      const zoom=normalZoom+focus*(Math.min(view.height/(rite?.stage>=11?288:225),view.width/232)-normalZoom);
      const width=view.width/zoom, height=view.height/zoom;
      const density=ctx.canvas.width/width;
      const {cx,cy}=centeredView(focus?{x:hero.x,y:hero.y-(rite?.stage>=11?34:15)*focus}:hero,width,height,mapWidth,mapHeight,density);
      const reduced=effects.reducedEffects.matches,animationTime=reduced?0:time;

      ctx.save();
      ctx.imageSmoothingEnabled=false;
      ctx.setTransform(density,0,0,density,-Math.round(cx*density),-Math.round(cy*density));
      const bounds={x:cx,y:cy,width,height};
      const sky=atmosphere.frame(animationTime,reduced);
      drawBasin(ctx,bounds,sky,effects.drawWaterRipples);
      scenery.drawObjects(ctx,bounds,animationTime,reduced,-Infinity,hero.y);
      actor.drawDashGhosts();
      actor.drawAfterimages();
      actor.drawHero();
      drawWaterContact(ctx,hero,animationTime);
      if (hero.meditating && world.isCultivating?.()) drawCultivation(ctx,hero,animationTime);
      scenery.drawObjects(ctx,bounds,animationTime,reduced,hero.y,Infinity,hero);
      atmosphere.drawAir(ctx,bounds,sky,hero);
      effects.drawCombatMotes();
      effects.drawPowder();
      ctx.restore();
    };
  }

  const world={
    title:retreatName,mapWidth,mapHeight,spawn,canWalk,objects:[],trainingPosts:[],
    createOverview,createRenderer,leavesFootprint:()=>false,emitsDashDust:()=>false,
    environment:{
      palette:{
        cloudLight:['#a7bead','#c4d9b9'],cloudShadow:'#5a7f78',cloudMid:'#88a99b',
        traceDark:'#4d7a74',traceMid:'#74a79f',traceLight:'#bfe3c8',traceGrain:'#74a79f',
        dustShadow:'#557d75',dustLight:'#add5bd'
      },
      groundTraceOpacity:0,showsGroundTrace:()=>false,showsWindTrace:()=>false,emitsWindDust:()=>false,
      rippleOrigin:(x,y)=>waterAt(x,y)?[x,y]:undefined,showsRipple:waterAt
    }
  };
  return world;
}
