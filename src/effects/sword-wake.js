import {polygon} from '../engine/pixels.js';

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
