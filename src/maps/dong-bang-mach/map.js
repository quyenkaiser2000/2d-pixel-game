import {cameraRecoil} from '../../effects/sword-response.js';
import {canvas, canvasViewport, clamp, pixel} from '../../engine/pixels.js';
import {gameFont} from '../../engine/game-font.js';
import {createMountZoom} from '../mount-camera.js';
import {beds, canWalk, iceVeinMapId, isBossRoom, landmarks, mapHeight, mapWidth, obstacles, rooms, spawn, toWorldPoint, zoneAt} from './layout.js';
import {createTerrain, footingPalette} from './terrain.js';
import {drawGardenWater, drawLakeIce, drawMineCart} from './branch-details.js';
import {createCaveAtmosphere} from './atmosphere.js';
import {createCaveBats} from './bats.js';
import {createLakeDrips} from './lake-drips.js';
import {createLakeSnow} from './lake-snow.js';
import {createPropEffects} from './prop-effects.js';
import {createExploration, createFog} from './fog.js';
import {createIceBossRenderer} from './boss-renderer.js';
import {createVictoryPortal} from './victory-portal.js';
import {createBatCampArt} from './bat-camp-art.js';
import {iceBatCampEntrance} from './bat-rules.js';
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

const plants=beds.flatMap(({x,y,w,h},bedIndex)=>{
  const plants=[];
  const columns=Math.floor((w-10)/25);
  for (const row of [-1,1]) for (let column=0;column<columns;column++) {
    const offset=(column-(columns-1)/2)*25+(row<0?4:-3);
    const size=24+(bedIndex+column*3+(row+1)*2)%8;
    plants.push({x:x+offset,y:y+row*h*.24+(column%2)*3,w:size,h:size+2,sprite:'herb'});
  }
  return plants;
});
const objects=[...obstacles,...plants].sort((a,b)=>a.y-b.y);
const caveLandmarks=[...landmarks,{type:'cave',name:'Hang Dơi Hàn Dực',...iceBatCampEntrance}];
const signs=[[840,1105,'Cửa Động'],[840,668,'Bãi Nghỉ'],[840,470,'Hồ Lõi']].map(([sx,sy,label])=>{
  const [x,y]=toWorldPoint([sx,sy]);
  return {x,y,label};
});

function drawSigns(g) {
  g.save();
  g.font=gameFont(15);
  g.textAlign='center';
  g.textBaseline='middle';
  for (const {x,y,label} of signs) {
    const half=Math.ceil(g.measureText(label).width/2)+12;
    g.fillStyle='#141622';
    g.fillRect(x-half-2,y-13,half*2+4,26);
    g.fillStyle='#3b3440';
    g.fillRect(x-half,y-11,half*2,22);
    g.strokeStyle='#78666c';
    g.strokeRect(x-half+.5,y-10.5,half*2-1,21);
    g.fillStyle='#e6d4a6';
    g.fillText(label,x,y);
  }
  g.restore();
}

export function createMap(ctx, atlases, player) {
  const exploration=explorationByPlayer.get(player) ?? createExploration();
  if (player) explorationByPlayer.set(player,exploration);
  const fog=createFog(exploration);
  const ground=createTerrain(objects);
  const props=createPropEffects(objects,atlases);
  const drawAtmosphere=createCaveAtmosphere();
  const drawBats=createCaveBats(atlases.caveBat);
  const drawLakeDrips=createLakeDrips();
  const drawLakeSnow=createLakeSnow();
  const victory=createVictoryPortal();
  const rockVariants=new Map();
  for (const item of obstacles) {
    if (item.sprite!=='boulder' && item.sprite!=='crystals') continue;
    const source=atlases[item.sprite];
    if (!source) continue;
    const [shade,stone]=footingPalette(item);
    const key=item.sprite+stone;
    if (rockVariants.has(key)) continue;
    const sprite=canvas(source.width,source.height), g=sprite.getContext('2d');
    g.drawImage(source,0,0);
    g.globalCompositeOperation='source-atop';
    const grade=g.createLinearGradient(0,0,0,sprite.height);
    grade.addColorStop(0,`${stone}24`);
    grade.addColorStop(.57,`${stone}1c`);
    grade.addColorStop(1,`${shade}4d`);
    g.fillStyle=grade;
    g.fillRect(0,0,sprite.width,sprite.height);
    rockVariants.set(key,sprite);
  }

  function drawProp(g,item,time) {
    const {x,y,w,h,sprite}=item;
    if (sprite==='mineCart') return drawMineCart(g,item);
    const [,stone,highlight]=footingPalette(item);
    const image=rockVariants.get(sprite+stone) ?? atlases[sprite];
    if (!image) return;
    if (!props.drawArtwork(g,item,time)) g.drawImage(image,Math.round(x-w/2),Math.round(y-h),w,h);
    if (sprite==='boulder' || sprite==='crystals') {
      pixel(g,x-w*.31,y-3,w*.13,2,stone);
      pixel(g,x-w*.27,y-4,3,1,highlight);
      pixel(g,x+w*.07,y-2,w*.16,2,stone);
      pixel(g,x+w*.18,y-3,4,1,highlight);
    }
    props.drawProp(g,item,time);
  }

  function createOverview() {
    const overview=canvas(mapWidth/2,mapHeight/2);
    const g=overview.getContext('2d');
    g.imageSmoothingEnabled=false;
    g.scale(overview.width/mapWidth,overview.height/mapHeight);
    g.drawImage(ground,0,0);
    const bounds={left:0,top:0,right:mapWidth,bottom:mapHeight};
    drawLakeIce(g,0);
    drawLakeDrips(g,0,bounds);
    drawGardenWater(g,0);
    props.drawGround(g,bounds,0);
    drawAtmosphere(g,bounds,0);
    for (const item of objects) drawProp(g,item,0);
    return overview;
  }

  function createRenderer({hero},actor,effects,manualZoom=()=>1) {
    let camera, arenaBlend;
    const mountZoom=createMountZoom(hero);
    const boss=createIceBossRenderer(atlases.iceBoss,atlases.iceBossMotion,effects.reducedEffects);
    const bats=createBatCampArt(atlases.caveBat,effects.reducedEffects);

    return (dt,time)=>{
      const view=canvasViewport(ctx);
      const portrait=view.width<view.height;
      const followZoom=Math.min(view.width/(portrait?442:752),view.height/(portrait?530:454))*mountZoom(dt);
      const lake=rooms.lake;
      const arenaFit=Math.min(view.width/(lake.rx*2+100),view.height/(lake.ry*2+112));
      const arenaZoom=Math.min(followZoom,arenaFit*1.46);
      const arenaTarget=Number(isBossRoom(hero.x,hero.y));
      const transition=effects.reducedEffects.matches ? 1 : -Math.expm1(-5*dt);
      arenaBlend ??= arenaTarget;
      arenaBlend+=(arenaTarget-arenaBlend)*transition;
      const zoom=(followZoom+(arenaZoom-followZoom)*arenaBlend)*manualZoom(dt,effects.reducedEffects.matches);
      const density=ctx.canvas.width/(view.width/zoom);
      camera ??= {x:hero.x,y:hero.y};
      const ease=-Math.expm1(-9*dt);
      camera.x+=(hero.x-camera.x)*ease;
      camera.y+=(hero.y-camera.y)*ease;
      const width=ctx.canvas.width/density, height=ctx.canvas.height/density;
      const followLeft=clamp(camera.x-width/2,0,Math.max(0,mapWidth-width));
      const followTop=clamp(camera.y-height*(portrait ? .48 : .46),0,Math.max(0,mapHeight-height));
      const arenaLeft=clamp(lake.x-width/2,camera.x-width*.8,camera.x-width*.2);
      const arenaTop=clamp(lake.y-height/2,camera.y-height*.76,camera.y-height*.24);
      const recoil=cameraRecoil(effects,density);
      const left=followLeft+(arenaLeft-followLeft)*arenaBlend+recoil.x;
      const top=followTop+(arenaTop-followTop)*arenaBlend+recoil.y;
      const right=left+width, bottom=top+height;
      const bounds={left,top,right,bottom};
      const reducedMotion=effects.reducedEffects.matches;
      const animationTime=reducedMotion?0:time;
      const defeat=portalAge();
      const portalInView=defeat>=0 && fog.isExplored(lake.x,lake.y) && lake.x+160>left && lake.x-160<right &&
        lake.y+90>top && lake.y-220<bottom;
      const openingAge=portalInView && reducedMotion ? portalReadyAge : defeat;
      const garden=rooms.garden;
      const inView=item=>item.x+item.w>left && item.x-item.w<right && item.y>top &&
        item.y-item.h-(item.sprite==='pillar'?70:0)<bottom;
      const inFront=item=>item.y>hero.y && item.y-item.h<hero.y &&
        Math.abs(item.x-hero.x)<item.w/2+130 && fog.isExplored(item.x,item.y);

      ctx.save();
      ctx.imageSmoothingEnabled=false;
      ctx.setTransform(density,0,0,density,-Math.round(left*density),-Math.round(top*density));
      ctx.fillStyle='#0e1727';
      ctx.fillRect(left-2,top-2,right-left+4,bottom-top+4);
      ctx.drawImage(ground,0,0);
      drawLakeIce(ctx,animationTime,bounds);
      drawLakeDrips(ctx,animationTime,bounds);
      if (left<garden.x+garden.rx && right>garden.x-garden.rx &&
          top<garden.y+garden.ry && bottom>garden.y-garden.ry-40) drawGardenWater(ctx,animationTime);
      props.drawGround(ctx,bounds,animationTime);
      drawAtmosphere(ctx,bounds,animationTime);
      drawLakeSnow(ctx,animationTime,bounds);
      if (portalInView) victory.drawFloor(ctx,animationTime,openingAge);
      boss.update(dt);
      boss.telegraph(ctx,time);
      bats.update(presence.iceBats(),dt);
      bats.drawGround(ctx,bounds,time);
      for (const item of objects) {
        if (inView(item) && !inFront(item)) drawProp(ctx,item,animationTime);
      }
      drawBats(ctx,bounds,animationTime);
      drawSigns(ctx);
      fog.draw(ctx,0,0,mapWidth,mapHeight);
      if (boss.y<=hero.y) boss.draw(ctx,time);
      bats.drawBats(ctx,bounds,time,-Infinity,hero.y,fog.isExplored);
      if (portalInView && lake.y<=hero.y) victory.drawPortal(ctx,animationTime,openingAge);
      actor.drawDashGhosts();
      actor.drawAfterimages();
      actor.drawHero();
      bats.drawBats(ctx,bounds,time,hero.y,Infinity,fog.isExplored);
      if (portalInView && lake.y>hero.y) victory.drawPortal(ctx,animationTime,openingAge);
      if (boss.y>hero.y) boss.draw(ctx,time);
      for (const item of objects) {
        if (inView(item) && inFront(item)) drawProp(ctx,item,animationTime);
      }
      const me=presence.me();
      bats.drawBleeding(ctx,hero,me?.iceBatHit,me?.iceBatBleed,time);
      for (const {state,shown,receivedAt} of presence.remotes().values()) {
        if ((!state.iceBatHit && !state.iceBatBleed) || !fog.isExplored(shown.x,shown.y)) continue;
        const remote={...shown,hp:state.h,ko:state.ko,jumpHeight:state.j?.[0]};
        const hit=state.iceBatHit && {...state.iceBatHit,receivedAt};
        const bleed=state.iceBatBleed && {...state.iceBatBleed,receivedAt};
        bats.drawBleeding(ctx,remote,hit,bleed,time);
      }
      effects.drawCombatMotes();
      effects.drawPowder();
      ctx.restore();
    };
  }

  return {
    title:'Động Băng Mạch',id:iceVeinMapId,mapWidth,mapHeight,spawn,canWalk,zoneAt,
    objects:caveLandmarks, trainingPosts:[], fog, createOverview,createRenderer,
    createActivities({hero},hud) {
      const {x,y}=rooms.lake;
      const canUsePortal=()=>hero.hp>0 && !presence.me()?.ko && !(hero.jumpHeight>4) &&
        portalAge()>=portalReadyAge && Math.hypot((hero.x-x)/93,(hero.y-y)/62)<=1;
      return {
        update() {
          const ready=canUsePortal();
          hud.interactButton.hidden=!ready;
          if (ready) setText(hud.interactLabel,'Qua cổng truyền tống');
        },
        interact() {
          if(canUsePortal()) void hud.leaveIceDungeon();
        }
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
