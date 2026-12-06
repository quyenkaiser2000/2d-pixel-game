import {ellipse, pixel} from '../engine/pixels.js';

const frameWidth = 128;
const frameHeight = 110;
const walkFrames = 12;
const cycleDistance = 32;
const scale = .86;
const atlasDensity = 2;
const ground = 102;

// Mirror the side and diagonal views. Straight ahead and straight back have their own artwork.
const right = {column:0, rider:0, saddle:[67,50], shadow:[68,98,37,6], bit:[117,40]};
const rearDiagonal = {column:1, rider:1, saddle:[53,47], shadow:[50,91,26,10]};
const frontDiagonal = {column:2, rider:2, saddle:[65,45], shadow:[69,93,30,10], foreground:[73,14,40,68]};
const front = {column:3, rider:3, saddle:[64,39], shadow:[64,93,21,10], foreground:[45,25,38,48]};
const rear = {column:4, rider:1, saddle:[64,49], shadow:[63,91,22,10]};
const poses = {
  1:right, '-1':{...right, flip:true},
  2:front, '-2':rear,
  3:frontDiagonal, '-4':{...frontDiagonal, flip:true},
  '-3':rearDiagonal, 4:{...rearDiagonal, flip:true}
};

const riderSize = 64;
const riderSkins = {'nguyet-hoa':2, 'truc-anh':3, 'lam-phong':4};

// Source atlases have twice the pixel density of their map dimensions.
function drawSlice(ctx, image, sx, sy, w, h, x, y) {
  ctx.drawImage(image, sx*atlasDensity, sy*atlasDensity, w*atlasDensity, h*atlasDensity, x, y, w, h);
}

export function drawLongLan(ctx, {longLan, longLanRider}, {direction, stride, player}) {
  const {column, rider, saddle:[seatX, seatY], shadow, flip, foreground, bit} = poses[direction] ?? front;
  const frame = stride > 0 ? 1 + Math.floor(stride % cycleDistance / cycleDistance * walkFrames) : 0;
  const sourceX = column * frameWidth;
  const sourceY = frame * frameHeight;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.scale(flip ? -scale : scale, scale);
  ctx.translate(-seatX, -ground);
  ellipse(ctx, '#29201738', ...shadow);
  drawSlice(ctx, longLan, sourceX, sourceY, frameWidth, frameHeight, 0, 0);

  if (bit) {
    const handX = seatX + 8, handY = seatY - 5;
    ctx.beginPath();
    ctx.moveTo(handX, handY);
    ctx.quadraticCurveTo((handX+bit[0])/2, Math.max(handY,bit[1])+8, bit[0], bit[1]);
    ctx.strokeStyle = '#62402b';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    pixel(ctx, bit[0]-1, bit[1]-1, 2, 2, '#b68644');
  }
  const riderRow = riderSkins[player.skin] ?? (player.appearance === 'female' ? 0 : 1);
  drawSlice(ctx, longLanRider, rider*riderSize, riderRow*riderSize, riderSize, riderSize, seatX-32, seatY-34);
  if (foreground) {
    const [x, y, w, h] = foreground;
    drawSlice(ctx, longLan, sourceX+x, sourceY+y, w, h, x, y);
  }
  ctx.restore();
}
