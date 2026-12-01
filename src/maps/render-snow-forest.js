import {clamp, ellipse, pixel, polygon} from '../engine/pixels.js';
import {directions, directionReach} from '../characters/directions.js';
import {techniques} from '../skills/sword-combo.js';
import {drawTarget} from '../npcs/training-target.js';

export function createSnowRenderer(ctx, world, character, practice, combat, effects, enemy, sprites, reducedEffects, width, height, renderPixel) {
  const {hero,feet}=character;
  const {fight,motes}=practice;
  const {mapWidth,mapHeight,bridgeY,sceneryScale,ground,objects,treeCoverLevels,riverX,surfaceHeightAt,drawBridgeDeck,drawBridgeRail,drawRock,drawShrub,detailLine,range,pick}=world;
  const {windWaves,impact,afterimages,plantBend,snowOpacity,drawExposedGround,traceSnow,swordFront,drawSwordFront,drawWaterRipples,drawPowder,drawTuft}=effects;
  const {dash,dashDuration,dashPose,drawDashGhosts}=combat;
  const {wolf,encounter,wolfMaxHealth,wolfWindup,wolfHitRadius,wolfBiteWindup,wolfBiteReach,wolfBrakeTime}=enemy;
  const {heroAtlas,attackAtlas,verticalAtlas,diagonalAttackAtlases,heroRows,walkFrames,drawSpriteFrame,drawDiagonalWalk,drawWolfSprite,drawWolfWalk,drawWolfMotion,drawWolfTween}=sprites;

  function attackFrame(technique) {
    if (fight.age < technique.build) return 0;
    if (fight.age < technique.strike) return 1;
    if (fight.age < technique.release) return 2;
    return 3;
  }

  function crescent(arc,progress,offset,scale,material) {
    const lead=Math.min(1,.20+progress*1.77);
    const tail=Math.max(0,(progress-.44)*.91);
    const outer=[], inner=[];
    for (let i=0;i<=19;i++) {
      const unit=i/19;
      const t=tail+(lead-tail)*unit;
      const angle=arc.start+(arc.end-arc.start)*t;
      const width=arc.width*Math.sin(Math.PI*unit)**.77*scale;
      const dx=Math.cos(angle),dy=Math.sin(angle);
      const x=arc.x+dx*(arc.rx+offset),y=arc.y+dy*(arc.ry+offset);
      outer.push([x+dx*width*.45,y+dy*width*.45]);
      inner.unshift([x-dx*width*.57,y-dy*width*.57]);
    }
    polygon(ctx,material,outer.concat(inner));
  }

  function drawBladeTrail(technique) {
    if (fight.age<technique.strike || fight.age>technique.release+.16) return;
    const t=(fight.age-technique.strike)/(technique.release+.16-technique.strike);
    ctx.save();
    const fade=(1-t)**.77;
    const gx=fight.index===2?96:61;
    const gy=fight.index===1?-56:-32;
    if (!reducedEffects.matches) {
      const radius=49+(fight.index===2?20:0);
      const glow=ctx.createRadialGradient(gx,gy,1,gx,gy,radius);
      glow.addColorStop(0,technique.color+'a0');
      glow.addColorStop(.47,technique.color+'44');
      glow.addColorStop(1,technique.color+'00');
      ctx.globalAlpha=fade*.84;
      ctx.fillStyle=glow;
      ctx.fillRect(gx-radius,gy-radius,radius*2,radius*2);
    }
    if (fight.index<2) {
      const arc=technique.arc;
      ctx.globalAlpha=fade*.63;
      crescent(arc,Math.max(0,t-.11),-15,.42,technique.color);
      ctx.globalAlpha=fade*.95;
      crescent(arc,t,0,1.34,arc.edge);
      crescent(arc,t,1,.93,arc.body);
      crescent(arc,t,2,.49,technique.color);
      crescent(arc,t,4,.21,arc.core);
      ctx.globalAlpha=fade*.54;
      crescent(arc,Math.min(.97,t+.05),12,.23,arc.core);
    } else {
      const tip=42+165*Math.min(1,.23+t*2.7);
      const tail=24+t*t*63;
      const bend=tail+(tip-tail)*.43;
      ctx.globalAlpha=fade*.77;
      polygon(ctx,'#725137',[[tail,-31],[bend,-59],[tip,-33],[bend,-9],[tail,-22]]);
      ctx.globalAlpha=fade;
      polygon(ctx,'#efad64',[[tail,-32],[bend,-49],[tip,-33],[bend,-17],[tail,-25]]);
      polygon(ctx,'#ffe6a3',[[tail,-33],[bend,-42],[tip,-33],[bend,-23],[tail,-30]]);
      polygon(ctx,'#fffdee',[[tail,-33],[bend,-37],[tip,-33],[bend,-30],[tail,-31]]);
      ctx.globalAlpha=fade*.66;
      polygon(ctx,'#ffdfa5',[[tail+9,-43],[bend-5,-63],[tip-11,-41],[bend,-53]]);
      polygon(ctx,'#fff0c3',[[tail+9,-16],[bend,-5],[tip-12,-23],[bend,-12]]);
      polygon(ctx,'#d6f5ee',[[bend-13,-18],[tip*.89,-12],[tip-5,-20],[tip*.90,-15]]);
    }
    ctx.restore();
  }

  function drawAnticipation(technique,socket) {
    if (fight.age<technique.cue || fight.age>=technique.strike) return;
    const t=(fight.age-technique.cue)/(technique.strike-technique.cue);
    const x=socket[0], y=socket[1];
    ctx.save();
    ctx.globalAlpha=.56+t*.39;
    const span=5+8*t;
    polygon(ctx,technique.color,[[x-span,y],[x-2,y-2],[x,y-span*.72],[x+2,y-2],
      [x+span,y],[x+2,y+2],[x,y+span*.72],[x-2,y+2]]);
    pixel(ctx,x-2,y-1,5,2,'#fffcea');
    if (!reducedEffects.matches) {
      for (let i=0;i<5;i++) {
        const angle=i*2.4;
        const r=(1-t)*(10+i*4)+2;
        pixel(ctx,x+Math.cos(angle)*r,y+Math.sin(angle)*r,2,1,technique.color);
      }
    }
    ctx.restore();
  }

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
    ctx.globalAlpha=.12+.14*t;
    if (fight.index===2) {
      polygon(ctx,'#765333',[[9,-5],[length-14,-spread*.54],[length,0],[length-14,spread*.54],[9,5]]);
      ctx.globalAlpha=.35+.26*t;
      detailLine(ctx,17,0,length-9,0,technique.color);
    } else {
      const bend=(fight.index===0?1:-1)*spread*.52;
      polygon(ctx,'#273949',[[9,-4],[length*.48,bend-spread*.38],[length,bend],
        [length*.52,bend+spread*.41],[9,4]]);
      ctx.globalAlpha=.33+.22*t;
      detailLine(ctx,length*.33,bend*.62,length*.66,bend,technique.color);
      detailLine(ctx,length*.66,bend,length*.93,bend*.95,technique.color);
    }
    ctx.restore();
  }

  function drawTargetImpact(item) {
    const t=(.29-item.recoil)/.15;
    if (t<0 || t>=1) return;
    const axis=directions[item.hitDirection];
    const color=techniques[item.hitTechnique].color;
    const size=(7+item.hitTechnique*2)*(1+t*.9);
    ctx.save();
    ctx.translate(item.x,item.y-25);
    if (axis.y) ctx.rotate(axis.y*.55);
    else if (axis.x<0) ctx.scale(-1,1);
    ctx.globalAlpha=(1-t)*(reducedEffects.matches?.62:1);
    polygon(ctx,'#3b3e50',[[-size,-2],[-3,-4],[3,-size*.72],[5,-3],[size,1],
      [5,4],[1,size*.77],[-4,4]]);
    polygon(ctx,color,[[-size*.66,0],[-2,-2],[3,-size*.54],[4,-1],[size*.77,1],
      [3,3],[1,size*.55],[-3,2]]);
    if (t<.42) pixel(ctx,-2,-2,6,4,'#fffbea');
    ctx.restore();
  }

  function drawReadySword(frame) {
    const grip = hero.facing === 'side' ? [4,-25] : hero.facing === 'up' ? [9,-26] : [-7,-25];
    const lift = frame === 1 ? -1 : frame === 3 ? 1 : 0;
    const x=grip[0], y=grip[1]+lift;
    const toX=hero.facing === 'down' ? x-13 : x+17;
    const toY=hero.facing === 'up' ? y-16 : y+14;
    const sign=Math.sign(toX-x);
    polygon(ctx,'#263744',[[x,y-2],[toX-sign*2,toY-2],[toX+sign*2,toY+1],[toX-sign,toY+3],[x-sign,y+2]]);
    polygon(ctx,'#a2b8bf',[[x,y],[toX-sign*2,toY-1],[toX+sign,toY+1],[x,y+2]]);
    detailLine(ctx,x,y,toX,toY,'#fcf4da');
    detailLine(ctx,x-2*sign,y+2,x+2*sign,y-2,'#b58a54');
    pixel(ctx,x-sign,y-2,2,2,'#3c5960');
  }

  function drawCombatMotes() {
    for (const mote of motes) {
      if (mote.age >= mote.life) continue;
      const t=mote.age;
      const x=mote.x+mote.vx*t;
      const y=mote.y+mote.vy*t-Math.max(0,mote.z+mote.vz*t-157*t*t);
      ctx.globalAlpha=1-t/mote.life;
      if (mote.z>0) {
        const streak=1+(1-t/mote.life)*5;
        detailLine(ctx,x,y,x-Math.sign(mote.vx)*streak,y+streak*.36,mote.color);
        pixel(ctx,x,y,2,1,'#fff8dd');
      } else pixel(ctx,x,y,2,2,mote.color);
    }
    ctx.globalAlpha=1;
  }

  function drawAttackSprite(direction,index,pose,offsetX=0,offsetY=0) {
    const axis=directions[direction];
    const side=axis.x!==0;
    const diagonal=side && axis.y!==0?diagonalAttackAtlases[Math.sign(axis.y)]:null;
    const atlas=diagonal?.ready?diagonal:side?attackAtlas:verticalAtlas;
    if (!atlas.ready) return false;
    const row=side || axis.y>0 ? index : index+3;
    ctx.save();
    if (axis.x<0) ctx.scale(-1,1);
    if (diagonal && atlas!==diagonal) {
      ctx.translate(0,-27);
      ctx.rotate(axis.y*.20);
      ctx.translate(0,27);
    }
    const anchorX=atlas===diagonal?48:39;
    const anchorY=atlas===diagonal?73:side?63:66;
    drawSpriteFrame(atlas,pose,row,offsetX-anchorX,offsetY-anchorY);
    ctx.restore();
    return true;
  }

  function drawAfterimages() {
    if (reducedEffects.matches) return;
    for (const image of afterimages) {
      if (image.age>=image.life) continue;
      const fade=(1-image.age/image.life)**1.3;
      const axis=directions[image.direction];
      ctx.save();
      ctx.translate(renderPixel(image.x),renderPixel(image.y-surfaceHeightAt(image.x,image.y)));
      ctx.globalAlpha=fade*.21;
      drawAttackSprite(image.direction,2,1,axis.x?-8:0,-axis.y*8);
      ctx.globalAlpha=fade*.12;
      drawAttackSprite(image.direction,2,1,axis.x?-14:0,-axis.y*12+3);
      ctx.restore();
    }
  }

  function drawDirectionalTrail(technique,axis) {
    ctx.save();
    if (axis.y) {
      ctx.translate(0,-29);
      ctx.rotate(Math.atan2(axis.y,axis.x));
      ctx.scale(directionReach(axis)*.925,.91);
      ctx.translate(0,29);
    } else if (axis.x<0) ctx.scale(-1,1);
    drawBladeTrail(technique);
    ctx.restore();
  }

  function drawHero() {
    const x=renderPixel(hero.x),y=renderPixel(hero.y-surfaceHeightAt(hero.x,hero.y));
    polygon(ctx,'#405c813d',[[x-7,y+1],[x+5,y+3],[x+18,y-1],
      [x+29,y-9],[x+24,y-12],[x+13,y-8],[x+6,y-3]]);
    ellipse(ctx,'#45586a65',x,y+1,9,3);
    ctx.save();
    ctx.translate(x,y);
    if (encounter.outcome==='lost') ctx.globalAlpha=.52;
    else if (encounter.hurt>.20 && !reducedEffects.matches) ctx.globalAlpha=.72;
    if (!heroAtlas.ready) {
      if (hero.flip) ctx.scale(-1,1);
      pixel(ctx,-5,-9,4,9,'#263242');
      pixel(ctx,1,-9,4,9,'#263242');
      pixel(ctx,-7,-24,14,16,'#285970');
      pixel(ctx,-7,-14,14,3,'#c89459');
      pixel(ctx,-4,-31,8,8,'#e1af87');
      pixel(ctx,-5,-34,10,5,'#253042');
      pixel(ctx,7,-24,2,17,'#d7e5ed');
      pixel(ctx,5,-12,6,2,'#c89459');
    } else if (dash.active) dashPose(dash.direction,dash.age/dashDuration);
    else if (fight.index>=0) {
      const technique=techniques[fight.index], axis=directions[fight.direction];
      const pose=attackFrame(technique);
      const brace=pose<2 ? Math.round(-3*clamp(fight.age/technique.cue,0,1)) : 0;
      const recovery=pose===3 ? Math.round(2*(1-clamp((fight.age-technique.release)/(technique.end-technique.release),0,1))) : 0;
      if (axis.y<=0) drawDirectionalTrail(technique,axis);
      if (!drawAttackSprite(fight.direction,fight.index,pose,Math.abs(axis.x)*(brace+recovery),axis.y*(brace+recovery))) {
        if (hero.flip) ctx.scale(-1,1);
        drawSpriteFrame(heroAtlas,0,heroRows[hero.facing],-24,-56);
        if (hero.flip) ctx.scale(-1,1);
      }
      if (axis.y>0) drawDirectionalTrail(technique,axis);
      ctx.save();
      if (axis.x<0) ctx.scale(-1,1);
      const diagonal=axis.x && axis.y?diagonalAttackAtlases[Math.sign(axis.y)]:null;
      const tip=diagonal?.ready?diagonal.cues[fight.index]:axis.x ? technique.sockets.side : axis.y>0 ? [[-16,-30],[-16,-16],[0,-7]][fight.index]
        : axis.y<0 ? [[26,-32],[24,-10],[9,-46]][fight.index] : technique.sockets.side;
      drawAnticipation(technique,tip);
      ctx.restore();
    } else {
      const step=Math.floor(hero.stride/7)%walkFrames.length;
      const frame=hero.stride?walkFrames[step]:0;
      const passing=hero.stride && frame===2?1:0;
      if (!hero.stride || !drawDiagonalWalk(fight.direction,step)) {
        if (hero.flip) ctx.scale(-1,1);
        if (hero.facing==='up') drawReadySword(frame);
        drawSpriteFrame(heroAtlas,frame,heroRows[hero.facing],-24,-56-passing);
        if (hero.facing!=='up') drawReadySword(frame);
      }
    }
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
  const wolfGallop = [[3,-1],[-1,0],[4,-1],[-1,1],[-1,2]];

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

  function drawWolf() {
    const {x,y,state,age}=wolf;
    if (state==='down') {
      if (age<wolfDissolveDuration) drawWolfDissolve(x,y,age);
      return;
    }
    const pounce=state==='lunge' && wolf.range>0;
    const running=wolf.moving && wolf.running;
    const walking=wolf.moving && !running;
    const gait=wolf.gait/(running?8:11);
    const walkCycle=wolf.gait/26.4;
    const jump=pounce?Math.sin(Math.PI*wolf.traveled/wolf.range)*11:
      running?1.1*(1+Math.cos(gait*Math.PI*2/wolfGallop.length)):
      walking && !reducedEffects.matches?.25*(1-Math.cos(walkCycle*Math.PI*4)):0;
    let frame=0, motionFrame=-1, tweenFrame=-1;
    if (running) [motionFrame,tweenFrame]=wolfGallop[Math.floor(gait)%wolfGallop.length];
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
    const recoil=wolf.recoil/.19;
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
    ctx.translate(renderPixel(x+wolf.dx*snap),renderPixel(y+wolf.dy*snap-jump));
    ctx.scale(wolf.facing,breath*crouch);
    if (recoil>0) ctx.translate(-3*recoil,0);
    const usedWalk=walking && drawWolfWalk(Math.floor((walkCycle%1)*6));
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
      const behind = y > hero.y && hero.y-13 > top && hero.y-42 < top+drawnHeight;
      const shift = bend*(y-hero.y+26);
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
    }
  }

  const snow = Array.from({length: 180}, () => ({
    x: range(0,width), y: range(0,height), speed: range(9,26),
    opacity: range(.27,.87), size: pick([1,1,1,1,2,2,3,4]), phase: range(0,Math.PI*2)
  }));
  const waterLights = Array.from({length: 38}, () => ({ y:range(0,mapHeight), offset:range(-14,12), phase:range(0,6.28) }));
  const camera = {x: hero.x - width/2, y: hero.y - height/2 - 11};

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
      if (flake.y < -4) flake.y += height+8;
      if (flake.x < -4) flake.x += width+8;
      if (flake.x > width+4) flake.x -= width+8;
      if (flake.y > height+4) flake.y -= height+8;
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
      width*sceneryScale,height*sceneryScale,0,0,width,height);
    ctx.save();
    ctx.translate(-cx,-cy);
    drawExposedGround(cx,cy);
    for (const glint of waterLights) {
      if (Math.abs(glint.y - bridgeY) < 15) continue;
      const flow = (glint.y + time * 4) % mapHeight;
      if (Math.abs(flow - bridgeY) < 15) continue;
      ctx.globalAlpha = .28 + .11 * Math.sin(time*2+glint.phase);
      pixel(ctx,riverX(flow)+glint.offset,flow,4,1,'#e2eee7');
    }
    ctx.globalAlpha = 1;
    drawWaterRipples();
    for (const wave of windWaves) if (wave.age < wave.life) traceSnow(wave);
    drawBridgeDeck();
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

    drawSnowLayer(false,dt,time,scrollX,scrollY,hero.y-cy,recoil,kick);
    ctx.save();
    ctx.translate(-cx,-cy);
    drawDashGhosts();
    const activeLayers = [{ y:hero.y, draw:() => { drawAfterimages(); drawHero(); } }];
    if (wolf.x>=cx-43 && wolf.x<=cx+width+43 && wolf.y>=cy-10 && wolf.y<=cy+height+45) {
      activeLayers.push({y:wolf.y,draw:drawWolf});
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
      if (item.x < cx-55 || item.x > cx+width+55 || item.y < cy-25 || item.y > cy+height+150) continue;
      drawObject(item,cx+width/2);
    }
    while (layer<activeLayers.length) activeLayers[layer++].draw();
    drawCombatMotes();
    drawPowder();
    ctx.restore();

    drawSnowLayer(true,dt,time,scrollX,scrollY,hero.y-cy,recoil,kick);
    ctx.fillStyle = vignette;
    ctx.fillRect(0,0,width,height);
  }

  const vignette = ctx.createRadialGradient(width*.51,height*.47,height*.45,width*.51,height*.47,width*.62);
  vignette.addColorStop(0,'#263f5900');
  vignette.addColorStop(1,'#23384e52');

  return {drawScene, drawReadySword};
}
