import {clamp, ellipse, pixel} from '../engine/pixels.js';

const frameWidth = 72;
const frameHeight = 56;
const anchorX = 36;
const anchorY = 51;

export function createMeditationArt(ctx, sheet, reducedEffects) {
  let startedAt;

  function drawBreath(age, strength) {
    const breath = (1 - Math.cos(age * Math.PI / 1.3)) * .5;
    const rx = 19 + breath * 4;
    const ry = 4 + breath * 1.5;
    ctx.save();
    ctx.globalAlpha *= strength;
    ellipse(ctx, '#63bca628', 0, 1, rx, ry);
    ctx.lineWidth = .7;
    ctx.strokeStyle = '#a4e8ca8a';
    ctx.stroke();
    const opacity = ctx.globalAlpha;
    for (let index=0; index<8; index++) {
      const life = (age * .62 + index * .127) % 1;
      const x = Math.sin(age * 1.25 + index * 2.39) * (20 - life * 9);
      const y = 3 - life * 32;
      const fade = Math.sin(life * Math.PI);
      const color = index % 3 ? '#92e7c9' : '#d6ffe7';
      ctx.globalAlpha = opacity * fade;
      pixel(ctx, x, y, 1, index % 3 ? 1 : 2, color);
      if (fade>.72) pixel(ctx, x, y+2, 1, 1, '#61b8a27b');
    }
    ctx.restore();
  }

  function draw(now, elapsed, drawPose) {
    startedAt ??= now;
    const age = elapsed ?? Math.max(0,now-startedAt);
    const reduced = reducedEffects.matches;
    const frame = reduced ? 2 : age<.10 ? 0 : age<.23 ? 1 : 2 + (Math.floor((age-.23)/1.3)%2);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (!reduced) drawBreath(age,clamp((age-.10)/.42,0,1));
    if (drawPose) drawPose(frame);
    else ctx.drawImage(sheet,frame*frameWidth,0,frameWidth,frameHeight,-anchorX,-anchorY,frameWidth,frameHeight);
    ctx.restore();
  }

  return {draw, reset() { startedAt=undefined; }};
}
