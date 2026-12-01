import {drawSpriteFrame} from './swordsman-poses.js';

export function createSnowAtlases(ctx,images) {
  const atlas=(image)=>({image,frameWidth:84,frameHeight:58});
  const wolf=atlas(images.wolf);
  const wolfMotion=atlas(images.wolfMotion);
  const wolfTween=atlas(images.wolfTween);
  const wolfWalk=atlas(images.wolfWalk);

  function drawWolfFrame(atlas,frame,columns) {
    if (frame<0) return false;
    drawSpriteFrame(ctx,atlas,frame%columns,Math.floor(frame/columns),-42,-55);
    return true;
  }

  return {
    drawWolfSprite:frame=>drawWolfFrame(wolf,frame,2),
    drawWolfMotion:frame=>drawWolfFrame(wolfMotion,frame,3),
    drawWolfTween:frame=>drawWolfFrame(wolfTween,frame,3),
    drawWolfWalk:frame=>drawWolfFrame(wolfWalk,frame,3)
  };
}
