import {maleCosmeticSkin} from './appearance.js';
import { clamp, ellipse, pixel, polygon } from '../engine/pixels.js';
import { createEquippedSwordAura } from '../effects/equipped-sword-aura.js';
import { directions, directionReach } from './directions.js';
import { getEquipmentItem } from './equipment.js';
import { createSwordsmanPoses, swordsmanScale } from './swordsman-poses.js';
import { createMeditationArt } from './swordsman-meditation-art.js';
import { createHeroineArt, drawMoonSkinGround, drawMoonSkinPetals } from './heroine-art.js';
import { techniques } from '../skills/sword-combo.js';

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
    (hero.player.skin===maleCosmeticSkin && atlases.azureMotion && atlases.azureAttack));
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

  function drawDashGhosts() {
    if (reducedEffects.matches) return;
    const weapon=equippedSwordVisual();
    for (const ghost of dashGhosts) {
      if (ghost.age>=ghost.life) continue;
      const alpha=1-ghost.age/ghost.life;
      const axis=directions[ghost.direction];
      ctx.save();
      ctx.translate(...project(ghost.x,ghost.y,ghost.z));
      ctx.globalAlpha=alpha*.23;
      poses().drawDashPose(ghost.direction,.53,weapon);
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
    const [gx, gy, radius] = technique.glow;
    if (!reducedEffects.matches) {
      const glow=ctx.createRadialGradient(gx,gy,1,gx,gy,radius);
      glow.addColorStop(0,technique.color+'a0');
      glow.addColorStop(.47,technique.color+'44');
      glow.addColorStop(1,technique.color+'00');
      ctx.globalAlpha=fade*.84;
      ctx.fillStyle=glow;
      ctx.fillRect(gx-radius,gy-radius,radius*2,radius*2);
    }
    if (technique.arc) {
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
    drawBladeTrail(technique);
    ctx.restore();
  }

  function drawHero(walkLift=0) {
    const now=performance.now()/1000;
    const costume=costumeActive();
    const {drawWalkingHero,drawDashPose,drawDashRecovery,drawJumpPose,drawAttackPose}=poses();
    const weapon=equippedSwordVisual();
    const auraTime=weapon?now:undefined;
    const casting=hero.stride===0 && !hero.meditating && !reducedEffects.matches ? combat.spiritCasterPose?.() : undefined;
    if (!hero.meditating) meditation.reset();
    if (drawSpirit) combat.drawSpiritEffects?.(ctx,project,'back');
    ctx.save();
    const ground=project(hero.x,hero.y);
    const height=hero.jumpHeight ?? 0;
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
    if (dash.active) {
      const progress=dash.age/dashDuration;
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
