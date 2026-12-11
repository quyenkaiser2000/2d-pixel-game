import {conRiderCell, riderCell, riderDensity, riderDirections, riderHip, riderSkinRows} from './con-seat-motion.js';
import {craneFlightHeight} from './crane.js';
import {craneGroundSeats, craneLinhSeats} from './crane-sprite-seats.js';
import {ellipse} from '../engine/pixels.js';

const rows = [2, 3, 1, 4, -2, -3, -1, -4];
const width = 160, height = 154;
const originX = 80, originY = 123;
const poses = new WeakMap();
const launch = [1, 2, 3, 4];
const flap = [5, 6, 7, 8, 9, 10];
const glide = [11, 12];
const land = [13, 14, 15, 16];
const wind = [17, 18, 19, 20, 21];
const launchStep = .082, landStep = .088;
const riderTile = riderCell * riderDensity;
const riderScale = .86;
const riderFrames = [0, 0, 2, 4, 5, 5, 4, 2, 1, 3, 5, 3, 2, 3, 4, 2, 0, 3, 4, 5, 4, 3];

function windFrame(progress, reduced) {
  if (progress < .27) return wind[Math.min(2, Math.floor(progress / .09))];
  if (progress < .78) return reduced ? wind[3] : wind[3 + (Math.floor((progress - .27) * 8) % 2)];
  return land[Math.min(3, Math.floor((progress - .78) * 4 / .22))];
}

function frameFor(hero, time, reduced, evolved) {
  let pose = poses.get(hero);
  if (!pose || time - pose.time > .65 || pose.mount !== hero.mounted) {
    pose = {phase:'stand', since:time, time, mount:hero.mounted};
    poses.set(hero, pose);
  }
  pose.time = time;
  if (evolved && Number.isFinite(hero.craneFlight)) {
    pose.phase = 'wind';
    return windFrame(Math.max(0, hero.craneFlight), reduced);
  }
  const moving = hero.stride > 0;
  if (pose.phase === 'wind') {
    pose.phase = moving ? 'flap' : 'stand';
    pose.since = time;
  }
  if (pose.phase === 'stand' && moving) {
    pose.phase = 'launch';
    pose.since = time;
  }
  if (pose.phase === 'launch') {
    const frame = Math.floor((time - pose.since) / launchStep);
    if (frame < launch.length) return launch[frame];
    pose.phase = 'flap';
    pose.since = time;
  }
  if (pose.phase === 'flap') {
    if (moving) {
      if (reduced) return glide[0];
      const frame = Math.floor((time - pose.since) / .086) % (flap.length + glide.length);
      return frame < flap.length ? flap[frame] : glide[frame - flap.length];
    }
    pose.phase = 'land';
    pose.since = time;
  }
  if (pose.phase === 'land') {
    const frame = Math.floor((time - pose.since) / landStep);
    if (moving) {
      pose.phase = frame < 2 ? 'flap' : 'launch';
      pose.since = time;
      return frame < 2 ? flap[0] : launch[0];
    }
    if (frame < land.length) return land[frame];
    pose.phase = 'stand';
  }
  return 0;
}

export function craneNameplateHeight(hero) {
  return poses.get(hero)?.nameplate ?? 31;
}

function sprite(ctx, image, row, frame) {
  ctx.drawImage(image, frame * width, row * height, width, height,
    -originX, -originY, width, height);
}

export function drawWildCrane(ctx, art, x, y, direction, wounded) {
  ctx.save();
  ctx.translate(x, y);
  ctx.imageSmoothingEnabled = false;
  ctx.scale(.66, .66);
  sprite(ctx, art, rows.indexOf(direction), wounded ? 18 : 17);
  ctx.restore();
}

export function drawCrane(ctx, atlases, hero, time, reduced) {
  const row = Math.max(0, rows.indexOf(hero.direction));
  const evolved = hero.mounted === 'linh-hac';
  const art = evolved ? atlases.linhCraneBody : atlases.craneBody;
  const frame = frameFor(hero, time, reduced, evolved);
  const [seatX, seatY] = (evolved ? craneLinhSeats : craneGroundSeats)[row][frame];
  const routeLift = Number.isFinite(hero.craneFlight) ? craneFlightHeight(hero.craneFlight) : 0;
  const pose = poses.get(hero);
  pose.nameplate = -seatY + routeLift - 15;

  ctx.save();
  const shadowScale = Math.max(.56, 1 - routeLift / 140);
  ellipse(ctx, '#17273355', 0, 2, (frame === 0 ? 18 : 24) * shadowScale, 5 * shadowScale);
  ctx.translate(0, -routeLift);
  ctx.imageSmoothingEnabled = false;
  sprite(ctx, art, row, frame);

  const {player} = hero;
  const skin = riderSkinRows[player.skin] ?? (player.appearance === 'female' ? 0 : 1);
  const [column, line] = conRiderCell(skin, riderDirections.indexOf(rows[row]), riderFrames[frame] * 2);
  ctx.drawImage(atlases.conRiders, column * riderTile, line * riderTile, riderTile, riderTile,
    seatX - riderHip[0] * riderScale, seatY - riderHip[1] * riderScale,
    riderCell * riderScale, riderCell * riderScale);

  // This layer is a depth mask from the same painted pose, including neck
  // and feathers facing the camera where they actually cover the rider.
  sprite(ctx, art, row + rows.length, frame);
  ctx.restore();
}
