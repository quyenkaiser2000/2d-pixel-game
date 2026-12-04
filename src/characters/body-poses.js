const width=144, height=162, baseline=144;
const views={2:0,3:1,1:2,4:3,'-2':4,'-3':3,'-1':2,'-4':1};

export const bodyAtlas = new URL('../../assets/characters/the-tu.webp', import.meta.url).href;

export const bodyArt = Object.freeze({idle:0,jump:4,dash:5,meditate:6});

export function drawBodyFrame(ctx, sheet, direction, pose, scale=1/3) {
  ctx.save();
  ctx.imageSmoothingEnabled=false;
  if (direction===-3 || direction===-1 || direction===-4) ctx.scale(-1,1);
  ctx.drawImage(sheet,pose*width,(views[direction]??0)*height,width,height,
    -width*scale/2,-baseline*scale,width*scale,height*scale);
  ctx.restore();
}
