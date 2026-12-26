import {clamp, polygon} from '../engine/pixels.js';

// Dấu báo đòn dưới đất của yêu thú trong các cảnh đánh theo đợt.
const tau = Math.PI * 2;
const edge = '#ffb15c', fill = '#ff6a24';

function circle(g, {tx, ty, radius}, t, after) {
  g.globalAlpha = 1 - after;
  g.beginPath();
  g.arc(tx, ty, radius, 0, tau);
  g.fillStyle = fill + '2e';
  g.fill();
  g.lineWidth = 2;
  g.strokeStyle = edge + 'd0';
  g.stroke();
  g.beginPath();
  g.arc(tx, ty, radius * t, 0, tau);
  g.fillStyle = fill + '48';
  g.fill();
}

// Vùng nện quanh thân: ba vòng sóng dồn ra ngoài.
function slam(g, a, t, after, still) {
  circle(g, a, t, after);
  g.strokeStyle = '#ffe2a0';
  for (let i = 0; i < 3; i++) {
    const u = still ? (i + 1) / 3 : (a.age * 1.3 + i / 3) % 1;
    g.globalAlpha = (1 - after) * Math.sin(u * Math.PI) * .8;
    g.beginPath();
    g.arc(a.tx, a.ty, a.radius * u, 0, tau);
    g.stroke();
  }
}

function lane(g, a, t, after, still) {
  const length = Math.hypot(a.tx - a.x, a.ty - a.y), r = a.radius;
  const run = a.travel ? clamp((a.age - a.windup) / a.travel, 0, 1) * length : 0;
  g.globalAlpha = 1 - after;
  g.translate(a.x, a.y);
  g.rotate(Math.atan2(a.ty - a.y, a.tx - a.x));
  const capsule = (from, to) => {
    g.beginPath();
    g.arc(to, 0, r, -Math.PI / 2, Math.PI / 2);
    g.arc(from, 0, r, Math.PI / 2, Math.PI * 1.5);
    g.closePath();
  };
  capsule(run, length);
  g.fillStyle = fill + '2e';
  g.fill();
  g.lineWidth = 2;
  g.strokeStyle = edge + 'd0';
  g.stroke();
  if (t < 1) {
    capsule(0, length * t);
    g.fillStyle = fill + '44';
    g.fill();
  }
  const shift = still ? 14 : a.age * 90 % 28;
  for (let x = run + shift; x < length; x += 28) polygon(g, '#ffe3a6b0', [[x - 6, -r * .5], [x + 4, 0], [x - 6, r * .5], [x - 2, 0]]);
}

// Luồng chạy suốt sân: hai mép thẳng, sáng dần theo hướng đòn sắp quét qua.
function row(g, a, t, after, still) {
  const length = Math.hypot(a.tx - a.x, a.ty - a.y), r = a.radius;
  g.globalAlpha = 1 - after;
  g.translate(a.x, a.y);
  g.rotate(Math.atan2(a.ty - a.y, a.tx - a.x));
  g.fillStyle = fill + '2a';
  g.fillRect(-r * .4, -r + 1, length + r * .8, r * 2 - 2);
  g.fillStyle = fill + '4a';
  g.fillRect(-r * .4, -r + 1, (length + r * .8) * t, r * 2 - 2);
  g.fillStyle = edge + 'd0';
  g.fillRect(-r * .4, -r + 1, length + r * .8, 2);
  g.fillRect(-r * .4, r - 3, length + r * .8, 2);
  const shift = still ? 22 : a.age * 120 % 44;
  for (let x = shift; x < length; x += 44) polygon(g, '#ffe3a6b0', [[x - 9, -r * .42], [x + 6, 0], [x - 9, r * .42], [x - 3, 0]]);
}

// Vành khăn: chỗ sát thân và chỗ ra hẳn ngoài đều an toàn.
function ring(g, {tx, ty, radius, inner}, t, after) {
  g.globalAlpha = 1 - after;
  const hollow = far => {
    g.beginPath();
    g.arc(tx, ty, far, 0, tau);
    g.moveTo(tx + inner, ty);
    g.arc(tx, ty, inner, 0, tau, true);
  };
  hollow(radius);
  g.fillStyle = fill + '2e';
  g.fill();
  g.lineWidth = 2;
  g.strokeStyle = edge + 'd0';
  g.stroke();
  hollow(inner + (radius - inner) * t);
  g.fillStyle = fill + '48';
  g.fill();
  g.beginPath();
  g.arc(tx, ty, inner - 5, 0, tau);
  g.strokeStyle = '#a5f0c4c0';
  g.stroke();
}

export function drawThreats(g, attacks, still) {
  for (const a of attacks) {
    if (a.cancelled || a.age < 0) continue;
    const t = clamp(a.age / a.windup, 0, 1), after = clamp((a.age - a.windup - (a.travel ?? 0)) / .24, 0, 1);
    if (after >= 1) continue;
    g.save();
    if (a.skill === 'rush' || a.skill === 'spit') lane(g, a, t, after, still);
    else if (a.skill === 'slam') slam(g, a, t, after, still);
    else if (a.skill === 'ring') ring(g, a, t, after);
    else if (a.skill === 'row') row(g, a, t, after, still);
    else circle(g, a, t, after);
    g.restore();
  }
}
