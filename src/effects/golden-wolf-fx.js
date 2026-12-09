import {clamp} from '../engine/pixels.js';
import {goldenWolfEffect as timing} from '../skills/golden-wolf.js';

const flat = (x,y,z=0) => [x,y-z];
const frameWidth = 128;
const frameHeight = 176;
const groundRow = 143;
const blendTop = groundRow-16;
const blendBottom = groundRow+8;
const sealStartAngle = Math.PI/2;
let emergenceLayers;

function clipSealArc(ctx, x, y, width, start, end) {
  ctx.beginPath();
  ctx.moveTo(x,y);
  ctx.ellipse(x,y,width,width*.56,0,start,end);
  ctx.closePath();
  ctx.clip();
}

function traceSealCenter(ctx, x, y, width) {
  const innerWidth=width*.36;
  ctx.moveTo(x+innerWidth,y);
  ctx.ellipse(x,y,innerWidth,width*.135,0,0,2*Math.PI);
}

function drawEmergingWolf(ctx, wolf, x, y, width, height, offset, bodyOpacity, baseOpacity) {
  emergenceLayers ??= [0,1].map(()=>new OffscreenCanvas(frameWidth,frameHeight).getContext('2d'));
  const [body,base]=emergenceLayers;
  for (const [layer,shift,opacity,topAlpha,bottomAlpha] of [
    [body,offset,bodyOpacity,1,0], [base,0,baseOpacity,0,1]
  ]) {
    layer.globalCompositeOperation='source-over';
    layer.clearRect(0,0,frameWidth,frameHeight);
    layer.globalAlpha=opacity;
    layer.drawImage(wolf,0,0,frameWidth,frameHeight,0,shift,frameWidth,frameHeight);
    layer.globalAlpha=1;
    const mask=layer.createLinearGradient(0,blendTop,0,blendBottom);
    mask.addColorStop(0,`rgba(0,0,0,${topAlpha})`);
    mask.addColorStop(1,`rgba(0,0,0,${bottomAlpha})`);
    layer.globalCompositeOperation='destination-in';
    layer.fillStyle=mask;
    layer.fillRect(0,0,frameWidth,frameHeight);
  }
  // The complementary masks keep the light continuous as the moving body meets its anchored base.
  base.globalCompositeOperation='lighter';
  base.drawImage(body.canvas,0,0);
  ctx.drawImage(base.canvas,x,y,width,height);
}

export function drawGoldenWolf(ctx, project=flat, layer, casts, {wolf,seal,impact}, reduced) {
  if (!wolf || !seal || !impact || !casts.length) return;
  const {radius,riseAt,openAt,biteAt,sinkAt,life} = timing;
  for (const {x,y,age} of casts) {
    if (age >= life) continue;
    // Snow Forest's projector uses the final two arguments to share one terrain height.
    const [left,top]=project(x-radius,y-radius,0,x,y);
    const [right,bottom]=project(x+radius,y+radius,0,x,y);
    const [cx,cy]=project(x,y);
    const jawOpensAt=openAt-.055;
    const rise=clamp((age-riseAt)/(jawOpensAt-riseAt),0,1);
    const fade=1-clamp((age-sinkAt)/(life-sinkAt),0,1);
    const extension=rise*rise*(3-2*rise)*fade;
    const rooted=clamp((extension-.3)/.5,0,1);
    const width=Math.round(right-left+6);
    const scale=width/frameWidth;
    const artLeft=Math.round(cx-width/2);
    const artTop=Math.round(cy-groundRow*scale);
    const height=Math.round(frameHeight*scale);
    const afterBite=age-biteAt;
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    const alpha=ctx.globalAlpha;
    if (layer === 'back') {
      const formation=clamp(age/riseAt,0,1);
      const sweep=1-(1-formation)**1.25;
      const forming=!reduced && formation<1;
      const sealAlpha=alpha*Math.min(1,formation*4)*fade;
      const sweepAngle=sealStartAngle+2*Math.PI*sweep;

      if (forming) {
        ctx.save();
        ctx.beginPath();
        traceSealCenter(ctx,cx,cy,width);
        ctx.clip();
        ctx.globalAlpha=sealAlpha*clamp((formation-.32)/.68,0,1)**1.4;
        ctx.drawImage(seal,0,0,frameWidth,frameHeight,artLeft,artTop,width,height);
        ctx.restore();
      }
      ctx.save();
      if (forming) clipSealArc(ctx,cx,cy,width,sealStartAngle,sweepAngle);
      // The low ground outline marks the full hit radius around the foreshortened seal.
      ctx.globalAlpha=sealAlpha*.44;
      ctx.drawImage(seal,frameWidth,0,frameWidth,frameWidth,left,top,right-left,bottom-top);
      if (forming) {
        ctx.beginPath();
        ctx.rect(artLeft,artTop,width,height);
        traceSealCenter(ctx,cx,cy,width);
        ctx.clip('evenodd');
      }
      ctx.globalAlpha=sealAlpha*(1-rooted);
      ctx.drawImage(seal,0,0,frameWidth,frameHeight,artLeft,artTop,width,height);
      if (forming && sweep>0) {
        // Brighten the short stretch of painted runes just traced by the sweep.
        clipSealArc(ctx,cx,cy,width,Math.max(sealStartAngle,sweepAngle-.48),sweepAngle);
        ctx.globalCompositeOperation='lighter';
        ctx.globalAlpha=sealAlpha*.45*(1-formation);
        ctx.drawImage(seal,0,0,frameWidth,frameHeight,artLeft,artTop,width,height);
      }
      ctx.restore();
      if (afterBite>=0 && afterBite<.22 && (!reduced || afterBite<.11)) {
        const pulse=Math.min(3,Math.floor(afterBite/.055));
        ctx.globalAlpha=alpha*.8;
        ctx.drawImage(impact,pulse*frameWidth,0,frameWidth,frameWidth,left,top,right-left,bottom-top);
      }
    } else if (extension>0) {
      const opening=afterBite>=0 ? 0 : clamp((age-jawOpensAt)/(openAt-jawOpensAt),0,1);
      const offset=reduced ? 0 : Math.round(groundRow*(1-extension));
      const bodyAlpha=alpha*.96*fade;
      if (offset>0) {
        ctx.globalAlpha=bodyAlpha;
        drawEmergingWolf(ctx,wolf,artLeft,artTop,width,height,offset,Math.min(1,extension*4),rooted);
      } else {
        const visibleAlpha=bodyAlpha*(reduced ? extension : 1);
        if (opening<1) {
          ctx.globalAlpha=visibleAlpha*(1-opening*.35);
          ctx.drawImage(wolf,0,0,frameWidth,frameHeight,artLeft,artTop,width,height);
        }
        if (opening>0) {
          ctx.globalAlpha=visibleAlpha*opening;
          ctx.drawImage(wolf,frameWidth,0,frameWidth,frameHeight,artLeft,artTop,width,height);
        }
      }
    }
    ctx.restore();
  }
}
