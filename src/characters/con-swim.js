import {directions} from './directions.js';
import {maleCosmeticSkin} from './appearance.js';
import {isMounted} from './mounts.js';
import {drawConSaddle} from './con-saddle.js';
import {lamPhongConImage} from './lam-phong-con.js';
import {lamPhongAtlasOrigin, lamPhongBounds, lamPhongDensity} from './lam-phong-con-frames.js';
import {conRiderCell, crestBox, riderCell, riderDensity, riderDirections, riderHip, riderSkinRows, seatPose,
  swimAtlasOrigin, swimBounds, swimDensity, swimFrames, swimSeats} from './con-seat-motion.js';

export const conSeatHeight = 81;

const east = {row:0, shadow:[46,10]};
const southEast = {row:1, shadow:[40,12]};
const northEast = {row:2, shadow:[40,12]};
const south = {row:3, shadow:[21,19], forelock:true};
const north = {row:4, shadow:[20,18]};
const views = {
  1:east, '-1':{...east, flip:true},
  3:southEast, '-4':{...southEast, flip:true},
  4:northEast, '-3':{...northEast, flip:true},
  2:south, '-2':north
};

const artScale = .88;
const turn = 2 * Math.PI;
const riderTile = riderCell*riderDensity;

export function mountNameplateHeight(hero) {
  return isMounted(hero.mounted) ? conSeatHeight - 3 : hero.jumpHeight;
}

export function createConRenderer(ctx, {conSwim, conRiders, conCrest}) {
  let last, phase = 0, moving = 0;

  function drawRider(direction, frame, player) {
    const skin = Object.hasOwn(riderSkinRows, player.skin) ? riderSkinRows[player.skin] :
      (player.appearance === 'female' ? 0 : 1);
    const [column,line] = conRiderCell(skin,Math.max(0,riderDirections.indexOf(direction)),frame);
    ctx.drawImage(conRiders,column*riderTile,line*riderTile,riderTile,riderTile,
      -riderHip[0],-riderHip[1],riderCell,riderCell);
  }

  return function drawCon(hero, now, reduced) {
    const {direction, stride, player} = hero;
    const {row,shadow,flip,forelock} = views[direction] ?? south;
    const axis = directions[direction] ?? directions[2];
    const dt = last === undefined ? 0 : Math.min(.05, Math.max(0, now - last));
    last = now;
    moving += ((stride > 0 ? 1 : 0) - moving) * (1 - Math.exp(-11 * dt));
    phase = (phase + dt * (.30 + .67 * moving)) % 1;
    const frame = reduced ? 0 : Math.floor(phase * swimFrames);
    const bob = Math.sin(phase * turn) * (reduced ? .5 : 1.8 + 1.1 * moving);
    const [shadowX,shadowY] = shadow;

    ctx.save();
    ctx.fillStyle = '#182d4a32';
    ctx.beginPath();
    ctx.ellipse(-axis.x * 16, -axis.y * 8 + 4, shadowX, shadowY, axis.x * axis.y * .49, 0, turn);
    ctx.fill();
    ctx.translate(0, -Math.round(conSeatHeight + bob));
    ctx.scale(flip ? -artScale : artScale, artScale);
    const {a,b} = ctx.getTransform();
    const screenScale = Math.hypot(a,b);
    // Filter reductions only. Enlarging a frame should preserve the drawn pixels.
    ctx.imageSmoothingQuality = 'medium';
    const paired = player.skin === maleCosmeticSkin && lamPhongConImage();
    if (paired) {
      const [left,top,width,height] = lamPhongBounds[row];
      const [sourceX,sourceY] = lamPhongAtlasOrigin(row,frame);
      ctx.imageSmoothingEnabled = screenScale < lamPhongDensity;
      ctx.drawImage(paired,sourceX,sourceY,width*lamPhongDensity,height*lamPhongDensity,
        left,top,width,height);
      ctx.restore();
      return;
    }
    const [seatX,seatY] = swimSeats[row];
    const [left,top,width,height] = swimBounds[row];
    const [sourceX,sourceY] = swimAtlasOrigin(row,frame);
    const seat = seatPose(row,frame);
    ctx.imageSmoothingEnabled = screenScale < swimDensity;
    ctx.drawImage(conSwim,sourceX,sourceY,width*swimDensity,height*swimDensity,
      left-seatX,top-seatY,width,height);

    ctx.save();
    ctx.translate(seat.x,seat.y);
    ctx.rotate(seat.pitch);
    drawConSaddle(ctx,row);
    ctx.scale(flip ? -1 : 1, 1);
    ctx.rotate(reduced || row > 2 ? 0 : moving*.038*(flip ? -1 : 1));
    ctx.imageSmoothingEnabled = screenScale < riderDensity;
    drawRider(direction,frame,player);
    ctx.restore();

    // Only the blue center horn occludes the rider, using its painted silhouette.
    if (forelock) {
      const [x,y,w,h] = crestBox;
      ctx.drawImage(conCrest,frame*w*swimDensity,0,w*swimDensity,h*swimDensity,x-seatX,y-seatY,w,h);
    }
    ctx.restore();
  };
}
