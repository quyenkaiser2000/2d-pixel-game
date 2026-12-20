import {drawRobe,robeSheets} from './robe-poses.js';
import { walkCycleFrame } from './swordsman-walk-art.js';

// Match one source texel to one canvas pixel at the game's default 3× render scale.
const cellWidth = 144;
const cellHeight = 162;
const anchorX = 72;
const anchorY = 144;
const scale = 1 / 3;

// Each costume uses the same five views. The three west-facing views mirror
// the corresponding east-facing art, preserving the empty-hand silhouette.
const views = {
  2:[0,false], 3:[1,false], 1:[2,false], 4:[3,false], '-2':[4,false],
  '-3':[3,true], '-1':[2,true], '-4':[1,true]
};
const costumeBlock = new Map([['nguyet-hoa',2], ['truc-anh',3], ['lam-phong',4]]);

export const talismanPose = Object.freeze({
  ready:0, walkLeft:1, walkRight:2, leap:3, dash:4, cast:5, meditate:6, walkPassing:7
});
const walkFrames = [talismanPose.ready, talismanPose.walkLeft, talismanPose.walkPassing, talismanPose.walkRight];

export function talismanWalkPose(stride) {
  return walkFrames[walkCycleFrame(stride)];
}

export function drawTalismanPose(ctx, sheet, player, direction, pose, atlases={}) {
  const art=robeSheets(atlases,player);
  if (art?.magic && art.move) {
    const frames=[['magic',0],['magic',1],['magic',3],['move',2],
      ['move',1],['move',3],['walk',art.meditationColumn],['magic',2]];
    return drawRobe(ctx,art,direction,...frames[pose]);
  }
  if (art?.reaction && art.move && art.extra) {
    const frames=[['reaction',2],['reaction',2],['reaction',3],['move',2],
      ['move',1],['extra',1],['extra',0],['reaction',3]];
    return drawRobe(ctx,art,direction,...frames[pose]);
  }
  const [view, mirror] = views[direction] ?? views[2];
  const block = costumeBlock.get(player.skin) ?? (player.appearance === 'female' ? 0 : 1);
  const row = block * 5 + view;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  // Frame placement is snapped after the camera and jump/walk offsets are applied.
  const {a, d, e, f} = ctx.getTransform();
  ctx.translate((Math.round(e) - e) / a, (Math.round(f) - f) / d);
  if (mirror) ctx.scale(-1, 1);
  ctx.drawImage(sheet, pose*cellWidth,row*cellHeight,cellWidth,cellHeight,
    -anchorX*scale,-anchorY*scale,cellWidth*scale,cellHeight*scale);
  ctx.restore();
}
