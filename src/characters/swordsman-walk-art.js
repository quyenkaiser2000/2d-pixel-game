import {drawCostumeFrame} from './costume-frame.js';

// Walk cycle and neutral pose share an atlas, with one row per direction.
const frameWidth=72, frameHeight=64;
const feetX=36, feetY=60;
const walkCycle=[1,2,3,2];

export function walkCycleFrame(stride) {
  return stride > 0 ? walkCycle[Math.floor(stride/7)%walkCycle.length] : 0;
}

const views={
  2: {row:0, near:true, angles:[2.10,2.03,2.13,2.17], hands:[[29,39.6],[28.7,39.6],[28.8,39.3],[28.9,40]]},
  3: {row:1, near:true, angles:[2.15,2.08,2.20,2.24], hands:[[29.7,39.9],[30.3,40.2],[29.3,40.5],[30.1,40.2]]},
  1: {row:2, near:true, angles:[.90,.84,.95,1.00], hands:[[31.6,40.9],[33.5,40.8],[34.3,40.6],[34,40.8]]},
  4: {row:3, near:true, angles:[.77,.72,.81,.85], hands:[[43.6,40.7],[44.1,40.2],[43.9,40.2],[44.8,40.6]]},
  '-2': {row:4, near:false, angles:[.88,.80,.90,.94], hands:[[42.1,39],[44,39.2],[42.6,38.9],[43,39.6]]},
  '-3': {row:5, near:false, angles:[.88,.82,.91,.98], hands:[[42.3,39.5],[42.6,39.5],[42.8,38.9],[43.2,39.4]]},
  '-1': {row:6, near:false, angles:[2.17,2.13,2.24,2.28], hands:[[28.6,38.6],[28.2,38.4],[29.3,38.1],[29.6,38.1]]},
  '-4': {row:7, near:false, angles:[2.12,2.05,2.19,2.22], hands:[[27.4,38],[29.3,38],[28,37.7],[29.4,37.7]]}
};

export function createWalkArt(ctx,sheet,drawBlade,drawSwordAura) {
  const density=sheet.naturalWidth/(4*frameWidth);
  const cellWidth=frameWidth*density, cellHeight=frameHeight*density;
  return function drawWalk(direction,stride,weapon,auraTime) {
    const {row,near,angles,hands}=views[direction];
    const frame=walkCycleFrame(stride);
    const [handX,handY]=hands[frame];
    const x=handX-feetX, y=handY-feetY;
    const dx=Math.cos(angles[frame]), dy=Math.sin(angles[frame]);
    const sourceX=frame*cellWidth, sourceY=row*cellHeight;
    ctx.imageSmoothingEnabled=false;
    let length;
    if (!near) length=drawBlade(ctx,x,y,dx,dy,weapon);
    ctx.save();
    drawCostumeFrame(ctx,sheet,sourceX,sourceY,cellWidth,cellHeight,-feetX,-feetY,frameWidth,frameHeight);
    ctx.restore();
    if (near) {
      length=drawBlade(ctx,x,y,dx,dy,weapon);
      // The hand is repainted over the handle only; the guard and blade stay visible.
      const fistX=Math.round(handX)-2, fistY=Math.round(handY)-2;
      ctx.drawImage(sheet,sourceX+fistX*density,sourceY+fistY*density,4*density,4*density,
        fistX-feetX,fistY-feetY,4,4);
    }
    if (auraTime!==undefined && length) {
      const reach=length/Math.hypot(dx,dy);
      drawSwordAura(weapon,x,y,x+dx*reach,y+dy*reach,auraTime);
    }
  };
}
