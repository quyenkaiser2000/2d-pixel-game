import {caldera} from './fortifications.js';
import {canvas, ellipse, pixel, polygon, randomFrom} from '../engine/pixels.js';
import {magmaSlab} from './magma-stage.js';

// Lòng núi Dung Nham: phiến bazan nổi giữa hồ dung nham, vách núi và ba dòng dung nham đổ ở phía bắc.
export const area = {left:-260, top:-190, width:1480, height:920};
const density = 2, tau = Math.PI * 2, {x:cx, y:cy, rx, ry} = magmaSlab;
const falls = [[118, 46], [566, 34], [862, 58]], shore = 84;

// Mép phiến đá lởm chởm nhưng cố định, luôn nằm ngoài vùng đi được.
const edge = Array.from({length:72}, (_, i) => {
  const a = i / 72 * tau, rough = 1 + .035 * Math.sin(a * 5 + 1) + .025 * Math.sin(a * 11) + .014 * Math.sin(a * 23 + 2);
  return [cx + Math.cos(a) * rx * rough, cy + Math.sin(a) * ry * rough];
});
const trace = (g, points, dy = 0) => {
  g.beginPath();
  points.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y + dy));
  g.closePath();
};

function lava(g, random) {
  const pool = g.createLinearGradient(0, shore, 0, area.top + area.height);
  for (const [t, color] of [[0, '#b63512'], [.25, '#e0591a'], [.6, '#c9410f'], [1, '#7a1d0c']]) pool.addColorStop(t, color);
  g.fillStyle = pool;
  g.fillRect(area.left, shore, area.width, area.height);
  for (let i = 0; i < 900; i++) {
    const y = shore + random() * 660, r = 8 + random() * 46;
    g.globalAlpha = .08 + random() * .16;
    ellipse(g, ['#ff9a2c', '#ffcf5a', '#8c2109'][i % 3], area.left + random() * area.width, y, r, r * .26);
  }
  g.globalAlpha = 1;
  // Vỏ đá nguội trôi trên mặt dung nham.
  for (let i = 0; i < 150; i++) {
    const x = area.left + random() * area.width, y = shore + 26 + random() * 620, r = 10 + random() * 34, turns = 7 + i % 3;
    const points = Array.from({length:turns}, (_, k) => { const a = k / turns * tau, far = r * (.7 + random() * .4); return [x + Math.cos(a) * far, y + Math.sin(a) * far * .42]; });
    polygon(g, '#ffb03d66', points.map(([px, py]) => [x + (px - x) * 1.13, y + (py - y) * 1.2]));
    polygon(g, i % 2 ? '#3a1712' : '#4a1e14', points);
    polygon(g, '#7a3a2055', points.map(([px, py]) => [x + (px - x) * .7 - 1, y + (py - y) * .6 - 1]));
  }
}

function crater(g, random) {
  const rock = g.createLinearGradient(0, area.top, 0, shore + 20);
  rock.addColorStop(0, '#0f0a0e');
  rock.addColorStop(.6, '#2a1a1c');
  rock.addColorStop(1, '#5b2a1e');
  const rim = [[area.left, area.top]];
  for (let x = area.left; x <= area.left + area.width; x += 26) rim.push([x, shore + 8 + Math.sin(x * .021) * 12 + random() * 16]);
  rim.push([area.left + area.width, area.top]);
  polygon(g, rock, rim);
  for (let i = 0; i < 210; i++) {
    const x = area.left + random() * area.width, y = area.top + random() * (shore - area.top - 6), w = 8 + random() * 26, h = 20 + random() * 60;
    polygon(g, ['#3b2425', '#1b1115', '#4b2c28'][i % 3] + '9c', [[x - w, y + h], [x - w * .7, y], [x + w * .2, y - h * .3], [x + w, y + h * .5], [x + w * .6, y + h]]);
    polygon(g, '#7a463655', [[x - w * .7, y], [x + w * .2, y - h * .3], [x + w * .1, y - h * .2], [x - w * .6, y + 5]]);
  }
}

// Cột bazan sáu cạnh ở mép phiến đá.
function column(g, x, y, r, tall, tone) {
  const hex = up => Array.from({length:6}, (_, i) => [x + Math.cos(i / 6 * tau) * r, y - up + Math.sin(i / 6 * tau) * r * .5]);
  const roof = hex(tall), foot = hex(0);
  polygon(g, '#171116', [roof[0], roof[1], roof[2], roof[3], foot[3], foot[2], foot[1], foot[0]]);
  polygon(g, `rgb(${58 + tone},${47 + tone},${52 + tone})`, [roof[1], roof[2], foot[2], foot[1]]);
  polygon(g, `rgb(${84 + tone},${69 + tone},${70 + tone})`, [roof[2], roof[3], foot[3], foot[2]]);
  polygon(g, `rgb(${104 + tone},${88 + tone},${88 + tone})`, roof);
  polygon(g, `rgb(${134 + tone},${114 + tone},${108 + tone})`, roof.map(([px, py]) => [x + (px - x) * .66 - 1, y - tall + (py - y + tall) * .6 - .6]));
}

function platform(g, random) {
  for (let i = 30; i >= 0; i -= 2) {
    trace(g, edge, i);
    g.fillStyle = i > 25 ? '#ff9430' : i > 20 ? '#8f2d14' : i % 6 ? '#241a20' : '#3b2a2e';
    g.fill();
  }
  g.save();
  trace(g, edge);
  g.clip();
  g.fillStyle = '#4a3d43';
  g.fillRect(cx - rx - 40, cy - ry - 40, rx * 2 + 80, ry * 2 + 80);
  // Mặt đá là đầu các cột bazan, khít nhau như tổ ong.
  const r = 23, wide = r * 1.5, tall = r * .87;
  for (let column = -14; column <= 14; column++) for (let row = -11; row <= 11; row++) {
    const x = cx + column * wide, y = cy + (row * 2 + (column & 1)) * tall * .8, shade = (random() - .5) * 20 + (random() < .1 ? -14 : 0);
    const hex = far => Array.from({length:6}, (_, i) => [x + Math.cos(i / 6 * tau) * r * far, y + Math.sin(i / 6 * tau) * r * far * .8]);
    polygon(g, `rgb(${50 + shade * .4},${39 + shade * .4},${44 + shade * .4})`, hex(1));
    polygon(g, `rgb(${98 + shade},${83 + shade},${86 + shade})`, hex(.93));
    polygon(g, `rgb(${112 + shade},${96 + shade},${97 + shade})`, hex(.78).map(([px, py]) => [px - .8, py - 1]));
    for (let i = 0; i < 9; i++) pixel(g, x + (random() - .5) * r * 1.3, y + (random() - .5) * r, 1 + random() * 4, 1, i % 2 ? '#f3dccd1f' : '#120b0f3a');
  }
  g.restore();
  g.lineWidth = 3;
  trace(g, edge);
  g.strokeStyle = '#c39a86aa';
  g.stroke();
}

// Khe nứt tỏa từ mép vào, sáng dần theo pha.
const seams = (() => {
  const random = randomFrom(6071);
  return Array.from({length:17}, (_, i) => {
    let a = i / 17 * tau + random() * .2, far = 1.02;
    const points = [];
    for (let k = 0; k < 7; k++) {
      points.push([cx + Math.cos(a) * rx * far, cy + Math.sin(a) * ry * far]);
      a += (random() - .5) * .22;
      far -= .05 + random() * .06;
    }
    return points;
  });
})();

let court;
function sheet() {
  if (court) return court;
  court = canvas(area.width * density, area.height * density);
  const g = court.getContext('2d'), random = randomFrom(5519);
  g.scale(density, density);
  g.translate(-area.left, -area.top);
  lava(g, random);
  crater(g, random);
  platform(g, random);
  const dim = g.createRadialGradient(cx, cy, 330, cx, cy, 860);
  dim.addColorStop(0, '#12060800');
  dim.addColorStop(1, '#120608d8');
  g.fillStyle = dim;
  g.fillRect(area.left, area.top, area.width, area.height);
  caldera(g);
  return court;
}

// heat: độ nóng của phiến đá, 0–1.
export function drawMagmaCourt(g, time, still, heat) {
  g.fillStyle = '#160a0b';
  g.fillRect(-700, -600, 2400, 1800);
  g.imageSmoothingEnabled = true;
  g.drawImage(sheet(), area.left, area.top, area.width, area.height);
  g.save();
  for (const [i, [x, wide]] of falls.entries()) {
    const pour = g.createLinearGradient(0, area.top, 0, shore + 26);
    pour.addColorStop(0, '#8e2410');
    pour.addColorStop(.6, '#ef6d1c');
    pour.addColorStop(1, '#ffd36a');
    polygon(g, pour, [[x - wide * .34, area.top], [x + wide * .3, area.top], [x + wide * .5, shore + 24], [x - wide * .52, shore + 24]]);
    g.fillStyle = '#fff0b0';
    for (let k = 0; k < 12; k++) {
      const t = still ? k / 12 : (time * (.42 + k % 3 * .06) + k * .29 + i * .1) % 1;
      g.globalAlpha = .5 * Math.sin(t * Math.PI);
      g.fillRect(x + (k * 29 % wide - wide / 2) * .72, area.top + t * (shore - area.top), 2.4, 20 + k % 4 * 8);
    }
    g.globalAlpha = .75;
    ellipse(g, '#ffd97a', x, shore + 25, wide * .8, 7);
    g.globalAlpha = 1;
  }
  // Gợn sáng trên mặt dung nham.
  for (let i = 0; i < 70; i++) {
    const y = shore + 34 + i * 83.7 % 590, x = area.left + (((i * 197.3 + (still ? 0 : time * (6 + i % 4 * 3))) % area.width) + area.width) % area.width;
    if (((x - cx) / (rx + 26)) ** 2 + ((y - cy - 12) / (ry + 30)) ** 2 < 1) continue;
    g.globalAlpha = .18 + .26 * (still ? .5 : .5 + .5 * Math.sin(time * 1.6 + i * 1.3));
    ellipse(g, i % 3 ? '#ffb340' : '#fff0a8', x, y, 14 + i % 6 * 6, 2.2);
  }
  const beat = still ? .7 : .62 + .38 * Math.sin(time * 2.2);
  g.lineCap = g.lineJoin = 'round';
  for (const [i, points] of seams.entries()) {
    const shown = Math.max(2, Math.round(points.length * Math.min(1, .3 + heat * (.75 + i % 3 * .12))));
    for (const [width, color, alpha] of [[7, '#ff5a14', .22], [3, '#ff8a24', .8], [1.2, '#ffe28a', 1]]) {
      g.globalAlpha = alpha * (.35 + heat * .65) * beat;
      g.lineWidth = width;
      g.strokeStyle = color;
      g.beginPath();
      points.slice(0, shown).forEach(([x, y], k) => g[k ? 'lineTo' : 'moveTo'](x, y));
      g.stroke();
    }
  }
  g.restore();
}

// Cột đá ở mép bắc và nam phiến đá.
export const columns = [[136, 262, 22, 34, 4], [168, 226, 19, 52, -6], [206, 196, 20, 30, 2], [762, 198, 21, 40, -4], [800, 230, 19, 58, 4], [832, 270, 21, 30, -2], [196, 508, 20, 22, 0], [772, 504, 22, 26, 3]];
export const drawColumn = (g, [x, y, r, tall, tone]) => {
  ellipse(g, '#0e080a88', x + 4, y + 5, r * 1.2, r * .55);
  column(g, x, y, r, tall, tone);
};

// Tàn lửa bay lên khắp lòng núi.
export function drawEmbers(g, time, still, heat) {
  g.save();
  const count = Math.round(46 + heat * 50);
  for (let i = 0; i < count; i++) {
    const t = still ? i * .37 % 1 : (time * (.1 + i % 5 * .03) + i * .37) % 1, sway = still ? 0 : Math.sin(time * 1.4 + i) * 12;
    g.globalAlpha = Math.sin(t * Math.PI) * .85;
    g.fillStyle = i % 4 ? '#ff9a32' : '#ffe69a';
    const size = 1.4 + i % 3 * .7;
    g.fillRect(area.left + 120 + i * 151.3 % (area.width - 240) + sway, 700 - t * 760, size, size);
  }
  g.restore();
}
