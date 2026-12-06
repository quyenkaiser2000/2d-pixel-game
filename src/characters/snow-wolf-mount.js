import {ellipse} from '../engine/pixels.js';
import {directions} from './directions.js';
import {createSnowAtlases} from './snow-atlases.js';
import {wolfGallopFrame, wolfGaitLift, wolfMountRunDistance, wolfRunPose, wolfWalkFrame} from './snow-wolf-motion.js';

const walkSeats = [[-7,-24],[-7,-24],[-7,-25],[-7,-24],[-7,-24],[-7,-25]];
const gallopSeats = [[-8,-20],[-8,-23],[-4,-25],[-6,-24],[-8,-22]];
const idleSeat = [-6,-27];
const skinRows = {'nguyet-hoa':2, 'truc-anh':3, 'lam-phong':4};

export function createWolfMountRenderer(ctx, atlases, reducedEffects) {
  if (!atlases.wolf || !atlases.wolfWalk || !atlases.wolfMotion || !atlases.wolfTween || !atlases.longLanRider) return;
  const {drawWolfSprite, drawWolfWalk, drawWolfMotion, drawWolfTween} = createSnowAtlases(ctx, atlases);
  return ({direction, stride, player}) => {
    const axis = directions[direction] ?? directions[2];
    const facing = Math.sign(axis.x || axis.y);
    const running = stride >= wolfMountRunDistance;
    const distance = running ? stride - wolfMountRunDistance : stride;
    const lift = stride > 0 ? wolfGaitLift(distance, running, reducedEffects.matches) : 0;
    let seat = idleSeat;
    ellipse(ctx, '#29333542', 0, 0, 26, 5);
    ctx.save();
    ctx.scale(1.2 * facing, 1.2);
    ctx.translate(0, -lift);
    if (running) {
      const [motion, tween] = wolfRunPose(distance);
      if (motion >= 0) drawWolfMotion(motion);
      else drawWolfTween(tween);
      seat = gallopSeats[wolfGallopFrame(distance)];
    } else if (stride > 0) {
      const frame = wolfWalkFrame(distance);
      drawWolfWalk(frame);
      seat = walkSeats[frame];
    } else drawWolfSprite(0);

    ctx.translate(...seat);
    ctx.imageSmoothingEnabled = false;
    const row = skinRows[player.skin] ?? (player.appearance === 'female' ? 0 : 1);
    ctx.drawImage(atlases.longLanRider, 0, row*128, 128, 128, -22, -24, 44, 44);
    ctx.restore();
  };
}
