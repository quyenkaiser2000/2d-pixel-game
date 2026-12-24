import {drawMirror} from '../effects/ancient-mirror.js';
import {drawRobe,robeSheets} from './robe-poses.js';
import {drawLotusFlight,drawLotusFront} from '../effects/lotus-flight.js';
import {flightAppearance,equippedFlightLevel,equippedFlightId,lotusId,mirrorId} from './artifact-catalog.js';
import {drawWindSword} from '../effects/wind-sword.js';
import {drawPetReadout} from '../effects/pet-readout.js';
import {playerScale} from './player-scale.js';
import {createLotusRenderer} from './thanh-lien/renderer.js';
import {prepareRite,riteFrame,drawBreakthrough} from '../effects/breakthrough.js';
import {maxRealmLevel, milestoneLevels, realmLevel} from './realm.js';
import {kunReady} from './kun-art.js';
import {kunMountIds} from './kun.js';
import {createMountFollower} from './mount-follower.js';
import {tigerReady} from './tiger-loader.js';
import {mountArtReady} from './mount-art.js';
import {costumeArtReady,bodyArtReady,talismanArtReady} from './costume-art.js';
import {drawTiger,drawTigerCompanion} from './tiger-art.js';
import {equippedHuntLook} from './hunt-cosmetics.js';
import {drawFrostPrint} from '../effects/hunt-appearance.js';
import {drawArtifactOrbit} from '../effects/artifact-orbit.js';
import {drawBellWard} from '../effects/bell-fx.js';
import {drawFiveElementsAura} from '../effects/five-elements-fx.js';
import {createConRenderer} from './con-swim.js';
import {craneMounts,isCrane,isDeer,isTiger,isMounted} from './mounts.js';
import {deerMountIds} from './deer.js';
import {drawDeer,drawDeerCompanion} from './deer-art.js';
import {drawCrane,drawCraneCompanion,drawCraneEscort} from './crane-flight-art.js';
import {bodyArt,drawBodyFrame} from './body-poses.js';
import {walkCycleFrame} from './swordsman-walk-art.js';
import {maleCosmeticSkin} from './appearance.js';
import { clamp, ellipse, pixel, polygon } from '../engine/pixels.js';
import {graphics} from '../engine/graphics.js';
import { createEquippedSwordAura } from '../effects/equipped-sword-aura.js';
import { drawOrbitingTalismans } from '../effects/talisman-orbit.js';
import { drawTalismanPose, talismanPose, talismanWalkPose } from './talisman-poses.js';
import {drawDashTrail,drawLungeWake} from '../effects/sword-wake.js';
import {swordStrikePose} from '../skills/sword-poses.js';
import {drawSwordFootwork,swordArm} from './sword-footwork.js';
import {createDrapery} from './sword-drapery.js';
import {drawSwordAirPose} from './sword-air-poses.js';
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

import {drawTowerLook,drawTowerEffect} from '../ui/tower-title.js';

const companionScale=.65;

export function createSwordsmanRenderer(ctx, atlases, hero, combat, {reducedEffects}, {
  project=(x,y,z=0)=>[Math.round(x),Math.round(y-z)],
  stepLift,
  drawShadow,
  spriteScale=playerScale,
  drawSpirit=true,
  crowded=()=>false,
  opacity=()=>1
}={}) {
  const {fight,dash,dashDuration,afterimages,dashGhosts}=combat;
  const swordAura=createEquippedSwordAura(ctx);
  const drawDrapery=createDrapery(ctx,atlases.swordSilk,hero);
  const equippedSword=()=>getEquipmentItem(hero.player.equipment.equipped.weapon);
  const drawBlade=createHeldSwordArt(atlases,()=>equippedSword()?.gradeId);
  const drawHitPose=createHitPoseRenderer(ctx,atlases.hitPoses,hero,drawBlade,atlases);
  function drawAura(weapon,gx,gy,tx,ty,time) {
    const item=equippedSword();
    swordAura(weapon,gx,gy,tx,ty,time,reducedEffects.matches,item?.gradeId);
  }
  const heroine=createHeroineArt(ctx,atlases,hero.player,drawAura);
  const lotus=createLotusRenderer(ctx,atlases,hero,combat);
  const lotusReady=()=>hero.player.skin==='thanh-lien'&&costumeArtReady(atlases,hero.player);
  // A costume is drawn once its sheets have loaded; until then the plain look.
  const costumeActive=()=>(hero.player.appearance==='female' ||
    hero.player.appearance==='male') && costumeArtReady(atlases,hero.player);
  let swordsman;
  const poses=()=>costumeActive() ? heroine : swordsman ??= createSwordsmanPoses(ctx,atlases,
    drawAura,drawBlade);
  const meditation=createMeditationArt(ctx,atlases.heroMeditation,reducedEffects);
  function drawHeroineMeditation(frame) {
    ctx.save();
    ctx.scale(1/swordsmanScale,1/swordsmanScale);
    heroine.drawMeditation(hero.direction,frame);
    ctx.restore();
  }
  const shadow=drawShadow ?? drawCourtShadow;
  const drawMount = atlases.deerIdleRiders && atlases.craneRiders && atlases.conCrest
    ? createConRenderer(ctx, atlases) : null;

  let drawKunCompanion;
  function equippedSwordVisual() {
    return equippedSword()?.visualId;
  }

  function visibleSwordVisual() {
    if (!costumeActive() || (hero.player.appearance==='male' && hero.player.skin!==maleCosmeticSkin)) return equippedSwordVisual();
    const skinSword=`skin-${hero.player.skin}`;
    return Object.hasOwn(costumeSwordVisuals,skinSword) ? skinSword : 'skin-female';
  }

  function drawCourtShadow() {
    ellipse(ctx,'#6a849d55',4*swordsmanScale,1,13*swordsmanScale,4*swordsmanScale);
    ellipse(ctx,'#45586a55',0,1,8*swordsmanScale,3*swordsmanScale);
  }

  function drawLunge(direction,loading,weapon,aim,progress=.5) {
    const {drawAttackPose,attackBladeTip}=poses();
    const axis=aim ?? directions[direction];
    const row=2;
    return drawSwordAirPose(ctx,loading?'load':'lunge',progress,axis,
      ()=>drawAttackPose(direction,row,loading ? 1 : 2,0,0,weapon),attackBladeTip(direction,row,loading));
  }

  function drawDashGhosts() {
    if (!graphics.trails || reducedEffects.matches) return;
    const weapon=hero.talismanStance || hero.bodyStance ? undefined : equippedSwordVisual();
    for (const ghost of dashGhosts) {
      if (ghost.age>=ghost.life) continue;
      const alpha=1-ghost.age/ghost.life;
      const axis=directions[ghost.direction];
      ctx.save();
      ctx.translate(...project(ghost.x,ghost.y,ghost.z));
      ctx.scale(spriteScale,spriteScale);
      if (!hero.bodyStance && !hero.talismanStance) {
        drawDashTrail(ctx,ghost,atlases.khiPixel);
        ctx.globalAlpha*=alpha*alpha*.21;
        const t=ghost.poseTime ?? ghost.progress ?? .53;
          if (lotusReady()) lotus.ghost(ghost.direction,t,ghost.swordLunge);
          else if (ghost.swordLunge) drawLunge(ghost.direction,false,weapon,ghost.swordAim,t);
        else drawSwordAirPose(ctx,'dash',t,axis,()=>poses().drawDashPose(ghost.direction,t,weapon));
        ctx.restore();
        continue;
      }
      ctx.globalAlpha=alpha*.23;
      if (hero.bodyStance && bodyArtReady(atlases)) drawBodyFrame(ctx,atlases.body,ghost.direction,bodyArt.dash);
      else if (hero.talismanStance && talismanArtReady(atlases)) drawTalismanPose(ctx,atlases.talisman,hero.player,ghost.direction,talismanPose.dash,atlases);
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
    if (!graphics.trails || hero.bodyStance || hero.talismanStance || reducedEffects.matches) return;
    const weapon=equippedSwordVisual();
    for (const image of afterimages) {
      if (image.age>=image.life) continue;
      const fade=(1-image.age/image.life)**1.3;
      const axis=directions[image.direction];
      ctx.save();
      ctx.translate(...project(image.x,image.y));
      ctx.scale(spriteScale,spriteScale);
      ctx.globalAlpha=fade*.21;
      if(lotusReady()){lotus.ghost(image.direction,.55,true);ctx.restore();continue}
      poses().drawAttackPose(image.direction,image.spriteRow,1,axis.x?-8:0,-axis.y*8,weapon);
      ctx.globalAlpha=fade*.12;
      poses().drawAttackPose(image.direction,image.spriteRow,1,axis.x?-14:0,-axis.y*12+3,weapon);
      ctx.restore();
    }
  }

  function drawDirectionalTrail(technique,axis,look,tip) {
    if (fight.age<technique.strike) return;
    ctx.save();
    if (technique.spriteRow===2) {
      // Start the thrust at the actual blade tip, including mirrored costumes.
      ctx.translate(...tip);
      ctx.rotate(Math.atan2(axis.y,axis.x));
      ctx.scale(directionReach(axis),1);
      ctx.translate(-20,31);
    }
    drawSwordQiTrail(ctx,technique,fight.age,reducedEffects.matches,look,axis,tip);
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
    const drawPose = () => drawTalismanPose(ctx,atlases.talisman,hero.player,direction,pose,atlases);
    if (hero.airDashing && dash.active) drawAirDashWind(direction,dash.age/dashDuration);
    if (hero.meditating || hero.cultivationRite) meditation.draw(now,hero.cultivationRite ? .4 : hero.meditationAge ?? 0,drawPose);
    else {
      ctx.save();
      ctx.translate(0, -walkLift);
      drawPose();
      ctx.restore();
    }
    if (orbit) drawOrbitingTalismans(ctx, now, 'front', hero, reduced);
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

  let lastStage, ascension;
  const follow=createMountFollower();
  function drawHero(walkLift=0) {
    hero.flightLift=0;
    if (hero.mounted || hero.talismanStance || hero.pvpReaction) costumeActive();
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
    const adornment=hero.player?.tower?.equipped;
    if(adornment?.look==='truc-diep') drawTowerLook(ctx,...ground,reducedEffects.matches?0:now);
    ctx.translate(...ground);
    const pet=follow(hero,now);
    if (pet) {
      const [px,py]=project(pet.x,pet.y);
      ctx.save();
      const info=hero.spiritPet;
      const age=now-pet.cast;
      const phase=age<.48&&!reducedEffects.matches?Math.sin(age*Math.PI/.48):0;
      ctx.translate(px-ground[0],py-ground[1]);
      if(!reducedEffects.matches&&(phase||now-pet.arrived<.45)){
        ctx.save();
        ctx.scale(companionScale,companionScale);
        ctx.shadowBlur=8;
        ctx.shadowColor=ctx.fillStyle=({crane:'#fff5af',deer:'#84ffbb',tiger:'#ff9853',kun:'#68dbff'})[pet.kind];
        for(let i=0;i<10;i++){
          const k=(now*2+i*.133)%1;
          ctx.globalAlpha=1-k;
          ctx.fillRect(Math.round(Math.cos(i*7)*38),Math.round(-k*63),3,5);
        }
        ctx.restore();
      }
      if(info&&phase){
        ctx.save();
        ctx.translate(ground[0]-px,ground[1]-py-20);
        ctx.globalAlpha=phase;
        ctx.fillStyle=({crane:'#fff4ad',deer:'#9affac',tiger:'#ffa976',kun:'#87eaff'})[pet.kind];
        ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=6;
        for(let j=-2;j<=2;j++){
          const x=Math.round(16*j*phase),y=Math.round(-age*75+(j*j)*5);
          if(pet.kind==='deer'){
            ctx.fillRect(x-1,y-4,3,9);ctx.fillRect(x-4,y-1,9,3);
          }else if(pet.kind==='tiger'){
            ctx.fillRect(x-1,y-4,3,8);
            ctx.fillRect(x-3,y-2,7,3);
          }else if(pet.kind==='kun'){
            ctx.fillRect(x,y,5,5);ctx.fillRect(x+4,y-3,2,3);
          }else ctx.fillRect(x,y,20,2);
        }
        ctx.restore();
      }
      if(info){
        ctx.save();
        ctx.textAlign='center';ctx.font='bold 11px serif';
        ctx.lineWidth=3;ctx.strokeStyle='#0c232b';ctx.fillStyle='#bff5da';
        const label=info.name+' · '+info.level;
        ctx.strokeText(label,0,17,114);ctx.fillText(label,0,17,114);
        ctx.restore();
      }
      // Scale around the feet without shrinking the nameplate.
      ctx.scale(companionScale,companionScale);
      if (pet.kind==='kun' && drawMount && kunReady(atlases,kunMountIds[pet.kunCompanion-1]) &&
          mountArtReady(atlases,kunMountIds[pet.kunCompanion-1])) {
        ctx.scale(.55,.55);
        drawKunCompanion??=createConRenderer(ctx,atlases);
        drawKunCompanion({...pet,motionKey:pet,mounted:kunMountIds[pet.kunCompanion-1],player:hero.player??{}},now,reducedEffects.matches,false);
      }
      else if (pet.kind==='crane') mountArtReady(atlases,craneMounts[hero.craneCompanion-1]?.id) && drawCraneCompanion(ctx,atlases,hero.craneCompanion,pet.direction,pet.stride>0,now,reducedEffects.matches);
      else if (pet.kind==='tiger' && tigerReady(atlases,pet.tigerCompanion,false)) drawTigerCompanion(ctx,atlases,pet,now,reducedEffects.matches);
      else if (pet.kind==='deer') mountArtReady(atlases,deerMountIds[pet.deerCompanion-1]) && drawDeerCompanion(ctx,atlases,pet,now,reducedEffects.matches);
      ctx.restore();
    }
    if (hero.craneEscort && mountArtReady(atlases,craneMounts[0].id)) drawCraneEscort(ctx,atlases,hero,now,reducedEffects.matches);
    if (!hit && drawMount && isMounted(hero.mounted) && kunReady(atlases,hero.mounted) && !hero.ko && hero.hp > 0 &&
        mountArtReady(atlases,hero.mounted) &&
        (!isTiger(hero.mounted) || tigerReady(atlases,hero.mounted,true))) {
      ctx.globalAlpha *= opacity();
      if (isCrane(hero.mounted)) drawCrane(ctx,atlases,hero,now,reducedEffects.matches);
      else if (isTiger(hero.mounted)) drawTiger(ctx,atlases,hero,now,reducedEffects.matches);
      else if (isDeer(hero.mounted)) drawDeer(ctx,atlases,hero,now,reducedEffects.matches);
      else drawMount(hero, now, reducedEffects.matches);
      ctx.restore();
      if (drawSpirit) combat.drawSpiritEffects?.(ctx,project,'front');
    drawPetReadout(ctx,pet,project,now,reducedEffects.matches);
      return;
    }
    const stage=hero.realmLevel??realmLevel(hero.player?.tier);
    if (lastStage!==undefined && stage>lastStage && milestoneLevels.includes(stage) &&
        !hero.realmLevel && !hero.cultivationRite && !reducedEffects.matches) {
      prepareRite(stage);
      ascension={stage,start:now*1000,phase:'release'};
    }
    lastStage=stage;
    if (hero.cultivationRite || hero.ko) ascension=undefined;
    const rite=riteFrame(hero.cultivationRite ?? ascension,now,reducedEffects.matches);
    if (!rite) ascension=undefined;
    const flightLevel=equippedFlightLevel(hero.player);
    const flightId=flightLevel && equippedFlightId(hero.player);
    const look=flightAppearance(hero.player,flightId,flightLevel);
    const onLotus=flightId===lotusId;
    const onMirror=flightId===mirrorId;
    const flying=flightLevel>0 && !rite && !hero.ko && !hero.meditating && !hero.stunned &&
      !dash.active && fight.index<0 && hero.jumpProgress===undefined;
    const t=reducedEffects.matches ? 0 : now;
    if (!rite && stage>=4 && !hero.ko && hero.hp>0) drawRealmAura(ctx,stage,t);
    const bodyPose=hero.bodyStance ? combat.bodyPose?.() : undefined;
    const sword=!hero.bodyStance && !hero.talismanStance;
    const casting=sword && !hero.meditating && !hero.ko && !hero.stunned && !dash.active &&
      hero.jumpProgress===undefined && fight.index<0 ? combat.spiritCasterPose?.() : undefined;
    const hover=onLotus || onMirror ? 23+Math.sin(t*2)*1.25 : 10+Math.sin(t*4);
    const height=flying ? hover : bodyPose?.lift ?? casting?.height ?? hero.jumpHeight ?? 0;
    if(stepLift && !height && !dash.active && fight.index<0 && !reducedEffects.matches)
      walkLift=stepLift(hero);
    if (flying) hero.flightLift=height;
    // Chuông úp trên mặt đất, không bay theo người.
    let floor=0;
    if (height>0) {
      ctx.save();
      ctx.globalAlpha*=1-Math.min(.45,height/65);
      shadow();
      ctx.restore();
      const elevated=project(hero.x,hero.y,height);
      ctx.translate(elevated[0]-ground[0],elevated[1]-ground[1]);
      floor=ground[1]-elevated[1];
    } else shadow();
    const flightDirection=hero.stride ? hero.moveDirection??hero.direction : hero.direction;
    if (flying && onMirror) drawMirror(ctx,flightDirection,t,look,hero.stride);
    else if (flying && onLotus) drawLotusFlight(ctx,flightDirection,t,look,hero.stride);
    else if (flying) drawWindSword(ctx,flightDirection,t,look,hero.stride);
    if (!rite && stage>=11 && !hero.ko && hero.hp>0) {
      ctx.save();
      ctx.globalAlpha*=.45;
      ctx.strokeStyle='#ffcc78';
      const pulse=reducedEffects.matches ? .4 : (t*.6)%1;
      ctx.globalAlpha*=1-pulse;
      ctx.beginPath();
      ctx.ellipse(0,0,16+pulse*42,6+pulse*18,0,0,Math.PI*2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.globalAlpha*=opacity();
    const age = hit ? now * 1000 - hit.at : 0;
    const activeMove = dash.active || hero.jumpProgress !== undefined || fight.index >= 0 || hero.stride;
    const acting = activeMove || casting;
    const showHitPose = hit && (hit.down ? age < hit.down || !acting :
      !acting || age < (hit.heavy || !sword ? 125 : hit.pulse ? 0 : 58));
    drawBreakthrough(ctx,rite,atlases.swordArtAtlas,false);
    drawArtifactOrbit(ctx,hero,now,reducedEffects.matches,crowded());
    drawBellWard(ctx,hero,0,floor,now,reducedEffects.matches,false);
    ctx.save();
    if (rite?.lift) ctx.translate(0,-rite.lift);
    // Keep input and ground position live while the posed sprite reacts to contact.
    if (sword && hit && !showHitPose && !hit.down && !reducedEffects.matches && age<90) {
      const push=(hit.pulse?1.5:4.5)*Math.sin(Math.PI*age/90);
      ctx.translate(Math.round(hit.axis.x*push),Math.round(hit.axis.y*push));
    }
    ctx.scale(spriteScale,spriteScale);
    const flightArt=flying && (sword || onLotus || onMirror) && !casting && !bodyPose && !(hero.talismanStance && combat.talismanCastingDirection?.()) &&
      costumeActive() && robeSheets(atlases,hero.player);
    if(sword&&lotusReady()) lotus.draw(now,walkLift,casting,hit);
    else if (showHitPose) drawHitPose(hit,age,remaining,now*1000-hit.flashAt,reducedEffects.matches,visibleSwordVisual());
    else if (onMirror && flightArt?.flight) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(0,-1,26/spriteScale,11/spriteScale,0,0,Math.PI*2);
      ctx.clip();
      ctx.globalAlpha*=.32;
      ctx.translate(0,-.65);
      ctx.scale(1,-.58);
      drawRobe(ctx,flightArt,flightDirection,'flight',0);
      ctx.restore();
      drawRobe(ctx,flightArt,flightDirection,'flight',0,0,-.65);
    } else if (onLotus && flightArt?.seat) {
      ctx.scale(1/spriteScale,1/spriteScale);
      ellipse(ctx,'#07252f50',0,-4,18,2.5);
      ellipse(ctx,'#03192c80',0,-4,13,1.5);
      ctx.save();
      ctx.scale(spriteScale,spriteScale);
      drawRobe(ctx,flightArt,flightDirection,'seat',0,0,-3.7/spriteScale);
      ctx.restore();
      drawLotusFront(ctx,look);
    } else if (flightArt?.flight) {
      drawRobe(ctx,flightArt,flightDirection,'flight',0,0,-.65);
    } else if (dash.active && dash.swordLunge) {
      drawSwordsman(now,walkLift);
    } else if (hero.bodyStance && bodyArtReady(atlases)) {
      const direction=bodyPose?.direction ?? (dash.active ? dash.direction : hero.direction);
      const pose=bodyPose?.column ?? (hero.meditating || hero.cultivationRite ? bodyArt.meditate : dash.active ? bodyArt.dash :
        hero.jumpProgress!==undefined ? bodyArt.jump : walkCycleFrame(hero.stride));
      const drawPose=()=>drawBodyFrame(ctx,atlases.body,direction,pose,1/3,combat.bodyForm?.());
      if (hero.meditating || hero.cultivationRite) meditation.draw(now,hero.cultivationRite ? .4 : hero.meditationAge ?? 0,drawPose);
      else {
        ctx.translate(0,-walkLift);
        drawPose();
      }
    } else if (hero.talismanStance && talismanArtReady(atlases)) drawTalismanHero(now,walkLift);
    // Talisman and body fighters are drawn in the sword look until their sheet loads.
    else drawSwordsman(now,walkLift,casting);
    ctx.restore();
    if (hit && !showHitPose && !hit.down && age<75 && !reducedEffects.matches) {
      // A glancing hit marks contact without hiding a cast or restarting a slash.
      const x=-hit.axis.x*7, y=-20-hit.axis.y*5;
      ctx.save();
      ctx.globalAlpha*=1-age/75;
      pixel(ctx,x-3,y,7,1,'#ffc678');
      pixel(ctx,x,y-3,1,7,'#fff2cd');
      ctx.restore();
    }
    if (remaining > 0 && reaction.type === 'dodge') drawPvpDodge(remaining);
    drawBreakthrough(ctx,rite,atlases.swordArtAtlas,true);
    if(adornment?.effect==='moc-anh' && (fight.index>=0 || casting || dash.swordLunge && dash.active)) {
      drawTowerEffect(ctx,0,0,reducedEffects.matches?0:now,fight.index>=0?fight.direction:hero.direction);
    }
    ctx.restore();
    if (hero.meditating) drawFiveElementsAura(ctx,hero,project,now,reducedEffects.matches,true);
    drawBellWard(ctx,hero,...project(hero.x,hero.y),now,reducedEffects.matches,true);
    if (drawSpirit) combat.drawSpiritEffects?.(ctx,project,'front');
    drawPetReadout(ctx,pet,project,now,reducedEffects.matches);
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
    const length=(reduced ? 6 : 10)+flare*4;
    const spread=(reduced ? 2 : 3)+flare*2;
    ctx.save();
    ctx.translate(tip[0]+axis.x*4,tip[1]+axis.y*4);
    ctx.transform(axis.x,axis.y,-axis.y,axis.x,0,0);
    ctx.globalAlpha*=.85-.5*progress;
    polygon(ctx,'#5ccfcf',[[-length,-spread],[0,0],[-length,spread],[-length*.55,spread*.28],[-length*.18,0],[-length*.55,-spread*.28]]);
    polygon(ctx,'#b8fff3',[[-length*.72,-spread*.48],[3,0],[-length*.72,spread*.48],[-length*.3,0]]);
    polygon(ctx,'#eafff5',[[-length*.5,-spread*.25],[1,0],[-length*.5,spread*.25],[-length*.2,0]]);
    pixel(ctx,0,0,4,2,'#ffffff');
    ctx.restore();
  }

  function drawSwordsman(now, walkLift, casting) {
    const costume=costumeActive();
    const {drawWalkingHero,drawDashPose,drawDashRecovery,drawJumpPose,drawAttackPose,attackBladeTip,
      hasBambooPose,drawBambooLanding}=poses();
    const weapon=equippedSwordVisual();
    // The local fighter always gets full articulation. At a distance the
    // same shoulder and knee timing survives in one draw per remote fighter.
    const compact=crowded();
    const auraTime=weapon && !compact ? now : undefined;
    const hatted=costume && (hero.player.skin===maleCosmeticSkin || hasBambooPose());
    function silk(direction,drive,neck=-27,waist=-15,root=0) {
      if (!hatted && !compact && !reducedEffects.matches) drawDrapery(now,direction,drive,neck,waist,root);
    }
    function drawStep(direction, stride, plant = 0) {
      ctx.save();
      ctx.transform(1+plant*.03,0,-directions[direction].x*plant*.09,1-plant*.07,0,-walkLift*(1-plant));
      silk(direction,4+plant*3);
      if (!costume) ctx.scale(swordsmanScale,swordsmanScale);
      drawWalkingHero(direction,stride,weapon,auraTime);
      ctx.restore();
    }
    function drawGesture(pose,technique,look) {
      const {direction,frame,lean,bend}=pose;
      const row=pose.row;
      const motion=hero.moveDirection || fight.stepOut || direction;
      const axis=directions[direction];
      const stride=pose.height>0 ? 0 : hero.stride;
      const weight=stride ? Math.sin(Math.PI*stride/7) : 0;
      const shear=-axis.x*lean*.085, height=1-bend*.085+.018*weight;
      const baseTip=attackBladeTip(direction,row);
      const arm=compact ? undefined : swordArm(pose,baseTip,hatted);
      const [x,y]=arm?.tip ?? baseTip;
      const tip=[x+shear*y,y*height];
      if (technique && axis.y<=0) drawDirectionalTrail(technique,axis,look,tip);
      ctx.save();
      ctx.transform(1,0,shear,height,0,0);
      const lowStance=frame<2 && row!==2;
      silk(direction,pose.silk,lowStance?-23:-27,lowStance?-13:-15,axis.x && frame===2?3:0);
      drawSwordFootwork(ctx,compact?0:stride,motion,pose,()=>drawAttackPose(direction,row,frame,0,0,weapon,auraTime),arm);
      if (frame===1 && technique) {
        drawAnticipation(technique,attackBladeTip(direction,row,true),look?.color ?? technique.color);
      } else if (frame===2 && (!technique || pose.impact) && !reducedEffects.matches) {
        ctx.globalAlpha*=pose.impact ?? .84;
        pixel(ctx,x-1,y,3,1,'#fffcea');
        pixel(ctx,x,y-1,1,3,'#fffcea');
      }
      ctx.restore();
      if (technique && axis.y>0) drawDirectionalTrail(technique,axis,look,tip);
    }
    if (dash.active && dash.swordLunge) {
      const axis=dash.swordAim ?? directions[dash.direction];
      const loading=dash.age<phaPhongKiemEffect.windup;
      const progress=loading ? dash.age/phaPhongKiemEffect.windup :
        (dash.age-phaPhongKiemEffect.windup)/(phaPhongKiemEffect.duration-phaPhongKiemEffect.windup);
      const t=clamp(progress,0,1);
      silk(dash.direction,loading?3+3*t:11-2*t,-24,-14,axis.x && !loading?5:0);
      if (!loading && atlases.khiPixel) drawLungeWake(ctx,atlases.khiPixel,axis,t,dash.age-phaPhongKiemEffect.windup);
      const tip=drawLunge(dash.direction,loading,weapon,axis,t);
      if (!loading) drawSwordLungeArrow(axis,t,tip);
    } else if (dash.active) {
      const progress=dash.age/dashDuration;
      if (hero.airDashing) drawAirDashWind(dash.direction,progress);
      const glide=progress>=.26 && progress<.78;
      silk(dash.direction,5+6*Math.sin(Math.PI*progress),glide?-18:-22,glide?-11:-13,glide?4:0);
      drawSwordAirPose(ctx,'dash',progress,directions[dash.direction],
        ()=>drawDashPose(dash.direction,progress,weapon,auraTime));
    } else if (hero.jumpProgress!==undefined) {
      const t=hero.jumpProgress;
      silk(hero.direction,3+7*Math.sin(Math.PI*t),-24,-13);
      if (hero.dashRecovery>.4) drawDashRecovery(dash.direction,weapon,auraTime);
      else drawSwordAirPose(ctx,'jump',t,directions[hero.direction],()=>drawJumpPose(hero.direction,t,0,weapon,auraTime));
    } else if (fight.index>=0) {
      const technique=techniques[fight.index];
      const pose=swordStrikePose(technique,fight.age,fight.freeze || (hero.strikeHold>now*1000 ? .01 : 0));
      if (hero.stride && pose.recovery>.72) {
        drawStep(hero.moveDirection || fight.stepOut || fight.direction,hero.stride,1-pose.recovery);
        return;
      }
      pose.direction=fight.direction;
      drawGesture(pose,technique,equippedHuntLook(hero.player,'sword'));
    } else if (hero.meditating || hero.cultivationRite) {
      ctx.scale(swordsmanScale,swordsmanScale);
      meditation.draw(now,hero.cultivationRite ? .4 : hero.meditationAge ?? 0,costume ? drawHeroineMeditation : undefined);
    } else if (casting) {
      drawGesture(casting);
    } else if (hero.jumpLanding>0) {
      const land=hero.jumpLanding/.12;
      if (hero.stride && land<.52) drawStep(hero.moveDirection || hero.direction,hero.stride,land);
      else {
        silk(hero.direction,2+land*4,-23,-13);
        drawSwordAirPose(ctx,'land',1-land,directions[hero.direction],
          ()=>drawJumpPose(hero.direction,undefined,hero.jumpLanding,weapon,auraTime));
      }
    } else if (hero.dashRecovery>0) {
      if (hero.stride && hero.dashRecovery < .62) drawStep(hero.direction,hero.stride,hero.dashRecovery);
      else {
        silk(dash.direction,2+hero.dashRecovery*5,-22,-13);
        drawSwordAirPose(ctx,'recover',1-hero.dashRecovery,directions[dash.direction],()=>{
          if (hasBambooPose?.()) drawBambooLanding(dash.direction,hero.dashRecovery);
          else drawDashRecovery(dash.direction,weapon,auraTime);
        });
      }
    } else {
      const moonIdle=costume && heroine.hasMoonSkin() && !hero.stride && !hero.ko;
      if (moonIdle) drawMoonSkinGround(ctx,now,reducedEffects.matches);
      ctx.save();
      ctx.translate(0,-walkLift);
      if (!hero.ko) silk(hero.direction,hero.stride ? 4+Math.sin(hero.stride*Math.PI/14) : undefined);
      if (!costume) ctx.scale(swordsmanScale,swordsmanScale);
      drawWalkingHero(hero.direction,hero.stride,weapon,auraTime);
      if (moonIdle && !reducedEffects.matches) heroine.drawIdleBladeGlint(hero.direction,now);
      ctx.restore();
      if (moonIdle) drawMoonSkinPetals(ctx,now,reducedEffects.matches);
    }
  }
  return { drawDashGhosts, drawAfterimages, drawHero };
}

function drawRealmAura(ctx,stage,t) {
  ctx.save();
  const color=stage>=17?'#ffd45e':stage>=11?'#ffe592':stage===10?'#efb8ff':stage>=7?'#82ceff':'#63efd6';
  ctx.fillStyle=ctx.strokeStyle=color;
  ctx.lineWidth=1;
  if (stage>=7) {
    ctx.globalAlpha=.56;
    ctx.beginPath();
    ctx.ellipse(0,0,14,5,0,0,Math.PI*2);
    // Trúc Cơ Trung kỳ và Hậu kỳ thêm một vòng Đạo Cơ mỗi kỳ.
    for (let ring=14;ring<=Math.min(17,stage);ring+=3) {
      ctx.moveTo(ring+3,0);
      ctx.ellipse(0,0,ring+3,5+(ring-11)*.4,0,0,Math.PI*2);
    }
    ctx.stroke();
  }
  const n=stage>=10?9:stage>=7?5:3;
  for(let i=0;i<n;i++) {
    const a=t*1.5+i*2*Math.PI/n;
    const phase=(i/n+t*.42)%1;
    const radius=stage>=10?20-14*phase:12;
    ctx.globalAlpha=.75*Math.sin(Math.PI*phase);
    ctx.fillRect(Math.round(Math.cos(a)*radius),Math.round(Math.sin(a)*5-phase*25),2,2);
  }
  if (stage===maxRealmLevel) {
    // Giả Đan: một viên đan ảnh chưa thành hình xoay quanh đan điền.
    const x=Math.round(Math.cos(t*1.1)*15), y=Math.round(-20+Math.sin(t*1.1)*5);
    ctx.globalAlpha=.3;
    ctx.fillRect(x-3,y-3,7,7);
    ctx.globalAlpha=.85;
    ctx.fillRect(x-1,y-2,3,5);
    ctx.fillRect(x-2,y-1,5,3);
  }
  ctx.restore();
}
