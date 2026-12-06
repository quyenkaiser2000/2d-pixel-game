import {pixel} from '../engine/pixels.js';

const width = 128, height = 108, ground = 102;
const scale = .86;
const atlasDensity = 2;

// Each frame is anchored at the saddle horizontally and at the hooves vertically.
const right = {column:0, saddle:[67,50], legs:[51,75], bit:[117,40]};
const rear = {column:1, saddle:[53,47], legs:[57,69]};
const front = {column:2, saddle:[65,45], legs:[57,79], foreground:[73,14,40,68]};
const left = {column:3, saddle:[61,51], legs:[47,74], bit:[10,43]};
const poses = {
  1:right, '-1':left, 2:front, '-2':rear,
  3:front, '-4':{...front, flip:true}, '-3':rear, 4:{...rear, flip:true}
};

// Rider atlas: profile, rear and front three-quarter; the seat is at (32, 34).
const riderSize = 64;
const riderSkins = {'nguyet-hoa':2, 'truc-anh':3, 'lam-phong':4};

// Source atlases have twice the pixel density of their map dimensions.
function drawSlice(ctx, image, sx, sy, w, h, x, y, dw = w, dh = h) {
  ctx.drawImage(image, sx*atlasDensity, sy*atlasDensity, w*atlasDensity, h*atlasDensity, x, y, dw, dh);
}

export function drawLongLan(ctx, atlases, hero, now, reduced) {
  const {longLan:atlas, longLanRider} = atlases;
  const {direction, stride, player} = hero;
  const {column, saddle:[seatX, seatY], legs, flip, foreground, bit} = poses[direction] ?? front;
  const phase = stride / 27 * Math.PI * 2;
  const bob = reduced ? 0 : stride ? Math.round(1.5 * (1 - Math.cos(phase * 2))) : Math.round((1 + Math.sin(now * 2.4)) / 2);
  const animateFeet = stride > 0 && !reduced;
  const source = column * width;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.scale(flip ? -scale : scale, scale);
  ctx.translate(-seatX, -ground - bob);
  if (animateFeet) {
    const split = 77;
    drawSlice(ctx, atlas, source, 0, width, split, 0, 0);
    const edges = [0, ...legs, width];
    for (let leg = 0; leg < edges.length - 1; leg++) {
      const x = edges[leg], w = edges[leg + 1] - x;
      const step = Math.sin(phase + leg * Math.PI);
      // Blend the stride into the fixed silhouette at the upper leg.
      const liftAt = y => Math.round((bob - Math.max(0, step) * 5) * (y - split) / (ground - split));
      for (let y = split; y < ground; y += 5) {
        const progress = (y - split) / (ground - split);
        const shift = Math.round(step * 4 * progress);
        const top = y + liftAt(y), bottom = y + 5 + liftAt(y + 5);
        drawSlice(ctx, atlas, source+x, y, w, 5, x+shift, top, w, bottom-top);
      }
    }
  } else drawSlice(ctx, atlas, source, 0, width, height, 0, 0);

  if (bit) {
    const handX = seatX + (bit[0] > seatX ? 8 : -8), handY = seatY - 5;
    ctx.beginPath();
    ctx.moveTo(handX,handY);
    ctx.quadraticCurveTo((handX+bit[0])/2,Math.max(handY,bit[1])+8,bit[0],bit[1]);
    ctx.strokeStyle = '#62402b';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    pixel(ctx,bit[0]-1,bit[1]-1,2,2,'#b68644');
  }
  ctx.save();
  ctx.translate(seatX, seatY);
  if (direction === -1) ctx.scale(-1,1);
  const riderColumn = bit ? 0 : column;
  const riderRow = riderSkins[player.skin] ?? (player.appearance === 'female' ? 0 : 1);
  drawSlice(ctx, longLanRider, riderColumn*riderSize, riderRow*riderSize, riderSize, riderSize, -32, -34);
  ctx.restore();
  if (foreground) {
    const [x, y, w, h] = foreground;
    drawSlice(ctx, atlas, source+x, y, w, h, x, y);
  }
  ctx.restore();
}
