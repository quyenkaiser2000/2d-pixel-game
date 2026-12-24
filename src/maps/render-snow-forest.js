import {createHuntReactions,drawHuntHit,drawStruckBody,huntRecoil} from './hunt-reactions.js';
import {drawImpactDust} from '../effects/impact-art.js';
import {downstream,riverLength} from './snow-river.js';
import {createCanopySnow} from '../effects/canopy-snow.js';
import {paintCourts} from './snow-court-art.js';
import {snowFraming} from './snow-valley.js';
import {drawKingArt} from '../effects/king-art.js';
import {kingArts} from '../npcs/wolf-king.js';
import {graphics} from '../engine/graphics.js';
import {wolfRanks} from '../npcs/hunt-tactics.js';
import {centeredView} from '../engine/player-camera.js';
import {entrancePerson} from '../npcs/people.js';
import {cameraRecoil} from '../effects/sword-response.js';
import {wolfGaitLift, wolfRunPose, wolfWalkFrame} from '../characters/snow-wolf-motion.js';
import {canvasViewport, clamp, ellipse, pixel, polygon, randomFrom, viewWidth, viewHeight} from '../engine/pixels.js';
import {gameFont} from '../engine/game-font.js';
import {directions, directionReach} from '../characters/directions.js';
import {swordsmanScale} from '../characters/swordsman-poses.js';
import {techniques} from '../skills/sword-combo.js';
import {drawSnowCampCreature} from '../npcs/snow-camp-creatures.js';
import {drawSnowLandmark} from './snow-landmarks.js';
import {drawWaterfallFlow} from './snow-glacier.js';
import {createSnowAtmosphere} from './snow-atmosphere.js';
import {mountZoomTarget} from './mount-camera.js';
import {createViewZoom} from '../engine/view-zoom.js';

export function createSnowRenderer(ctx, world, character, combat, effects, enemy, swordsman, sprites, reducedEffects,
  renderPixel, project, storyMarks = () => [], camps, manualZoom=()=>1) {
  const {hero,feet}=character;
  const {fight,drawSpiritEffects}=combat;
  const {mapWidth,mapHeight,atOpenRiver,sceneryScale,ground,objects,drawConifer,surfaceHeightAt,drawBridgeDeck,drawBridgeRail,drawRock,drawShrub,detailLine,drawSnowScenery}=world;
  const {windWaves,drawCombatMotes,plantBend,snowOpacity,drawExposedGround,traceSnow,swordFront,drawSwordFront,drawWaterRipples,drawPowder,drawTuft}=effects;
  const {drawDashGhosts,drawAfterimages,drawHero}=swordsman;
  const {wolf,wolfHome,encounter,wolfWindup,wolfHitRadius,wolfBiteWindup,wolfBiteReach,wolfBrakeTime}=enemy;
  const {drawWolfSprite,drawWolfWalk,drawWolfMotion,drawWolfTween,campAtlases}=sprites;

  const scout=entrancePerson('rung-tuyet',world,campAtlases.entrancePeople,reducedEffects);
  const atmosphere=createSnowAtmosphere();
  const canopy=createCanopySnow(ctx,world);

  function drawSwordTelegraph() {
    if (fight.index<0) return;
    const technique=techniques[fight.index];
    if (fight.age<technique.cue || fight.age>=technique.strike) return;
    const t=(fight.age-technique.cue)/(technique.strike-technique.cue);
    const axis=directions[fight.direction];
    const length=technique.reach*directionReach(axis);
    const spread=technique.lane;
    ctx.save();
    ctx.translate(Math.round(hero.x),Math.round(hero.y-surfaceHeightAt(hero.x,hero.y)));
    ctx.transform(axis.x,axis.y,axis.lx,axis.ly,0,0);
    ctx.globalAlpha=.22+.25*t;
    if (fight.index===2) {
      detailLine(ctx,17,0,length-9,0,technique.color);
      detailLine(ctx,length-16,-2,length-9,0,technique.color);
      detailLine(ctx,length-16,2,length-9,0,technique.color);
    } else {
      const bend=(fight.index===0?1:-1)*spread*.52;
      detailLine(ctx,length*.33,bend*.62,length*.66,bend,technique.color);
      detailLine(ctx,length*.66,bend,length*.93,bend*.95,technique.color);
    }
    ctx.restore();
  }

  function drawWolfTelegraph() {
    if (encounter.outcome) return;
    if (wolf.state==='art') return drawKingArt(ctx,wolf,drawWolfMotion,reducedEffects.matches);
    if (wolf.state==='biteWindup') {
      ctx.save();
      ctx.translate(wolf.x,wolf.y);
      ctx.rotate(Math.atan2(wolf.dy,wolf.dx));
      ctx.globalAlpha=.28+.37*clamp(wolf.age/wolfBiteWindup,0,1);
      polygon(ctx,'#b87548',[[11,-13],[25,-16],[wolfBiteReach,-16],[wolfBiteReach,16],
        [25,16],[11,13],[26,0]]);
      detailLine(ctx,11,-13,26,0,'#fbe4af');
      detailLine(ctx,26,0,11,13,'#fbe4af');
      ctx.restore();
      return;
    }
    if (wolf.state!=='windup') return;
    const t=clamp(wolf.age/(wolf.chain?kingArts.triple.windup:wolfWindup),0,1);
    const range=wolf.range;
    const endX=wolf.x+wolf.dx*range, endY=wolf.y+wolf.dy*range;
    ctx.save();
    ctx.translate(wolf.x,wolf.y);
    ctx.rotate(Math.atan2(wolf.dy,wolf.dx));
    ctx.beginPath();
    ctx.moveTo(0,0);
    ctx.lineTo(range,0);
    ctx.lineCap='round';
    ctx.lineWidth=2*wolfHitRadius;
    ctx.strokeStyle='#963e45';
    ctx.globalAlpha=.20+t*.19;
    ctx.stroke();
    ctx.lineCap='butt';
    ctx.globalAlpha=.81;
    for (const y of [-wolfHitRadius,wolfHitRadius]) {
      detailLine(ctx,0,y,range,y,'#863a47');
    }
    detailLine(ctx,0,0,range*t,0,'#ffcf96');
    if (range>=14) polygon(ctx,'#723f4a',[[range-14,-7],[range,0],[range-14,7],[range-9,0]]);
    ctx.restore();
    ellipse(ctx,'#c8756552',endX,endY,wolfHitRadius,wolfHitRadius*.55);
  }

  // Cycle from reach to forepaw contact, gather, hindpaw contact, then push-off.

  const wolfDissolveDuration = 1.12;
  const wolfShards = [
    [[-42,-55],[-18,-55],[-21,-23],[-42,-17]],
    [[-18,-55],[2,-55],[-3,-16],[-21,-23]],
    [[2,-55],[24,-55],[19,-24],[-3,-16]],
    [[24,-55],[42,-55],[42,-16],[19,-24]],
    [[-42,-17],[-21,-23],[-17,3],[-42,3]],
    [[-21,-23],[-3,-16],[2,3],[-17,3]],
    [[-3,-16],[19,-24],[23,3],[2,3]],
    [[19,-24],[42,-16],[42,3],[23,3]]
  ];

  function drawWolfDissolve(x,y,age) {
    const reduced=reducedEffects.matches;
    const shardTime=.54;
    if (age<shardTime) {
      const t=age/shardTime;
      const spread=(1-(1-t)**2)*(reduced?.5:1);
      for (let i=0;i<wolfShards.length;i++) {
        const shard=wolfShards[i];
        const column=i%4-1.5;
        ctx.save();
        ctx.translate(renderPixel(x),renderPixel(y));
        ctx.scale(wolf.facing,1);
        ctx.translate(spread*column*9,-spread*(i<4?17:9));
        ctx.beginPath();
        ctx.moveTo(...shard[0]);
        for (let j=1;j<shard.length;j++) ctx.lineTo(...shard[j]);
        ctx.closePath();
        ctx.clip();
        ctx.globalAlpha=(1-t)**1.5;
        drawWolfSprite(wolf.defeatFrame,wolf.rank);
        ctx.restore();
      }
    }

    const count=reduced?6:14;
    ctx.save();
    for (let i=0;i<count;i++) {
      const release=i/(count-1);
      const ageSinceRelease=age-(.05+release*.39);
      const t=ageSinceRelease/.68;
      if (t<=0 || t>=1) continue;
      const drift=(i%2?1:-1)*(3+i%4);
      const px=x+((i*17)%49-24)*(.81+release*.19)+(reduced?0:drift*t*1.5);
      const py=y-27+21*release-(reduced?7:19)*t;
      const alpha=.70*Math.min(1,t*7)*(1-t)**1.2;
      ctx.globalAlpha=alpha*.26;
      ellipse(ctx,'#6bb7ab',px,py,2.6,2.1);
      ctx.globalAlpha=alpha;
      const radius=i%4===0?1.45:.86;
      polygon(ctx,i%3===0?'#f3fbeb':'#a0ddc8',[[px,py-radius],[px+radius,py],
        [px,py+radius],[px-radius,py]]);
    }
    ctx.restore();
  }

  // Mộ Tuyết Lang: bia đá đặt cố định ở giữa hồ, đúng nơi nó sẽ hồi sinh; số giây còn lại hiện trên đầu mộ.
  function drawWolfGrave(x,y) {
    const gx=renderPixel(x), gy=renderPixel(y);
    ellipse(ctx,'#2a3a4c55',gx,gy+1,13,4);
    polygon(ctx,'#5d6b7c',[[gx-8,gy],[gx-8,gy-18],[gx-5,gy-24],[gx+5,gy-24],[gx+8,gy-18],[gx+8,gy]]);
    polygon(ctx,'#8a98a8',[[gx-6,gy-1],[gx-6,gy-18],[gx-4,gy-22],[gx+4,gy-22],[gx+6,gy-18],[gx+6,gy-1]]);
    pixel(ctx,gx-1,gy-19,2,8,'#47535f');
    pixel(ctx,gx-4,gy-16,8,2,'#47535f');
    pixel(ctx,gx-10,gy-1,4,2,'#e9f1f8');
    pixel(ctx,gx+5,gy-1,5,2,'#e9f1f8');
    const wait=Math.max(0,Math.ceil((encounter.respawnAt-performance.now())/1000));
    ctx.save();
    ctx.font=gameFont(9);
    ctx.textAlign='center';
    ctx.lineWidth=3;
    ctx.strokeStyle='#162331';
    ctx.fillStyle='#f2f7fb';
    const label=`${wait}s`;
    ctx.strokeText(label,gx,gy-31);
    ctx.fillText(label,gx,gy-31);
    ctx.restore();
  }

  const wolfHits=createHuntReactions();
  function drawWolf() {
    const {x,y,state,age}=wolf, now=performance.now();
    const struck=wolfHits.read({id:'wolf',x,y,hp:wolf.hp,maxHp:enemy.wolfMaxHealth,dx:wolf.dx,dy:wolf.dy},hero,now,
      {elite:true,critical:Boolean(hero.lastImpact?.critical && now-hero.lastImpact.at<130)});
    const hitAge=struck ? now-struck.at : -1, recoil=struck ? huntRecoil(struck,hitAge,reducedEffects.matches) : undefined;
    const dust=()=>{ if (struck?.heavy && !reducedEffects.matches) drawImpactDust(ctx,x,y+2,hitAge,.8); };
    const mark=()=>{ if (struck && !reducedEffects.matches) drawHuntHit(ctx,struck,hitAge,x-struck.axis.x*8,y-17-struck.axis.y*6,.85); };
    if (state==='down') {
      // Đốm linh khí chỉ minh họa. Phát thưởng vẫn do luồng hạ quái quyết định.
      if (age<1.25 && !reducedEffects.matches && (!encounter.remote || hero.wolfPickupUntil>performance.now())) {
        const t=Math.min(1,age/1.25);
        const pull=Math.max(0,(t-.45)/.55)**2;
        for (let i=-2;i<=2;i++) {
          const u=x+(hero.x-x)*pull+11*i*Math.sin(t*Math.PI);
          const v=y+(hero.y-y-14)*pull-(22+4*(i%2))*Math.sin(t*Math.PI);
          ellipse(ctx,'#ffc55966',u,v,5,5);
          pixel(ctx,u-2,v-2,4,4,i%2?'#72fbe9':'#ffe39a');
          pixel(ctx,u-1,v-1,2,2,'#fff');
        }
      }
      dust();
      if (age<wolfDissolveDuration) drawWolfDissolve(x+(recoil?.x ?? 0),y+(recoil?.y ?? 0)-(recoil?.lift ?? 0),age);
      mark();
      if (age>=wolfDissolveDuration*.7 && encounter.respawnAt !== undefined) drawWolfGrave(wolfHome.x,wolfHome.y);
      return;
    }
    const pounce=state==='lunge' && wolf.range>0;
    const running=wolf.moving && wolf.running;
    const walking=wolf.moving && !running;
    const gait=wolf.gait/(running?8:11);
    const jump=pounce?Math.sin(Math.PI*wolf.traveled/wolf.range)*11:
      wolf.moving?wolfGaitLift(wolf.gait,running,reducedEffects.matches):0;
    let frame=0, motionFrame=-1, tweenFrame=-1;
    if (running) [motionFrame,tweenFrame]=wolfRunPose(wolf.gait);
    else if (wolf.moving) motionFrame=Math.floor(gait)%3;
    else if (state==='lunge') frame=3;
    else if (state==='windup') {
      frame=2;
      if (age<wolfBrakeTime) tweenFrame=3;
      else if (age<wolfWindup*.60) tweenFrame=4;
    } else if (state==='biteWindup') {
      frame=1;
      tweenFrame=age<wolfBrakeTime*.7?3:5;
    } else if (state==='bite') {
      if (age<.18) motionFrame=5;
      else if (age<.30) tweenFrame=5;
    } else if (state==='recover') {
      if (age<.17) frame=2;
      else if (age<.39) tweenFrame=4;
      else if (age<.53) tweenFrame=3;
    }
    const snap=motionFrame===5?Math.sin(Math.min(age/.20,1)*Math.PI)*5:0;
    const breath=state==='idle' || state==='recover'?1+.022*Math.sin(age*6):1;
    const crouch=state==='biteWindup'?1-.05*clamp(age/wolfBiteWindup,0,1):1;
    ellipse(ctx,'#405c8155',x,y+1,pounce?17:20,4);
    if (encounter.targeted) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(x,y+2,24,7,0,0,Math.PI*2);
      ctx.lineWidth=1.3;
      ctx.strokeStyle='#785d3e';
      ctx.stroke();
      ctx.restore();
    }
    dust();
    ctx.save();
    ctx.translate(renderPixel(x+wolf.dx*snap+(recoil?.x ?? 0)),renderPixel(y+wolf.dy*snap-jump-(wolf.bodyLift ?? 0)+(recoil?.y ?? 0)));
    const scale=1+wolf.rank*.055;
    ctx.scale(wolf.facing*scale,breath*crouch*scale);
    drawStruckBody(ctx,struck,hitAge,()=>{
      const usedWalk=walking && drawWolfWalk(wolfWalkFrame(wolf.gait),wolf.rank);
      if (!usedWalk && !drawWolfTween(tweenFrame,wolf.rank) && !drawWolfMotion(motionFrame,wolf.rank)) {
        const usedRunningFallback=running && drawWolfMotion(Math.floor(gait/2)%2+3,wolf.rank);
        if (!usedRunningFallback) drawWolfSprite(frame || (wolf.moving && Math.floor(gait)%2?1:0),wolf.rank);
      }
    });
    ctx.restore();
    mark();
    if (state!=='idle' || wolf.hp<enemy.wolfMaxHealth) {
      pixel(ctx,x-17,y-41,34,4,'#213342');
      pixel(ctx,x-16,y-40,32*wolf.hp/enemy.wolfMaxHealth,2,'#da8a76');
    }
    if (wolf.rank) {
      const tint=wolfRanks[wolf.rank].color;
      for (let i=0;i<wolf.rank;i++) {
        const u=x+6*i-3*(wolf.rank-1);
        polygon(ctx,wolf.broken?'#ef613f':tint,[[u,y-48],[u+3,y-45],[u,y-42],[u-3,y-45]]);
      }
    }
    if (encounter.targeted && !wolf.rank) {
      polygon(ctx,'#705536',[[x,y-53],[x+6,y-49],[x,y-44],[x-6,y-49]]);
      polygon(ctx,'#ffdf96',[[x,y-51],[x+3,y-49],[x,y-46],[x-3,y-49]]);
    }
  }

  let {width:screenWidth,height:screenHeight}=canvasViewport(ctx);
  let width=screenWidth, height=screenHeight;
  const viewZoom=createViewZoom({response:4});

  function drawObject(item, cameraCenter, time) {
    if (item.type === 'tree') {
      const {x,y,size}=item;
      const loss=item.snowLoss?snowOpacity(item.snowLoss):0;
      const scaledWidth = 86*size*item.widthScale;
      const scaledHeight = 117*size;
      // The trunk stays rooted while the higher crown shifts slightly with the camera.
      const parallax=clamp((x-cameraCenter)/width,-.5,.5)*.11;
      const bend=plantBend(item)*.25+parallax+canopy.rebound(item);
      const top=y-scaledHeight*124/130;
      // Fade foreground trees that overlap the player so the sprite remains readable.
      const behind = y > hero.y && hero.y-13*swordsmanScale > top && hero.y-42*swordsmanScale < top+scaledHeight;
      const shift = bend*(y-hero.y+26*swordsmanScale);
      const opacity = behind ? .35+.65*clamp((Math.abs(hero.x-x-shift)-scaledWidth*.21)/(scaledWidth*.21),0,1) : 1;
      ctx.save();
      ctx.globalAlpha *= opacity;
      drawConifer(ctx,item,bend,loss,canopy.drawCaps);
      ctx.restore();
    } else if (item.type === 'rock') {
      drawRock(ctx, item);
    } else if (item.type === "shrub") {
      drawShrub(item);
    } else if (item.type === "tuft") {
      drawTuft(item);
    } else if (item.type === 'bridgeRail') {
      drawBridgeRail(item.y,ctx,reducedEffects.matches ? 0 : time);
    } else if (item.type==='frostTree') {
      const bend=plantBend(item)*.095+canopy.rebound(item);
      drawSnowScenery(ctx,item,time,reducedEffects.matches,hero,canopy.drawCaps,bend);
    } else {
      const lift=(item.type==='sign' || item.type==='beacon')?surfaceHeightAt(item.x,item.y):0;
      if(lift) { ctx.save();ctx.translate(0,-lift); }
      if(!drawSnowScenery?.(ctx,item,time,reducedEffects.matches,hero)) {
        drawSnowLandmark(ctx,item,reducedEffects.matches ? undefined : time,hero);
      }
      if(lift) ctx.restore();
    }
  }

  function drawStoryMark(mark) {
    const [x,y]=project(mark.x,mark.y);
    const light=mark.main ? '#f6d393' : '#addfd0';
    ellipse(ctx,'#34454f83',x,y+1,9,4);
    ellipse(ctx,light,x,y,6,2);
    polygon(ctx,'#263847',[[x,y-23],[x+7,y-16],[x,y-8],[x-7,y-16]]);
    polygon(ctx,light,[[x,y-21],[x+5,y-16],[x,y-10],[x-5,y-16]]);
    pixel(ctx,x-1,y-17,2,3,'#445057');
    if (!mark.main || Math.hypot(hero.x-mark.x,hero.y-mark.y)<30) return;
    ctx.save();
    ctx.font=gameFont(8);
    ctx.textAlign='center';
    const width=Math.ceil(ctx.measureText(mark.label).width)+12;
    pixel(ctx,x-width/2,y-37,width,12,'#24343e');
    pixel(ctx,x-width/2,y-37,width,1,'#9f875f');
    ctx.fillStyle='#f9e6ba';
    ctx.fillText(mark.label,x,y-28);
    ctx.restore();
  }

  const random=randomFrom(76302);
  const range=(a,b)=>a+(b-a)*random();
  function newSnowflake() {
    return {x: range(0,screenWidth), y: range(0,screenHeight), speed: range(9,26),
      opacity: range(.34,.95), size: [1,1,1,1,2,2,3,4][Math.floor(random()*8)], phase: range(0,Math.PI*2)};
  }

  const snowCount=()=>Math.max(1,Math.round(180*screenWidth*screenHeight/(viewWidth*viewHeight)));
  const snow = Array.from({length: snowCount()}, newSnowflake);
  const waterLights = Array.from({length:Math.ceil(riverLength/7)},()=>({
    start:range(0,riverLength),lane:range(-.83,.83),phase:range(0,6.28),speed:range(6,13),long:random()<.34
  }));
  let lastCenterX=hero.x, lastCenterY=hero.y;
  let vignette=createVignette();

  function createVignette() {
    const gradient=ctx.createRadialGradient(screenWidth*.51,screenHeight*.47,screenHeight*.45,screenWidth*.51,screenHeight*.47,screenWidth*.62);
    gradient.addColorStop(0,'#263f5900');
    gradient.addColorStop(1,'#23384e52');
    return gradient;
  }

  function resizeViewport() {
    const next=canvasViewport(ctx);
    if (next.width===screenWidth && next.height===screenHeight) return;
    for (const flake of snow) {
      flake.x*=next.width/screenWidth;
      flake.y*=next.height/screenHeight;
    }
    ({width:screenWidth,height:screenHeight}=next);
    const count=snowCount();
    if (snow.length>count) snow.length=count;
    while (snow.length<count) snow.push(newSnowflake());
    vignette=createVignette();
  }

  function drawSnowLayer(near, dt, time, scrollX, scrollY, heroX, heroY, recoil, kick) {
    if (!graphics.particles || (near && reducedEffects.matches)) return;
    const windKick=reducedEffects.matches?0:kick*10;
    const parallax=near?1.24:1.04;
    const drift=reducedEffects.matches ? .36 : near ? 1.26 : .85;
    const count=Math.round(snow.length*graphics.particles/100*(reducedEffects.matches ? .32 : 1));
    const wind=Math.sin(time*.6)*7;
    for (let i=0;i<count;i++) {
      const flake=snow[i];
      if ((flake.size>2)!==near) continue;
      const gust=1-Math.min(1,Math.abs(flake.y-heroY)/109);
      flake.x += drift*(flake.speed+Math.sin(time*.95+flake.phase)*8+wind)*dt
        + recoil.x*windKick*gust*dt-scrollX*parallax;
      flake.y += drift*flake.speed*(.48+flake.size*.095)*dt
        + recoil.y*windKick*gust*dt-scrollY*parallax;
      flake.x-=Math.floor((flake.x+4)/(screenWidth+8))*(screenWidth+8);
      flake.y-=Math.floor((flake.y+4)/(screenHeight+8))*(screenHeight+8);
      if (near) {
        const clear=clamp((Math.abs(flake.x-heroX)+Math.abs(flake.y-heroY+23)-18)/44,0,1);
        const light=flake.opacity*clear*(.66+.2*Math.sin(time*2+flake.phase));
        ctx.globalAlpha=light*.33;
        pixel(ctx,flake.x-2,flake.y-1,5,3,'#d9faff');
        ctx.globalAlpha=light;
        pixel(ctx,flake.x-1,flake.y,3,1,'#fffefa');
        pixel(ctx,flake.x,flake.y-1,1,flake.size,'#fffefa');
      } else {
        ctx.globalAlpha=flake.opacity*.71;
        pixel(ctx,flake.x,flake.y,flake.size,1,'#f5ffff');
      }
    }
    ctx.globalAlpha=1;
  }

  let lastImpact=0, feedbackAge=1, lastRank=0;
  function drawHuntFeedback() {
    if (!graphics.damageText || feedbackAge>.85 || !wolf.critical) return;
    const {x,y}=wolf;
    const t=feedbackAge/.85;
    ctx.save();
    ctx.globalAlpha=Math.min(1,(1-t)*4);
    ctx.textAlign='center';
    ctx.font=gameFont(11,800);
    ctx.lineWidth=3;
    ctx.lineJoin='round';
    ctx.strokeStyle='#141c2b';
    ctx.fillStyle='#ffdb75';
    const label='Bạo kích';
    const top=y-59-(reducedEffects.matches?0:16*t);
    ctx.strokeText(label,x,top);
    ctx.fillText(label,x,top);
    ctx.restore();
  }

  function drawScene(dt, time) {
    feedbackAge+=dt;
    if (wolf.rank!==lastRank || wolf.impact!==lastImpact) {
      lastRank=wolf.rank;
      lastImpact=wolf.impact;
      feedbackAge=wolf.impact?0:1;
      if (wolf.impact && wolf.critical && !reducedEffects.matches && Math.hypot(hero.x-wolf.x,hero.y-wolf.y)<150) {
        fight.freeze=Math.max(fight.freeze,.055);
      }
    }
    resizeViewport();
    const {scene,lookUp}=snowFraming(hero);
    const zoom=viewZoom({scene,mount:mountZoomTarget(hero),user:manualZoom(),
      fit:Math.max(screenWidth/mapWidth,screenHeight/mapHeight),dt,reduced:reducedEffects.matches});
    width=screenWidth/zoom;
    height=screenHeight/zoom;
    const density=ctx.canvas.width/width;
    const contact={x:hero.x,y:hero.y-surfaceHeightAt(hero.x,hero.y)};
    const focus={x:contact.x,y:contact.y-height*lookUp};
    let {cx,cy}=centeredView(focus,width,height,mapWidth,mapHeight,density);
    if (graphics.shake && feedbackAge<.12 && wolf.critical && !reducedEffects.matches && Math.hypot(hero.x-wolf.x,hero.y-wolf.y)<150) {
      cx=clamp(cx+Math.cos(feedbackAge*105)*1.7*(1-feedbackAge/.12),0,mapWidth-width);
    }
    // Measure parallax by centre rather than corner, so zoom alone cannot shift snow.
    const scrollX=cx+width/2-lastCenterX, scrollY=cy+height/2-lastCenterY;
    lastCenterX=cx+width/2;
    lastCenterY=cy+height/2;
    const recoil=cameraRecoil(effects,density,'axis');
    const view={x:cx,y:cy,width,height};
    const sky=atmosphere.frame(time,reducedEffects.matches);
    const heroX=(contact.x-cx)*zoom,heroY=(contact.y-cy-(hero.jumpHeight??0))*zoom;
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(ground,cx*sceneryScale,cy*sceneryScale,
      width*sceneryScale,height*sceneryScale,0,0,screenWidth,screenHeight);
    ctx.restore();
    ctx.save();
    ctx.scale(zoom,zoom);
    ctx.translate(-cx,-cy);
    drawExposedGround(cx,cy,width,height);
    paintCourts(ctx,view);
    const activeLayers=[];
    world.drawTransit(ctx,view,time,reducedEffects.matches,activeLayers);
    if (graphics.water && !reducedEffects.matches && cx<1166 && cx+width>1062 && cy<155) drawWaterfallFlow(ctx,time);
    if(graphics.water && !reducedEffects.matches) for(const glint of waterLights) {
      const d=glint.start+time*glint.speed;
      const [x,y]=downstream(d,glint.lane);
      if(y<cy-12 || y>cy+height+4 || x<cx-15 || x>cx+width+15 || !atOpenRiver(x,y)) continue;
      const pulse=.5+.5*Math.sin(time*1.78+glint.phase);
      ctx.globalAlpha=.18+.37*pulse;
      pixel(ctx,x-1,y,2+pulse*2,1,'#d8fff9');
      if(glint.long) {
        for(let i=1;i<=8;i++) {
          const [a,b]=downstream(d+i,glint.lane+.057*Math.sin(i*.47+glint.phase));
          if(!atOpenRiver(a,b)) break;
          ctx.globalAlpha=(1-i/9)*(.13+.19*pulse);
          pixel(ctx,a,b,1.8,1,'#b2f6ea');
        }
      }
    }
    ctx.globalAlpha = 1;
    drawWaterRipples();
    for (const wave of windWaves) if (wave.age < wave.life) traceSnow(wave);
    drawBridgeDeck();
    canopy.beginFrame(dt,view,reducedEffects.matches,activeLayers);
    atmosphere.drawGround(ctx,view,sky);
    drawSpiritEffects(ctx,project,'back');
    drawWolfTelegraph();
    drawSwordTelegraph();
    for (const foot of feet) {
      foot.age += dt;
      if (foot.age > 10) continue;
      ctx.save();
      ctx.translate(Math.round(foot.x),Math.round(foot.y-surfaceHeightAt(foot.x,foot.y)));
      ctx.rotate(foot.angle);
      ctx.globalAlpha = .57 * (1-foot.age/10);
      pixel(ctx,-2,-2,3,4,'#819bb2');
      pixel(ctx,-1,-2,2,2,'#637f9d');
      ctx.restore();
    }
    const expired = feet.findIndex((foot)=>foot.age <= 10);
    if (expired < 0) feet.length = 0;
    else if (expired > 0) feet.splice(0, expired);

    ctx.restore();

    drawSnowLayer(false,dt,time,scrollX*zoom,scrollY*zoom,heroX,heroY,recoil.axis,recoil.wind);
    ctx.save();
    ctx.scale(zoom,zoom);
    ctx.translate(-cx,-cy);
    drawDashGhosts(activeLayers);
    if (scout) activeLayers.push({y:scout.y,draw:()=>scout.draw(ctx)});
    for (const mark of storyMarks()) {
      if (mark.x>=cx-60 && mark.x<=cx+width+60 && mark.y>=cy && mark.y<=cy+height+40) {
        activeLayers.push({y:mark.y, draw:()=>drawStoryMark(mark)});
      }
    }
    if (wolf.x>=cx-43 && wolf.x<=cx+width+43 && wolf.y>=cy-10 && wolf.y<=cy+height+45) {
      activeLayers.push({y:wolf.y,draw:drawWolf});
    }
    const selected = camps?.locked();
    const nearest = selected ?? camps?.closest(hero.x,hero.y,82);
    for (const mob of camps?.mobs ?? []) {
      if (mob.state==='respawn' || mob.x<cx-40 || mob.x>cx+width+40 || mob.y<cy-15 || mob.y>cy+height+40) continue;
      activeLayers.push({y:mob.y,draw:()=>drawSnowCampCreature(ctx,mob,project,time,{
        atlases:campAtlases, hero, reduced:reducedEffects.matches, showLabel:mob===nearest, targeted:mob===selected
      })});
    }
    for (const wave of windWaves) {
      if (!wave.shape || wave.age>=wave.shape.travel) continue;
      const front=swordFront(wave);
      activeLayers.push({ y:front.y, draw:() => drawSwordFront(front) });
    }
    // If both feet coincide, keep the hero in front of the charge.
    activeLayers.push({y:hero.y,draw:()=>{ drawAfterimages(); drawHero(); }});
    activeLayers.sort((a,b) => a.y-b.y);
    let layer=0;
    for (const item of objects) {
      while (layer<activeLayers.length && activeLayers[layer].y<item.y) activeLayers[layer++].draw();
      const margin=item.cullWidth??(item.type==='tree'?90:80);
      if (item.x < cx-margin || item.x > cx+width+margin || item.y < cy-(item.cullBelow??26) ||
          item.y > cy+height+(item.cullHeight??190)) continue;
      drawObject(item,cx+width/2,time);
    }
    while (layer<activeLayers.length) activeLayers[layer++].draw();
    canopy.endFrame();
    atmosphere.drawAir(ctx,view,sky,hero);
    drawSpiritEffects(ctx,project,'front');
    drawCombatMotes();
    drawPowder();
    drawHuntFeedback();
    ctx.restore();

    drawSnowLayer(true,dt,time,scrollX*zoom,scrollY*zoom,heroX,heroY,recoil.axis,recoil.wind);
    ctx.fillStyle = vignette;
    ctx.fillRect(0,0,screenWidth,screenHeight);
  }

  return {drawScene};
}
