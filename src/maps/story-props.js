import {gameFont} from '../engine/game-font.js';
import {ellipse, pixel, polygon} from '../engine/pixels.js';

// Cảnh vật Hồi II, vẽ bằng scripts/bake-act-two.py. Thứ tự tên phải khớp danh sách PROPS trong tệp đó.
const names = ['boot-trail','bark-marks','warning-rope','patrol-box-0','patrol-box-1','patrol-box-2',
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
