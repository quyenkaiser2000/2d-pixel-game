import {drawWildDetails} from './snow-wild-art.js';
import {drawHuntMark} from './hunt-balance.js';
import {clamp, ellipse, pixel} from '../engine/pixels.js';
import {loadAtlases} from '../engine/assets.js';
import {gameFont} from '../engine/game-font.js';

const cellWidth=64, cellHeight=48;
const footX=32, footY=38;
const frameCount=6;
const rows={idle:0, walk:1, attack:2, down:3};
const lateAtlases=new Map();

const art={
  'han-nha-thu': {image:'campRat',stride:29,breath:7,height:21,shadow:[12,3],tell:'#bf805b',thrust:2},
  'tuyet-dinh-trung': {image:'campBeetle',stride:32,breath:5,height:23,shadow:[13,4],tell:'#579eae',thrust:1},
  'suong-bi-tru': {image:'campBoar',stride:40,breath:4,height:29,shadow:[17,5],tell:'#af7650',thrust:4},
  // Các bầy ở rừng sâu dùng chung nhịp chuyển động và có lớp chi tiết theo từng khung hình.
  'bach-vi-thu': {image:'campRat',sheet:'han-nha-thu',stride:29,breath:7,height:29,shadow:[13,3],tell:'#9fc6dd',thrust:2,
    filter:'grayscale(.75) brightness(1.35)',scale:1.1},
  'bang-tam': {image:'campBeetle',sheet:'tuyet-dinh-trung',stride:32,breath:5,height:24,shadow:[14,4],tell:'#9d8fe0',thrust:1,
    filter:'hue-rotate(95deg) saturate(1.3) brightness(1.15)',scale:1.05},
  'han-son-tru': {image:'campBoar',sheet:'suong-bi-tru',stride:40,breath:4,height:54,shadow:[26,7],tell:'#d9a0a0',thrust:5,
    filter:'grayscale(.55) brightness(.78) contrast(1.2)',scale:1.55}
};

function lateAtlas(campId) {
  campId=art[campId]?.sheet ?? campId;
  // A scene opened before the atlas was added can fetch it on its first visible frame.
  if (!lateAtlases.has(campId)) {
    lateAtlases.set(campId,undefined);
    const sprite=new URL(`../../assets/npcs/snow-camps/${campId}.png`,import.meta.url).href;
    loadAtlases({sprite}).then(({sprite:image})=>lateAtlases.set(campId,image),error=>console.warn(error));
  }
  return lateAtlases.get(campId);
}

function frameFor(mob, profile, time, reduced) {
  switch (mob.state) {
    case 'down':
      return [rows.down,Math.min(5,Math.floor(frameCount*mob.age/(mob.defeatDuration ?? .36)))];
    case 'windup':
      return [rows.attack,Math.min(2,Math.floor(3*mob.age/mob.windup))];
    case 'strike':
      return [rows.attack,mob.age<(mob.strikeDuration ?? .16)*.55 ? 3 : 4];
    case 'recover':
      if (mob.age<.17) return [rows.attack,5];
      break;
  }
  if (mob.moving) return [rows.walk,Math.floor(frameCount*mob.gait/profile.stride)%frameCount];
  return [rows.idle,reduced || mob.hurt>0 ? 0 : Math.floor(time*profile.breath+Number(mob.spawnId)*2)%frameCount];
}

function drawNameplate(ctx, mob, x, y, height, targeted, hero) {
  let baseline=y-height-8;
  ctx.font=gameFont(8);
  ctx.textAlign='center';
  const width=Math.max(35,Math.ceil(ctx.measureText(mob.name).width)+10);
  // At melee range keep the creature's bar above the player's name and rank.
  if(hero && Math.abs(x-hero.x)<width/2+41 && baseline>hero.y-74 && baseline<hero.y+6) {
    baseline=hero.y-74;
  }
  const hp=clamp(mob.hp/mob.maxHp,0,1);
  pixel(ctx,x-width/2,baseline-8,width,14,'#152938ed');
  pixel(ctx,x-width/2,baseline-8,width,1,targeted?'#c6a473':'#587683');
  ctx.fillStyle=targeted?'#ffe4ad':'#e3ebe2';
  ctx.fillText(mob.name,x,baseline);
  pixel(ctx,x-width/2+3,baseline+2,width-6,2,'#3a4a53');
  if (hp>0) pixel(ctx,x-width/2+3,baseline+2,Math.max(1,(width-6)*hp),2,targeted?'#ec9d7d':'#cb7f73');
}

function drawGroundCue(ctx,mob,x,y,profile,targeted) {
  const windingUp=mob.state==='windup';
  if (!targeted && !windingUp) return;
  const [width,height]=profile.shadow;
  const progress=windingUp ? clamp(mob.age/mob.windup,0,1) : 0;
  ctx.save();
  ctx.globalAlpha*=windingUp ? .58+progress*.42 : .76;
  ctx.beginPath();
  ctx.ellipse(x,y+1,width+4,height+2,0,0,Math.PI*2);
  ctx.strokeStyle=windingUp ? profile.tell : '#957345';
  ctx.lineWidth=windingUp ? 1+progress : 1.3;
  ctx.stroke();
  ctx.restore();
}

export function drawSnowCampCreature(ctx,mob,project,time,{atlases,hero,reduced=false,showLabel=false,targeted=false}={}) {
  const profile=art[mob.campId];
  const down=mob.state==='down';
  if (!profile || (!down && mob.hp<=0)) return;
  const image=atlases?.[profile.image] ?? lateAtlas(mob.campId);
  if (!image) return;

  const [x,y]=project(mob.x,mob.y);
  const [row,column]=frameFor(mob,profile,time,reduced);
  const fade=down ? clamp(mob.age/(mob.defeatDuration ?? .36),0,1) : 0;
  const [shadowWidth,shadowHeight]=profile.shadow;
  const hurtOffset=!reduced && mob.hurt>.08 ? -mob.faceX : 0;
  const shove=mob.state==='strike' && !reduced
    ? profile.thrust*(1-clamp(mob.age/(mob.strikeDuration ?? .16),0,1)) : 0;
  ctx.save();
  if (!reduced && mob.spawnAge<.5) ctx.globalAlpha*=.25+mob.spawnAge*1.5;
  if (down && !reduced) ctx.globalAlpha*=1-fade*fade;
  ellipse(ctx,down ? `rgba(52,78,102,${.36*(1-fade)})` : '#344e665d',x,y+1,shadowWidth,shadowHeight);
  if (!down) drawGroundCue(ctx,mob,x,y,profile,targeted);

  ctx.save();
  ctx.imageSmoothingEnabled=false;
  ctx.translate(x+hurtOffset+shove*(mob.attackX ?? mob.faceX),y+shove*(mob.attackY ?? 0));
  const filter=[profile.filter,mob.mutant?'hue-rotate(68deg) saturate(1.5)':''].filter(Boolean).join(' ');
  if (filter) ctx.filter=filter;
  ctx.scale((mob.faceX<0?-1:1)*(profile.scale??1),profile.scale??1);
  ctx.drawImage(image,column*cellWidth,row*cellHeight,cellWidth,cellHeight,-footX,-footY,cellWidth,cellHeight);
  if(profile.sheet) {
    ctx.filter='none';
    drawWildDetails(ctx,mob.campId,row,column);
  }
  ctx.restore();

  if (!down) drawHuntMark(ctx,x-18,y-profile.height-6,mob.mutant,false);
  if (!down && (showLabel || targeted)) drawNameplate(ctx,mob,x,y,profile.height,targeted,hero);
  else if (!down && mob.hp<mob.maxHp) {
    pixel(ctx,x-11,y-profile.height-6,22,3,'#233845');
    pixel(ctx,x-10,y-profile.height-5,Math.max(1,20*mob.hp/mob.maxHp),1,'#c97f71');
  }
  ctx.restore();
}
