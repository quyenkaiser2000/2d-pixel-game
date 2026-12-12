import {detailLine,pixel,polygon} from '../engine/pixels.js';
import {directions} from '../characters/directions.js';

// In world axes, before the ghost sprite is rotated or mirrored. Quantize
// the stroke itself so diagonal and free-aim lunges retain hard pixel edges.
export function drawDashTrail(ctx,ghost) {
  if (ghost.age>=ghost.life) return;
  const lunge=ghost.swordLunge;
  const {x,y}=ghost.swordAim ?? directions[ghost.direction];
  const alpha=ctx.globalAlpha, fade=1-ghost.age/ghost.life;
  const progress=ghost.progress ?? .5;
  const length=(lunge ? 29:16)*(.4+.6*fade)*(1-.42*progress);
  const offset=lunge ? 5:2;
  const span=3+4*progress;
  const cx=x*offset, cy=y*offset-(lunge ? 17:9);
  ctx.globalAlpha=alpha*fade*fade*(lunge ? .72:.46);
  detailLine(ctx,cx,cy,cx-x*length,cy-y*length,lunge ? '#69e7cb':'#a9dfef');
  detailLine(ctx,cx-y*span,cy+x*span,cx-y*span-x*length*.54,cy+x*span-y*length*.54,'#e8fff9');
  if (lunge) {
    detailLine(ctx,cx+y*span,cy-x*span,cx+y*span-x*length*.68,cy-x*span-y*length*.68,'#99fff2');
    pixel(ctx,cx-x*length*.37,cy-y*length*.37,2,2,'#fffcdc');
  }
  ctx.globalAlpha=alpha;
}

export function drawSwordWake(ctx,x,y,spread,progress,color,reduced) {
  const alpha = Math.sin(Math.PI*progress)**.7*(reduced ? .23 : .43);
  const curl = Math.min(13,spread*.43);
  ctx.globalAlpha=alpha;
  polygon(ctx,color,[[x-23,y+curl],[x-9,y+curl*.4],[x+4,y-1],[x+10,y-1],
    [x+4,y+1],[x-8,y+curl*.4+2]]);
  if (!reduced) {
    ctx.globalAlpha=alpha*.58;
    polygon(ctx,'#c8fff0',[[x-29,y-curl*.65],[x-11,y-curl*.34],[x-2,y-curl*.44],
      [x-12,y-curl*.34+1.5]]);
  }
}
