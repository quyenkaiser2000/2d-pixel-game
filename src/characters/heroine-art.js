import {clamp, pixel, polygon} from '../engine/pixels.js';
import {swordsmanScale} from './swordsman-poses.js';
import {directions} from './directions.js';

const frameWidth=96;
const frameHeight=112;
const anchorX=48;
const anchorY=98;
// An 84-pixel standing frame draws about 39 map pixels, just below Thanh Vân's 42.
const scale=.47;
const rows={2:0,3:1,1:2,4:3,'-2':4,'-3':5,'-1':6,'-4':7};
const meditationFrames=[13,14,12,15];
// Attack atlases have three rows per heading, in combo order, and four phases per row.
const attackRows={2:0,3:3,1:6,4:9,'-2':12,'-3':9,'-1':6,'-4':3};
const attackWidth=216, attackHeight=192;
const attackScale=1/3;
const attackAnchorX=108*attackScale, attackAnchorY=156*attackScale;
// Trúc Ảnh blade tips relative to the foot anchor in the active frame of each attack row.
const bambooBladeTips=[[7,2],[18,-44],[22,-23],[20,-2],[21,-43],[25,-23],
  [26,-3],[20,-41],[29,-24],[25,-6],[18,-43],[25,-25],[19,-7],[15,-41],[16,-25]];
// Blade tips of the Xuyên Tuyết thrust, measured from the feet anchor.
const swordLungeTips={
  1:[[13,-17],[30,-20]],
  2:[[0,0],[1,3]],
  3:[[13,-16],[25,-12]],
  4:[[16,-28],[27,-41]],
  '-2':[[5,-35],[6,-48]]
};
// Visible blade segments in the Nguyệt Hoa idle frames, in atlas row order.
const moonBlade=[[34,75,25,90],[39,75,31,89],[46,75,40,90],[62,75,67,89],
  [64,75,70,89],[61,76,67,89],[33,75,27.5,83],[32,76,26,89]];

export function createHeroineArt(ctx, atlases, player) {
  // Remote actors receive their appearance after the renderer is constructed.
  const isMale=()=>player.appearance==='male';
  const {heroine, heroineMoon, heroineBamboo, heroineAttack, heroineMoonAttack, heroineBambooAttack}=atlases;
  const defaultArt={motion:heroine, attack:heroineAttack};
  const skinArt=new Map([
    ['nguyet-hoa', {motion:heroineMoon, attack:heroineMoonAttack}],
    ['truc-anh', {motion:heroineBamboo, attack:heroineBambooAttack}]
  ]);
  const azureArt={motion:atlases.azureMotion, attack:atlases.azureAttack};
  const activeArt=()=>isMale() ? azureArt : skinArt.get(player.skin) ?? defaultArt;
  const hasMoonSkin=()=>player.appearance==='female' && player.skin==='nguyet-hoa';

  function draw(direction, column) {
    const sheet=activeArt().motion;
    const motionScale=isMale() ? .5 : scale;
    const row=rows[direction] ?? rows[2];
    const sourceHeight=sheet.naturalHeight/8;
    const sourceWidth=frameWidth*sourceHeight/frameHeight;
    if (column*sourceWidth >= sheet.naturalWidth) column=12;
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(sheet,column*sourceWidth,row*sourceHeight,sourceWidth,sourceHeight,
      -anchorX*motionScale,-anchorY*motionScale,frameWidth*motionScale,frameHeight*motionScale);
    ctx.restore();
  }

  function drawAttackPose(direction,combo,phase,offsetX=0,offsetY=0) {
    const sheet=activeArt().attack;
    const attackOffsetScale=swordsmanScale*(isMale() ? 1 : .94);
    const row=attackRows[direction]+combo;
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    if (direction<0 && direction!==-2) ctx.scale(-1,1);
    ctx.drawImage(sheet,phase*attackWidth,row*attackHeight,attackWidth,attackHeight,
      offsetX*attackOffsetScale-attackAnchorX,offsetY*attackOffsetScale-attackAnchorY,
      attackWidth*attackScale,attackHeight*attackScale);
    ctx.restore();
  }

  function drawBambooCombatPose(direction,combo,phase,lean,weight) {
    const sheet = heroineBambooAttack;
    const axis = directions[direction];
    const row = attackRows[direction]+combo;
    const mirror = direction < 0 && direction !== -2 ? -1 : 1;
    const hip = 111, seam = 7;
    const footX = -attackAnchorX, footY = -attackAnchorY;
    const hipY = footY+hip*attackScale;
    const shift = lean*(axis.x ? 3.1 : 1.1);
    const shear = -lean*.095, compression = 1-.10*weight;
    const sy = row*attackHeight, sx = phase*attackWidth;
    const lowerStart = hip-seam, lowerHeight = attackHeight-lowerStart;
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    ctx.scale(mirror,1);
    ctx.drawImage(sheet,sx,sy+lowerStart,attackWidth,lowerHeight,
      footX,footY+lowerStart*attackScale,attackWidth*attackScale,lowerHeight*attackScale);
    ctx.translate(shift,hipY+.8*weight);
    ctx.transform(1,0,shear,compression,0,0);
    ctx.drawImage(sheet,sx,sy,attackWidth,hip,footX,footY-hipY,attackWidth*attackScale,hip*attackScale);
    ctx.restore();
    const [x,y] = bambooBladeTips[row];
    if (y >= hipY) return [mirror*x,y];
    return [mirror*(x+shift+(y-hipY)*shear),hipY+.8*weight+(y-hipY)*compression];
  }

  return {
    hasMoonSkin,
    hasBambooPose:() => player.appearance === 'female' && player.skin === 'truc-anh' && Boolean(heroineBambooAttack),
    drawBambooCombatPose,
    drawWalkingHero(direction,stride) {
      const frame=stride>0 ? 1+Math.floor(stride/7)%4 : 0;
      draw(direction,frame);
    },
    drawIdleBladeGlint(direction,now) {
      const phase=(now%3.1)/.64;
      if (phase>=1) return;
      const [x1,y1,x2,y2]=moonBlade[rows[direction] ?? rows[2]];
      const x=Math.round((x1+(x2-x1)*phase-anchorX)*scale);
      const y=Math.round((y1+(y2-y1)*phase-anchorY)*scale);
      ctx.save();
      ctx.globalAlpha*=Math.sin(Math.PI*phase);
      pixel(ctx,x-1,y,3,1,'#d8baec');
      pixel(ctx,x,y-2,1,5,'#e9d3ff');
      pixel(ctx,x,y,1,1,'#fff8ff');
      ctx.restore();
    },
    drawDashPose(direction,progress) {
      draw(direction,progress<.26 ? 5 : progress<.78 ? 6 : 7);
    },
    drawSwordLungePose(direction,loading,_weapon,aim,progress=0) {
      const axis=directions[direction];
      const phase=loading ? 1 : 2;
      const key=direction===-2 ? direction : Math.abs(direction);
      const [tipX,tipY]=swordLungeTips[key][phase-1];
      const forward=aim ?? axis;
      const lean=loading ? .035+.065*progress : .10+.075*Math.sin(Math.PI*progress);
      const shear=-forward.x*lean, stretch=1-forward.y*lean*.5;
      ctx.save();
      ctx.transform(1,0,shear,stretch,0,0);
      drawAttackPose(direction,2,phase);
      ctx.restore();
      return [(axis.x<0 ? -tipX : tipX)+tipY*shear,tipY*stretch];
    },
    attackBladeTip(direction,combo,offsetX,offsetY) {
      if (player.skin !== 'truc-anh') return;
      const [x,y] = bambooBladeTips[attackRows[direction]+combo];
      const scale = swordsmanScale*.94;
      const mirror = direction < 0 && direction !== -2 ? -1 : 1;
      return [(x+offsetX*scale)*mirror,y+offsetY*scale];
    },
    drawDashRecovery(direction) {
      draw(direction,7);
    },
    drawBambooLanding(direction, remaining) {
      draw(direction,remaining>.78 ? 7 : remaining>.43 ? 11 : 1);
    },
    drawJumpPose(direction,progress,landing) {
      if (progress===undefined) draw(direction,landing>.05 ? 11 : 7);
      else draw(direction,progress<.12 ? 8 : progress<.58 ? 9 : 10);
    },
    drawAttackPose,
    drawMeditation(direction,frame=0) {
      draw(direction,meditationFrames[frame]);
    }
  };
}

export function drawMoonSkinGround(ctx,now,reduced) {
  const pulse=reduced ? 1 : .82+.18*Math.sin(now*2.2);
  const points=Array.from({length:19},(_,index)=>{
    const angle=.14+index*(Math.PI-.28)/18;
    return [Math.cos(angle)*24*scale,(Math.sin(angle)*6-3)*scale];
  });
  ctx.save();
  ctx.globalAlpha*=pulse;
  for (let i=0;i<points.length-1;i++) {
    const [x,y]=points[i];
    const [nextX,nextY]=points[i+1];
    const w=x-nextX+1;
    pixel(ctx,nextX,(y+nextY)*.5+1,w,1,'#c8a2f07a');
    pixel(ctx,nextX,(y+nextY)*.5,w,1,i>4 && i<14 ? '#f7e3ff' : '#d9b9f0');
  }
  ctx.restore();
}

export function drawMoonSkinPetals(ctx,now,reduced) {
  if (reduced) return;
  const opacity=ctx.globalAlpha;
  ctx.save();
  for (let i=0;i<5;i++) {
    const phase=(now*.37+i*.23)%1;
    const angle=now*.73+i*2.3;
    const x=Math.round(Math.cos(angle)*(28+6*phase)*scale);
    const y=Math.round((6-34*phase)*scale);
    const sway=Math.sin(angle)*1.3;
    ctx.globalAlpha=opacity*clamp(Math.sin(Math.PI*phase)*1.3,0,.86);
    polygon(ctx,'#d5a6e9',[[x-2,y],[x+sway,y-2],[x+2,y-1],[x+1,y+1]]);
    pixel(ctx,x-1+sway,y-1,2,1,'#f5d7ff');
  }
  ctx.restore();
}
