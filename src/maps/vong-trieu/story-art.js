import {ellipse} from '../../engine/pixels.js';
import {drawSluice} from '../../story/water-court.js';

// Tạ Hành canh nước, vẽ bằng scripts/bake-encounter-lords.py: hai khung 256x288, chân ở (128,276).
const height = 57, width = height * 256 / 288;
export function drawSwordsman(g, sheet, {x, y}, time, still) {
  if (!sheet) return;
  const frame = still ? 0 : Math.floor(time * 1.1) % 2;
  ellipse(g, '#15202888', x, y, 15, 5);
  g.save();
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(sheet, frame * 256, 0, 256, 288, x - width / 2, y - height * 276 / 288, width, height);
  g.restore();
}

// Cửa van phụ dưới chân bậc đá, chỉ lộ ra khi nước sông đã rút. open: hôm nay Xà Quân đang ở trong, cửa hé và nước phun.
export const drawFloodGate = (g, {x, y}, time, still, open) => drawSluice(g, x, y, time, still, open ? .3 : 0, .6);
