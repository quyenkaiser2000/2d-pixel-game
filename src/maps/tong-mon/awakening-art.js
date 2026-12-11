import {drawSpiritSmoke as drawSmoke} from '../../effects/spirit-smoke.js';
import { clamp, detailLine, ellipse, pixel, polygon, randomFrom } from '../../engine/pixels.js';
import {arc,diamond,outline,wash} from './inlay-art.js';

const orbits = [
  {height:98, radius:39, tilt:-.16}, // Kim
  {height:83, radius:49, tilt:.14},  // Mộc
  {height:68, radius:54, tilt:-.20}, // Thủy
  {height:53, radius:49, tilt:.12},  // Hỏa
  {height:38, radius:40, tilt:-.13}  // Thổ
];
const skySmoke = orbits.length;
const turn = Math.PI * 2;
export const awakeningReleaseAt = 1.22;
export const awakeningDuration = 2.75;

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
  const charge = age === undefined ? 0 : age < awakeningReleaseAt ? (age / awakeningReleaseAt) ** .65 :
    Math.max(0, 1 - (age - awakeningReleaseAt) / (awakeningDuration - awakeningReleaseAt));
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

const columnTones=['#e0b270','#91d596','#86d9df','#e08f78','#c9a1d0'];

function awakeningFlash(age) {
  if(age===undefined || age<awakeningReleaseAt || age>=awakeningDuration) return 0;
  const progress=(age-awakeningReleaseAt)/(awakeningDuration-awakeningReleaseAt);
  return Math.min(1,progress/.09)*(1-progress)**1.1;
}

const random=randomFrom(85361);
const risingSparks=Array.from({length:45},(_,i)=>({start:random()*.54,life:.32+random()*.62,
  side:i%2?-1:1,spread:10+random()*47,lift:100+random()*416,phase:random()*turn,color:columnTones[i%5]}));

function columnShape(ctx,head,foot,width,color) {
  const rise=foot-head;
  polygon(ctx,color,[[0,head],[-width*.55,head+rise*.08],[-width*.77,foot-rise*.15],[-width,foot],
    [width,foot],[width*.82,foot-rise*.15],[width*.49,head+rise*.10]]);
}

export function drawAwakeningSky(ctx,smoke,x,y,age,reduced) {
  const strength=awakeningFlash(age);
  if(strength<=0) return;
  const elapsed=age-awakeningReleaseAt;
  const scatter=clamp((elapsed-.78)/.55,0,1);
  // A fast launch followed by a thin taper keeps the figure and stone readable.
  const rise=reduced?267:92+484*(1-(1-clamp(elapsed/.48,0,1))**3)+elapsed*40;
  const head=-rise,foot=-67-90*scatter,span=(17+Math.exp(-elapsed*8)*9)*(1-.73*scatter);
  ctx.save();
  ctx.translate(x,y);
  ctx.globalAlpha=strength*(reduced?.46:1);
  const glow=ctx.createLinearGradient(-62,0,62,0);
  glow.addColorStop(0,'#7ea2c900');
  glow.addColorStop(.25,'#83b4df31');
  glow.addColorStop(.42,'#7deccf6d');
  glow.addColorStop(.53,'#b5f2cf8a');
  glow.addColorStop(.71,'#98ccda52');
  glow.addColorStop(1,'#9a8eeb00');
  columnShape(ctx,head,foot,61,glow);
  columnShape(ctx,head,foot,span*1.24,'#91efd875');
  columnShape(ctx,head,foot,span*.77,'#c0ffe2aa');
  columnShape(ctx,head,foot,span*.31,'#fffadc');
  columnShape(ctx,head,foot,span*.13,'#ffffff');
  wash(ctx,0,foot-3,52,23,'#b7ffe082');
  if(!reduced) {
    for(const [strand,tone] of columnTones.entries()) {
      const points=[];
      for(let dy=foot;dy>=head+14;dy-=9) {
        const wave=(foot-dy)*.046-elapsed*15+strand*turn/5;
        points.push([Math.sin(wave)*(span*1.15+(foot-dy)*.029),dy]);
      }
      ctx.globalAlpha=strength*.62;
      outline(ctx,points,tone,1.25,false);
    }
    for(let i=0;i<4;i++) {
      const p=(elapsed-i*.12)/.74;
      if(p<=0 || p>=1) continue;
      const lift=78+(rise-82)*p;
      const radius=26+p*30;
      ctx.globalAlpha=strength*Math.sin(p*Math.PI)*.88;
      arc(ctx,0,-lift+1,radius,radius*.27,.07,Math.PI-.10,'#4e918d',1.6);
      arc(ctx,0,-lift,radius,radius*.27,.07,Math.PI-.10,'#dcffed',1.5);
      arc(ctx,0,-lift,radius,radius*.27,Math.PI+.24,turn-.15,'#9cdac6',1);
      const angle=p*2.5+i*.51;
      const rimX=Math.cos(angle)*radius,rimY=-lift+Math.sin(angle)*radius*.27;
      diamond(ctx,rimX,rimY,2.3,1.6,'#fff4ce');
    }
    for(const {start,life,side,spread,lift,phase,color} of risingSparks) {
      const p=(elapsed-start)/life;
      if(p<=0 || p>=1) continue;
      const px=side*spread*p+Math.sin(phase+p*4)*11,py=-78-lift*p*(.42+p*.58);
      if(py<head) continue;
      ctx.globalAlpha=Math.sin(p*Math.PI)*Math.min(1,(1.53-elapsed)*5);
      pixel(ctx,px,py,1,1+p*3,color);
      if(p>.47 && p<.68 && spread>44) diamond(ctx,px,py,2,4,'#ecffdf');
    }
    // The leading crown thins as it clears the hall and disappears into the sky.
    ctx.save();
    ctx.translate(0,head+17);
    drawSmoke(ctx,smoke,skySmoke,42,.30,elapsed*4,strength*.45);
    ctx.restore();
    ctx.globalAlpha=strength*Math.max(0,1-elapsed*1.7);
    wash(ctx,0,head+19,45,27,'#befce5a9');
    detailLine(ctx,0,head+4,0,head+24,'#fffbd7');
    diamond(ctx,0,head+16,6,11,'#efffe7');
  }
  ctx.restore();
}
