/* Sprite kiếm pixel art dùng chung cho các chiêu kiếm (Ngự Kiếm, Kiếm Vực, ...).
   Kiếm nằm dọc trục x, mũi về +x: quả chuôi và tua đỏ, chuôi quấn vải đỏ chéo, chắn kiếm vàng uốn mây,
   lưỡi ngọc có viền tối, mặt vát sáng trên tối dưới, sống kiếm trắng và rãnh máu, mũi vuốt nhọn.
   Xoay theo kiểu RotSprite: phóng to 8 lần không làm mượt, xoay, rồi thu nhỏ lấy màu chiếm đa số trong mỗi ô,
   nên nét pixel không vỡ khi xoay; mỗi góc chỉ tính một lần rồi giữ lại. */
import {hex} from './pixel-fx/painter.js';

const C = {
  o:hex('#141826'),               // viền
  W:hex('#ffffff'), B:hex('#d8fff2'), b:hex('#8fe2c9'), d:hex('#3f9a8a'), g:hex('#2a6762'), // lưỡi ngọc
  G:hex('#ffe9a3'), y:hex('#e2a43a'), n:hex('#8c5418'),                                     // vàng
  H:hex('#b0444c'), h:hex('#5a1f2c'),                                                       // vải quấn chuôi
  r:hex('#e04848'), R:hex('#8c2030')                                                        // tua
};

const W = 46, H = 13, CY = 6;

function buildSword() {
  const grid = Array.from({length:H}, () => Array(W).fill(0));
  const set = (x, y, key) => { if (x >= 0 && x < W && y >= 0 && y < H) grid[y][x] = C[key]; };
  // lưỡi: x 14..44, dày 5 hàng, vuốt nhọn từ x 38
  for (let x = 14; x <= 44; x++) {
    const half = x < 38 ? 2 : x < 41 ? 1.5 : x < 43 ? 1 : 0;
    if (half >= 2) { set(x, CY - 2, 'B'); set(x, CY - 1, 'B'); set(x, CY, x > 16 && x < 33 ? 'g' : 'W'); set(x, CY + 1, 'b'); set(x, CY + 2, 'd'); }
    else if (half >= 1.5) { set(x, CY - 1, 'B'); set(x, CY, 'W'); set(x, CY + 1, 'b'); set(x, CY + 2, 'd'); }
    else if (half >= 1) { set(x, CY - 1, 'B'); set(x, CY, 'W'); set(x, CY + 1, 'd'); }
    else set(x, CY, 'W');
  }
  for (let x = 17; x < 33; x++) set(x, CY - 1, x % 5 === 0 ? 'W' : 'B');   // ánh sáng lấp lánh dọc mặt vát
  // chắn kiếm hình chữ U, hai cánh vuốt về phía lưỡi
  for (let d = -5; d <= 5; d++) {
    const top = d < 0, key = top ? 'G' : 'y', edge = Math.abs(d);
    if (edge <= 2) set(10, CY + d, 'n');
    if (edge <= 4) set(11, CY + d, top ? 'y' : 'n');
    set(12, CY + d, edge === 5 ? 'n' : key);
    if (edge >= 3 || edge <= 1) set(13, CY + d, edge === 5 ? 'y' : key);
    if (edge >= 4) set(14, CY + d, top ? 'G' : 'y');
  }
  // chuôi quấn chéo: x 3..9, ô sáng tối xen kẽ
  for (let x = 3; x <= 9; x++) {
    set(x, CY - 1, x % 2 ? 'H' : 'h');
    set(x, CY, x % 2 ? 'h' : 'H');
    set(x, CY + 1, x % 2 ? 'H' : 'h');
  }
  // quả chuôi tròn
  set(0, CY, 'y'); set(1, CY - 1, 'G'); set(1, CY, 'G'); set(1, CY + 1, 'n'); set(2, CY - 1, 'y'); set(2, CY, 'y'); set(2, CY + 1, 'n');
  // tua đỏ ngắn dưới quả chuôi
  set(1, CY + 2, 'r'); set(1, CY + 3, 'R'); set(2, CY + 3, 'r');
  // viền tối quanh toàn bộ
  const filled = grid.map(row => row.map(Boolean));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (filled[y][x]) continue;
    const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => filled[y + dy]?.[x + dx]);
    if (near) grid[y][x] = C.o;
  }
  return grid;
}

const base = buildSword();
// Gốc xoay: giữa lưỡi, trùng với gốc của hình kiếm cũ (chắn kiếm ở bên trái gốc).
const pivotX = 18, pivotY = CY;
export const swordSpriteLength = W;

const cache = new Map();
const steps = 72;                 // 5° một bước

function rotated(angle, scale) {
  const step = ((Math.round(angle / (Math.PI * 2) * steps) % steps) + steps) % steps;
  const key = step * 100 + Math.round(scale * 20);
  let sprite = cache.get(key);
  if (sprite) return sprite;
  const a = step / steps * Math.PI * 2, cos = Math.cos(a), sin = Math.sin(a);
  const up = 8, cell = up / scale;
  // Kích thước ô kết quả bao trọn hình đã xoay.
  const corners = [[-pivotX, -pivotY], [W - pivotX, -pivotY], [-pivotX, H - pivotY], [W - pivotX, H - pivotY]]
    .map(([x, y]) => [(x * cos - y * sin) * scale, (x * sin + y * cos) * scale]);
  const x0 = Math.floor(Math.min(...corners.map(c => c[0]))) - 1, x1 = Math.ceil(Math.max(...corners.map(c => c[0]))) + 1;
  const y0 = Math.floor(Math.min(...corners.map(c => c[1]))) - 1, y1 = Math.ceil(Math.max(...corners.map(c => c[1]))) + 1;
  const w = x1 - x0, h = y1 - y0, pixels = new Uint32Array(w * h);
  // Mỗi ô lấy mẫu 8x8 điểm ở độ phân giải phóng to, chọn màu xuất hiện nhiều nhất (bỏ qua ô trống nếu có màu).
  const samples = 4;
  for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
    const counts = new Map();
    let empty = 0;
    for (let sy = 0; sy < samples; sy++) for (let sx = 0; sx < samples; sx++) {
      const wx = (x0 + px + (sx + .5) / samples) / scale, wy = (y0 + py + (sy + .5) / samples) / scale;
      const lx = wx * cos + wy * sin + pivotX, ly = -wx * sin + wy * cos + pivotY;   // xoay ngược về hình gốc
      const color = base[Math.floor(ly)]?.[Math.floor(lx)];
      if (!color) { empty++; continue; }
      counts.set(color, (counts.get(color) ?? 0) + 1);
    }
    let best = 0, bestCount = 0;
    for (const [color, count] of counts) if (count > bestCount) { best = color; bestCount = count; }
    if (bestCount * 2.2 >= empty || bestCount >= samples * samples * .3) pixels[py * w + px] = best;
  }
  void cell;
  sprite = {w, h, x0, y0, pixels};
  cache.set(key, sprite);
  return sprite;
}

// Tính sẵn mọi góc xoay của các cỡ kiếm mà chiêu dùng, từng chút lúc máy rảnh,
// để lần tung chiêu đầu tiên không phải tính hàng trăm hình giữa trận.
// Mỗi cỡ được tính đúng như lúc chiêu tự gọi, nên hình kiếm không đổi.
const warmQueue = [];
let warming = false;
const idle = (run) => (globalThis.requestIdleCallback
  ? globalThis.requestIdleCallback(run, {timeout:2000})
  : setTimeout(() => run({timeRemaining:() => 8}), 50));

export function warmSwordSprites(scales) {
  if (typeof window === 'undefined') return;
  for (const scale of scales) {
    for (let step = 0; step < steps; step++) warmQueue.push([step / steps * Math.PI * 2, scale]);
  }
  if (warming || !warmQueue.length) return;
  warming = true;
  const work = deadline => {
    while (warmQueue.length && deadline.timeRemaining() > 1) {
      const [angle, scale] = warmQueue.shift();
      rotated(angle, scale);
    }
    if (warmQueue.length) idle(work);
    else warming = false;
  };
  idle(work);
}

/**
 * Vẽ kiếm vào bộ vẽ pixel tại (x, y) (gốc ở giữa lưỡi), góc angle (radian), phóng to scale.
 * options: a (độ đậm, mờ bằng dither), ghost (tô cả thanh một màu ngọc nhạt làm tàn ảnh),
 * tipCut (bỏ phần mũi, cho kiếm cắm xuống đất), glow (ánh sáng kiếm khí).
 */
export function drawSwordSprite(p, x, y, angle, {scale = 1, a = 1, ghost = 0, tipCut = 0, glow = 1, glowColor = hex('#74dcb6')} = {}) {
  // (x, y) là toạ độ màn hình: tạm bỏ phép đặt gốc của painter để cả sprite lẫn quầng sáng cùng hệ toạ độ.
  const {tx, ty, fx, cs, sn} = p;
  p.tx = 0; p.ty = 0; p.fx = 1; p.cs = 1; p.sn = 0;
  try { drawSprite(p, x, y, angle, scale, a, ghost, tipCut, glow, glowColor); } finally { p.tx = tx; p.ty = ty; p.fx = fx; p.cs = cs; p.sn = sn; }
}

function drawSprite(p, x, y, angle, scale, a, ghost, tipCut, glow, glowColor) {
  const sprite = rotated(angle, scale);
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const limit = (W - pivotX - tipCut) * scale;
  const ox = Math.round(x) + sprite.x0, oy = Math.round(y) + sprite.y0;
  for (let py = 0; py < sprite.h; py++) for (let px = 0; px < sprite.w; px++) {
    const color = sprite.pixels[py * sprite.w + px];
    if (!color) continue;
    if (tipCut) {
      const along = (sprite.x0 + px + .5) * cos + (sprite.y0 + py + .5) * sin;
      if (along > limit) continue;
    }
    p.put(ox + px, oy + py, ghost ? ghost : color, a);
  }
  if (glow > 0) {
    const tip = (W - pivotX - 2 - tipCut) * scale, back = -4 * scale;
    p.glowLine(x + cos * back, y + sin * back, x + cos * tip, y + sin * tip, 5 + 2 * scale, glowColor, .32 * glow);
    p.glow(x + cos * tip, y + sin * tip, 5 + 2 * scale, glowColor, .4 * glow);
  }
}
