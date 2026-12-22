import {presence} from '../../net/presence.js';
import {canvasViewport} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {createViewZoom} from '../../engine/view-zoom.js';
import {centeredView} from '../../engine/player-camera.js';
import {drawSealLocks} from '../trial-seal.js';
import {trialById,trialSpeciesId} from '../trials.js';
import {mapWidth,mapHeight,spawn,canWalk,landscape,zoneAt,markers,sealY,encounters} from './layout.js';
import {groundPointAt,project,surfaceHeightAt,terrainRise,palaceView,visiblePlan,tangentAt} from './elevation.js';
import {createGround,overview} from './terrain.js';
import {scenery,obscures} from './scenery.js';
import {barrier,sealThreshold} from './hellgate.js';
import {drawRituals,progressOf,ritualClock} from './court-ritual.js';
import {frontRails} from './masonry.js';
import {stepLift} from './causeway.js';
import {furnaceAir,furnaceLight} from './furnace-air.js';
import {drawWarmActor,nearbyLights} from './lava-light.js';
import {drawSpoor} from './habitats.js';
import {ashTrail} from './ash-trail.js';
import {chamberClock,crownPulse} from './throne.js';
import {attackClock,drawImpacts} from './impact.js';

const sealFoot=project(spawn[0],sealY)[1];
const planInfo=trialById.get('xich-diem'),ape=trialSpeciesId(planInfo,'boss');

// Names, lock and tracking pins all stay in unprojected navigation space.
// Rebuild the labels on a state change only, never on every monster move.
export function landmarks(room){
  const {west,east,open,cleared}=progressOf(room,planInfo.counts);
  const halls=side=>side?'Đã hạ Hộ Pháp':'Địa Hỏa Hộ Pháp';
  return markers.map(pin=>{
    switch(pin.name){
      case 'Hỏa Ngục Tây Điện':return {...pin,siteName:halls(west),left:true};
      case 'Dung Nham Đông Điện':return {...pin,siteName:halls(east),left:false};
      case 'Phong Ấn Đại Môn':return {...pin,siteName:open?'Đã mở lối':'Hộ Pháp '+(room?.counts?.[2]??0)+'/2',dy:14};
      case 'Ma Viên Điện':return {...pin,siteName:cleared?'Đã trấn diệt':open?'Ma Viên thức tỉnh':'Đang phong ấn',left:true};
      default:return pin;
    }
  });
}

// The collision grid, targets and minimap remain in palace plan coordinates.
// Project the foot of each upright just once, including its support and shadow.
export function createMap(ctx,art){
  const current=()=>{
    const state=presence.trial();
    return state?.id==='xich-diem'?state:null;
  };
  const open=()=>!!current()?.open;
  const {props:objects,at}=landscape(),ground=createGround(),paint=scenery();
  const footprints=ashTrail(at),attacks=attackClock();
  const props=objects.map(p=>{
    const plane=tangentAt(p.x,p.y);
    return {...p,planY:p.y,y:p.y-surfaceHeightAt(p.x,p.y),plane:plane.dx||plane.dy!==1?plane:null};
  }).sort((a,b)=>a.y-b.y);
  const lamps=props.filter(p=>p.kind==='brazier'||p.kind==='spire');
  const clock=ritualClock(planInfo.counts),chamber=chamberClock(),lock=[sealThreshold()];
  let raster,combat;

  function drawLandscape(g,bounds,t,hero,actor,reduced=false,dt=0){
    if(reduced)t=0;
    const {x,y,width,height}=bounds;
    const plan=visiblePlan(bounds);
    const room=current(),now=performance.now(),ritual=clock(room,reduced,now);
    const mobs=room?presence.hunts():[];
    const boss=ritual.open&&mobs.find(m=>m.species===ape&&m.hp>0);
    ritual.hall=chamber(room,hero,ritual,now,reduced,boss);
    ground(g,plan,t,reduced,ritual.hall,bounds);
    drawRituals(g,bounds,t,reduced,ritual);
    crownPulse(g,bounds,t,reduced,ritual.hall);
    drawSpoor(g,bounds,t,reduced,room);
    footprints(g,hero,t,reduced,combat?.dash?.active,mobs);
    furnaceLight(g,plan,t,at);
    // Preserve the server-shaped danger indicators above the floor response.
    const hits=attacks(reduced||graphics.skills==='low'?[]:mobs,now);
    drawImpacts(g,bounds,t,hits);
    if(y<sealFoot+260 && y+height>sealFoot-180 && x<spawn[0]+920 && x+width>spawn[0]-920)
      barrier(g,t,reduced,ritual.age,sealFoot);
    const foot=hero&&project(hero.x,hero.y)[1];
    const lights=nearbyLights(lamps,bounds,t,reduced,ritual);
    const layers=[];
    if(actor){
      actor.drawDashGhosts(layers);
      for(const layer of layers)if(layer.x!==undefined){
        layer.planY=layer.y;
        layer.y-=surfaceHeightAt(layer.x,layer.y);
      }
      layers.push({x:hero.x,y:foot,planY:hero.y,draw(){actor.drawAfterimages();actor.drawHero();}});
      layers.sort((a,b)=>a.y-b.y);
    }
    let next=0;
    // Merge visible contacts with the sorted actor list.
    let lo=0,hi=props.length;
    while(lo<hi){
      const mid=(lo+hi)>>>1;
      if(props[mid].y<y-72)lo=mid+1;else hi=mid;
    }
    for(let i=lo;i<props.length;i++){
      const p=props[i];
      if(p.y>y+height+510)break;
      if(p.x+Math.max(p.width,140)<x || p.x-Math.max(p.width,140)>x+width || p.y-p.size*1.6-85>y+height)continue;
      while(next<layers.length && layers[next].y<p.y)drawWarmActor(g,layers[next++],t,reduced,at,lights);
      const cover=hero?obscures(p,hero.x,foot):0;
      if(cover||p.cover){
        const k=reduced||!dt||p.cover===undefined?1:-Math.expm1(-dt*(cover>p.cover?24:12));
        p.cover=(p.cover??0)*(1-k)+cover*k;
        if(p.cover<.001)p.cover=0;
      }
      paint(g,p,t,reduced,ritual.age,hero?.x,foot,ritual);
    }
    while(next<layers.length && layers[next].y!==Infinity)drawWarmActor(g,layers[next++],t,reduced,at,lights);
    frontRails(g,hero,plan,t,reduced,surfaceHeightAt);
    furnaceAir(g,bounds,t,reduced,at);
    while(next<layers.length)layers[next++].draw();
  }

  function createRenderer({hero},actor,effects,manualZoom=()=>1){
    const zoom=createViewZoom({response:4}),camera=palaceView();
    return (dt,time)=>{
      const reduced=effects.reducedEffects.matches,view=canvasViewport(ctx),eye=camera(hero,dt,reduced);
      const scale=zoom({scene:eye.scale,user:manualZoom(),dt,reduced,fit:Math.max(view.width/mapWidth,view.height/(mapHeight+terrainRise))});
      const width=view.width/scale,height=view.height/scale,density=ctx.canvas.width/width;
      const ahead=Math.min(height*eye.look,Math.max(0,height/2-95));
      const {cx,cy}=centeredView({x:hero.x,y:eye.y-ahead},width,height,mapWidth,mapHeight,density,-terrainRise);
      ctx.save();ctx.imageSmoothingEnabled=false;
      ctx.setTransform(density,0,0,density,-Math.round(cx*density),-Math.round(cy*density));
      drawLandscape(ctx,{x:cx,y:cy,width,height},reduced?0:time,hero,actor,reduced,dt);
      effects.drawCombatMotes();effects.drawPowder();
      ctx.restore();
    };
  }
  return {id:'xich-diem',title:'Xích Diễm Địa Cung',mapWidth,mapHeight,spawn,zoneAt,
    surfaceHeightAt,project,groundPointAt,stepLift,
    createActivities(character,hud,actions){combat=actions;},
    canWalk:(x,y)=>canWalk(x,y,open()),objects,trainingPosts:[],drawLandscape,
    get minimapMarkers(){return landmarks(current());},minimapPatrols:encounters(),
    dispose:ground.dispose,createRenderer,
    createOverview:()=>art.palaceOverview??(raster??=overview()),
    overviewRevision(){
      const room=current();
      if(room?.open)return room.cleared?'cleared':'open';
      const n=room?.counts?.[2]??0;
      if(n!==1)return n;
      const {west,east}=progressOf(room,planInfo.counts);
      return west?'west':east?'east':'pending';
    },
    drawOverviewOverlay(g,x,y,scale,whole){
      if(!open())drawSealLocks(g,x,y,scale,whole,lock,'#ff9350');
    },
    leavesFootprint:()=>false,emitsDashDust:()=>false,
    environment:{palette:{cloudLight:['#f6a557','#ffd99c'],cloudShadow:'#342635',cloudMid:'#885044',
      dustShadow:'#392535',dustLight:'#f2b478'},showsGroundTrace:()=>false,emitsWindDust:()=>false,
      showsWindTrace:()=>false,rippleOrigin:()=>undefined,showsRipple:()=>false}};
}
