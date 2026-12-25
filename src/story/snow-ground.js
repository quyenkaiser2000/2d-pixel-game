import {canvas, clamp, ellipse, pixel, randomFrom} from '../engine/pixels.js';
import {field} from '../maps/tong-mon/terrain-field.js';
import {coniferArt} from '../maps/snow-conifer.js';
import {drawSnowRock} from '../maps/snow-boulders.js';

// Nền tuyết và rừng tùng cho các cảnh riêng ở Rừng Tuyết. Tính độ cao trên lưới thưa rồi phóng lên cho mịn.
const step = 2, density = 2;
const shade = [128, 158, 190], snow = [214, 229, 241], lit = [250, 253, 255];
const mix = (a, b, t) => a + (b - a) * t;

/* area: vùng vẽ theo tọa độ cảnh. worn(x, y): 0–1, chỗ tuyết đã bị giẫm nát. stream(x, y): khoảng cách tới giữa suối băng, Infinity là không có suối. */
export function paintSnow({left, top, width, height, worn = () => 0, stream = () => Infinity, seed = 11}) {
  const columns = Math.ceil(width / step), rows = Math.ceil(height / step);
  const high = new Float32Array((columns + 1) * (rows + 1));
  for (let row = 0; row <= rows; row++) for (let column = 0; column <= columns; column++) {
    const x = left + column * step, y = top + row * step;
    high[row * (columns + 1) + column] = field(x / 92, y / 58, seed) * 9 + field(x / 31, y / 20, seed + 5) * 3.4 + field(x / 9, y / 7, seed + 9) * (.7 + worn(x, y) * 1.9);
  }
  const base = canvas(columns, rows), pen = base.getContext('2d'), image = pen.createImageData(columns, rows), {data} = image;
  for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
    const i = row * (columns + 1) + column, x = left + column * step, y = top + row * step;
    const slope = clamp(.52 + (high[i] - high[i + 1]) * -.34 + (high[i] - high[i + columns + 1]) * -.42, 0, 1);
    const tread = worn(x, y), k = (row * columns + column) * 4, far = stream(x, y);
    const t = slope < .5 ? slope * 2 : slope * 2 - 1;
    for (let c = 0; c < 3; c++) {
      let value = slope < .5 ? mix(shade[c], snow[c], t) : mix(snow[c], lit[c], t);
      value = mix(value, [168, 190, 210][c], tread * .42);
      // Mặt suối đóng băng: lam đậm ở giữa, viền tuyết ở mép.
      if (far < 34) value = mix(value, mix([72, 122, 160][c], [150, 196, 220][c], clamp(far / 26 + slope * .4 - .2, 0, 1)), clamp((34 - far) / 7, 0, 1));
      data[k + c] = value;
    }
    data[k + 3] = 255;
  }
  pen.putImageData(image, 0, 0);
  const sheet = canvas(width * density, height * density), g = sheet.getContext('2d'), random = randomFrom(seed * 77);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(base, 0, 0, sheet.width, sheet.height);
  g.scale(density, density);
  g.translate(-left, -top);
  for (let i = 0; i < width * height / 260; i++) {
    const x = left + random() * width, y = top + random() * height;
    pixel(g, x, y, 1 + random() * 1.6, .7, ['#ffffff', '#e7f3fb', '#a9c2d8', '#8fadc8'][i & 3]);
  }
  return {sheet, g};
}

const trees = new Map();
export function drawPine(g, x, y, seed, scale = 1) {
  const key = seed % 9;
  if (!trees.has(key)) trees.set(key, coniferArt(key + 3, true, 2));
  const art = trees.get(key);
  ellipse(g, '#5f82a466', x + 5, y + 1, 26 * scale, 8 * scale);
  g.imageSmoothingEnabled = true;
  g.drawImage(art, x - 49 * scale, y - 124 * scale, 98 * scale, 130 * scale);
}
export const drawRock = (g, x, y, size) => drawSnowRock(g, {x, y, size});

// Dấu chân sói: bốn đệm nhỏ và một đệm lớn.
export function pawPrint(g, x, y, angle, size = 1) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.globalAlpha *= .55;
  ellipse(g, '#6f93b4', 0, 1.5 * size, 3 * size, 2.4 * size);
  for (const [dx, dy] of [[-3, -1.6], [-1.1, -3.3], [1.1, -3.3], [3, -1.6]]) ellipse(g, '#6f93b4', dx * size, dy * size, 1.05 * size, 1.35 * size);
  g.restore();
}

export function drawSnowfall(g, {left, top, width, height}, time, still, count = 90, wind = 16) {
  if (still) return;
  g.fillStyle = '#ffffff';
  for (let i = 0; i < count; i++) {
    const phase = i * 1.7 + time * (.6 + i % 4 * .14);
    const x = left + (((i * 281 - time * wind * (1 + i % 3 * .5)) % width) + width) % width + Math.sin(phase) * 12;
    const y = top + (i * 157 + time * (22 + i % 5 * 8)) % height;
    g.globalAlpha = .45 + i % 4 * .12;
    g.beginPath();
    g.arc(x, y, .8 + i % 3 * .4, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
}
