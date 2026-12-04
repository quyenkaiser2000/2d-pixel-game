import { polygon } from '../engine/pixels.js';

const tau = Math.PI * 2;
const paper = [[-3,-6],[2,-6],[3,-4],[3,4],[1,5],[-2,5],[-3,3]];
const shadow = [[-4,-7],[3,-7],[4,-4],[4,5],[1,6],[-3,6],[-4,3]];

export function drawOrbitingTalismans(ctx, now, layer, hero, reduced) {
  const seated = hero.meditating;
  const tick = reduced ? .46 : now * 1.76;
  const groundOffset = seated ? -10 : -19;
  const opacity = ctx.globalAlpha;
  for (let i = 0; i < 3; i++) {
    const angle = tick + i * tau / 3;
    const depth = Math.sin(angle);
    if ((layer === 'front') !== (depth >= 0)) continue;
    const x = Math.round(Math.cos(angle) * 25);
    const y = Math.round(groundOffset + depth * 6 + Math.cos(angle * 2 + i) * 4);
    const scale = .68 + .16 * depth;
    ctx.save();
    if (!reduced && !seated) {
      ctx.globalAlpha = opacity * .4;
      ctx.fillStyle = '#e9b958';
      for (let j = 1; j <= 3; j++) {
        const along = angle - j * .15;
        const tx = Math.round(Math.cos(along) * 25), ty = Math.round(y - (depth-Math.sin(along))*6);
        ctx.fillRect(tx,ty, j === 1 ? 2 : 1, 1);
      }
    }
    ctx.globalAlpha = opacity * (.9 + depth * .1);
    ctx.translate(x,y);
    ctx.rotate(depth * .34);
    ctx.scale(scale,scale);
    polygon(ctx,'#4c3027',shadow);
    polygon(ctx,depth > 0 ? '#ffe2a0' : '#e4bc6d',paper);
    ctx.fillStyle='#a7502c';
    ctx.fillRect(-1,-4,1,8);
    ctx.fillRect(-2,-2,4,1);
    ctx.fillRect(0,0,2,1);
    ctx.fillStyle='#fff1c8';
    ctx.fillRect(-2,-5,4,1);
    ctx.restore();
  }
}
