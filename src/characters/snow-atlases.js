import {regalia} from './wolf-regalia.js';
import {drawSpriteFrame} from './swordsman-poses.js';

export function createSnowAtlases(ctx,images) {
  const atlas=(image)=>({image,frameWidth:84,frameHeight:58});
  const wolf=atlas(images.wolf);
  const wolfMotion=atlas(images.wolfMotion);
  const wolfTween=atlas(images.wolfTween);
  const wolfWalk=atlas(images.wolfWalk);

  // Bake a sprite once per pose and rank. Avoid a canvas filter pass on every frame.
  const frames=new Map();
  function drawWolfFrame(atlas,frame,columns,rank=0) {
    if (frame<0) return false;
    const col=frame%columns,row=Math.floor(frame/columns);
    if (!rank) drawSpriteFrame(ctx,atlas,col,row,-42,-55);
    else {
      const key=rank*100+[wolf,wolfMotion,wolfTween,wolfWalk].indexOf(atlas)*10+frame;
      let sprite=frames.get(key);
      if (!sprite) {
        sprite=document.createElement('canvas');
        sprite.width=252; sprite.height=174;
        const g=sprite.getContext('2d');
        g.scale(3,3);
        g.translate(42,55);
        g.filter=['none','hue-rotate(-38deg)','hue-rotate(64deg)','sepia(.8) saturate(1.6)'][rank];
        drawSpriteFrame(g,atlas,col,row,-42,-55);
        g.filter='none';
        regalia(g,rank,atlas===wolf?'base':atlas===wolfTween?'tween':'motion',frame);
        frames.set(key,sprite);
      }
      ctx.save();
      ctx.imageSmoothingEnabled=false;
      ctx.drawImage(sprite,-42,-55,84,58);
      ctx.restore();
    }
    return true;
  }

  return {
    drawWolfSprite:(frame,rank)=>drawWolfFrame(wolf,frame,2,rank),
    drawWolfMotion:(frame,rank)=>drawWolfFrame(wolfMotion,frame,3,rank),
    drawWolfTween:(frame,rank)=>drawWolfFrame(wolfTween,frame,3,rank),
    drawWolfWalk:(frame,rank)=>drawWolfFrame(wolfWalk,frame,3,rank)
  };
}
