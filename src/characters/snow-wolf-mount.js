import {ellipse} from '../engine/pixels.js';
import {directions} from './directions.js';
import {createSnowAtlases} from './snow-atlases.js';
import {wolfDirectionalSeats} from './snow-wolf-directional.js';
import {wolfGallopFrame, wolfGaitLift, wolfMountRunDistance, wolfRunPose, wolfWalkFrame} from './snow-wolf-motion.js';
import {drawSpriteFrame} from './swordsman-poses.js';

const walkSeats = [[-7,-24],[-7,-24],[-7,-25],[-7,-24],[-7,-24],[-7,-25]];
const gallopSeats = [[-8,-20],[-8,-23],[-4,-25],[-6,-24],[-8,-22]];
const idleSeat = [-6,-27];
const skinRows = {'nguyet-hoa':2, 'truc-anh':3, 'lam-phong':4};
const frameWidth = 84, frameHeight = 58, density = 3;

const front = {column:0, rider:3, shadow:[15,7], foreground:[30,23,24,23]};
const rear = {column:1, rider:1, shadow:[15,7]};
const frontDiagonal = {column:2, rider:2, shadow:[17,7], foreground:[45,12,23,35]};
const rearDiagonal = {column:3, rider:1, shadow:[17,7]};
const views = {
  2:front, '-2':rear,
  3:frontDiagonal, '-4':{...frontDiagonal, flipped:true},
  4:rearDiagonal, '-3':{...rearDiagonal, flipped:true}
};

export function createWolfMountRenderer(ctx, atlases, reducedEffects) {
  if (!atlases.wolf || !atlases.wolfWalk || !atlases.wolfMotion || !atlases.wolfTween || !atlases.longLanRider) return;
  const {drawWolfSprite, drawWolfWalk, drawWolfMotion, drawWolfTween} = createSnowAtlases(ctx, atlases);
  const directionalAtlas = atlases.wolfDirections && {image:atlases.wolfDirections, frameWidth, frameHeight};
  return ({direction, stride, player}) => {
    const view = directionalAtlas && views[direction];
    const axis = directions[direction] ?? directions[2];
    const facing = view ? (view.flipped ? -1 : 1) : Math.sign(axis.x || axis.y);
    const running = stride >= wolfMountRunDistance;
    const distance = running ? stride - wolfMountRunDistance : stride;
    const lift = stride > 0 ? wolfGaitLift(distance, running, reducedEffects.matches) : 0;
    const gaitFrame = running ? wolfGallopFrame(distance) : wolfWalkFrame(distance);
    const frame = stride > 0 ? gaitFrame + (running ? 7 : 1) : 0;
    let seat = idleSeat;

    ellipse(ctx, '#29333542', 0, 0, ...(view?.shadow ?? [26,5]));
    ctx.save();
    ctx.scale(1.2 * facing, 1.2);
    ctx.translate(0, -lift);
    if (view) {
      drawSpriteFrame(ctx, directionalAtlas, view.column, frame, -42, -55);
      seat = wolfDirectionalSeats[view.column][frame];
    } else if (running) {
      const [motion, tween] = wolfRunPose(distance);
      if (motion >= 0) drawWolfMotion(motion);
      else drawWolfTween(tween);
      seat = gallopSeats[gaitFrame];
    } else if (stride > 0) {
      drawWolfWalk(gaitFrame);
      seat = walkSeats[gaitFrame];
    } else drawWolfSprite(0);

    ctx.imageSmoothingEnabled = false;
    const row = skinRows[player.skin] ?? (player.appearance === 'female' ? 0 : 1);
    ctx.drawImage(atlases.longLanRider, 128*(view?.rider ?? 0), row*128, 128, 128, seat[0]-22, seat[1]-24, 44, 44);
    if (view?.foreground) {
      const [x, y, w, h] = view.foreground;
      ctx.drawImage(directionalAtlas.image,
        (view.column*frameWidth+x)*density, (frame*frameHeight+y)*density,
        w*density, h*density, x-42, y-55, w, h);
    }
    ctx.restore();
  };
}
