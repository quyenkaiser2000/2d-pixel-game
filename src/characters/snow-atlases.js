import {canvas, clamp, detailLine, polygon} from '../engine/pixels.js';
import {directions} from './directions.js';

const spriteScale=3;
export const snowHeroScale=.75;

function sharpenSpritePixels(pixels,width,height,frameWidth,frameHeight) {
  const luminance=new Uint8Array(width*height);
  for (let i=0;i<luminance.length;i++) {
    const p=i*4;
    luminance[i]=(54*pixels[p]+183*pixels[p+1]+19*pixels[p+2])>>8;
  }
  const sharp=pixels.slice();
  for (let y=0;y<height;y++) {
    for (let x=0;x<width;x++) {
      const i=y*width+x, p=i*4;
      if (pixels[p+3]<128) continue;
      let total=0, count=0;
      const neighbors=[
        x%frameWidth>0?i-1:i,
        x%frameWidth<frameWidth-1?i+1:i,
        y%frameHeight>0?i-width:i,
        y%frameHeight<frameHeight-1?i+width:i
      ];
      for (const neighbor of neighbors) {
        if (neighbor===i || pixels[neighbor*4+3]<128) continue;
        total+=luminance[neighbor];
        count++;
      }
      if (count<2) continue;
      const contrast=luminance[i]-total/count;
      if (Math.abs(contrast)<4) continue;
      const gain=clamp(contrast*.65,-18,18);
      sharp[p]=pixels[p]+gain;
      sharp[p+1]=pixels[p+1]+gain;
      sharp[p+2]=pixels[p+2]+gain;
    }
  }
  return new Uint32Array(sharp.buffer);
}

// Scale3x reconstructs corners and diagonal edges from adjacent colors.
function upscaleSpriteAtlas(pixels, width, height, frameWidth, frameHeight) {
  const source=new Uint32Array(pixels.buffer,pixels.byteOffset,pixels.length/4);
  const sharp=sharpenSpritePixels(pixels,width,height,frameWidth,frameHeight);
  const outputWidth=width*spriteScale;
  const output=new ImageData(outputWidth,height*spriteScale);
  const target=new Uint32Array(output.data.buffer);
  const similar=(a,b) => {
    if (source[a]===source[b]) return true;
    const i=a*4, j=b*4;
    const alphaA=pixels[i+3], alphaB=pixels[j+3];
    if (alphaA<16 && alphaB<16) return true;
    return Math.abs(alphaA-alphaB)<=20
      && Math.abs(pixels[i]-pixels[j])<=18
      && Math.abs(pixels[i+1]-pixels[j+1])<=18
      && Math.abs(pixels[i+2]-pixels[j+2])<=18;
  };

  for (let y=0;y<height;y++) {
    // At cell edges, reuse the edge pixel instead of sampling another pose.
    const above=y%frameHeight===0?0:-width;
    const below=y%frameHeight===frameHeight-1?0:width;
    for (let x=0;x<width;x++) {
      const left=x%frameWidth===0?0:-1;
      const right=x%frameWidth===frameWidth-1?0:1;
      // A B C / D E F / G H I is the 3×3 neighborhood around E.
      const e=y*width+x;
      const a=e+above+left, b=e+above, c=e+above+right;
      const d=e+left, f=e+right;
      const g=e+below+left, h=e+below, i=e+below+right;
      const top=y*spriteScale*outputWidth+x*spriteScale;
      const middle=top+outputWidth, bottom=middle+outputWidth;
      const center=sharp[e];

      if (similar(b,h) || similar(d,f)) {
        target[top]=target[top+1]=target[top+2]=center;
        target[middle]=target[middle+1]=target[middle+2]=center;
        target[bottom]=target[bottom+1]=target[bottom+2]=center;
        continue;
      }

      const db=similar(d,b), bf=similar(b,f), dh=similar(d,h), hf=similar(h,f);
      target[top]=db?sharp[d]:center;
      target[top+1]=(db&&!similar(e,c)) || (bf&&!similar(e,a))?sharp[b]:center;
      target[top+2]=bf?sharp[f]:center;
      target[middle]=(db&&!similar(e,g)) || (dh&&!similar(e,a))?sharp[d]:center;
      target[middle+1]=center;
      target[middle+2]=(bf&&!similar(e,i)) || (hf&&!similar(e,c))?sharp[f]:center;
      target[bottom]=dh?sharp[d]:center;
      target[bottom+1]=(dh&&!similar(e,i)) || (hf&&!similar(e,g))?sharp[h]:center;
      target[bottom+2]=hf?sharp[f]:center;
    }
  }
  return output;
}

const heroRows={down:0,side:1,up:2};
const walkFrames=[1,2,3,2];
const swordGrips={
  down:[[17,36],[18,33],[16,36],[18,32]],
  side:[[23,36],[30,29],[22,35],[31,29]],
  up:[[31,36],[30,33],[30,35],[30,34]]
};
const swordAngle={
  down:[-.62,.78],
  side:[.56,.83],
  up:[.74,.67]
};

function sharpenAtlas(image,frameWidth,frameHeight,name) {
  const source=canvas(image.naturalWidth,image.naturalHeight);
  const g=source.getContext('2d');
  g.drawImage(image,0,0);
  const {width,height}=source;
  const pixels=g.getImageData(0,0,width,height).data;
  const hd=canvas(width*spriteScale,height*spriteScale);
  hd.dataset.atlas=name;
  hd.getContext('2d').putImageData(upscaleSpriteAtlas(pixels,width,height,frameWidth,frameHeight),0,0);
  return {image:hd,frameWidth,frameHeight,ready:true};
}

export function createSnowAtlases(ctx,images) {
  const heroAtlas=sharpenAtlas(images.hero,48,58,'hero');
  const attackAtlas=sharpenAtlas(images.side,80,66,'sword-side');
  const verticalAtlas=sharpenAtlas(images.vertical,80,76,'sword-vertical');
  const atlas=(image,frameWidth,frameHeight,cues)=>({image,frameWidth,frameHeight,cues,ready:true});
  const diagonalAttackAtlases={
    1:atlas(images.diagonalDown,96,84,[[-28,-34],[-22,-14],[17,-18]]),
    '-1':atlas(images.diagonalUp,96,84,[[-24,-36],[23,-40],[20,-40]])
  };
  // The opening strike poses have both feet planted and the sword already painted in the hand.
  const idleWidth=96, idleHeight=84;
  const idleImage=canvas(idleWidth*spriteScale,idleHeight*spriteScale*2);
  idleImage.dataset.atlas='hero-diagonal-idle';
  const idleCtx=idleImage.getContext('2d');
  for (const [row,sign] of [1,-1].entries()) {
    const w=idleWidth*spriteScale, h=idleHeight*spriteScale;
    idleCtx.drawImage(diagonalAttackAtlases[sign].image,0,0,w,h,0,row*h,w,h);
  }
  const diagonalIdle=atlas(idleImage,idleWidth,idleHeight);
  const diagonalWalk=atlas(images.diagonalWalk,68,66);
  const wolf=atlas(images.wolf,84,58);
  const wolfMotion=atlas(images.wolfMotion,84,58);
  const wolfTween=atlas(images.wolfTween,84,58);
  const wolfWalk=atlas(images.wolfWalk,84,58);

  function drawSpriteFrame(atlas,column,row,x,y,smooth=false) {
    const {image,frameWidth,frameHeight}=atlas;
    const w=frameWidth*spriteScale, h=frameHeight*spriteScale;
    ctx.save();
    ctx.imageSmoothingEnabled=smooth;
    ctx.drawImage(image,column*w,row*h,w,h,x,y,frameWidth,frameHeight);
    ctx.restore();
  }

  function drawReadySword(facing,x,y) {
    const [dx,dy]=swordAngle[facing];
    const point=(forward,side)=>[x+dx*forward-dy*side,y+dy*forward+dx*side];
    polygon(ctx,'#263440',[point(-5,-1.7),point(5,-1.7),point(5,1.7),point(-5,1.7)]);
    detailLine(ctx,...point(-4,0),...point(4,0),'#96755a');
    polygon(ctx,'#304858',[point(3,-2.6),point(20,-2.6),point(24,0),point(20,2.4),point(3,2.4)]);
    polygon(ctx,'#8faebc',[point(5,-1.5),point(20,-1.5),point(23,0),point(20,1.3),point(5,1.3)]);
    detailLine(ctx,...point(5,-1),...point(22,-.6),'#f5f8ed');
    detailLine(ctx,...point(3,-3),...point(3,3),'#523f37');
    detailLine(ctx,...point(4,-2.5),...point(4,2.5),'#d8af6d');
  }

  function drawReadyHero(direction,{frame=0,diagonalFrame=0,lift=0,smooth=false}={}) {
    const axis=directions[direction];
    ctx.save();
    if (axis.x<0) ctx.scale(-1,1);
    if (axis.x && axis.y) {
      const row=axis.y>0?0:1;
      if (frame) drawSpriteFrame(diagonalWalk,diagonalFrame,row,-34,-60);
      else drawSpriteFrame(diagonalIdle,0,row,-48,-73);
    } else {
      const facing=axis.face, row=heroRows[facing];
      const [handX,handY]=swordGrips[facing][frame];
      const x=handX-24, y=handY-56+lift;
      if (facing==='up') drawReadySword(facing,x,y);
      drawSpriteFrame(heroAtlas,frame,row,-24,-56+lift,smooth);
      if (facing!=='up') {
        drawReadySword(facing,x,y);
        // The knuckles cover the handle while the guard and blade stay in front of the coat.
        ctx.imageSmoothingEnabled=smooth;
        const width=3, height=3;
        ctx.drawImage(heroAtlas.image,(frame*heroAtlas.frameWidth+handX-1)*spriteScale,
          (row*heroAtlas.frameHeight+handY-1)*spriteScale,width*spriteScale,height*spriteScale,
          x-1,y-1,width,height);
      }
    }
    ctx.restore();
  }

  function drawWolfFrame(atlas,frame,columns) {
    if (frame<0) return false;
    drawSpriteFrame(atlas,frame%columns,Math.floor(frame/columns),-42,-55);
    return true;
  }

  return {
    heroAtlas,attackAtlas,verticalAtlas,diagonalAttackAtlases,walkFrames,
    drawSpriteFrame,drawReadyHero,
    drawWolfSprite:frame=>drawWolfFrame(wolf,frame,2),
    drawWolfMotion:frame=>drawWolfFrame(wolfMotion,frame,3),
    drawWolfTween:frame=>drawWolfFrame(wolfTween,frame,3),
    drawWolfWalk:frame=>drawWolfFrame(wolfWalk,frame,3)
  };
}
