import {directions} from '../characters/directions.js';

export const windSwordUrl=new URL('../../assets/effects/thanh-phong-kiem.png?v=5',import.meta.url).href;
export const flightViews=[1,2,3,4,-1,-2,-3,-4];
export const bladeWidth=88, bladeHeight=56, bladeDensity=2, projection=.62;
// Fourfold symmetry lets one quarter turn loop without a visible seam.
export const sealFrames=96, sealColumns=2, sealWidth=42, sealHeight=26;
const turnSeconds=32;
let blade;

// Only the trail rotates. The blade is already projected in each view.
export function drawWindSword(ctx,direction,time,level,moving) {
  if (!blade) {
    blade=new Image();
    blade.src=windSwordUrl;
  }
  if (!blade.naturalWidth) return;
  ctx.save();
  if (moving) {
    const {x,y}=directions[direction]??directions[2];
    ctx.save();
    ctx.scale(1,projection);
    ctx.rotate(Math.atan2(y,x));
    const length=32+level*4;
    const trail=ctx.createLinearGradient(-length-24,0,-14,0);
    trail.addColorStop(0,'#20d6cb00');
    trail.addColorStop(1,'#77ffebdd');
    ctx.fillStyle=trail;
    for (let i=-1;i<=1;i++) {
      ctx.fillRect(-length-24+Math.abs(i)*10,i*4-1,length+10-Math.abs(i)*10,2);
    }
    ctx.fillStyle='#c4fff5';
    for (let i=0;i<9;i++) {
      const phase=(time*1.4+i/9)%1;
      ctx.globalAlpha=1-phase;
      ctx.fillRect(-20-Math.round(length*phase),Math.round(Math.sin(i*12+phase*4)*8),1,2);
    }
    ctx.restore();
  }
  const view=flightViews.indexOf(direction);
  const w=bladeWidth*bladeDensity, h=bladeHeight*bladeDensity;
  ctx.imageSmoothingEnabled=false;
  // Time is in seconds and stays at zero with reduced effects enabled.
  const frame=Math.floor(time*4*sealFrames/turnSeconds)%sealFrames;
  const sw=sealWidth*bladeDensity, sh=sealHeight*bladeDensity;
  ctx.drawImage(blade,(frame%sealColumns)*sw,h*flightViews.length+Math.floor(frame/sealColumns)*sh,
    sw,sh,-sealWidth/2,-sealHeight/2,sealWidth,sealHeight);
  ctx.drawImage(blade,0,(view<0?1:view)*h,w,h,-bladeWidth/2,-bladeHeight/2,bladeWidth,bladeHeight);
  ctx.restore();
}
