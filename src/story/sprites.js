import {ellipse} from '../engine/pixels.js';

// Rễ, cửa lạch và Mạc Tầm, dùng chung cho các cảnh riêng và Liên Vụ Đàm.
// Vẽ bằng scripts/bake-vine-stage.py và scripts/bake-mac-tam.py, thứ tự khung khớp với hai tệp đó.
export const rootFrames = {bulb:0, standing:3, holding:6, stump:8, gate:9, arch:14};
export const patrolFrames = {bound:0, standing:2, kneeling:4, walking:6};
const rootCell = 192, rootFoot = [48, 80];
const patrolCell = [256, 288], patrolFoot = 276 / 288;
const personHeight = 56;

export function drawRoot(g, sheet, index, x, y, {scale = 1, stretch = 1, alpha = 1, flip = false} = {}) {
  if (!sheet) return;
  const size = rootCell / 2 * scale;
  g.save();
  g.globalAlpha *= alpha;
  g.translate(Math.round(x), Math.round(y));
  g.scale(flip ? -1 : 1, stretch);
  g.imageSmoothingEnabled = true;
  g.drawImage(sheet, index % 6 * rootCell, Math.floor(index / 6) * rootCell, rootCell, rootCell, -rootFoot[0] * scale, -rootFoot[1] * scale, size, size);
  g.restore();
}

// Hình gốc quay mặt sang trái.
export function drawPatrol(g, sheet, index, x, y, {flip = false, shadow = true} = {}) {
  if (!sheet) return;
  const [wide, tall] = patrolCell, height = personHeight, width = height * wide / tall;
  if (shadow) ellipse(g, '#1a2c2a66', x, y, 15, 5);
  g.save();
  g.translate(Math.round(x), Math.round(y));
  if (flip) g.scale(-1, 1);
  g.imageSmoothingEnabled = true;
  g.drawImage(sheet, index % 6 * wide, Math.floor(index / 6) * tall, wide, tall, -width / 2, -height * patrolFoot, width, height);
  g.restore();
}
