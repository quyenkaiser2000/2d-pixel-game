import {playCombatCue} from '../effects/combat-sound.js';
import {drawSpiritHammer,drawSpiritForgeImpact,preloadHuntIllustration} from '../effects/hunt-appearance.js';
import {drawSparkTrail, fly, flyV} from './forge-spark-motion.js';

const width = 480, height = 340;
const strikeX = 190, strikeY = 231;
const strikePhase = .58;
const impactAngle = .16;
const hammerScaleWidth = 342;
const hammerParts = [
  {start:0, end:.18, scale:1},
  {start:.18, end:.70, scale:.38},
  {start:.70, end:1, scale:.82}
];
const hammerWidth = hammerParts.reduce((sum, {start, end, scale}) =>
  sum + (end - start) * scale * hammerScaleWidth, 0);

const anvil = loadArt('forge-anvil.webp');
const hammer = loadArt('forge-hammer.webp');

function loadArt(name) {
  const image = new Image();
  image.src = new URL(`../../assets/ui/${name}`, import.meta.url).href;
  return image;
}

function glow(ctx, x, y, radius, color) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, 'transparent');
  ctx.fillStyle = gradient;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function polygon(ctx, points, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const [x, y] of points.slice(1)) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();
}

function drawAnvil(ctx, flash) {
  ctx.clearRect(0, 0, width, height);
  ctx.save();
  ctx.translate(strikeX, strikeY + 84);
  ctx.scale(1, .12);
  glow(ctx, 0, 0, 138, '#090a0bc7');
  ctx.restore();
  if (anvil.naturalWidth) ctx.drawImage(anvil, strikeX - 106, strikeY - 4);
  if (flash) glow(ctx, strikeX, strikeY, 105, `rgba(255, 144, 56, ${flash * .32})`);
}

function drawBillet(ctx, flash) {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  glow(ctx, strikeX, strikeY + 2, 38 + flash * 22, '#f288386a');
  ctx.restore();
  polygon(ctx, [[strikeX - 32, strikeY + 3], [strikeX - 24, strikeY - 4],
    [strikeX + 24, strikeY - 5], [strikeX + 32, strikeY], [strikeX + 25, strikeY + 5],
    [strikeX - 23, strikeY + 7]], '#452724');
  polygon(ctx, [[strikeX - 29, strikeY + 2], [strikeX - 22, strikeY - 5],
    [strikeX + 22, strikeY - 5], [strikeX + 29, strikeY - 1], [strikeX + 23, strikeY + 3],
    [strikeX - 23, strikeY + 4]], '#d87432');
  const orange = ctx.createLinearGradient(0, strikeY - 4, 0, strikeY + 1);
  orange.addColorStop(0, flash > .35 ? '#fff3c1' : '#ffca77');
  orange.addColorStop(1, '#ee9345');
  polygon(ctx, [[strikeX - 24, strikeY + 1], [strikeX - 18, strikeY - 4],
    [strikeX + 20, strikeY - 4], [strikeX + 25, strikeY - 1]], orange);
}

function hammerAngle(phase) {
  const raised = .94;
  const release = strikePhase + .035;
  if (phase < .30) return .68 + (raised - .68) * Math.sin(phase / .30 * Math.PI / 2);
  if (phase < strikePhase) return raised - (raised - impactAngle) * ((phase - .30) / (strikePhase - .30)) ** 2;
  const rebound = Math.max(0, (phase - release) / (1 - release));
  return impactAngle + .52 * Math.sin(rebound * Math.PI / 2);
}

function drawHammer(ctx, angle, flash, spiritHammer) {
  if (!spiritHammer && !hammer.naturalWidth) return;
  const drawHeight = hammer.naturalWidth ? hammerScaleWidth * hammer.naturalHeight / hammer.naturalWidth : 103;
  const gripX = hammerWidth * .91, gripY = drawHeight * .51;
  const faceX = hammerScaleWidth * .07 - gripX, faceY = drawHeight * .99 - gripY;
  const cosine = Math.cos(impactAngle), sine = Math.sin(impactAngle);
  const pivotX = strikeX - faceX * cosine + faceY * sine;
  const pivotY = strikeY - 4 - faceX * sine - faceY * cosine;
  ctx.save();
  ctx.translate(pivotX, pivotY);
  ctx.rotate(angle);
  ctx.shadowColor = '#080608b3';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 5;
  if (spiritHammer) {
    ctx.translate(faceX,faceY);
    drawSpiritHammer(ctx);
  } else {
    let x = -gripX;
    for (const {start, end, scale} of hammerParts) {
      const fraction = end - start;
      const segmentWidth = fraction * hammerScaleWidth * scale;
      ctx.drawImage(hammer, start * hammer.naturalWidth, 0, fraction * hammer.naturalWidth, hammer.naturalHeight,
        x, -gripY, segmentWidth, drawHeight);
      x += segmentWidth;
    }
  }
  ctx.restore();
  if (flash) {
    ctx.save();
    ctx.globalAlpha = flash * .5;
    glow(ctx, strikeX, strikeY - 2, 25, '#ffb14daa');
    ctx.restore();
  }
}

function drawSparks(ctx, age, beatIndex) {
  if (age < 0 || age > 470) return;
  const time = age / 1000;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let index = 0; index < 32; index++) {
    const seed = index + beatIndex * 53;
    const vx = ((seed * 131) % 173 - 86) * 6.8;
    const vy = -125 - (seed * 89) % 101 * 5;
    const lifespan = 190 + seed * 47 % 280;
    if (age >= lifespan) continue;
    const [x, y] = fly(strikeX + seed % 11 - 5, strikeY, vx, vy, time, 1220, 3.1);
    const [dx, dy] = flyV(vx, vy, time, 1220, 3.1);
    drawSparkTrail(ctx, x, y, dx, dy, 1 - age / lifespan, seed % 6 === 0 ? 2.5 : 1.15);
  }
  ctx.restore();
}

export function drawForgeStrike(ctx,elapsed,beat,spiritHammer=false,reducedMotion=false) {
  const step = Math.min(2, Math.floor(elapsed / beat));
  const phase = Math.min(1, elapsed / beat - step);
  const age = (phase - strikePhase) * beat;
  const flash = age < 0 ? 0 : Math.max(0, 1 - age / 135) ** 2;
  drawAnvil(ctx, flash);
  drawBillet(ctx, flash);
  drawHammer(ctx, hammerAngle(phase), flash, spiritHammer);
  if (flash > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = flash;
    glow(ctx, strikeX, strikeY, 42, '#ffd297ac');
    ctx.fillStyle = '#fff5cc';
    ctx.fillRect(strikeX - 7, strikeY - 2, 14, 3);
    ctx.restore();
  }
  if (!reducedMotion) {
    if (step > 0) drawSparks(ctx, age + beat, step - 1);
    drawSparks(ctx, age, step);
  }
  if (spiritHammer) drawSpiritForgeImpact(ctx,strikeX,strikeY,age,elapsed,reducedMotion);
}

export function playForgeStriking(canvas, duration, reducedMotion = false, spiritHammer = false) {
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  const start = performance.now();
  const beat = duration / 3;
  const draw=elapsed=>drawForgeStrike(ctx,elapsed,beat,spiritHammer,reducedMotion);
  let animation, stopped = false;
  const blows=[0,1,2].map(i=>setTimeout(()=>playCombatCue('forge-hammer'),(i+strikePhase)*beat));

  function frame(now) {
    const elapsed = Math.max(0, now - start);
    draw(Math.min(duration, elapsed));
    if (elapsed < duration) animation = requestAnimationFrame(frame);
  }

  draw(reducedMotion ? beat * .28 : 0);
  if (reducedMotion) {
    const hammerReady=spiritHammer?preloadHuntIllustration('bua-ren-linh-hoa'):hammer.decode();
    void Promise.allSettled([anvil.decode(),hammerReady]).then(() => {
      if (!stopped) draw(beat * .28);
    });
  } else animation = requestAnimationFrame(frame);
  return () => {
    stopped = true;
    blows.forEach(clearTimeout);
    if (animation !== undefined) cancelAnimationFrame(animation);
  };
}
