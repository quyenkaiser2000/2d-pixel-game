import {detailLine,pixel,polygon} from '../engine/pixels.js';
import {directions} from '../characters/directions.js';
import {qiArt, stamp} from './qi-art.js';

// In world axes, before the ghost sprite is rotated or mirrored. Quantize
// the stroke itself so diagonal and free-aim lunges retain hard pixel edges.
// Luồng gió xé sau lưng lúc đang lao. age là số giây kể từ khi bật đi, t là phần đường đã qua.
export function drawLungeWake(ctx,sheet,{x,y},t,age) {
  const angle=Math.atan2(y,x), frame=Math.floor(age*26), swell=Math.sin(Math.PI*Math.min(1,.18+t*.82));
  stamp(ctx,sheet,qiArt.wake(frame),-x*44,-y*44-19,118,56*(.6+.4*swell),{angle,alpha:.55+.45*swell});
  stamp(ctx,sheet,qiArt.gleam(frame),x*13,y*13-20,104,34,{angle,alpha:.9,light:true});
}

export function drawDashTrail(ctx,ghost,sheet) {
  if (ghost.age>=ghost.life) return;
  if (sheet && ghost.swordLunge) {
    const {x,y}=ghost.swordAim ?? directions[ghost.direction], fade=1-ghost.age/ghost.life;
    stamp(ctx,sheet,qiArt.gleam(Math.floor(ghost.age*30)),-x*20,-y*20-18,92,25*fade+4,{angle:Math.atan2(y,x),alpha:fade*.75});
    return;
  }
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
