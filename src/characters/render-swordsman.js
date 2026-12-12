import {tigerReady} from './tiger-loader.js';
import {drawTiger,drawTigerCompanion} from './tiger-art.js';
import {equippedHuntLook} from './hunt-cosmetics.js';
import {drawFrostPrint} from '../effects/hunt-appearance.js';
import {drawFiveElementsAura} from '../effects/five-elements-fx.js';
import {createConRenderer} from './con-swim.js';
import {isCrane,isDeer,isTiger,isMounted} from './mounts.js';
import {drawDeer,drawDeerCompanion} from './deer-art.js';
import {drawCrane,drawCraneCompanion,drawCraneEscort} from './crane-flight-art.js';
import {bodyArt,drawBodyFrame} from './body-poses.js';
import {walkCycleFrame} from './swordsman-walk-art.js';
import {maleCosmeticSkin} from './appearance.js';
import { clamp, ellipse, pixel, polygon } from '../engine/pixels.js';
import { createEquippedSwordAura } from '../effects/equipped-sword-aura.js';
import { drawOrbitingTalismans } from '../effects/talisman-orbit.js';
import { drawTalismanPose, talismanPose, talismanWalkPose } from './talisman-poses.js';
import { drawSwordQiTrail } from '../effects/sword-qi-fx.js';
import { directions, directionReach } from './directions.js';
import { getEquipmentItem } from './equipment.js';
import { createSwordsmanPoses, swordsmanScale } from './swordsman-poses.js';
import { createMeditationArt } from './swordsman-meditation-art.js';
import { createHeroineArt, drawMoonSkinGround, drawMoonSkinPetals } from './heroine-art.js';
import { techniques } from '../skills/sword-combo.js';
import { phaPhongKiemEffect } from '../skills/pha-phong-kiem.js';
import { createHitPoseRenderer } from './hit-poses.js';
import { costumeSwordVisuals, createHeldSwordArt } from './sword-visuals.js';

const diagonalSockets={
  up:[[-24,-36],[23,-40],[20,-40]],
  down:[[-28,-34],[-22,-14],[17,-18]]
};

export function createSwordsmanRenderer(ctx, atlases, hero, combat, {reducedEffects}, {
  project=(x,y,z=0)=>[Math.round(x),Math.round(y-z)],
  drawShadow,
  drawSpirit=true,
  opacity=()=>1
}={}) {
  const {fight,dash,dashDuration,afterimages,dashGhosts}=combat;
  const swordAura=createEquippedSwordAura(ctx);
  const drawBlade=createHeldSwordArt(atlases);
  const drawHitPose=createHitPoseRenderer(ctx,atlases.hitPoses,hero,drawBlade);
  const heroine=atlases.heroine && atlases.heroineMoon ? createHeroineArt(ctx,atlases,hero.player) : undefined;
  const costumeActive=()=>heroine && (hero.player.appearance==='female' ||
    (hero.player.appearance==='male' && hero.player.skin===maleCosmeticSkin && atlases.azureMotion && atlases.azureAttack));
  let swordsman;
  const poses=()=>costumeActive() ? heroine : swordsman ??= createSwordsmanPoses(ctx,atlases,
    (weapon,gx,gy,tx,ty,time)=>swordAura(weapon,gx,gy,tx,ty,time,reducedEffects.matches),drawBlade);
  const meditation=createMeditationArt(ctx,atlases.heroMeditation,reducedEffects);
  function drawHeroineMeditation(frame) {
    ctx.save();
    ctx.scale(1/swordsmanScale,1/swordsmanScale);
    heroine.drawMeditation(hero.direction,frame);
    ctx.restore();
  }
  const shadow=drawShadow ?? drawCourtShadow;
  const drawMount = atlases.conSwim && atlases.conRiders && atlases.conCrest
    ? createConRenderer(ctx, atlases) : null;

  function equippedSwordVisual() {
    return getEquipmentItem(hero.player.equipment.equipped.weapon)?.visualId;
  }

  function visibleSwordVisual() {
    if (!costumeActive()) return equippedSwordVisual();
    const skinSword=`skin-${hero.player.skin}`;
    return Object.hasOwn(costumeSwordVisuals,skinSword) ? skinSword : 'skin-female';
  }

  function drawCourtShadow() {
    ellipse(ctx,'#6a849d55',4*swordsmanScale,1,13*swordsmanScale,4*swordsmanScale);
    ellipse(ctx,'#45586a55',0,1,8*swordsmanScale,3*swordsmanScale);
  }

  function drawDashGhosts() {
    if (reducedEffects.matches) return;
    const weapon=hero.talismanStance || hero.bodyStance ? undefined : equippedSwordVisual();
    for (const ghost of dashGhosts) {
      if (ghost.age>=ghost.life) continue;
      const alpha=1-ghost.age/ghost.life;
      const axis=directions[ghost.direction];
      ctx.save();
      ctx.translate(...project(ghost.x,ghost.y,ghost.z));
      ctx.globalAlpha=alpha*.23;
      if (hero.bodyStance) drawBodyFrame(ctx,atlases.body,ghost.direction,bodyArt.dash);
      else if (hero.talismanStance) drawTalismanPose(ctx,atlases.talisman,hero.player,ghost.direction,talismanPose.dash);
      else poses().drawDashPose(ghost.direction,.53,weapon);
      ctx.transform(axis.x,axis.y,axis.lx,axis.ly,0,0);
      ctx.globalAlpha=alpha*.58;
      polygon(ctx,'#b4e6eb',[[-19,-3],[5,-4],[13,-2],[3,0],[-15,0],[-7,-2]]);
      polygon(ctx,'#eaffef',[[-12,4],[2,3],[7,4],[2,5],[-16,6]]);
      ctx.restore();
    }
  }

  function drawAirDashWind(direction,progress) {
    if (reducedEffects.matches) return;
    const axis=directions[direction];
    const strength=Math.sin(Math.PI*clamp(progress,0,1));
    ctx.save();
    ctx.translate(0,-13);
    ctx.transform(axis.x,axis.y,axis.lx,axis.ly,0,0);
    ctx.globalAlpha*=strength*.56;
    polygon(ctx,'#b8ebeb',[[-45,3],[-25,-1],[4,-2],[-7,1],[-28,2]]);
    polygon(ctx,'#eafff4',[[-30,7],[-16,5],[-4,5],[-14,7],[-28,8]]);
    polygon(ctx,'#c4ece9',[[-27,-6],[-13,-8],[-5,-8],[-11,-6],[-24,-5]]);
    ctx.restore();
  }

  function attackFrame(technique) {
    if (fight.age < technique.build) return 0;
    if (fight.age < technique.strike) return 1;
    if (fight.age < technique.release) return 2;
    return 3;
  }

  function drawAnticipation(technique,socket,color=technique.color) {
    if (fight.age<technique.cue || fight.age>=technique.strike) return;
    const t=(fight.age-technique.cue)/(technique.strike-technique.cue);
    const x=socket[0], y=socket[1];
    ctx.save();
    ctx.globalAlpha=.56+t*.39;
    const span=4+5*t;
    polygon(ctx,color,[[x-span,y],[x-1,y-1],[x,y-span*.72],[x+1,y-1],
      [x+span,y],[x+1,y+1],[x,y+span*.72],[x-1,y+1]]);
    pixel(ctx,x-1,y,3,1,'#fffcea');
    if (!reducedEffects.matches) {
      for (let i=0;i<3;i++) {
        const angle=i*2.4;
        const r=(1-t)*(10+i*4)+2;
        pixel(ctx,x+Math.cos(angle)*r,y+Math.sin(angle)*r,1,1,color);
      }
    }
    ctx.restore();
  }

  function drawAfterimages() {
    if (hero.bodyStance || hero.talismanStance || reducedEffects.matches) return;
    const weapon=equippedSwordVisual();
    for (const image of afterimages) {
      if (image.age>=image.life) continue;
      const fade=(1-image.age/image.life)**1.3;
      const axis=directions[image.direction];
      ctx.save();
      ctx.translate(...project(image.x,image.y));
      ctx.globalAlpha=fade*.21;
      poses().drawAttackPose(image.direction,image.spriteRow,1,axis.x?-8:0,-axis.y*8,weapon);
      ctx.globalAlpha=fade*.12;
      poses().drawAttackPose(image.direction,image.spriteRow,1,axis.x?-14:0,-axis.y*12+3,weapon);
      ctx.restore();
    }
  }

  function drawDirectionalTrail(technique,axis,look) {
    ctx.save();
    if (axis.y) {
      ctx.translate(0,-29);
      ctx.rotate(Math.atan2(axis.y,axis.x));
      ctx.scale(directionReach(axis)*.925,.91);
      ctx.translate(0,29);
    } else if (axis.x<0) ctx.scale(-1,1);
    drawSwordQiTrail(ctx,technique,fight.age,reducedEffects.matches,look);
    ctx.restore();
  }

  function drawTalismanHero(now, walkLift) {
    const orbit = hero.hp > 0 && !hero.ko;
    const reduced = reducedEffects.matches;
    if (orbit) drawOrbitingTalismans(ctx, now, 'back', hero, reduced);
    const casting = hero.stride === 0 ? combat.talismanCastingDirection?.() : undefined;
    let direction = hero.direction;
    let pose = talismanWalkPose(hero.stride);
    if (dash.active || hero.dashRecovery > .4) {
      direction = dash.direction;
      pose = talismanPose.dash;
    } else if (hero.jumpProgress !== undefined) {
      pose = talismanPose.leap;
    } else if (hero.jumpLanding > .06) {
      pose = talismanPose.dash;
    } else if (hero.meditating || hero.cultivationRite) {
      pose = talismanPose.meditate;
    } else if (casting !== undefined && orbit) {
      direction = casting;
      pose = talismanPose.cast;
    }
    const drawPose = () => drawTalismanPose(ctx,atlases.talisman,hero.player,direction,pose);
    if (hero.airDashing && dash.active) drawAirDashWind(direction,dash.age/dashDuration);
    if (hero.meditating || hero.cultivationRite) meditation.draw(now,hero.meditationAge ?? 0,drawPose);
    else {
      ctx.save();
      ctx.translate(0, -walkLift);
      drawPose();
      ctx.restore();
    }
    if (orbit) drawOrbitingTalismans(ctx, now, 'front', hero, reduced);
  }

  function drawCultivationRite(now, front) {
    const rite = hero.cultivationRite;
    if (!rite) return;
    const age = Math.max(0, now - rite.start / 1000);
    const release = rite.phase === 'release';
    const life = release ? Math.max(0, 1 - age / .95) : 1;
    const radius = release ? 18 + age * (rite.breakthrough ? 105 : 66) : 20 + Math.sin(age * 6) * 2;
    ctx.save();
    ctx.globalAlpha *= life;
    ctx.strokeStyle = rite.breakthrough ? '#ffe19b' : '#b0ffe6';
    ctx.fillStyle = rite.breakthrough ? '#fff4bb' : '#defff1';
    if (!front) {
      for (let ring = 0; ring < (rite.breakthrough ? 3 : 2); ring++) {
        ctx.beginPath();
        ctx.ellipse(0, -1, radius + ring * 6, (radius + ring * 6) * .43, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    if (!reducedEffects.matches) {
      for (let i = 0; i < 30; i++) {
        const angle = i * 2.39996 + age * 3;
        const travel = (i * .37 + age * 1.3) % 1;
        const spread = release ? radius * (.75 + travel * .4) : 8 + (1 - travel) * 31;
        const y = Math.sin(angle) * spread * .38 - travel * (release ? 84 : 45);
        if ((Math.sin(angle) >= 0) !== front) continue;
        ctx.fillRect(Math.round(Math.cos(angle) * spread), Math.round(y), i % 4 ? 1 : 2, i % 4 ? 2 : 5);
      }
    }
    ctx.restore();
  }

  const frostPrints=[];
  let frostStep, frostFoot=1;
  function drawFootprints(now) {
    if (!equippedHuntLook(hero.player,'trail') || reducedEffects.matches) {
      frostPrints.length=0;
      frostStep=undefined;
      return;
    }
    const walking=hero.stride>0 && !hero.ko && !hero.meditating && !dash.active &&
      !isMounted(hero.mounted) && !(hero.jumpHeight>0);
    if (walking) {
      const x=hero.x, y=hero.y;
      if (!frostStep) frostStep={x,y};
      const distance=Math.hypot(x-frostStep.x,y-frostStep.y);
      if (distance>65) {
        frostPrints.length=0;
        frostStep={x,y};
      } else if (distance>=8) {
        frostPrints.push({...frostStep,at:now,foot:frostFoot,direction:hero.direction});
        frostFoot=-frostFoot;
        frostStep={x,y};
      }
    } else frostStep=undefined;
    while (frostPrints.length && (now-frostPrints[0].at>1.05 || frostPrints.length>8)) frostPrints.shift();
    for (const {x,y,direction,foot,at} of frostPrints) {
      const [px,py]=project(x,y);
      drawFrostPrint(ctx,px,py,direction,foot,(now-at)/1.05);
    }
  }

  function drawHero(walkLift=0) {
    const now=performance.now()/1000;
    const reaction = hero.pvpReaction;
    const remaining = (reaction?.until ?? 0) - now * 1000;
    const hit = remaining > 0 && reaction.type === 'hit' ? reaction : undefined;
    if (!hero.meditating) meditation.reset();
    drawFootprints(now);
    drawFiveElementsAura(ctx,hero,project,now,reducedEffects.matches);
    if (drawSpirit) combat.drawSpiritEffects?.(ctx,project,'back');
    ctx.save();
    const ground=project(hero.x,hero.y);
    ctx.translate(...ground);
    if (hero.craneEscort) drawCraneEscort(ctx,atlases,hero,now,reducedEffects.matches);
    if (!hit && drawMount && isMounted(hero.mounted) && !hero.ko && hero.hp > 0 &&
        (!isTiger(hero.mounted) || tigerReady(atlases,hero.mounted,true))) {
      ctx.globalAlpha *= opacity();
      if (isCrane(hero.mounted) && atlases.craneBody) drawCrane(ctx,atlases,hero,now,reducedEffects.matches);
      else if (isTiger(hero.mounted)) drawTiger(ctx,atlases,hero,now,reducedEffects.matches);
      else if (isDeer(hero.mounted)) drawDeer(ctx,atlases,hero,now,reducedEffects.matches);
      else drawMount(hero, now, reducedEffects.matches);
      ctx.restore();
      if (drawSpirit) combat.drawSpiritEffects?.(ctx,project,'front');
      return;
    }
    if (!hero.mounted && !hero.ko) {
      if (hero.craneCompanion) drawCraneCompanion(ctx,atlases,hero.craneCompanion,hero.direction,hero.stride>0,now,reducedEffects.matches);
      else if (hero.tigerCompanion && tigerReady(atlases,hero.tigerCompanion,false)) drawTigerCompanion(ctx,atlases,hero,now,reducedEffects.matches);
      else if (hero.deerCompanion) drawDeerCompanion(ctx,atlases,hero,now,reducedEffects.matches);
    }
    const bodyPose=hero.bodyStance ? combat.bodyPose?.() : undefined;
    const height=bodyPose?.lift ?? hero.jumpHeight ?? 0;
    if (height>0) {
      ctx.save();
      ctx.globalAlpha*=1-Math.min(.45,height/65);
      shadow();
      ctx.restore();
      const elevated=project(hero.x,hero.y,height);
      ctx.translate(elevated[0]-ground[0],elevated[1]-ground[1]);
    } else shadow();
    ctx.globalAlpha*=opacity();
    const age = hit ? now * 1000 - hit.at : 0;
    const activeMove = dash.active || hero.jumpProgress !== undefined || fight.index >= 0 || hero.stride;
    const showHitPose = hit && (hit.down ? age < hit.down || !activeMove : age < 105 || !activeMove);
    drawCultivationRite(now, false);
    ctx.save();
    // Keep input and ground position live while the posed sprite reacts to contact.
    if (showHitPose) drawHitPose(hit,age,remaining,now*1000-hit.flashAt,reducedEffects.matches,visibleSwordVisual());
    else if (dash.active && dash.swordLunge) {
      drawSwordsman(now,walkLift);
    } else if (hero.bodyStance) {
      const direction=bodyPose?.direction ?? (dash.active ? dash.direction : hero.direction);
      const pose=bodyPose?.column ?? (hero.meditating || hero.cultivationRite ? bodyArt.meditate : dash.active ? bodyArt.dash :
        hero.jumpProgress!==undefined ? bodyArt.jump : walkCycleFrame(hero.stride));
      const drawPose=()=>drawBodyFrame(ctx,atlases.body,direction,pose,1/3,combat.bodyForm?.());
      if (hero.meditating || hero.cultivationRite) meditation.draw(now,hero.meditationAge ?? 0,drawPose);
      else {
        ctx.translate(0,-walkLift);
        drawPose();
      }
    } else if (hero.talismanStance) drawTalismanHero(now,walkLift);
    else drawSwordsman(now,walkLift);
    ctx.restore();
    if (remaining > 0 && reaction.type === 'dodge') drawPvpDodge(remaining);
    drawCultivationRite(now, true);
    ctx.restore();
    if (hero.meditating) drawFiveElementsAura(ctx,hero,project,now,reducedEffects.matches,true);
    if (drawSpirit) combat.drawSpiritEffects?.(ctx,project,'front');
  }

  function drawPvpDodge(remaining) {
    ctx.save();
    const age = 1 - remaining / 210;
    ctx.globalAlpha *= .7 * (1 - age);
    ctx.strokeStyle = '#9bf8ef';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(0, 1, 11 + 15 * age, 4 + 5 * age, 0, .12, Math.PI * 1.62);
    ctx.stroke();
    ctx.restore();
  }

  function drawSwordLungeArrow(axis, progress, tip) {
    const reduced=reducedEffects.matches;
    const flare=1-progress;
    const length=(reduced ? 22 : 31)+flare*8;
    const spread=(reduced ? 5 : 8)+flare*5;
    ctx.save();
    ctx.translate(tip[0],tip[1]);
    ctx.transform(axis.x,axis.y,-axis.y,axis.x,0,0);
    ctx.globalAlpha*=.9-.35*progress;
    polygon(ctx,'#5ccfcf',[[-length,-spread],[0,0],[-length,spread],[-length*.55,spread*.28],[-length*.18,0],[-length*.55,-spread*.28]]);
    polygon(ctx,'#b8fff3',[[-length*.72,-spread*.48],[3,0],[-length*.72,spread*.48],[-length*.3,0]]);
    polygon(ctx,'#eafff5',[[-length*.5,-spread*.25],[1,0],[-length*.5,spread*.25],[-length*.2,0]]);
    pixel(ctx,0,0,4,2,'#ffffff');
    ctx.restore();
  }

  function drawSwordsman(now, walkLift) {
    const costume=costumeActive();
    const {drawWalkingHero,drawDashPose,drawSwordLungePose,drawDashRecovery,drawJumpPose,drawAttackPose,attackBladeTip,
      hasBambooPose,drawBambooCombatPose,drawBambooLanding}=poses();
    const bambooPvp = combat.pvpMotion?.() && hasBambooPose?.();
    const weapon=equippedSwordVisual();
    const auraTime=weapon?now:undefined;
    function drawStep(direction, stride, plant = 0) {
      ctx.save();
      ctx.transform(1+plant*.03,0,-directions[direction].x*plant*.09,1-plant*.07,0,-walkLift*(1-plant));
      if (!costume) ctx.scale(swordsmanScale,swordsmanScale);
      drawWalkingHero(direction,stride,weapon,auraTime);
      ctx.restore();
    }
    const casting=hero.stride===0 && !hero.meditating && !reducedEffects.matches ? combat.spiritCasterPose?.() : undefined;
    if (dash.active && dash.swordLunge) {
      const axis=dash.swordAim ?? directions[dash.direction];
      const loading=dash.age<phaPhongKiemEffect.windup;
      const progress=loading ? dash.age/phaPhongKiemEffect.windup :
        (dash.age-phaPhongKiemEffect.windup)/(phaPhongKiemEffect.duration-phaPhongKiemEffect.windup);
      const tip=drawSwordLungePose(dash.direction,loading,weapon,axis,clamp(progress,0,1));
      if (!loading) drawSwordLungeArrow(axis,Math.max(0,Math.min(1,progress)),tip);
      ctx.save();
      ctx.translate(tip[0],tip[1]);
      if (loading && !reducedEffects.matches) {
        ctx.save();
        ctx.transform(axis.x,axis.y,-axis.y,axis.x,0,0);
        const spark = 3 + 6 * progress;
        polygon(ctx,'#68dcca',[[-spark,0],[0,-2],[spark,0],[0,2]]);
        ctx.restore();
      }
      ctx.globalAlpha*=loading ? .55 : .9;
      pixel(ctx,-1,0,4,2,'#f5ffff');
      ctx.restore();
    } else if (dash.active) {
      const progress=dash.age/dashDuration;
      if (hero.airDashing) drawAirDashWind(dash.direction,progress);
      drawDashPose(dash.direction,progress,weapon,auraTime);
    } else if (hero.jumpProgress!==undefined) {
      if (hero.dashRecovery>.4) drawDashRecovery(dash.direction,weapon,auraTime);
      else drawJumpPose(hero.direction,hero.jumpProgress,0,weapon,auraTime);
    } else if (fight.index>=0) {
      const technique=techniques[fight.index], axis=directions[fight.direction];
      const look=equippedHuntLook(hero.player,'sword');
      const pose=attackFrame(technique);
      const windup = clamp(fight.age/technique.strike,0,1);
      const followThrough = clamp((fight.age-technique.strike)/(technique.end-technique.strike),0,1);
      const lean = Math.round(-3*Math.sin(Math.PI*windup)+2*Math.sin(Math.PI*followThrough));
      if (fight.stepIn && fight.age < technique.build*.72) {
        drawStep(fight.direction,fight.stepIn,clamp(fight.age/technique.build,0,1));
        return;
      }
      const recovery = clamp((fight.age-technique.release)/(technique.end-technique.release),0,1);
      if (hero.stride && recovery > .66) {
        drawStep(fight.stepOut || fight.direction,hero.stride,1-recovery);
        return;
      }
      ctx.save();
      ctx.transform(1,0,axis.x*lean*.025,1-Math.abs(lean)*.014,0,0);
      if (axis.y<=0) drawDirectionalTrail(technique,axis,look);
      const shiftX = Math.abs(axis.x)*lean, shiftY = axis.y*lean;
      let bladeTip;
      if (bambooPvp) {
        const load = Math.sin(Math.PI*windup);
        const turn = .9*Math.sin(Math.PI*followThrough)-load;
        bladeTip = drawBambooCombatPose(fight.direction,technique.spriteRow,pose,turn,
          .65*load+.35*Math.sin(Math.PI*followThrough));
      } else drawAttackPose(fight.direction,technique.spriteRow,pose,shiftX,shiftY,weapon,auraTime);
      if (axis.y>0) drawDirectionalTrail(technique,axis,look);
      const blade = pose===2 && !reducedEffects.matches &&
        (bladeTip ?? attackBladeTip?.(fight.direction,technique.spriteRow,shiftX,shiftY));
      if (blade) {
        const [x,y] = blade;
        const phase = clamp((fight.age-technique.strike)/(technique.release-technique.strike),0,1);
        const tailX = x-axis.x*(5+phase*7), tailY = y-(technique.spriteRow===2 ? axis.y : technique.spriteRow===0 ? 1 : -1)*(5+phase*7);
        ctx.save();
        ctx.globalAlpha*=1-phase;
        polygon(ctx,look?.color??technique.color,[[tailX,tailY],[x,y-2],[x+axis.x*2,y],[x,y+1]]);
        pixel(ctx,x-1,y,2,1,'#fffcea');
        ctx.restore();
      }
      ctx.save();
      ctx.scale(swordsmanScale,swordsmanScale);
      if (axis.x<0) ctx.scale(-1,1);
      const tip=axis.x && axis.y?diagonalSockets[axis.y<0?'up':'down'][fight.index]:technique.sockets[axis.face];
      drawAnticipation(technique,tip,look?.color);
      ctx.restore();
      ctx.restore();
    } else if (hero.meditating || hero.cultivationRite) {
      ctx.scale(swordsmanScale,swordsmanScale);
      meditation.draw(now,hero.meditationAge ?? 0,costume ? drawHeroineMeditation : undefined);
    } else if (casting?.type==='line') {
      const {direction,frame,lean}=casting;
      const axis=directions[direction];
      if (bambooPvp && casting.articulated) {
        const tip = drawBambooCombatPose(direction,techniques[2].spriteRow,frame,lean,Math.abs(lean)*.62);
        if (frame === 2 && !reducedEffects.matches) pixel(ctx,tip[0]-1,tip[1],2,1,'#d8fff4');
      } else drawAttackPose(direction,techniques[2].spriteRow,frame,Math.abs(axis.x)*lean*2,axis.y*lean*2,weapon,auraTime);
    } else if (hero.jumpLanding>0) {
      drawJumpPose(hero.direction,undefined,hero.jumpLanding,weapon,auraTime);
    } else if (hero.dashRecovery>0 && !casting) {
      if (hero.stride && hero.dashRecovery < .62) drawStep(hero.direction,hero.stride,hero.dashRecovery);
      else {
        ctx.save();
        ctx.scale(1+hero.dashRecovery*.07,1-hero.dashRecovery*.10);
        if (bambooPvp) drawBambooLanding(dash.direction,hero.dashRecovery);
        else drawDashRecovery(dash.direction,weapon,auraTime);
        ctx.restore();
      }
    } else {
      const moonIdle=costume && heroine.hasMoonSkin() && !casting && !hero.stride && !hero.ko;
      if (moonIdle) drawMoonSkinGround(ctx,now,reducedEffects.matches);
      ctx.save();
      ctx.translate(0,-walkLift);
      if (!costume) ctx.scale(swordsmanScale,swordsmanScale);
      if (casting) {
        const axis=directions[casting.direction];
        const amount=casting.type==='cone' ? 1 : .6;
        ctx.transform(1,0,-axis.x*casting.lean*.094*amount,1-.045*Math.abs(casting.lean),0,0);
        drawWalkingHero(casting.direction,0,weapon,auraTime);
      } else drawWalkingHero(hero.direction,hero.stride,weapon,auraTime);
      if (moonIdle && !reducedEffects.matches) heroine.drawIdleBladeGlint(hero.direction,now);
      ctx.restore();
      if (moonIdle) drawMoonSkinPetals(ctx,now,reducedEffects.matches);
    }
  }
  return { drawDashGhosts, drawAfterimages, drawHero };
}
