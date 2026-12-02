import { pixel, polygon } from '../engine/pixels.js';

const cycle = time => time - Math.floor(time);
const turn = Math.PI * 2;

function tungMoc(ctx, length, time, reduced) {
  const alpha = ctx.globalAlpha;
  for (let i = 0; i < (reduced ? 1 : 3); i++) {
    const age = reduced ? .65 : cycle(time * .72 + (i + .55) / 3);
    const side = i === 1 ? -1 : 1;
    const x = length * (.44 + age * .6);
    const y = side * (5 + age * 7);
    const lean = side * (1 + Math.sin(age * Math.PI));
    ctx.globalAlpha = alpha * (reduced ? .77 : Math.sin(age * Math.PI) ** .65);
    polygon(ctx, '#473820', [[x - 3, y], [x - 1, y - 2], [x + 3.8, y - lean],
      [x + 2, y + 1.6], [x - 1, y + 2]]);
    polygon(ctx, '#ffd369', [[x - 2.2, y], [x - .6, y - 1.2], [x + 2.7, y - lean],
      [x + 1.4, y + .8], [x - .6, y + 1.1]]);
    pixel(ctx, x + 1.2, y - .5, 1, 1, '#c6ec9d');
  }
}

function thanhPhong(ctx, length, time, reduced) {
  const alpha = ctx.globalAlpha;
  ctx.lineCap = 'round';
  for (let i = 0; i < (reduced ? 1 : 2); i++) {
    const phase = time * turn * .9 + i * Math.PI;
    const side = i === 0 ? 1 : -1;
    const x = length * (i === 0 ? .83 : .58) + Math.sin(phase) * 2.4;
    const y = side * (6.5 + Math.sin(phase + 1.3) * 1.5);
    const reach = reduced ? 4 : 7 - i;
    ctx.globalAlpha = alpha * (reduced ? .67 : .76 + Math.cos(phase) * .2);
    ctx.beginPath();
    ctx.moveTo(x - reach, y - side);
    ctx.quadraticCurveTo(x - reach * .55, y + side * 3, x, y);
    ctx.quadraticCurveTo(x + reach * .68, y - side * 3, x + reach, y - side * .4);
    ctx.lineWidth = 2.3;
    ctx.strokeStyle = '#234a40';
    ctx.stroke();
    ctx.lineWidth = 1.05;
    ctx.strokeStyle = '#80e8bd';
    ctx.stroke();
  }
}

function hanSuong(ctx, length, time, reduced) {
  const alpha = ctx.globalAlpha;
  for (let i = 0; i < (reduced ? 1 : 3); i++) {
    const age = reduced ? .6 : cycle(time * .58 + (i + .56) / 3);
    const side = i === 1 ? -1 : 1;
    const x = length * (.6 + age * .35) - i * 2.3;
    const y = side * (5 + age * 9);
    const height = i === 0 && !reduced ? 4.1 : 2.7;
    ctx.globalAlpha = alpha * (reduced ? .73 : Math.sin(age * Math.PI) ** .58);
    polygon(ctx, '#295b80', [[x - .5, y - height], [x + 2.4, y - .7],
      [x + .4, y + height], [x - 2.2, y + 1]]);
    polygon(ctx, '#a7e7ff', [[x - .35, y - height + 1], [x + 1.25, y - .4],
      [x + .3, y + height - 1], [x - 1.25, y + .75]]);
    pixel(ctx, x - .45, y - 1, 1, 1, '#f2fdff');
  }
}

function nguyetHoa(ctx, length, time, reduced) {
  const phase = time * turn * .69;
  const x = length * .86 + Math.sin(phase) * 2.2;
  const y = 8 + Math.cos(phase) * 1.6;
  const alpha = ctx.globalAlpha;
  const size = reduced ? .72 : 1;
  ctx.globalAlpha = alpha * (reduced ? .72 : .86 + Math.cos(phase + .4) * .14);
  ctx.beginPath();
  ctx.moveTo(x + 3.7 * size, y - 4.6 * size);
  ctx.quadraticCurveTo(x - 4.6 * size, y - 5.6 * size, x - 4.2 * size, y + .8 * size);
  ctx.quadraticCurveTo(x - 3.1 * size, y + 7 * size, x + 4.3 * size, y + 2.6 * size);
  ctx.quadraticCurveTo(x - .5 * size, y + 3.5 * size, x - .35 * size, y - .8 * size);
  ctx.quadraticCurveTo(x + .4 * size, y - 3.3 * size, x + 3.7 * size, y - 4.6 * size);
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#523569';
  ctx.stroke();
  ctx.fillStyle = '#d2a3ff';
  ctx.fill();

  if (!reduced) {
    const starX = length * .54 - Math.sin(phase) * 2;
    const starY = -6 - Math.cos(phase) * 2;
    const height = 1.5 + .7 * Math.sin(phase + .8);
    ctx.globalAlpha = alpha * (.76 + Math.sin(phase) * .2);
    polygon(ctx, '#ecd9ff', [[starX - 1.5, starY], [starX, starY - height],
      [starX + 1.5, starY], [starX, starY + height]]);
  }
}

const auras = new Map([
  ['hoang-ha-weapon', {draw:tungMoc, light:'#f1ad4e'}],
  ['hoang-trung-weapon', {draw:thanhPhong, light:'#68cdae'}],
  ['hoang-thuong-weapon', {draw:hanSuong, light:'#69cfff'}],
  ['hoang-cuc-weapon', {draw:nguyetHoa, light:'#c891ff'}]
]);

export function createEquippedSwordAura(ctx) {
  return function draw(weaponId, gripX, gripY, tipX, tipY, timeSeconds, reducedMotion) {
    const aura = auras.get(weaponId);
    if (!aura) return;
    const dx = tipX - gripX;
    const dy = tipY - gripY;
    const length = Math.hypot(dx, dy);
    if (length < 1) return;

    ctx.save();
    ctx.transform(dx / length, dy / length, -dy / length, dx / length, gripX, gripY);
    const alpha = ctx.globalAlpha;
    ctx.globalAlpha = alpha * (reducedMotion ? .15 : .24);
    ctx.strokeStyle = aura.light;
    ctx.lineCap = 'round';
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(length * .28, 0);
    ctx.lineTo(length * .96, 0);
    ctx.stroke();
    ctx.globalAlpha = alpha;
    aura.draw(ctx, length, reducedMotion ? 0 : timeSeconds, reducedMotion);
    ctx.restore();
  };
}
