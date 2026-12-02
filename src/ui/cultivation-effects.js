import {clamp} from '../engine/pixels.js';

const diskRadius = 54;
export const cultivationOverflowThreshold = .99;
export const cultivationBreakthroughDuration = 1.3;
const fullCircle = 2 * Math.PI;

function drawSpark(ctx, x, y, size, color, alpha) {
  const left = Math.round(x - size / 2);
  const top = Math.round(y - size / 2);
  const centerX = Math.round(x);
  const centerY = Math.round(y);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fillRect(left, centerY, size, 1);
  ctx.fillRect(centerX, top, 1, size);
}

function drawLiquid(ctx, x, y, level, time, reducedMotion) {
  const bottom = y + diskRadius;
  const left = x - diskRadius;
  const right = x + diskRadius;
  const surfaceY = bottom - 2 * diskRadius * level;
  const waveHeight = reducedMotion ? 0 : 3.6 * Math.min(1, level * 7, (1 - level) * 6);
  const brightness = level ** 1.65;

  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, diskRadius, 0, fullCircle);
  ctx.clip();

  const meniscus = new Path2D();
  for (let column = left; column <= right; column += 3) {
    const ripple = Math.sin(column * .097 - time * 3) + .34 * Math.sin(column * .18 + time * 2.7);
    meniscus.lineTo(column, surfaceY + ripple * waveHeight);
  }
  const fill = new Path2D(meniscus);
  fill.lineTo(right, bottom + 2);
  fill.lineTo(left, bottom + 2);
  fill.closePath();

  const liquid = ctx.createLinearGradient(0, surfaceY, 0, bottom + 2);
  liquid.addColorStop(0, `rgba(73,255,192,${.30 + brightness * .30})`);
  liquid.addColorStop(.22, `rgba(16,216,149,${.27 + brightness * .23})`);
  liquid.addColorStop(1, `rgba(15,137,105,${.25 + brightness * .18})`);
  ctx.fillStyle = liquid;
  ctx.fill(fill);

  ctx.shadowColor = '#6effc6';
  ctx.shadowBlur = reducedMotion ? 0 : 3 + brightness * 10;
  ctx.strokeStyle = `rgba(157,255,218,${.62 + brightness * .35})`;
  ctx.lineWidth = 2 + brightness;
  ctx.stroke(meniscus);
  ctx.shadowBlur = 0;

  if (level > .08) {
    for (let i = 0; i < 9; i++) {
      const phase = ((reducedMotion ? 0 : time * (.22 + i % 3 * .07)) + i * .17) % 1;
      const bubbleX = x + Math.cos(i * 2.4) * (12 + i * 3) + Math.sin(phase * 5 + i) * 3;
      const bubbleY = bottom - 4 - phase * (bottom - surfaceY - 8);
      const alpha = (.24 + brightness * .46) * Math.sin(phase * Math.PI);
      drawSpark(ctx, bubbleX, bubbleY, 2 + i % 3, '#a1ffe0', alpha);
    }
  }
  ctx.restore();
}

function drawOverflow(ctx, x, y, time, reducedMotion) {
  const pulse = reducedMotion ? .7 : .7 + .23 * Math.sin(time * 5.6);
  const glow = ctx.createRadialGradient(x, y, diskRadius * .78, x, y, diskRadius + 28);
  glow.addColorStop(0, 'rgba(98,255,206,0)');
  glow.addColorStop(.38, `rgba(94,255,200,${pulse * .4})`);
  glow.addColorStop(1, 'rgba(65,224,177,0)');
  ctx.save();
  ctx.fillStyle = glow;
  ctx.fillRect(x - 84, y - 84, 168, 168);
  ctx.shadowColor = '#0e745e';
  ctx.shadowBlur = reducedMotion ? 0 : 4;

  for (let i = 0; i < 6; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const phase = ((reducedMotion ? .22 : time * .66) + i * .29) % 1;
    const rise = 18 + phase * 47;
    const reach = 16 + phase * 27;
    const startY = y - 18 - (i % 3) * 10;
    const alpha = Math.sin(phase * Math.PI) * .86;
    const jet = ctx.createLinearGradient(x + side * 40, startY, x + side * (52 + reach), startY - rise);
    jet.addColorStop(0, '#82ffd1');
    jet.addColorStop(.45, '#48e7ae');
    jet.addColorStop(1, 'rgba(65,224,177,0)');
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = jet;
    ctx.lineWidth = 3.5 - phase;
    ctx.beginPath();
    ctx.moveTo(x + side * 42, startY);
    ctx.bezierCurveTo(x + side * 56, startY + 11,
      x + side * (48 + reach), startY - rise * .52, x + side * (42 + reach), startY - rise);
    ctx.stroke();
    drawSpark(ctx, x + side * (51 + reach * .77), startY - rise * .74, 3 + i % 2, '#a7ffe0', alpha * .7);
  }

  for (const side of [-1, 1]) {
    const phase = ((reducedMotion ? .4 : time * .9) + (side === 1 ? .32 : 0)) % 1;
    const spillX = x + side * (54 + phase * 19);
    const spillY = y + 6 + phase ** 2 * 36;
    drawSpark(ctx, spillX, spillY, 4, '#8dffcb', (1 - phase) * .88);
  }
  ctx.restore();
}

function drawBreakthrough(ctx, x, y, age, reducedMotion) {
  const progress = age / cultivationBreakthroughDuration;
  const easing = 1 - (1 - progress) ** 2;
  const flash = Math.max(0, 1 - age / .46) ** 2;
  const glow = ctx.createRadialGradient(x, y, 2, x, y, 93);
  glow.addColorStop(0, `rgba(218,255,220,${flash * (reducedMotion ? .22 : .62)})`);
  glow.addColorStop(.56, `rgba(93,255,183,${flash * .27})`);
  glow.addColorStop(1, 'rgba(65,237,178,0)');

  ctx.save();
  ctx.fillStyle = glow;
  ctx.fillRect(x - 94, y - 94, 188, 188);

  for (let i = 0; i < 2; i++) {
    if (progress < i * .13) continue;
    const advance = clamp((progress - i * .13) * (1 + i * .24), 0, 1);
    const radius = reducedMotion ? 59 + i * 8 : 49 + (1 - (1 - advance) ** 2) * (i ? 72 : 101);
    ctx.globalAlpha = (1 - advance) ** 1.5 * (.84 - i * .2);
    ctx.strokeStyle = i ? '#ffce7e' : '#a6ffdc';
    ctx.lineWidth = 3.6 - advance * 2.2;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, fullCircle);
    ctx.stroke();
  }

  if (!reducedMotion) {
    for (let i = 0; i < 30; i++) {
      const angle = fullCircle * i / 30 + Math.sin(i * 46.7) * .07;
      const range = 46 + easing * (45 + i * 37 % 70);
      const px = x + Math.cos(angle) * range;
      const py = y + Math.sin(angle) * range * .78 - easing * (22 + i % 5 * 5);
      const fade = (1 - progress) ** (1.05 + i % 3 * .55);
      drawSpark(ctx, px, py, 2 + i % 4, i % 3 === 0 ? '#ffda8a' : '#acfce0', fade * .92);
    }
  }
  ctx.restore();
}

export function createCultivationEffects(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const x = canvas.width / 2;
  const y = canvas.height / 2;
  let level = 0;
  let lastTime = null;
  let hasDrawing = false;

  return function draw(progress, time, breakthroughAge = null, reducedMotion = false) {
    const target = Number.isFinite(progress) ? clamp(progress, 0, 1) : 0;
    const dt = lastTime === null ? 1 / 60 : clamp(time - lastTime, 0, .1);
    lastTime = time;
    const breaking = breakthroughAge !== null && breakthroughAge >= 0 && breakthroughAge < cultivationBreakthroughDuration;
    const follow = breaking ? 14 : 7;
    level = reducedMotion ? target : level + (target - level) * (1 - Math.exp(-follow * dt));
    if (Math.abs(level - target) < .002) level = target;

    const overflowing = target >= cultivationOverflowThreshold;
    const visible = level > 0 || overflowing || breaking;
    if (visible || hasDrawing) ctx.clearRect(0, 0, canvas.width, canvas.height);
    hasDrawing = visible;
    if (!visible) return;

    if (level > 0) drawLiquid(ctx, x, y, level, time, reducedMotion);
    if (overflowing) drawOverflow(ctx, x, y, time, reducedMotion);
    if (breaking) drawBreakthrough(ctx, x, y, breakthroughAge, reducedMotion);
  };
}
