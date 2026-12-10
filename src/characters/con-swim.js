import {equippedHuntLook} from './hunt-cosmetics.js';
import {directions} from './directions.js';
import {isMounted} from './mounts.js';
import {drawConSaddle} from './con-saddle.js';
import {conPairImage} from './con-pair-art.js';
import {conPairAtlasOrigin, conPairBounds, conPairDensity} from './con-pair-frames.js';
import {conSwimFrames, createConMotion} from './con-pair-motion.js';
import {conRiderCell, crestBox, riderCell, riderDensity, riderDirections, riderHip, riderSkinRows, seatPose,
  swimAtlasOrigin, swimBounds, swimDensity, swimSeats} from './con-seat-motion.js';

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
const riderTile = riderCell*riderDensity;

export function mountNameplateHeight(hero) {
  return isMounted(hero.mounted) ? conSeatHeight - 3 : hero.jumpHeight;
}

export function createConRenderer(ctx, {conSwim, conRiders, conCrest}) {
  const motion = createConMotion();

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
    const frame = motion(now,stride>0,reduced);
    const [shadowX,shadowY] = shadow;

    ctx.save();
    ctx.fillStyle = '#182d4a32';
    ctx.beginPath();
    ctx.ellipse(-axis.x * 16, -axis.y * 8 + 4, shadowX, shadowY, axis.x * axis.y * .49, 0, Math.PI*2);
    ctx.fill();
    const wake=equippedHuntLook(player,'mountWake');
    if (wake && stride>0 && !reduced) {
      ctx.save();
      ctx.transform(axis.x,axis.y,axis.lx,axis.ly,-12,3);
      ctx.strokeStyle=wake.color;
      for (let i=0;i<3;i++) {
        const drift=(now*1.8+i*.33)%1;
        ctx.globalAlpha=(1-drift)*.68;
        ctx.beginPath();
        ctx.ellipse(-12-drift*60,0,8+drift*11,3+drift*5,0,0,Math.PI*2);
        ctx.stroke();
      }
      ctx.restore();
    }
    const fin=equippedHuntLook(player,'mountFin');
    if (fin) {
      ctx.save();
      ctx.transform(axis.x,axis.y,axis.lx,axis.ly,-13,-conSeatHeight+8);
      ctx.strokeStyle=fin.color;
      ctx.globalAlpha=.8;
      for (const side of [-1,1]) {
        const wave=reduced?0:Math.sin(now*5)*4;
        ctx.beginPath();
        ctx.moveTo(-13,side*9); ctx.quadraticCurveTo(-36,side*(32+wave),-68,side*17);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.translate(0,-conSeatHeight);
    ctx.scale(flip ? -artScale : artScale, artScale);
    const {a,b} = ctx.getTransform();
    const screenScale = Math.hypot(a,b);
    // Filter reductions only. Enlarging a frame should preserve the drawn pixels.
    ctx.imageSmoothingQuality = 'medium';
    const paired = conPairImage(player);
    if (paired) {
      const [left,top,width,height] = conPairBounds[row];
      const [sourceX,sourceY] = conPairAtlasOrigin(row,frame);
      ctx.imageSmoothingEnabled = screenScale < conPairDensity;
      ctx.drawImage(paired,sourceX,sourceY,width*conPairDensity,height*conPairDensity,
        left,top,width,height);
      ctx.restore();
      return;
    }
    const fallback = frame < conSwimFrames ? frame : 0;
    const [seatX,seatY] = swimSeats[row];
    const [left,top,width,height] = swimBounds[row];
    const [sourceX,sourceY] = swimAtlasOrigin(row,fallback);
    const seat = seatPose(row,fallback);
    ctx.imageSmoothingEnabled = screenScale < swimDensity;
    ctx.drawImage(conSwim,sourceX,sourceY,width*swimDensity,height*swimDensity,
      left-seatX,top-seatY,width,height);

    ctx.save();
    ctx.translate(seat.x,seat.y);
    ctx.rotate(seat.pitch);
    drawConSaddle(ctx,row);
    ctx.scale(flip ? -1 : 1, 1);
    ctx.imageSmoothingEnabled = screenScale < riderDensity;
    drawRider(direction,fallback,player);
    ctx.restore();

    // Only the blue center horn occludes the rider, using its painted silhouette.
    if (forelock) {
      const [x,y,w,h] = crestBox;
      ctx.drawImage(conCrest,fallback*w*swimDensity,0,w*swimDensity,h*swimDensity,x-seatX,y-seatY,w,h);
    }
    ctx.restore();
  };
}
