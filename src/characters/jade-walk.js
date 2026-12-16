import {directions} from './directions.js';

const viewsByDirection = {2:0,3:1,1:2,4:3,'-2':4,'-3':3,'-1':2,'-4':1};

// Assets are packed at 3x with the feet 138 source pixels below the top.
export function drawJadeWalk(ctx, hero, atlases) {
  const female=hero.player.appearance==='female';
  ctx.save();
  // Snap the ground anchor after the camera transform, including fractional zoom.
  const {a,d,e,f}=ctx.getTransform();
  // Nearest-neighbour loses fine lines at fractional scales, especially on small maps.
  const exactScale = n => Math.abs(n)>=3 && Math.abs(n/3-Math.round(n/3))<0.0001;
  ctx.imageSmoothingEnabled=!(exactScale(a) && exactScale(d));
  if (ctx.imageSmoothingEnabled) ctx.imageSmoothingQuality='high';
  if (a && d) ctx.translate((Math.round(e)-e)/a,(Math.round(f)-f)/d);
  if (!hero.stride) {
    ctx.drawImage(female ? atlases.jadeFemale : atlases.jadeMale,-12,-46,24,46);
  } else {
    const direction=hero.moveDirection || hero.direction;
    const col=Math.floor(hero.stride/14)%4;
    const row=viewsByDirection[direction];
    if (directions[direction].x<0) ctx.scale(-1,1);
    ctx.drawImage(female ? atlases.jadeFemaleWalk : atlases.jadeMaleWalk,
      col*144,row*144,144,144,-24,-46,48,48);
  }
  ctx.restore();
}
