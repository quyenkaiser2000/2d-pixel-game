const cellWidth = 96;
const cellHeight = 108;
const anchorX = 48;
const anchorY = 96;
const scale = .5;

// Each costume uses the same five views. The three west-facing views mirror
// the corresponding east-facing art, preserving the empty-hand silhouette.
const views = {
  2:[0,false], 3:[1,false], 1:[2,false], 4:[3,false], '-2':[4,false],
  '-3':[3,true], '-1':[2,true], '-4':[1,true]
};
const costumeBlock = new Map([['nguyet-hoa',2], ['truc-anh',3], ['lam-phong',4]]);

export const talismanPose = Object.freeze({
  ready:0, walkLeft:1, walkRight:2, leap:3, dash:4, cast:5, meditate:6
});
const walkCycle = [talismanPose.walkLeft, talismanPose.walkRight];

export function talismanWalkPose(stride) {
  return stride > 0 ? walkCycle[Math.floor(stride / 9) % walkCycle.length] : talismanPose.ready;
}

export function drawTalismanPose(ctx, sheet, player, direction, pose) {
  const [view, mirror] = views[direction] ?? views[2];
  const block = costumeBlock.get(player.skin) ?? (player.appearance === 'female' ? 0 : 1);
  const row = block * 5 + view;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (mirror) ctx.scale(-1, 1);
  ctx.drawImage(sheet, pose*cellWidth,row*cellHeight,cellWidth,cellHeight,
    -anchorX*scale,-anchorY*scale,cellWidth*scale,cellHeight*scale);
  ctx.restore();
}
