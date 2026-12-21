import {prepareScenery,contact,drawTree} from './trees.js';
import {drawBamboo} from './bamboo.js';
import {drawBambooAir} from './bamboo-air.js';
import {createGorge} from './gorge.js';
import {elevation,surfaceHeightAt,project,groundPointAt,rise,passView} from './elevation.js';
import {drawCourts,drawFixture} from './courts.js';
import {createSealClock} from './landmarks.js';
import {canvasViewport} from '../../engine/pixels.js';
import {createViewZoom} from '../../engine/view-zoom.js';
import {centeredView} from '../../engine/player-camera.js';
import {presence} from '../../net/presence.js';
import {mapWidth,mapHeight,spawn,den,canWalk,landscape,zoneAt,markers,bossSeat} from './layout.js';
import {createGround,overview} from './terrain.js';
import {stepLift} from './old-road.js';
import {drawBridges,frontRails} from './bridges.js';
import {drawWater} from './water-art.js';
import {forestLight,leafShadows} from './forest-light.js';
import {graphics} from '../../engine/graphics.js';
import {sanctuaries,drawSealedPasses} from './guardian.js';

const {drawGorge,drawFalls}=createGorge(surfaceHeightAt);

export function createMap(ctx,art){
  const current=()=>presence.trial()?.id==='van-moc'?presence.trial():null;
  const {at,props:objects}=landscape(),ground=createGround();
  // Scenery roots have a fixed elevation. Keep the originals for gameplay
  // and the minimap, and sort projected feet just once for the painter.
  const props=prepareScenery(objects,art).map(p=>{
    const lift=surfaceHeightAt(p.x,p.y);
    return {...p,lift,y:p.y-lift,plane:lift>0&&lift<rise?elevation.tangentAt(p.x,p.y):null};
  });
  const depth=p=>p.y+(p.kind==='sign'?18:0);
  props.sort((a,b)=>depth(a)-depth(b));

  const open=()=>!!current()?.open;
  let raster;
  function createRenderer({hero},actor,effects,manualZoom=()=>1){
    const zoom=createViewZoom({response:4});
    const camera=passView(),sealClock=createSealClock();
    return (dt,time)=>{
      const reduced=effects.reducedEffects.matches,t=reduced?0:time,view=canvasViewport(ctx);
      const focus=Math.max(0,Math.min(1,(590-Math.min(Math.hypot(hero.x-den[0],hero.y-den[1]),
        Math.hypot(hero.x-bossSeat[0],hero.y-bossSeat[1])))/340));
      const eye=camera(hero,dt,reduced);
      const scale=zoom({scene:.8-.1*focus-eye.pullback,user:manualZoom(),dt,reduced,fit:Math.max(view.width/mapWidth,view.height/mapHeight)});
      const width=view.width/scale,height=view.height/scale,density=ctx.canvas.width/width;
      // Leave space for the nameplate even at maximum wheel zoom.
      const overlook=Math.min(height*eye.look,Math.max(0,height/2-108));
      const {cx,cy}=centeredView({x:hero.x,y:eye.y+overlook-height*.23*focus},width,height,mapWidth,mapHeight,density);
      const bounds={x:cx,y:cy,width,height};
      const plan=cy<2420&&cx<3720?{...bounds,height:height+rise}:bounds;
      const foot={x:hero.x,y:hero.y-eye.z};
      ctx.save();ctx.imageSmoothingEnabled=false;
      ctx.setTransform(density,0,0,density,-Math.round(cx*density),-Math.round(cy*density));
      ground(ctx,plan);
      drawWater(ctx,plan,t,reduced,at,surfaceHeightAt);
      drawGorge(ctx,bounds,t,eye.z,ground.cliff);
      drawBridges(ctx,plan,t,reduced,surfaceHeightAt);
      drawCourts(ctx,bounds,t,reduced);
      leafShadows(ctx,bounds,t);
      const nearby=[];
      for(const p of props){
        if(p.y<cy-64)continue;
        if(p.y>cy+height+500)break;
        if(p.x+p.size<cx||p.x-p.size>cx+width||p.y-(p.h??p.size)>cy+height)continue;
        nearby.push(p);
        if(graphics.shadows)contact(ctx,p);
      }
      const age=sealClock(current(),reduced,performance.now());
      sanctuaries(ctx,plan,t,reduced,age,surfaceHeightAt);
      // Sort the guardian by its feet too, so a charge can cross the root line.
      const layers=[];
      actor.drawDashGhosts(layers);
      for(const layer of layers)if(layer.x!==undefined)layer.y-=surfaceHeightAt(layer.x,layer.y);
      layers.push({y:foot.y,draw(){actor.drawAfterimages();actor.drawHero();}});
      layers.sort((a,b)=>a.y-b.y);
      let next=0;
      for(const p of nearby){
        const {x,y,kind,image,w,h,anchor}=p;
        while(next<layers.length&&layers[next].y<y)layers[next++].draw();
        if(kind==='bamboo'){
          drawBamboo(ctx,p,foot,t,!reduced&&graphics.foliage);
          continue;
        }
        if(kind==='grove'){
          ctx.save();
          ctx.translate(0,-p.lift);
          p.drawGrove(ctx,hero,presence.hunts(),t,reduced);
          ctx.restore();
          continue;
        }
        if(p.model){drawTree(ctx,p,foot,t,reduced||!graphics.foliage);continue;}
        const reach=image?w*.4:kind==='sign'?65:32;
        const covered=y>foot.y&&y-foot.y<(h??96)+20&&Math.abs(x-hero.x)<reach;
        if(covered)ctx.globalAlpha=.4;
        if(image)ctx.drawImage(image,x-w/2,y-h+anchor,w,h);
        else drawFixture(ctx,p,t,reduced,age);
        ctx.globalAlpha=1;
        if(kind==='cap'&&graphics.light){
          const glow=ctx.createRadialGradient(x,y-h*.55,0,x,y-h*.55,h);
          glow.addColorStop(0,'#6fe5ff59');glow.addColorStop(1,'#9c52f600');
          ctx.fillStyle=glow;ctx.fillRect(x-h,y-h*1.55,h*2,h*2);
        }
      }
      while(next<layers.length)layers[next++].draw();
      frontRails(ctx,hero,plan,t,reduced,surfaceHeightAt);
      if(cx<1670&&cx+width>1410&&cy<2360&&cy+height>2004-rise)
        drawFalls(ctx,t,reduced,bounds);
      drawBambooAir(ctx,nearby,t,graphics,reduced);
      forestLight(ctx,bounds,t,reduced);
      effects.drawCombatMotes();effects.drawPowder();
      ctx.restore();
    };
  }
  return {id:'van-moc',title:'Vạn Mộc Bí Cảnh',mapWidth,mapHeight,spawn,zoneAt,
    surfaceHeightAt,project,groundPointAt,stepLift,
    canWalk:(x,y)=>canWalk(x,y,open()),objects,trainingPosts:[],
    minimapMarkers:markers,dispose:ground.dispose,createRenderer,
    createOverview:()=>art.vanMocOverview??(raster??=overview()),
    overviewRevision:open,
    drawOverviewOverlay(g,x,y,scale,whole){
      if(!open())drawSealedPasses(g,x,y,scale,whole);
    },
    leavesFootprint:()=>false,emitsDashDust:()=>false,
    environment:{palette:{cloudLight:['#a4e6c6','#efffe6'],cloudShadow:'#244655',cloudMid:'#629895',
      dustShadow:'#37564d',dustLight:'#dcebac'},showsGroundTrace:()=>false,emitsWindDust:()=>false,
      showsWindTrace:()=>false,rippleOrigin:()=>undefined,showsRipple:()=>false}};
}
