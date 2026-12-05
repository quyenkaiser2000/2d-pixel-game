import { clamp, ellipse } from '../../engine/pixels.js';

const orbits = [
  {height:98, radius:39, tilt:-.16}, // Kim
  {height:83, radius:49, tilt:.14},  // Mộc
  {height:68, radius:54, tilt:-.20}, // Thủy
  {height:53, radius:49, tilt:.12},  // Hỏa
  {height:38, radius:40, tilt:-.13}  // Thổ
];
const skySmoke = orbits.length;
const turn = Math.PI * 2;
const releaseAt = 1.22;
export const awakeningDuration = 2.75;

function drawSmoke(ctx, atlas, element, radius, depth, angle, opacity) {
  if (!atlas?.naturalWidth || opacity <= 0) return;
  const tile = atlas.naturalHeight;
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.imageSmoothingEnabled = true;
  ctx.scale(1, depth);
  ctx.rotate(angle);
  const sourceX = element * tile;
  ctx.drawImage(atlas, sourceX, 0, tile, tile, -radius, -radius, radius * 2, radius * 2);
  // Reuse the smoke alpha for the emitted light so the fringes stay soft.
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = opacity * .15;
  ctx.drawImage(atlas, sourceX, 0, tile, tile, -radius, -radius, radius * 2, radius * 2);
  ctx.restore();
}

// The leading arc and its dimmer reverse complete the halo without a hard seam.
function drawHalo(ctx, atlas, radius, depth, angle, opacity) {
  drawSmoke(ctx, atlas, skySmoke, radius, depth, angle + Math.PI, opacity * .72);
  drawSmoke(ctx, atlas, skySmoke, radius, depth, angle, opacity);
}

function drawOrbit(ctx, atlas, element, orbit, angle, lift, front, charge, awakened) {
  const {height, radius, tilt} = orbit;
  const size = radius * 1.18 + charge * 5;
  ctx.save();
  ctx.translate(0, lift - height);
  ctx.rotate(tilt);
  // Clip in the orbit's own plane so the ribbon passes behind the stone.
  ctx.beginPath();
  ctx.rect(-size, front ? 0 : -size, size * 2, size);
  ctx.clip();
  drawSmoke(ctx, atlas, element, size, .41, angle, .76 + charge * .21 + (awakened ? .03 : 0));
  ctx.restore();
}

function drawGathering(ctx, atlas, clock, strength, reducedMotion) {
  const light = ctx.createRadialGradient(0, -73, 4, 0, -73, 88);
  light.addColorStop(0, '#efffe3e8');
  light.addColorStop(.33, '#99ffd09e');
  light.addColorStop(.67, '#47ffd74a');
  light.addColorStop(1, '#47ffd700');
  ctx.globalAlpha = strength * (reducedMotion ? .42 : .69);
  ctx.fillStyle = light;
  ctx.fillRect(-88, -161, 176, 176);
  drawHalo(ctx, atlas, 74 - strength * 9, .35, clock * .52, .30 + strength * .34);
}

export function drawSpiritStone(ctx, sprite, smoke, x, y, time, reducedMotion, awakened, age) {
  if (!sprite?.naturalWidth) return;
  const clock = reducedMotion ? 0 : time;
  const progress = age === undefined ? 0 : age / awakeningDuration;
  const charge = age === undefined ? 0 : age < releaseAt ? (age / releaseAt) ** .65 :
    Math.max(0, 1 - (age - releaseAt) / (awakeningDuration - releaseAt));
  const boost = reducedMotion ? 0 : turn * 2 * progress * progress * (3 - 2 * progress);
  const lift = Math.sin(clock * 1.65) * 4 - charge * (reducedMotion ? 0 : 10);
  const height = 106;
  const width = height * sprite.naturalWidth / sprite.naturalHeight;

  ctx.save();
  ctx.translate(x, y);
  ellipse(ctx, '#31584e43', 0, 0, 31, 11);
  ellipse(ctx, '#c2ffd438', 0, -1, 23, 8);
  if (age !== undefined) drawGathering(ctx, smoke, clock, charge, reducedMotion);
  for (const front of [false, true]) {
    if (front) {
      ctx.globalAlpha = 1;
      if (charge > 0) ctx.filter = `brightness(${1 + charge * .52}) saturate(${1 + charge * .25})`;
      ctx.drawImage(sprite, -width / 2, -height - 22 + lift, width, height);
      if (charge > 0) ctx.filter = 'none';
    }
    for (const [index, orbit] of orbits.entries()) {
      const angle = .58 + clock * (1.12 + index * .015) + boost + index * turn / orbits.length;
      drawOrbit(ctx, smoke, index, orbit, angle, lift, front, charge, awakened);
    }
  }
  ctx.restore();
}

export function drawAwakeningSky(ctx, smoke, x, y, age, reducedMotion) {
  if (age < releaseAt) return;
  const p = clamp((age - releaseAt) / (awakeningDuration - releaseAt), 0, 1);
  const fade = Math.min(1, p * 10) * (1 - p) ** .7;
  const height = t => 78 + 420 * t ** 1.45;
  const radius = t => 28 + 69 * t;
  const head = reducedMotion ? -167 : -height(p);

  ctx.save();
  ctx.translate(x, y);
  const beam = ctx.createLinearGradient(-45, 0, 45, 0);
  beam.addColorStop(0, '#82ffd500');
  beam.addColorStop(.34, '#80ffd652');
  beam.addColorStop(.49, '#ebffe2ce');
  beam.addColorStop(.52, '#fff6c9ce');
  beam.addColorStop(.68, '#97ffd765');
  beam.addColorStop(1, '#82ffd500');
  ctx.globalAlpha = fade * (reducedMotion ? .38 : .72);
  ctx.fillStyle = beam;
  ctx.fillRect(-45, head, 90, -head - 67);

  if (!reducedMotion) {
    for (let i = 2; i >= 1; i--) {
      const trail = Math.max(0, p - i * .07);
      ctx.save();
      ctx.translate(0, -height(trail));
      drawHalo(ctx, smoke, radius(trail) * 1.22, .33, trail * 2, fade * (.56 - i * .16));
      ctx.restore();
    }
  }

  ctx.translate(0, head);
  const size = reducedMotion ? 56 : radius(p) * 1.24;
  drawHalo(ctx, smoke, size, .36, reducedMotion ? 0 : p * 2.3, fade);
  ctx.restore();
}

export function drawQuietSeat(ctx,x,y,hue) {
  ellipse(ctx,'#243c33a0',x,y+4,24,9);
  ellipse(ctx,'#75897a',x,y+1,23,10);
  ellipse(ctx,hue ?? '#a7ba96',x,y,19,8);
  ellipse(ctx,'#445c4c',x,y,13,5);
  ellipse(ctx,'#879d6d',x,y-1,10,4);
}
