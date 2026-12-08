import {wolfGaitLift, wolfRunPose, wolfWalkFrame} from '../characters/snow-wolf-motion.js';
import {canvasViewport, clamp, ellipse, pixel, polygon, viewWidth, viewHeight} from '../engine/pixels.js';
import {directions, directionReach} from '../characters/directions.js';
import {swordsmanScale} from '../characters/swordsman-poses.js';
import {techniques} from '../skills/sword-combo.js';
import {drawTarget} from '../npcs/training-target.js';
import {drawSnowCampCreature} from '../npcs/snow-camp-creatures.js';
import {drawSnowLandmark} from './snow-landmarks.js';
import {drawWaterfallFlow} from './snow-glacier.js';
import {createMountZoom} from './mount-camera.js';

export function createSnowRenderer(ctx, world, character, combat, effects, enemy, swordsman, sprites, reducedEffects, renderPixel, project, storyMarks = () => [], camps) {
  const {hero,feet}=character;
  const {fight,drawSpiritEffects,spiritTargetRecoil}=combat;
  const {mapWidth,mapHeight,riverHalfWidth,atOpenRiver,sceneryScale,ground,objects,treeCoverLevels,riverX,surfaceHeightAt,drawBridgeDeck,drawBridgeRail,drawRock,drawShrub,detailLine,range,pick}=world;
  const {windWaves,impact,drawCombatMotes,plantBend,snowOpacity,drawExposedGround,traceSnow,swordFront,drawSwordFront,drawWaterRipples,drawPowder,drawTuft}=effects;
  const {drawDashGhosts,drawAfterimages,drawHero}=swordsman;
  const {wolf,wolfHome,encounter,wolfMaxHealth,wolfWindup,wolfHitRadius,wolfBiteWindup,wolfBiteReach,wolfBrakeTime}=enemy;
  const {drawWolfSprite,drawWolfWalk,drawWolfMotion,drawWolfTween,campAtlases}=sprites;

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

  function drawTargetImpact(item) {
    const t=(.29-item.recoil)/.15;
    if (t<0 || t>=1) return;
    const axis=directions[item.hitDirection];
    const technique=techniques[item.hitTechnique];
    if (!axis || !technique) return;
    const color=technique.color;
    const size=(6+item.hitTechnique*2)*(1+t*.48);
    ctx.save();
    ctx.translate(item.x,item.y-25);
    if (axis.y) ctx.rotate(axis.y*.55);
    else if (axis.x<0) ctx.scale(-1,1);
    ctx.globalAlpha=(1-t)*(reducedEffects.matches?.62:1);
    detailLine(ctx,-size,2,size,-2,color);
    detailLine(ctx,-size*.3,-size*.62,size*.35,size*.52,color);
    if (t<.42) pixel(ctx,-2,-1,5,2,'#fffbea');
    ctx.restore();
  }

  function drawWolfTelegraph() {
    if (encounter.outcome) return;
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
    const t=clamp(wolf.age/wolfWindup,0,1);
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
        drawWolfSprite(wolf.defeatFrame);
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
    ctx.font='bold 9px system-ui, sans-serif';
    ctx.textAlign='center';
    ctx.lineWidth=3;
    ctx.strokeStyle='#162331';
    ctx.fillStyle='#f2f7fb';
    const label=`${wait}s`;
    ctx.strokeText(label,gx,gy-31);
    ctx.fillText(label,gx,gy-31);
    ctx.restore();
  }

  function drawWolf() {
    const {x,y,state,age}=wolf;
    if (state==='down') {
      if (age<wolfDissolveDuration) drawWolfDissolve(x,y,age);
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
    const recoil=3*wolf.recoil/.19;
    const spiritRecoil=spiritTargetRecoil(wolf);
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
    ctx.save();
    ctx.translate(renderPixel(x+wolf.dx*snap+(spiritRecoil?.x ?? 0)),
      renderPixel(y+wolf.dy*snap-jump-(wolf.bodyLift ?? 0)+(spiritRecoil?.y ?? 0)));
    ctx.scale(wolf.facing,breath*crouch);
    if (recoil>0) ctx.translate(-recoil,0);
    const usedWalk=walking && drawWolfWalk(wolfWalkFrame(wolf.gait));
    if (!usedWalk && !drawWolfTween(tweenFrame) && !drawWolfMotion(motionFrame)) {
      const usedRunningFallback=running && drawWolfMotion(Math.floor(gait/2)%2+3);
      if (!usedRunningFallback) drawWolfSprite(frame || (wolf.moving && Math.floor(gait)%2?1:0));
    }
    ctx.restore();
    if (state!=='idle' || wolf.hp<wolfMaxHealth) {
      pixel(ctx,x-17,y-41,34,4,'#213342');
      pixel(ctx,x-16,y-40,32*wolf.hp/wolfMaxHealth,2,'#da8a76');
    }
    if (encounter.targeted) {
      polygon(ctx,'#705536',[[x,y-53],[x+6,y-49],[x,y-44],[x-6,y-49]]);
      polygon(ctx,'#ffdf96',[[x,y-51],[x+3,y-49],[x,y-46],[x-3,y-49]]);
    }
  }

  let {width:screenWidth,height:screenHeight}=canvasViewport(ctx);
  let width=screenWidth, height=screenHeight;
  const mountZoom=createMountZoom(hero);

  function drawObject(item, cameraCenter) {
    if (item.type === 'tree') {
      const {x,y,size,covers}=item;
      const loss=item.snowLoss?snowOpacity(item.snowLoss):0;
      const art=covers[Math.round(loss*treeCoverLevels)];
      const scaledWidth = 86*size*item.widthScale;
      const scaledHeight = 117*size;
      // The trunk stays rooted while the higher crown shifts slightly with the camera.
      const parallax=clamp((x-cameraCenter)/width,-.5,.5)*.11;
      const bend=plantBend(item)*.25+parallax;
      const left = Math.round(x-scaledWidth/2), top = Math.round(y-scaledHeight*.95);
      const drawnWidth = Math.round(scaledWidth), drawnHeight = Math.round(scaledHeight);
      // Fade foreground trees that overlap the player so the sprite remains readable.
      const behind = y > hero.y && hero.y-13*swordsmanScale > top && hero.y-42*swordsmanScale < top+drawnHeight;
      const shift = bend*(y-hero.y+26*swordsmanScale);
      const opacity = behind ? .35+.65*clamp((Math.abs(hero.x-x-shift)-scaledWidth*.21)/(scaledWidth*.21),0,1) : 1;
      ctx.save();
      ctx.globalAlpha *= opacity;
      if (Math.abs(bend)>.001) {
        ctx.translate(x,y);
        ctx.transform(1,0,-bend,1,0,0);
        ctx.drawImage(art,left-x,top-y,drawnWidth,drawnHeight);
      } else ctx.drawImage(art,left,top,drawnWidth,drawnHeight);
      ctx.restore();
    } else if (item.type === 'rock') {
      drawRock(ctx, item);
    } else if (item.type === "shrub") {
      drawShrub(item);
    } else if (item.type === "tuft") {
      drawTuft(item);
    } else if (item.type === "target") {
      drawTarget(ctx,item);
      drawTargetImpact(item);
    } else if (item.type === 'bridgeRail') {
      drawBridgeRail(item.y);
    } else drawSnowLandmark(ctx,item);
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
    ctx.font='bold 8px system-ui, sans-serif';
    ctx.textAlign='center';
    const width=Math.ceil(ctx.measureText(mark.label).width)+12;
    pixel(ctx,x-width/2,y-37,width,12,'#24343e');
    pixel(ctx,x-width/2,y-37,width,1,'#9f875f');
    ctx.fillStyle='#f9e6ba';
    ctx.fillText(mark.label,x,y-28);
    ctx.restore();
  }

  function newSnowflake() {
    return {x: range(0,screenWidth), y: range(0,screenHeight), speed: range(9,26),
      opacity: range(.27,.87), size: pick([1,1,1,1,2,2,3,4]), phase: range(0,Math.PI*2)};
  }

  const snowCount=()=>Math.max(1,Math.round(180*screenWidth*screenHeight/(viewWidth*viewHeight)));
  const snow = Array.from({length: snowCount()}, newSnowflake);
  const waterLights = Array.from({length: 76}, () => ({
    y:range(0,mapHeight), offset:range(-riverHalfWidth*.53,riverHalfWidth*.53), phase:range(0,6.28)
  }));
  const camera = {x: hero.x - width/2, y: hero.y - height/2 - 11};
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

  function drawSnowLayer(near, dt, time, scrollX, scrollY, heroY, recoil, kick) {
    const windKick=reducedEffects.matches?0:kick*10;
    const parallax=near?.38:.13;
    const drift=near?1.26:.85;
    for (const flake of snow) {
      if ((flake.size>2)!==near) continue;
      const gust=1-Math.min(1,Math.abs(flake.y-heroY)/109);
      flake.x += drift*(flake.speed+Math.sin(time*.95+flake.phase)*8+Math.sin(time*.6)*7)*dt
        + recoil.x*windKick*gust*dt-scrollX*parallax;
      flake.y += drift*flake.speed*(.48+flake.size*.095)*dt
        + recoil.y*windKick*gust*dt-scrollY*parallax;
      if (flake.y < -4) flake.y += screenHeight+8;
      if (flake.x < -4) flake.x += screenWidth+8;
      if (flake.x > screenWidth+4) flake.x -= screenWidth+8;
      if (flake.y > screenHeight+4) flake.y -= screenHeight+8;
      if (near) {
        ctx.globalAlpha=flake.opacity*.25;
        pixel(ctx,flake.x-1,flake.y-1,flake.size+2,flake.size+1,'#eff6f0');
      }
      ctx.globalAlpha=flake.opacity*(near?.82:.61);
      pixel(ctx,flake.x,flake.y,flake.size,Math.max(1,flake.size-1),'#fffaf5');
    }
    ctx.globalAlpha=1;
  }

  function drawScene(dt, time) {
    resizeViewport();
    const zoom=Math.max(mountZoom(dt),screenWidth/mapWidth,screenHeight/mapHeight);
    const nextWidth=screenWidth/zoom, nextHeight=screenHeight/zoom;
    camera.x+=(width-nextWidth)/2;
    camera.y+=(height-nextHeight)/2;
    width=nextWidth;
    height=nextHeight;
    const previousX=camera.x, previousY=camera.y;
    camera.x += (clamp(hero.x-width/2,0,mapWidth-width)-camera.x) * Math.min(1,dt*5);
    camera.y += (clamp(hero.y-height/2-11,0,mapHeight-height)-camera.y) * Math.min(1,dt*5);
    const kick=(!reducedEffects.matches && impact.age<impact.life)
      ? impact.force*(1-impact.age/impact.life)**2 : 0;
    const recoil=directions[impact.direction];
    const cx=renderPixel(clamp(camera.x+recoil.x*kick*Math.cos(impact.age*47),0,mapWidth-width));
    const cy=renderPixel(clamp(camera.y+kick*(recoil.y*Math.cos(impact.age*47)+.39*Math.sin(impact.age*58)),0,mapHeight-height));
    const scrollX=camera.x-previousX, scrollY=camera.y-previousY;
    ctx.drawImage(ground,cx*sceneryScale,cy*sceneryScale,
      width*sceneryScale,height*sceneryScale,0,0,screenWidth,screenHeight);
    ctx.save();
    ctx.scale(zoom,zoom);
    ctx.translate(-cx,-cy);
    drawExposedGround(cx,cy,width,height);
    if (!reducedEffects.matches && cx<1140 && cx+width>1090 && cy<154) drawWaterfallFlow(ctx,time);
    for (const glint of waterLights) {
      const flow = (glint.y + time * 4) % mapHeight;
      const x=riverX(flow)+glint.offset;
      if (!atOpenRiver(x,flow)) continue;
      ctx.globalAlpha = .28 + .11 * Math.sin(time*2+glint.phase);
      pixel(ctx,x,flow,4,1,'#e2eee7');
    }
    ctx.globalAlpha = 1;
    drawWaterRipples();
    for (const wave of windWaves) if (wave.age < wave.life) traceSnow(wave);
    drawBridgeDeck();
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

    drawSnowLayer(false,dt,time,scrollX*zoom,scrollY*zoom,(hero.y-cy)*zoom,recoil,kick);
    ctx.save();
    ctx.scale(zoom,zoom);
    ctx.translate(-cx,-cy);
    drawDashGhosts();
    const activeLayers = [{ y:hero.y, draw:() => { drawAfterimages(); drawHero(); } }];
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
        atlases:campAtlases, reduced:reducedEffects.matches, showLabel:mob===nearest, targeted:mob===selected
      })});
    }
    for (const wave of windWaves) {
      if (!wave.shape || wave.age>=wave.shape.travel) continue;
      const front=swordFront(wave);
      activeLayers.push({ y:front.y, draw:() => drawSwordFront(front) });
    }
    activeLayers.sort((a,b) => a.y-b.y);
    let layer=0;
    for (const item of objects) {
      while (layer<activeLayers.length && activeLayers[layer].y<item.y) activeLayers[layer++].draw();
      const margin=item.type==='cave' || item.type==='outpost'?77:55;
      if (item.x < cx-margin || item.x > cx+width+margin || item.y < cy-25 || item.y > cy+height+150) continue;
      drawObject(item,cx+width/2);
    }
    while (layer<activeLayers.length) activeLayers[layer++].draw();
    drawSpiritEffects(ctx,project,'front');
    drawCombatMotes();
    drawPowder();
    ctx.restore();

    drawSnowLayer(true,dt,time,scrollX*zoom,scrollY*zoom,(hero.y-cy)*zoom,recoil,kick);
    ctx.fillStyle = vignette;
    ctx.fillRect(0,0,screenWidth,screenHeight);
  }

  return {drawScene};
}
