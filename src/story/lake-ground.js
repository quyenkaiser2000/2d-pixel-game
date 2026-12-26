import {canvas, clamp, ellipse, pixel, polygon, randomFrom} from '../engine/pixels.js';
import {drawLotus, drawShorePlants} from '../maps/lien-vu/foliage.js';

// Nền nước, bãi khô và lòng lạch cho các cảnh riêng trên Liên Vụ Đàm, cùng tông màu với bản đồ đầm.
const density = 2, step = 4, tau = Math.PI * 2;

function pathDistance(points, x, y) {
  let best = Infinity;
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1], [bx, by] = points[i];
    const dx = bx - ax, dy = by - ay;
    const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1);
    best = Math.min(best, Math.hypot(x - ax - dx * t, y - ay - dy * t));
  }
  return best;
}
const barDistance = ({x, y, rx, ry}, px, py) => Math.max(0, (Math.hypot((px - x) / rx, (py - y) / ry) - 1) * Math.min(rx, ry) * 1.3);

// Độ nông và độ sâu đổi chậm nên chỉ tính trên lưới thưa rồi nội suy.
function depthField({left, top, width, height, sandbars, channels, deeps}) {
  const columns = Math.ceil(width / step) + 2, rows = Math.ceil(height / step) + 2;
  const shoal = new Float32Array(columns * rows), deep = new Float32Array(columns * rows);
  for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
    const x = left + column * step, y = top + row * step, i = row * columns + column;
    let near = 110;
    for (const bar of sandbars) near = Math.min(near, barDistance(bar, x, y));
    shoal[i] = (1 - near / 110) ** 1.43;
    let drop = 0;
    for (const {path, width:wide = 15} of channels) drop = Math.max(drop, clamp(1.35 - pathDistance(path, x, y) / wide, 0, 1));
    for (const {x:cx, y:cy, rx, ry} of deeps) drop = Math.max(drop, clamp(1.7 - Math.hypot((x - cx) / rx, (y - cy) / ry), 0, 1));
    deep[i] = drop * drop * (3 - 2 * drop);
  }
  return {columns, shoal, deep};
}

function paintWater(area) {
  const {left, top, width, height} = area;
  const {columns, shoal, deep} = depthField(area);
  const sheet = canvas(width, height), g = sheet.getContext('2d');
  const image = g.createImageData(width, height), {data} = image;
  for (let py = 0; py < height; py++) {
    const y = py + top, row = Math.floor(py / step) * columns, fy = py % step / step;
    const swell = Math.cos(y * .008) * 2;
    for (let px = 0; px < width; px++) {
      const x = px + left, i = row + Math.floor(px / step), fx = px % step / step;
      const mix = field => (field[i] * (1 - fx) + field[i + 1] * fx) * (1 - fy) + (field[i + columns] * (1 - fx) + field[i + columns + 1] * fx) * fy;
      const shallow = mix(shoal), drop = mix(deep);
      const grain = (((Math.imul(x, 11699) ^ Math.imul(y, 31337) ^ Math.imul(x * y, 3121)) >>> 7) & 15) - 7;
      const silt = (Math.sin(x * .012 - y * .014) + Math.cos(y * .011 + x * .005)) * 3.15;
      const wave = Math.sin(y * .113 + Math.sin(x * .024) * 2.55 + Math.sin((x + y) * .012) * 1.47);
      const noise = Math.sin(x * .016 + swell) * 2 + Math.cos(y * .041 + x * .013) * 2;
      const ripple = Math.max(0, wave - .64) * shallow * 15, k = (py * width + px) * 4;
      data[k] = 49 + shallow * 47 - drop * 27 + silt * .65 + wave * 1.45 + ripple + noise + grain * .42;
      data[k + 1] = 104 + shallow * 27 - drop * 44 + silt + wave * 2.15 + ripple + noise + grain * .45;
      data[k + 2] = 103 - shallow * 5 - drop * 34 + silt * .8 + wave * 2.3 + ripple * .55 + noise * .68 + grain * .35;
      data[k + 3] = 255;
    }
  }
  g.putImageData(image, 0, 0);
  return sheet;
}

function ring({x, y, rx, ry}, size, seed) {
  return Array.from({length:52}, (_, i) => {
    const a = i / 52 * tau, wobble = size * (1 + .04 * Math.sin(a * 3 + seed) + .025 * Math.sin(a * 7 + seed * 2.3));
    return [x + Math.cos(a) * rx * wobble, y + Math.sin(a) * ry * wobble];
  });
}

// Bãi khô sáng hẳn so với nước, nhìn là biết đứng được.
function paintBar(g, bar, seed) {
  const random = randomFrom(9100 + seed * 71);
  const {x, y, rx, ry} = bar;
  for (const [size, color] of [[1.13, '#a9cdbb3d'], [1.07, '#48644f'], [1.02, '#6f7450'], [.95, '#958a5e'], [.84, '#ad9e6f'], [.62, '#bdae7f']]) {
    polygon(g, color, ring(bar, size, seed));
  }
  for (let i = 0; i < rx * 4; i++) {
    const a = random() * tau, r = Math.sqrt(random()) * .95;
    pixel(g, x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r, 1 + random() * 3, 1, ['#d9cb9a', '#8b7d52', '#7e8355', '#cbbb88'][i & 3]);
  }
  for (let i = 0; i < 9; i++) {
    const a = random() * tau, r = .35 + random() * .5, w = 2 + random() * 3;
    const px = x + Math.cos(a) * rx * r, py = y + Math.sin(a) * ry * r;
    ellipse(g, '#5c5a41', px, py + 1, w, w * .55);
    ellipse(g, '#8f957f', px, py, w, w * .55);
    ellipse(g, '#c3c7ad', px - w * .25, py - w * .15, w * .4, w * .2);
  }
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (1.08 + i / 9 * .84) + random() * .1;
    drawShorePlants(g, x + Math.cos(a) * rx * .96, y + Math.sin(a) * ry * .93, .42 + random() * .28, seed * 100 + i);
  }
}

// Dải bãi dài liền mạch: at(x) là giữa bãi, half là nửa bề rộng.
function paintBank(g, {at, half, from, to}, seed) {
  const random = randomFrom(9100 + seed * 71);
  const edge = (x, side) => half * (1 + .09 * Math.sin(x / 47 + side * 2 + seed) + .05 * Math.sin(x / 19 + side) + .03 * Math.sin(x / 9 + side * 3));
  const across = [];
  for (let x = from; x <= to; x += 10) across.push(x);
  for (const [grow, color] of [[15, '#a9cdbb3d'], [8, '#48644f'], [3, '#6f7450'], [-5, '#958a5e'], [-15, '#ad9e6f'], [-34, '#bdae7f']]) {
    polygon(g, color, [...across.map(x => [x, at(x) - edge(x, -1) - grow]), ...across.toReversed().map(x => [x, at(x) + edge(x, 1) + grow])]);
  }
  const spot = pad => {
    const x = from + random() * (to - from), side = random() < .5 ? -1 : 1;
    return [x, at(x) + side * random() * (edge(x, side) - pad)];
  };
  // Lối mòn giữa bãi, nơi đội tuần hay đi.
  for (let i = 0; i < (to - from) / 5; i++) {
    const x = from + random() * (to - from);
    ellipse(g, '#a3946324', x, at(x) + (random() - .5) * 34, 14 + random() * 16, 5 + random() * 5);
  }
  for (let i = 0; i < (to - from) * 3; i++) {
    const [x, y] = spot(4);
    pixel(g, x, y, 1 + random() * 3, 1, ['#d9cb9a', '#8b7d52', '#7e8355', '#cbbb88'][i & 3]);
  }
  for (let i = 0; i < (to - from) / 17; i++) {
    const [px, py] = spot(12), w = 2 + random() * 3;
    ellipse(g, '#5c5a41', px, py + 1, w, w * .55);
    ellipse(g, '#8f957f', px, py, w, w * .55);
    ellipse(g, '#c3c7ad', px - w * .25, py - w * .15, w * .4, w * .2);
  }
  // Cỏ mọc theo mép trên, thưa ở mép dưới.
  for (let x = from, i = 0; x < to; x += 11 + random() * 26, i++) {
    drawShorePlants(g, x, at(x) - edge(x, -1) + 1, .45 + random() * .32, seed * 100 + i);
    if (random() < .3) drawShorePlants(g, x + 6, at(x) + edge(x, 1) + 2, .4 + random() * .2, seed * 100 + i + 500);
  }
}

function line(g, points, width, color) {
  g.beginPath();
  for (const [x, y] of points) g.lineTo(x, y);
  g.lineWidth = width;
  g.strokeStyle = color;
  g.stroke();
}

// Lòng lạch: rãnh sâu giữa hai mép bùn kè đá.
function paintChannel(g, path, seed) {
  const random = randomFrom(5300 + seed * 97);
  line(g, path, 42, '#4f6a5742');
  line(g, path, 35, '#3c574a8c');
  line(g, path, 25, '#14363d96');
  for (let i = 1; i < path.length; i++) {
    const [ax, ay] = path[i - 1], [bx, by] = path[i], length = Math.hypot(bx - ax, by - ay);
    for (let d = random() * 8; d < length; d += 9 + random() * 9) for (const side of [-1, 1]) {
      if (random() < .28) continue;
      const t = d / length, away = side * (15 + random() * 4), w = 2.4 + random() * 3.4;
      const x = ax + (bx - ax) * t - (by - ay) / length * away, y = ay + (by - ay) * t + (bx - ax) / length * away;
      ellipse(g, '#2b423b', x, y + 1.4, w, w * .62);
      ellipse(g, '#6d7d68', x, y, w, w * .6);
      ellipse(g, '#a5ae8c', x - w * .2, y - w * .2, w * .5, w * .24);
    }
  }
}

/* area: vùng vẽ theo tọa độ cảnh. sandbars: bãi khô. bank: dải bãi liền thay cho hình từng bãi. channels: lòng lạch [{path, width}]. deeps: hố sâu.
   lotus: [x, y, cỡ] từng khóm sen, before(g): nét vẽ dưới đáy nước, trước bãi khô. Trả về ảnh nền hai điểm ảnh cho một điểm bản đồ. */
export function paintLake({lotus = [], channels = [], deeps = [], bank, before, finish, ...area}) {
  const {left, top, width, height, sandbars} = area;
  const sheet = canvas(width * density, height * density), g = sheet.getContext('2d');
  g.scale(density, density);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(paintWater({...area, channels, deeps}), 0, 0);
  g.translate(-left, -top);
  g.lineCap = g.lineJoin = 'round';
  before?.(g);
  channels.forEach(({path, trench = true}, i) => { if (trench) paintChannel(g, path, i); });
  if (bank) paintBank(g, bank, 3);
  else sandbars.forEach((bar, i) => paintBar(g, bar, i + 1));
  finish?.(g);
  lotus.forEach(([x, y, size = 1], i) => drawLotus(g, x, y, size, 700 + i * 31));
  return sheet;
}

// Khóm sen rải kín phần ngoài sân, để mép sân tự hiện ra. free(x, y): chỗ được trồng.
export function scatterLotus({left, top, width, height}, count, seed, free) {
  const random = randomFrom(seed), spots = [];
  for (let i = 0; i < count; i++) {
    const x = left + random() * width, y = top + random() * height;
    if (free(x, y)) spots.push([x, y, .8 + random() * .5]);
  }
  return spots.sort((a, b) => a[1] - b[1]);
}

// Vệt sáng trôi theo dòng, đông sang tây.
export function drawCurrent(g, {left, top, width, height}, time, still, dry) {
  g.fillStyle = '#c9ebe0';
  for (let i = 0; i < 74; i++) {
    const y = top + (i * 97.3 % height), speed = 11 + i % 5 * 4;
    const x = left + (((i * 211.7 - (still ? 0 : time * speed)) % width) + width) % width;
    if (dry(x, y)) continue;
    const glow = still ? .5 : .5 + .5 * Math.sin(time * .9 + i * 1.7);
    g.globalAlpha = .06 + .16 * glow;
    g.fillRect(x, y, 12 + i % 6 * 4, 1);
    g.fillRect(x + 6, y + 2, 7 + i % 4 * 3, .6);
  }
  g.globalAlpha = 1;
}

// Nước ngập cổ chân: phủ lên bàn chân rồi thêm hai gợn sóng.
export function drawWade(g, x, y, radius, time, still) {
  ellipse(g, '#3f8587b0', x, y + 1, radius, radius * .32);
  g.lineWidth = 1;
  g.strokeStyle = '#cdeee2';
  for (let i = 0; i < 2; i++) {
    const t = still ? .3 + i * .3 : (time * .55 + i * .5) % 1;
    g.globalAlpha = (1 - t) * .55;
    g.beginPath();
    g.ellipse(x, y + 1.5, radius * (.85 + t * .75), radius * (.3 + t * .3), 0, 0, tau);
    g.stroke();
  }
  g.globalAlpha = 1;
}
