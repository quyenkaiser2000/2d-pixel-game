import {maleCosmeticSkin} from './appearance.js';
import { clamp, ellipse, pixel, polygon } from '../engine/pixels.js';
import { createEquippedSwordAura } from '../effects/equipped-sword-aura.js';
import { drawSwordQiTrail } from '../effects/sword-qi-fx.js';
import { directions, directionReach } from './directions.js';
import { getEquipmentItem } from './equipment.js';
import { createSwordsmanPoses, swordsmanScale } from './swordsman-poses.js';
import { createMeditationArt } from './swordsman-meditation-art.js';
import { createHeroineArt, drawMoonSkinGround, drawMoonSkinPetals } from './heroine-art.js';
import { techniques } from '../skills/sword-combo.js';
import { phaPhongKiemEffect } from '../skills/pha-phong-kiem.js';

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
  const heroine=atlases.heroine && atlases.heroineMoon ? createHeroineArt(ctx,atlases,hero.player) : undefined;
  const costumeActive=()=>heroine && (hero.player.appearance==='female' ||
    (hero.player.appearance==='male' && hero.player.skin===maleCosmeticSkin && atlases.azureMotion && atlases.azureAttack));
  let swordsman;
  const poses=()=>costumeActive() ? heroine : swordsman ??= createSwordsmanPoses(ctx,atlases,
    (weapon,gx,gy,tx,ty,time)=>swordAura(weapon,gx,gy,tx,ty,time,reducedEffects.matches));
  const meditation=createMeditationArt(ctx,atlases.heroMeditation,reducedEffects);
  function drawHeroineMeditation(frame) {
    ctx.save();
    ctx.scale(1/swordsmanScale,1/swordsmanScale);
    heroine.drawMeditation(hero.direction,frame);
    ctx.restore();
  }
  const shadow=drawShadow ?? drawCourtShadow;

  function equippedSwordVisual() {
    return getEquipmentItem(hero.player.equipment.equipped.weapon)?.visualId;
  }

  function drawCourtShadow() {
    ellipse(ctx,'#6a849d55',4*swordsmanScale,1,13*swordsmanScale,4*swordsmanScale);
    ellipse(ctx,'#45586a55',0,1,8*swordsmanScale,3*swordsmanScale);
  }

  function drawSwordLungeWake(axis,progress) {
    const reduced=reducedEffects.matches;
    const length=22+(reduced ? 18 : 51)*progress;
    const strength=(.42+.58*Math.min(1,progress*6))*(1-progress*.48);
    ctx.save();
    ctx.translate(0,-16);
    ctx.transform(axis.x,axis.y,-axis.y,axis.x,0,0);
    ctx.globalAlpha*=strength;
    polygon(ctx,'#246f66',[[-length,0],[-length*.3,-4],[12,-1],[17,0],[11,2],[-length*.29,5]]);
    polygon(ctx,'#78d7aa',[[-length*.83,0],[-length*.33,-1.6],[13,0],[-length*.29,2.5]]);
    if (!reduced) {
      polygon(ctx,'#a5eacc',[[-length*.71,8],[-length*.2,4],[10,2],[-length*.15,6]]);
      polygon(ctx,'#56b494',[[-length*.91,-8],[-length*.38,-5],[1,-2],[-length*.39,-4]]);
      pixel(ctx,-length*.64,5,5,1,'#b4f6d7');
      pixel(ctx,-length*.92,-5,3,1,'#78d7aa');
    }
    ctx.restore();
  }

  function drawSwordLungeSkid(axis,strength) {
    ctx.save();
    ctx.translate(0,2);
    ctx.transform(axis.x,axis.y,-axis.y,axis.x,0,0);
    ctx.globalAlpha*=strength;
    polygon(ctx,'#8bccb6',[[-26,1],[-14,-.4],[-2,-1.1],[-12,1.4]]);
    polygon(ctx,'#c8ead8',[[-17,0],[-8,-.7],[0,-1],[-9,.6]]);
    if (!reducedEffects.matches) {
      polygon(ctx,'#9ad4ce',[[-21,5],[-14,3.6],[-5,2.6],[-11,4.3]]);
      polygon(ctx,'#6bb3a3',[[-17,-4],[-9,-5],[-3,-4.4],[-10,-3.6]]);
    }
    ctx.restore();
  }

  function drawSwordLungeTip(axis,[x,y],loading,progress) {
    ctx.save();
    ctx.translate(x,y);
    ctx.transform(axis.x,axis.y,-axis.y,axis.x,0,0);
    if (loading) {
      ctx.globalAlpha*=.42+.58*progress;
      polygon(ctx,'#a7e8cd',[[-5,0],[0,-2],[5,0],[0,2]]);
      pixel(ctx,-1,0,3,1,'#f2fff2');
    } else {
      const reduced=reducedEffects.matches;
      const flare=1-progress;
      const tail=reduced ? 20+4*flare : 30+8*flare;
      const spread=reduced ? 6+3*flare : 10+7*flare;
      const point=reduced ? 8+2*flare : 10+4*flare;
      ctx.globalAlpha*=.96-.34*progress;
      polygon(ctx,'#cf8b56',[[-tail,-spread*.88],[-tail*.71,-spread],[-tail*.75,-spread*.75],
        [-tail*.42,-spread*.83],[-tail*.47,-spread*.62],[-tail*.20,-spread*.53],[point,0],
        [-tail*.21,-spread*.24],[-tail*.53,-spread*.40],[-tail*.46,-spread*.51],[-tail*.78,-spread*.58],[-tail*.68,-spread*.73]]);
      polygon(ctx,'#d99660',[[-tail*.97,spread*.93],[-tail*.67,spread],[-tail*.72,spread*.75],
        [-tail*.39,spread*.80],[-tail*.44,spread*.58],[-tail*.17,spread*.48],[point,0],
        [-tail*.19,spread*.22],[-tail*.49,spread*.38],[-tail*.42,spread*.47],[-tail*.74,spread*.60],[-tail*.66,spread*.74]]);
      polygon(ctx,'#ffcb86',[[-tail*.85,-spread*.84],[-tail*.57,-spread*.76],[-tail*.35,-spread*.59],
        [-tail*.17,-spread*.43],[point,0],[-tail*.29,-spread*.30],[-tail*.55,-spread*.49]]);
      polygon(ctx,'#ffd896',[[-tail*.83,spread*.84],[-tail*.53,spread*.72],[-tail*.32,spread*.57],
        [-tail*.15,spread*.39],[point,0],[-tail*.26,spread*.29],[-tail*.52,spread*.48]]);
      if (!reduced) {
        polygon(ctx,'#a3dfca',[[-tail-2,-spread*.83],[-tail*.74,-spread*1.03],[-tail*.53,-spread*.85],[-tail*.74,-spread*.92]]);
        polygon(ctx,'#b2e7dc',[[-tail-1,spread*.96],[-tail*.66,spread*1.06],[-tail*.47,spread*.80],[-tail*.66,spread*.94]]);
      }
      polygon(ctx,'#ffe3a1',[[-tail*.40,-spread*.45],[-tail*.14,-spread*.34],[point,0],[-tail*.12,-spread*.13]]);
      polygon(ctx,'#fff0bc',[[-tail*.37,spread*.44],[-tail*.12,spread*.32],[point,0],[-tail*.10,spread*.12]]);
      polygon(ctx,'#fffbed',[[-6,0],[point-4,-1.9],[point,0],[point-4,1.9]]);
    }
    ctx.restore();
  }

  function drawDashGhosts() {
    if (reducedEffects.matches) return;
    const weapon=equippedSwordVisual();
    for (const ghost of dashGhosts) {
      if (ghost.age>=ghost.life) continue;
      const alpha=1-ghost.age/ghost.life;
      const axis=directions[ghost.direction];
      ctx.save();
      ctx.translate(...project(ghost.x,ghost.y,ghost.z));
      if (ghost.swordLunge) {
        const aim=ghost.swordAim ?? axis;
        drawSwordLungeSkid(aim,alpha*alpha*.30);
        ctx.globalAlpha*=alpha*.16;
        poses().drawSwordLungePose(ghost.direction,false,weapon,aim);
      } else {
        ctx.globalAlpha=alpha*.23;
        poses().drawDashPose(ghost.direction,.53,weapon);
        ctx.transform(axis.x,axis.y,axis.lx,axis.ly,0,0);
        ctx.globalAlpha=alpha*.58;
        polygon(ctx,'#b4e6eb',[[-19,-3],[5,-4],[13,-2],[3,0],[-15,0],[-7,-2]]);
        polygon(ctx,'#eaffef',[[-12,4],[2,3],[7,4],[2,5],[-16,6]]);
      }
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

  function drawAnticipation(technique,socket) {
    if (fight.age<technique.cue || fight.age>=technique.strike) return;
    const t=(fight.age-technique.cue)/(technique.strike-technique.cue);
    const x=socket[0], y=socket[1];
    ctx.save();
    ctx.globalAlpha=.56+t*.39;
    const span=4+5*t;
    polygon(ctx,technique.color,[[x-span,y],[x-1,y-1],[x,y-span*.72],[x+1,y-1],
      [x+span,y],[x+1,y+1],[x,y+span*.72],[x-1,y+1]]);
    pixel(ctx,x-1,y,3,1,'#fffcea');
    if (!reducedEffects.matches) {
      for (let i=0;i<3;i++) {
        const angle=i*2.4;
        const r=(1-t)*(10+i*4)+2;
        pixel(ctx,x+Math.cos(angle)*r,y+Math.sin(angle)*r,1,1,technique.color);
      }
    }
    ctx.restore();
  }

  function drawAfterimages() {
    if (reducedEffects.matches) return;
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

  function drawDirectionalTrail(technique,axis) {
    ctx.save();
    if (axis.y) {
      ctx.translate(0,-29);
      ctx.rotate(Math.atan2(axis.y,axis.x));
      ctx.scale(directionReach(axis)*.925,.91);
      ctx.translate(0,29);
    } else if (axis.x<0) ctx.scale(-1,1);
    drawSwordQiTrail(ctx,technique,fight.age,reducedEffects.matches);
    ctx.restore();
  }

  function drawDomainCaster(drawAttackPose, {direction,height,progress}, weapon, auraTime) {
    const frame=progress<.12 ? 0 : progress<.23 ? 1 : progress<.79 ? 2 : 3;
    const stretch=clamp(height/48,0,1);
    ctx.save();
    ctx.scale(1-.04*stretch,1+.055*stretch);
    // The rising Nghịch Vũ frames raise the physical, equipped sword on every skin.
    drawAttackPose(direction,techniques[1].spriteRow,frame,0,0,weapon,auraTime);
    ctx.restore();
  }

  function drawHero(walkLift=0) {
    const now=performance.now()/1000;
    const costume=costumeActive();
    const {drawWalkingHero,drawDashPose,drawSwordLungePose,drawDashRecovery,drawJumpPose,drawAttackPose}=poses();
    const weapon=equippedSwordVisual();
    const auraTime=weapon?now:undefined;
    const pose=hero.meditating ? undefined : combat.spiritCasterPose?.();
    const domain=pose?.type==='domain' && !hero.ko && hero.hp!==0 && !dash.active &&
      hero.jumpProgress===undefined && fight.index<0 ? pose : undefined;
    const casting=hero.stride===0 && !reducedEffects.matches && pose?.type!=='domain' ? pose : undefined;
    if (!hero.meditating) meditation.reset();
    if (drawSpirit) combat.drawSpiritEffects?.(ctx,project,'back');
    ctx.save();
    const ground=project(hero.x,hero.y);
    const height=domain ? domain.height*(reducedEffects.matches ? .72 : 1) : hero.jumpHeight ?? 0;
    ctx.translate(...ground);
    if (height>0) {
      ctx.save();
      ctx.globalAlpha*=1-Math.min(.45,height/65);
      shadow();
      ctx.restore();
      const elevated=project(hero.x,hero.y,height);
      ctx.translate(elevated[0]-ground[0],elevated[1]-ground[1]);
    } else shadow();
    ctx.globalAlpha*=opacity();
    if (domain) {
      drawDomainCaster(drawAttackPose,domain,weapon,auraTime);
    } else if (dash.active && dash.swordLunge) {
      const axis=dash.swordAim ?? directions[dash.direction];
      const {windup,duration}=phaPhongKiemEffect;
      const loading=dash.age<windup;
      const progress=loading ? clamp(dash.age/windup,0,1) : clamp((dash.age-windup)/(duration-windup),0,1);
      if (!loading) {
        drawSwordLungeSkid(axis,.36+.52*Math.sin(Math.PI*progress));
        drawSwordLungeWake(axis,progress);
      }
      drawSwordLungeTip(axis,drawSwordLungePose(dash.direction,loading,weapon,axis),loading,progress);
    } else if (dash.active) {
      const progress=clamp(dash.age/(dash.duration ?? dashDuration),0,1);
      if (hero.airDashing) drawAirDashWind(dash.direction,progress);
      drawDashPose(dash.direction,progress,weapon,auraTime);
    } else if (hero.jumpProgress!==undefined) {
      if (hero.dashRecovery>.4) drawDashRecovery(dash.direction,weapon,auraTime);
      else drawJumpPose(hero.direction,hero.jumpProgress,0,weapon,auraTime);
    } else if (fight.index>=0) {
      const technique=techniques[fight.index], axis=directions[fight.direction];
      const pose=attackFrame(technique);
      const brace=pose<2 ? Math.round(-3*clamp(fight.age/technique.cue,0,1)) : 0;
      const recovery=pose===3 ? Math.round(2*(1-clamp((fight.age-technique.release)/(technique.end-technique.release),0,1))) : 0;
      if (axis.y<=0) drawDirectionalTrail(technique,axis);
      drawAttackPose(fight.direction,technique.spriteRow,pose,
        Math.abs(axis.x)*(brace+recovery),axis.y*(brace+recovery),weapon,auraTime);
      if (axis.y>0) drawDirectionalTrail(technique,axis);
      ctx.save();
      ctx.scale(swordsmanScale,swordsmanScale);
      if (axis.x<0) ctx.scale(-1,1);
      const tip=axis.x && axis.y?diagonalSockets[axis.y<0?'up':'down'][fight.index]:technique.sockets[axis.face];
      drawAnticipation(technique,tip);
      ctx.restore();
    } else if (hero.meditating) {
      ctx.scale(swordsmanScale,swordsmanScale);
      meditation.draw(now,hero.meditationAge,costume ? drawHeroineMeditation : undefined);
    } else if (casting?.type==='line') {
      const {direction,frame,lean}=casting;
      const axis=directions[direction];
      drawAttackPose(direction,techniques[2].spriteRow,frame,Math.abs(axis.x)*lean*2,axis.y*lean*2,weapon,auraTime);
    } else if (hero.jumpLanding>0) {
      drawJumpPose(hero.direction,undefined,hero.jumpLanding,weapon,auraTime);
    } else if (hero.dashRecovery>0 && !casting) {
      drawDashRecovery(dash.direction,weapon,auraTime);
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
    ctx.restore();
    if (drawSpirit) combat.drawSpiritEffects?.(ctx,project,'front');
  }
  return { drawDashGhosts, drawAfterimages, drawHero };
}
