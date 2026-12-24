import {createIceCamera} from './ice-camera.js';
import {canvasViewport,clamp} from '../../engine/pixels.js';
import {canCrossIce,iceVeinMapId,isBossRoom,landmarks,beds,mapHeight,mapWidth,rooms,spawn,zoneAt,
  project,projectY,groundPointAt,elevation,iceStageAt} from './layout.js';
import {ritualLabel} from './crystal-court.js';
import {drawBeds,mineProps} from './branch-details.js';
import {createTerrain} from './terrain.js';
import {createGroves} from './groves.js';
import {createIceHalls} from './ice-halls.js';
import {eaves} from './halls-temple.js';
import {createCaveDrips} from './lake-drips.js';
import {createColdBreath} from './cold-breath.js';
import {createIceFissures} from './ice-fissures.js';
import {createFireflies} from './cave-fireflies.js';
import {createCaveAtmosphere} from './atmosphere.js';
import {createCaveSound} from './cave-sound.js';
import {createCaveBats} from './bats.js';
import {createLakeSnow} from './lake-snow.js';
import {createIceOverview,iceMarkers,drawIceOverlay} from './ice-overview.js';
import {createExploration, createFog} from './fog.js';
import {createIceBossRenderer} from './boss-renderer.js';
import {createVictoryPortal} from './victory-portal.js';
import {createBatCampArt} from './bat-camp-art.js';
import {presence} from '../../net/presence.js';
import {setText} from '../../ui/hud.js';

const explorationByPlayer=new WeakMap();
const portalReadyAge=2;

function portalAge() {
  const exitAge=presence.me()?.iceExitAge;
  if (Number.isFinite(exitAge)) return exitAge/1000;
  const boss=presence.worldBoss();
  if (boss?.phase!=='defeated' || boss.hp!==0) return -1;
  return (boss.phaseAgeMs+Math.max(0,performance.now()-boss.receivedAt))/1000;
}


const closed={crystal:false,bats:0,camp:false};
const current=()=>presence.me()?.iceProgress??closed;
const stepText=[
  'Theo mạch sáng lên Dược Cốc','Dọn quái Dược Cốc, lên Mỏ Hàn Tinh',
  'Tìm bệ truyền lực ở Tinh Trụ','Hạ Hàn Dực Băng Bức',
  'Lên cầu phía bắc','Qua cầu đến Hồ Lõi','Hạ Hàn Băng Huyền Thú'
];
function direction(hero,p){
  const n=iceStageAt(hero.x,hero.y);
  const label=n===3?(p.crystal?'Kết giới đã mở · Lên Hang Dơi':
    !p.ritual?'Hạ hết quái để kích hoạt Tinh Trụ':p.ritual?.charge?'Đang truyền linh lực · Giữ vị trí':
    p.ritual?.mask?ritualLabel(p.ritual):stepText[2]):
    n===4?p.bats>=3?'Đủ ba ấn · Đi về phía tây':stepText[3]+' · '+p.bats+'/3':
    n===5?(p.camp?'Đã lưu mốc · Qua cầu phía bắc':'Tìm lửa trại phía tây'):
    n===7&&portalAge()>=0?'Qua cổng giữa hồ':stepText[n-1];
  return n+'/7 · '+label;
}

export function createMap(ctx,atlases,player){
  const exploration=explorationByPlayer.get(player)??createExploration();
  if(player)explorationByPlayer.set(player,exploration);
  const fog=createFog(exploration),terrain=createTerrain(),halls=createIceHalls();
  const air=createCaveAtmosphere(),drawBats=createCaveBats(atlases.caveBat);
  const snow=createLakeSnow(),victory=createVictoryPortal();
  const groves=createGroves(),drips=createCaveDrips(groves,eaves);
  const fireflies=createFireflies(drips.pools),sound=createCaveSound(drips.pools);
  const props=[...halls.objects,...mineProps(),...groves,...drips.hangers].map(o=>({...o,foot:projectY(o.x,o.y),fade:0}));
  const {lake}=rooms;
  // The entire lake is one level. Draw ground-space combat shapes and the
  // exit under the same translation to keep damage, targeting and art aligned.
  const lakeHeight=elevation(lake.x,lake.y),lakeFoot=lake.y-lakeHeight;
  let overview;

  function createRenderer({hero},actor,effects,manualZoom=()=>1){
    const camera=createIceCamera();
    const breath=createColdBreath(),fissures=createIceFissures(drips.pools);
    const boss=createIceBossRenderer({idle:atlases.iceBossIdle,motion:atlases.iceBossMotion,fall:atlases.iceBossFall},effects.reducedEffects,atlases.crystals,hero);
    const bats=createBatCampArt(atlases.caveBat,effects.reducedEffects,hero);
    let entryAge=-1;
    return (dt,time)=>{
      const view=canvasViewport(ctx);
      const reduced=effects.reducedEffects.matches,anim=reduced?0:time;
      const inArena=isBossRoom(hero.x,hero.y);
      const {foot,density,bounds}=camera(hero,view,ctx.canvas.width,manualZoom(),dt,reduced);
      const {left,top}=bounds;
      const progress=current(),state=presence.worldBoss(),defeat=portalAge();
      if(inArena&&entryAge<0)entryAge=0;
      if(entryAge>=0)entryAge+=dt;
      const env={time:anim,dt,reduced,hero,bounds,progress,boss:state,bossImage:atlases.iceBoss,entryAge};
      const atLake=bounds.top<lakeFoot+lake.ry+260;
      const opening=defeat>=0&&reduced?portalReadyAge:defeat;
      const portal=atLake&&defeat>=0&&fog.isExplored(lake.x,lake.y);
      sound.tick(env,time);
      ctx.save();
      ctx.setTransform(density,0,0,density,-Math.round(left*density),-Math.round(top*density));
      ctx.imageSmoothingEnabled=false;
      terrain.draw(ctx,bounds);
      fissures(ctx,env);
      drips.ground(ctx,env);
      drawBeds(ctx,bounds,beds);
      air.ground(ctx,env);
      halls.ground(ctx,env);
      for(const p of props){
        if(p.shadow&&p.x+236>=left&&p.x-156<=bounds.right&&p.foot+160>=top&&p.foot-36<=bounds.bottom)p.shadow(ctx,env);
      }
      if(atLake){
        ctx.save();ctx.translate(0,-lakeHeight);
        snow(ctx,anim,{...bounds,top:top+lakeHeight,bottom:bounds.bottom+lakeHeight});
        if(portal)victory.drawFloor(ctx,anim,opening);
        boss.update(dt);boss.telegraph(ctx,time);ctx.restore();
      }
      bats.update(presence.iceBats(),dt);
      bats.drawGround(ctx,bounds,time);
      if(!reduced)drawBats(ctx,bounds,anim);
      const layers=[];
      actor.drawDashGhosts(layers);
      for(const layer of layers)if(layer.x!==undefined)layer.y=projectY(layer.x,layer.y);
      layers.push({y:foot,draw(){actor.drawAfterimages();actor.drawHero();breath(ctx,env);terrain.drawFront(ctx,hero);}});
      if(atLake&&boss.y!==undefined&&(entryAge>=0||state?.phase!=='idle')){
        layers.push({y:boss.y-lakeHeight,draw(){
          ctx.save();ctx.translate(0,-lakeHeight);boss.draw(ctx,time,entryAge);ctx.restore();
        }});
      }
      if(portal)layers.push({y:lakeFoot,draw(){
        ctx.save();ctx.translate(0,-lakeHeight);victory.drawPortal(ctx,anim,opening);ctx.restore();
      }});
      for(const p of props){
        if(p.x+p.w*.6<left||p.x-p.w*.6>bounds.right||p.foot+300<top||p.foot-p.h-60>bounds.bottom)continue;
        const dy=p.foot-foot;
        const screen=p.clearance?clamp((dy-p.clearance)/26,0,1):Number(dy>0);
        const overlap=screen*clamp((p.h-dy-13)/65,0,1)*clamp((p.w*.41-Math.abs(p.x-hero.x))/34,0,1);
        p.fade+=(overlap*.72-p.fade)*(reduced||!dt?1:-Math.expm1(-dt*21));
        layers.push({y:p.foot,prop:p});
      }
      layers.sort((a,b)=>a.y-b.y);
      let behind=true;
      for(const layer of layers){
        if(behind&&layer.y>=foot){
          behind=false;bats.drawBats(ctx,bounds,time,-Infinity,hero.y,fog.isExplored);
        }
        if(layer.prop){
          ctx.save();ctx.globalAlpha*=1-layer.prop.fade;
          layer.prop.draw(ctx,env);ctx.restore();
        }else layer.draw();
      }
      bats.drawBats(ctx,bounds,time,hero.y,Infinity,fog.isExplored);
      halls.air(ctx,env);
      air.air(ctx,env);
      fireflies(ctx,env);
      const me=presence.me();
      bats.drawBleeding(ctx,hero,me?.iceBatHit,me?.iceBatBleed,time);
      for(const {state,shown,receivedAt} of presence.remotes().values()){
        if((!state.iceBatHit&&!state.iceBatBleed)||!fog.isExplored(shown.x,shown.y))continue;
        const remote={...shown,hp:state.h,ko:state.ko,jumpHeight:state.j?.[0]};
        const hit=state.iceBatHit&&{...state.iceBatHit,receivedAt};
        const bleed=state.iceBatBleed&&{...state.iceBatBleed,receivedAt};
        bats.drawBleeding(ctx,remote,hit,bleed,time);
      }
      effects.drawCombatMotes();effects.drawPowder();ctx.restore();
    };
  }

  function markerState(){return {...current(),cleared:portalAge()>=0};}
  return {
    title:'Động Băng Mạch',id:iceVeinMapId,mapWidth,mapHeight,spawn,
    zoneAt:(x,y)=>zoneAt(x,y)+' · '+direction({x,y},current()),
    project,groundPointAt,surfaceHeightAt:elevation,
    canWalk:(x,y)=>canCrossIce(x,y,current()),
    objects:landmarks,trainingPosts:[],fog,createRenderer,
    get minimapMarkers(){return iceMarkers(markerState());},
    overviewRevision(){const p=markerState();return [p.crystal,p.bats,p.camp,p.cleared,p.ritual?.required,p.ritual?.mask].join('|');},
    createOverview:()=>overview??=createIceOverview(),
    drawOverviewOverlay(g,x,y,scale,whole){drawIceOverlay(g,x,y,scale,whole,markerState());},
    dispose(){terrain.dispose();sound.dispose();},
    createActivities({hero},hud){
      const {x,y}=lake;
      const canUsePortal=()=>hero.hp>0&&!presence.me()?.ko&&!(hero.jumpHeight>4)&&
        portalAge()>=portalReadyAge&&Math.hypot((hero.x-x)/93,(hero.y-y)/62)<=1;
      return {
        update(){
          const ready=canUsePortal();
          hud.interactButton.hidden=!ready;
          if(ready)setText(hud.interactLabel,'Qua cổng truyền tống');
        },
        interact(){if(canUsePortal())void hud.leaveIceDungeon();}
      };
    },
    leavesFootprint:()=>false,emitsDashDust:()=>false,
    environment:{
      palette:{
        cloudLight:['#b3d7ed','#c0e7f5'],cloudShadow:'#2a4d69',cloudMid:'#729ab3',
        traceDark:'#243750',traceMid:'#557593',traceLight:'#a1c8dc',traceGrain:'#7ea7c1',
        dustShadow:'#334c65',dustLight:'#a6cce0'
      },
      rippleOrigin:()=>undefined,showsGroundTrace:()=>false,emitsWindDust:()=>false,showsWindTrace:()=>false,showsRipple:()=>false
    }
  };
}
