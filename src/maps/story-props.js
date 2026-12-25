import {gameFont} from '../engine/game-font.js';
import {ellipse, pixel, polygon} from '../engine/pixels.js';

// Cảnh vật Hồi II, vẽ bằng scripts/bake-act-two.py. Thứ tự tên phải khớp danh sách PROPS trong tệp đó.
const names = ['patrol-box-0','patrol-box-1','patrol-box-2',
  'flood-post-1','flood-post-2','rock-a','rock-b','rock-c','broken-post-tube','broken-post','stump'];
const cell = 192, columns = 6, anchorX = 96, anchorY = 168;
const density = 2;          // hai điểm ảnh cho một điểm bản đồ
const cells = new Map(names.map((name, index) => [name, [index % columns * cell, Math.floor(index / columns) * cell]]));

export function drawStoryProp(g, sheet, name, x, y, {scale = 1, flip = false} = {}) {
  const at = cells.get(name);
  if (!sheet || !at) return;
  const size = cell / density * scale;
  g.save();
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.translate(x, y);
  if (flip) g.scale(-1, 1);
  g.drawImage(sheet, at[0], at[1], cell, cell, -anchorX / density * scale, -anchorY / density * scale, size, size);
  g.restore();
}

// Tuyết Lang Vương thu mình giữ chỗ chôn hộp: thở chậm, hơi lạnh bốc quanh bờm.
const wolfCell = 256, wolfSize = 124;
export function drawWatchWolf(g, sheet, x, y, time, still) {
  if (!sheet) return;
  const breath = still ? 0 : Math.sin(time * 1.7);
  ellipse(g, '#04172270', x, y, 44, 10);
  g.save();
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.translate(x, y);
  g.scale(1, 1 + breath * .012);
  g.drawImage(sheet, wolfCell, 0, wolfCell, wolfCell, -wolfSize / 2, -wolfSize * .935, wolfSize, wolfSize);
  g.restore();
  if (still) return;
  for (let i = 0; i < 6; i++) {
    const t = (time * .4 + i / 6) % 1;
    g.globalAlpha = Math.sin(t * Math.PI) * .65;
    ellipse(g, '#eefaff', x + 14 + Math.sin(i * 2.4 + time * .5) * 34, y - 14 - t * 42, 2, 1.6);
  }
  g.globalAlpha = 1;
}

// Khóm Ngân Tuyết Hoa mọc giữa băng: lá xanh lam, cánh bạc, nhụy phát sáng.
const blooms = [[-17, 1, 19, .3], [-6, 3, 30, 1.4], [7, 2, 24, 2.2], [17, 0, 16, 3.1], [1, -4, 14, 4]];
function petals(g, x, y, size, turn, color, width) {
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2 + turn, px = Math.cos(a), py = Math.sin(a);
    polygon(g, color, [[x, y], [x + px * size * .55 - py * width, y + (py * size * .55 + px * width) * .8], [x + px * size, y + py * size * .8], [x + px * size * .55 + py * width, y + (py * size * .55 - px * width) * .8]]);
  }
}
export function drawSilverBloom(g, x, y, time, still) {
  const glow = g.createRadialGradient(x, y - 14, 2, x, y - 14, 44);
  glow.addColorStop(0, '#7fd4ff80');
  glow.addColorStop(1, '#7fc4ff00');
  g.fillStyle = glow;
  g.fillRect(x - 44, y - 58, 88, 88);
  ellipse(g, '#1c334c80', x, y + 3, 27, 7);
  for (const [dx, dy, tall, phase] of blooms) {
    const sway = still ? 0 : Math.sin(time * 1.4 + phase) * 1.6, top = y + dy - tall, head = x + dx + sway;
    polygon(g, '#163b4a', [[x + dx - 1.5, y + dy], [x + dx + 1.5, y + dy], [head + 1, top], [head - 1, top]]);
    polygon(g, '#1f5a66', [[x + dx, y + dy + 1], [x + dx - 11, y + dy - 8], [x + dx - 3, y + dy - 7]]);
    polygon(g, '#3a8a92', [[x + dx, y + dy + 1], [x + dx + 11, y + dy - 9], [x + dx + 3, y + dy - 8]]);
    petals(g, head, top, 11, phase, '#24406a', 4.2);
    petals(g, head, top, 9.6, phase, '#a9c6ea', 3.2);
    petals(g, head, top - .4, 7, phase, '#f7fbff', 1.9);
    ellipse(g, '#c98a2c', head, top, 2.5, 2.1);
    ellipse(g, '#fff0ae', head - .3, top - .5, 1.6, 1.3);
  }
  if (still) return;
  for (let i = 0; i < 5; i++) {
    const t = (time * .35 + i / 5) % 1;
    g.globalAlpha = Math.sin(t * Math.PI) * .9;
    pixel(g, x + Math.sin(i * 2.6 + time * .6) * 22, y - 14 - t * 34, 2, 2, '#e8fbff');
  }
  g.globalAlpha = 1;
}

// Dấu thoi và nhãn trên điểm nhiệm vụ. lift: nâng dấu lên trên đầu vật cao.
export function drawStoryMark(g, mark, x, y, near) {
  const light = mark.main ? '#f6d393' : '#addfd0';
  const top = y - (mark.lift ?? 0);
  ellipse(g, '#34454f83', x, y + 1, 9, 4);
  ellipse(g, light, x, y, 6, 2);
  polygon(g, '#263847', [[x, top - 23], [x + 7, top - 16], [x, top - 8], [x - 7, top - 16]]);
  polygon(g, light, [[x, top - 21], [x + 5, top - 16], [x, top - 10], [x - 5, top - 16]]);
  pixel(g, x - 1, top - 17, 2, 3, '#445057');
  if (!mark.main || near) return;
  g.save();
  g.font = gameFont(8);
  g.textAlign = 'center';
  const width = Math.ceil(g.measureText(mark.label).width) + 12;
  pixel(g, x - width / 2, top - 37, width, 12, '#24343e');
  pixel(g, x - width / 2, top - 37, width, 1, '#9f875f');
  g.fillStyle = '#f9e6ba';
  g.fillText(mark.label, x, top - 28);
  g.restore();
}
