import {ellipse, pixel} from '../engine/pixels.js';
import {walkSockets} from './long-lan-walk.js';

const frameWidth = 152;
const frameHeight = 114;
const cycleDistance = 38;
const scale = .86;
const atlasDensity = 2;
const ground = 102;

// Each view plays painted whole-body poses. The opposite side and diagonals are mirrored.
const right = {column:0, rider:0, originX:79, shadow:[80,98,37,6], reins:true};
const rearDiagonal = {column:1, rider:1, originX:53, shadow:[50,94,26,9]};
const frontDiagonal = {column:2, rider:2, originX:65, shadow:[69,94,29,9], foreground:[-14,-22,38,56]};
const front = {column:3, rider:3, originX:64, shadow:[64,96,20,8], foreground:[-17,-13,34,50]};
const rear = {column:4, rider:1, originX:64, shadow:[63,95,20,8]};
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
  const {column, rider, originX, shadow, flip, foreground, reins} = poses[direction] ?? front;
  const frames = walkSockets[column];
  const phase = stride % cycleDistance / cycleDistance;
  const frame = stride > 0 ? 1 + Math.floor(phase * (frames.length - 1)) : 0;
  const [seatX, seatY, headX, headY] = frames[frame];
  const sourceX = column * frameWidth;
  const sourceY = frame * frameHeight;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.scale(flip ? -scale : scale, scale);
  ctx.translate(-originX, -ground);
  ellipse(ctx, '#29201738', ...shadow);
  drawSlice(ctx, longLan, sourceX, sourceY, frameWidth, frameHeight, 0, 0);

  if (reins) {
    const handX = seatX + 8, handY = seatY - 5;
    ctx.beginPath();
    ctx.moveTo(handX, handY);
    ctx.quadraticCurveTo((handX + headX)/2, Math.max(handY,headY)+8, headX, headY);
    ctx.strokeStyle = '#62402b';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    pixel(ctx, headX-1, headY-1, 2, 2, '#b68644');
  }
  const riderRow = riderSkins[player.skin] ?? (player.appearance === 'female' ? 0 : 1);
  ctx.save();
  ctx.translate(seatX, seatY);
  if (frame) ctx.rotate(.035 * Math.sin((frame-1)/(frames.length-1)*2*Math.PI));
  drawSlice(ctx, longLanRider, rider*riderSize, riderRow*riderSize, riderSize, riderSize, -32, -34);
  ctx.restore();
  if (foreground) {
    const [dx, dy, w, h] = foreground;
    const x = Math.max(0, Math.round(headX + dx));
    const y = Math.max(0, Math.round(headY + dy));
    drawSlice(ctx, longLan, sourceX+x, sourceY+y, Math.min(w,frameWidth-x), h, x, y);
  }
  ctx.restore();
}
