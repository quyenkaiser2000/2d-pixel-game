import {canvas, clamp, detailLine, polygon} from '../engine/pixels.js';
import {directions} from './directions.js';

const spriteScale=3;
export const swordsmanScale=.75;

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
const steelBlade=['#304858','#8faebc','#f5f8ed'];
const woodenBlade=['#523824','#ba8146','#ebc181'];

function sharpenAtlas(image,frameWidth,frameHeight,name) {
  const source=canvas(image.naturalWidth,image.naturalHeight);
  const g=source.getContext('2d');
  g.drawImage(image,0,0);
  const {width,height}=source;
  const pixels=g.getImageData(0,0,width,height).data;
  const hd=canvas(width*spriteScale,height*spriteScale);
  hd.dataset.atlas=name;
  hd.getContext('2d').putImageData(upscaleSpriteAtlas(pixels,width,height,frameWidth,frameHeight),0,0);
  return {image:hd,frameWidth,frameHeight};
}

export function drawSpriteFrame(ctx,atlas,column,row,x,y,smooth=false,overlay) {
  const {image,frameWidth,frameHeight}=atlas;
  const w=frameWidth*spriteScale, h=frameHeight*spriteScale;
  ctx.save();
  ctx.imageSmoothingEnabled=smooth;
  ctx.drawImage(image,column*w,row*h,w,h,x,y,frameWidth,frameHeight);
  if (overlay) {
    const maskWidth=frameWidth*overlay.scale, maskHeight=frameHeight*overlay.scale;
    ctx.drawImage(overlay.image,overlay.x+column*maskWidth,overlay.y+(overlay.row ?? row)*maskHeight,
      maskWidth,maskHeight,x,y,frameWidth,frameHeight);
  }
  ctx.restore();
}

export function createSwordsmanPoses(ctx,images) {
  const heroAtlas=sharpenAtlas(images.hero,48,58,'hero');
  const sideAttack=sharpenAtlas(images.side,80,66,'sword-side');
  const verticalAttack=sharpenAtlas(images.vertical,80,76,'sword-vertical');
  const diagonalAttack=[images.diagonalDown,images.diagonalUp].map(image=>({
    image,frameWidth:96,frameHeight:84
  }));
  // The opening strike poses have both feet planted and the sword already painted in the hand.
  const idleWidth=96, idleHeight=84;
  const idleImage=canvas(idleWidth*spriteScale,idleHeight*spriteScale*2);
  idleImage.dataset.atlas='hero-diagonal-idle';
  const idleCtx=idleImage.getContext('2d');
  for (const [row,atlas] of diagonalAttack.entries()) {
    const w=idleWidth*spriteScale, h=idleHeight*spriteScale;
    idleCtx.drawImage(atlas.image,0,0,w,h,0,row*h,w,h);
  }
  const diagonalIdle={image:idleImage,frameWidth:idleWidth,frameHeight:idleHeight};
  const diagonalWalk={image:images.diagonalWalk,frameWidth:68,frameHeight:66};
  // The packed layer contains only the blade pixels. The untouched atlases supply every body part.
  const woodLayer=(x,y,scale,row)=>({image:images.swordWood,x,y,scale,row});
  const diagonalWood=[woodLayer(0,0,3),woodLayer(0,756,3)];
  const diagonalIdleWood=[woodLayer(0,0,3,0),woodLayer(0,756,3,0)];
  const walkingWood=woodLayer(0,1512,3);
  const sideWood=woodLayer(0,1908,1);
  const verticalWood=woodLayer(816,1512,1);

  function drawReadySword(facing,x,y,wooden) {
    const [dx,dy]=swordAngle[facing];
    const [edge,body,highlight]=wooden?woodenBlade:steelBlade;
    const point=(forward,side)=>[x+dx*forward-dy*side,y+dy*forward+dx*side];
    polygon(ctx,'#263440',[point(-5,-1.7),point(5,-1.7),point(5,1.7),point(-5,1.7)]);
    detailLine(ctx,...point(-4,0),...point(4,0),'#96755a');
    polygon(ctx,edge,[point(3,-2.6),point(20,-2.6),point(24,0),point(20,2.4),point(3,2.4)]);
    polygon(ctx,body,[point(5,-1.5),point(20,-1.5),point(23,0),point(20,1.3),point(5,1.3)]);
    detailLine(ctx,...point(5,-1),...point(22,-.6),highlight);
    detailLine(ctx,...point(3,-3),...point(3,3),'#523f37');
    detailLine(ctx,...point(4,-2.5),...point(4,2.5),'#d8af6d');
  }

  function drawReadyHero(direction,{frame=0,diagonalFrame=0,lift=0,smooth=false,wooden=false}={}) {
    const axis=directions[direction];
    ctx.save();
    if (axis.x<0) ctx.scale(-1,1);
    if (axis.x && axis.y) {
      const row=axis.y>0?0:1;
      if (frame) drawSpriteFrame(ctx,diagonalWalk,diagonalFrame,row,-34,-60,false,wooden?walkingWood:undefined);
      else drawSpriteFrame(ctx,diagonalIdle,0,row,-48,-73,false,wooden?diagonalIdleWood[row]:undefined);
    } else {
      const facing=axis.face, row=heroRows[facing];
      const [handX,handY]=swordGrips[facing][frame];
      const x=handX-24, y=handY-56+lift;
      if (facing==='up') drawReadySword(facing,x,y,wooden);
      drawSpriteFrame(ctx,heroAtlas,frame,row,-24,-56+lift,smooth);
      if (facing!=='up') {
        drawReadySword(facing,x,y,wooden);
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

  function drawWalkingHero(direction,stride,wooden=false) {
    const step=Math.floor(stride/7)%walkFrames.length;
    const frame=stride?walkFrames[step]:0;
    drawReadyHero(direction,{frame,diagonalFrame:step,lift:frame===2?-1:0,wooden});
  }

  function drawDashPose(direction,t,wooden=false) {
    const axis=directions[direction], tuck=Math.sin(Math.PI*clamp(t,0,1));
    const frame=t<.18?1:t<.82?3:2;
    ctx.save();
    ctx.scale(swordsmanScale,swordsmanScale);
    if (axis.x) ctx.rotate(Math.sign(axis.x)*.14*tuck);
    else ctx.translate(0,axis.y*3*tuck);
    ctx.scale(1,1-.12*tuck);
    drawReadyHero(direction,{frame,diagonalFrame:frame,smooth:true,wooden});
    ctx.restore();
  }

  function drawAttackPose(direction,row,frame,offsetX=0,offsetY=0,wooden=false) {
    const {x,y}=directions[direction];
    const diagonal=x && y;
    const atlas=diagonal?diagonalAttack[y<0?1:0]:x?sideAttack:verticalAttack;
    const wood=diagonal?diagonalWood[y<0?1:0]:x?sideWood:verticalWood;
    const atlasRow=!x && y<0?row+3:row;
    ctx.save();
    ctx.scale(x<0?-swordsmanScale:swordsmanScale,swordsmanScale);
    drawSpriteFrame(ctx,atlas,frame,atlasRow,offsetX-(diagonal?48:39),
      offsetY-(diagonal?73:x?63:66),false,wooden?wood:undefined);
    ctx.restore();
  }

  return {drawWalkingHero,drawDashPose,drawAttackPose};
}
