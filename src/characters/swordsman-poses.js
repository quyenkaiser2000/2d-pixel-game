import {canvas, clamp} from '../engine/pixels.js';
import {directions} from './directions.js';
import {createDashArt} from './swordsman-dash-art.js';
import {createWalkArt} from './swordsman-walk-art.js';
import {createHeldSwordArt, swordVisuals} from './sword-visuals.js';

const spriteScale=3;
export const swordsmanScale=.82;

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

// Tip offsets measured in world units at the three strike frames. The
// weapon overlay shares the same cells, so one table covers all blade dyes.
const activeBladeTips={
  1:[[30,-7],[25,-45],[33,-22]],
  2:[[19,-3],[14,-47],[1,1]],
  3:[[26,-11],[20,-45],[26,-15]],
  4:[[31,-37],[22,-50],[28,-46]],
  '-2':[[27,-10],[14,-50],[6,-48]]
};
const loadedBladeTips={
  1:[[-23,-25],[-22,-9],[19,-18]],
  2:[[-23,-25],[-21,-5],[0,-3]],
  3:[[-23,-28],[-18,-12],[13,-15]],
  4:[[-19,-28],[18,-31],[17,-33]],
  '-2':[[24,-26],[23,-8],[7,-36]]
};

function attackBladeTip(direction,combo,loaded=false) {
  const row=direction===-3 ? 4 : direction===-4 ? 3 : direction===-1 ? 1 : direction;
  const [x,y]=(loaded ? loadedBladeTips : activeBladeTips)[row][combo];
  return [directions[direction].x<0 ? -x : x,y];
}

const heroRows={down:0,side:1,up:2};
// Each pose reshapes the head, shoulders, robe and boots around the original art.
// The values are pixel offsets at the boundaries of those four bands.
const jumpPoses=[
  {until:.08, frame:0, diagonal:0, x:[2,2,1,1,0], y:[5,5,4,2,0]},
  {until:.2, frame:1, diagonal:1, x:[3,3,2,0,-2], y:[0,0,0,0,-2]},
  {until:.34, frame:3, diagonal:2, x:[4,4,2,0,-1], y:[-1,-1,0,-2,-6]},
  {until:.62, frame:1, diagonal:3, x:[5,4,3,0,1], y:[0,0,1,-5,-10]},
  {until:.82, frame:2, diagonal:2, x:[3,3,2,0,1], y:[0,0,1,-2,-5]},
  {until:1, frame:3, diagonal:2, x:[2,2,1,0,0], y:[1,1,1,0,-1]}
];
const impactPose={frame:0, diagonal:0, x:[1,2,2,1,0], y:[7,7,5,2,0]};
const recoveryPose={frame:0, diagonal:0, x:[0,1,1,0,0], y:[3,3,2,1,0]};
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
const bladeTintCache=new WeakMap();
// Each tinted atlas is a full-size canvas, so keep only the few weapons on screen.
const tintedWeaponLimit=3;

function bladeMask(mask) {
  let tint=bladeTintCache.get(mask);
  if (tint) return tint;
  const width=mask.naturalWidth, height=mask.naturalHeight;
  const image=canvas(width,height);
  const context=image.getContext('2d');
  context.drawImage(mask,0,0);
  const pixels=context.getImageData(0,0,width,height).data;
  const alpha=new Uint8Array(width*height);
  const offsets=[], shades=[];
  for (let offset=0;offset<pixels.length;offset+=4) {
    const opacity=pixels[offset+3];
    if (!opacity) continue;
    alpha[offset>>2]=opacity;
    offsets.push(offset);
    shades.push(clamp((pixels[offset]-40)/200,0,1));
  }
  tint={width,height,alpha,offsets:Int32Array.from(offsets),shades:Float64Array.from(shades),
    segments:new Map(),weapons:new Map()};
  bladeTintCache.set(mask,tint);
  return tint;
}

function swordBladeOverlay(mask,weapon) {
  const visual=swordVisuals[weapon];
  if (!visual) return mask;

  // The mask covers only the blade. Each weapon's colours are painted once and
  // kept, so actors holding different weapons never repaint the atlas per frame.
  const tint=bladeMask(mask);
  let image=tint.weapons.get(weapon);
  if (image) {
    tint.weapons.delete(weapon);
    tint.weapons.set(weapon,image);
    return image;
  }
  const colors=visual.bladeColors;
  const imageData=new ImageData(tint.width,tint.height);
  const pixels=imageData.data;
  const middle=.62;
  for (let index=0;index<tint.offsets.length;index++) {
    const offset=tint.offsets[index], shade=tint.shades[index];
    const [dark,light,weight]=shade<middle
      ? [colors[0],colors[1],shade/middle]
      : [colors[1],colors[2],(shade-middle)/(1-middle)];
    for (let channel=0;channel<3;channel++) {
      pixels[offset+channel]=dark[channel]+(light[channel]-dark[channel])*weight;
    }
    pixels[offset+3]=tint.alpha[offset>>2];
  }
  image=canvas(tint.width,tint.height);
  image.getContext('2d').putImageData(imageData,0,0);
  image.dataset.atlas=`hero-sword:${weapon}`;
  tint.weapons.set(weapon,image);
  // A dropped atlas is never reused, so a layer that still holds it draws correctly.
  if (tint.weapons.size>tintedWeaponLimit) tint.weapons.delete(tint.weapons.keys().next().value);
  return image;
}

function bladeSegment(mask,frameX,frameY,width,height) {
  const tint=bladeMask(mask);
  const key=frameY*mask.naturalWidth+frameX;
  if (tint.segments.has(key)) return tint.segments.get(key);

  const alpha=tint.alpha;
  const points=[];
  let sumX=0, sumY=0, xx=0, xy=0, yy=0;
  for (let y=0;y<height;y++) {
    for (let x=0;x<width;x++) {
      if (alpha[(frameY+y)*mask.naturalWidth+frameX+x]<96) continue;
      points.push([x,y]);
      sumX+=x;
      sumY+=y;
      xx+=x*x;
      xy+=x*y;
      yy+=y*y;
    }
  }
  const count=points.length;
  if (count<3) {
    tint.segments.set(key,null);
    return null;
  }

  // Fit the long axis of the blade silhouette, then orient it away from the body.
  const cx=sumX/count, cy=sumY/count;
  const angle=Math.atan2(2*(xy-sumX*cy),xx-sumX*cx-yy+sumY*cy)/2;
  const dx=Math.cos(angle), dy=Math.sin(angle);
  let first=0, last=0;
  for (const [x,y] of points) {
    const along=(x-cx)*dx+(y-cy)*dy;
    first=Math.min(first,along);
    last=Math.max(last,along);
  }
  const near=[cx+first*dx,cy+first*dy];
  const far=[cx+last*dx,cy+last*dy];
  const bodyDistance=([x,y])=>Math.hypot(x-width*.5,y-height*.58);
  const segment=bodyDistance(near)<=bodyDistance(far)?[near,far]:[far,near];
  tint.segments.set(key,segment);
  return segment;
}

// All actors using an atlas share its sharpened pixels, but retain their own
// context, sword tint and pose. Assets are released when the source is gone.
const sharpened=new WeakMap();
function sharpenAtlas(image,frameWidth,frameHeight,name) {
  if (sharpened.has(image)) return sharpened.get(image);
  const source=canvas(image.naturalWidth,image.naturalHeight);
  const g=source.getContext('2d');
  g.drawImage(image,0,0);
  const {width,height}=source;
  const pixels=g.getImageData(0,0,width,height).data;
  const hd=canvas(width*spriteScale,height*spriteScale);
  hd.dataset.atlas=name;
  hd.getContext('2d').putImageData(upscaleSpriteAtlas(pixels,width,height,frameWidth,frameHeight),0,0);
  const atlas={image:hd,frameWidth,frameHeight};
  sharpened.set(image,atlas);
  return atlas;
}

export function drawSpriteFrame(ctx,atlas,column,row,x,y,smooth=false,overlay,shape) {
  const {image,frameWidth,frameHeight}=atlas;
  const w=frameWidth*spriteScale, h=frameHeight*spriteScale;
  ctx.save();
  ctx.imageSmoothingEnabled=smooth;
  if (shape) {
    for (const [top,bottom,offsetX,offsetY,lean,height] of shape) {
      const sourceHeight=bottom-top;
      ctx.save();
      ctx.transform(1,0,lean,1,x+offsetX,y+offsetY);
      ctx.drawImage(image,column*w,row*h+top*spriteScale,w,sourceHeight*spriteScale,0,0,frameWidth,height);
      if (overlay) {
        const scale=overlay.scale;
        ctx.drawImage(overlay.image,overlay.x+column*frameWidth*scale,
          overlay.y+((overlay.row ?? row)*frameHeight+top)*scale,
          frameWidth*scale,sourceHeight*scale,0,0,frameWidth,height);
      }
      ctx.restore();
    }
  } else {
    ctx.drawImage(image,column*w,row*h,w,h,x,y,frameWidth,frameHeight);
    if (overlay) {
      const maskWidth=frameWidth*overlay.scale, maskHeight=frameHeight*overlay.scale;
      ctx.drawImage(overlay.image,overlay.x+column*maskWidth,overlay.y+(overlay.row ?? row)*maskHeight,
        maskWidth,maskHeight,x,y,frameWidth,frameHeight);
    }
  }
  ctx.restore();
}

function poseShape(pose,frameHeight,direction) {
  if (!pose) return undefined;
  const bands=[0,.35,.65,.81,1].map(ratio=>Math.round(frameHeight*ratio));
  const horizontal=direction.x?1:.3;
  return bands.slice(0,-1).map((top,i)=>{
    const bottom=bands[i+1];
    const height=bottom-top+pose.y[i+1]-pose.y[i];
    return [top,bottom,pose.x[i]*horizontal,top+pose.y[i],(pose.x[i+1]-pose.x[i])*horizontal/height,height];
  });
}

function posePoint(shape,x,y) {
  if (!shape) return [x,y];
  const [top,bottom,offsetX,offsetY,lean,height]=shape.find(band=>y<band[1]) ?? shape.at(-1);
  const localY=(y-top)*height/(bottom-top);
  return [x+offsetX+lean*localY,offsetY+localY];
}

export function createSwordsmanPoses(ctx,images,drawSwordAura,drawBlade=createHeldSwordArt(images)) {
  const heroAtlas=sharpenAtlas(images.hero,48,58,'hero');
  const sideAttack=sharpenAtlas(images.side,80,66,'sword-side');
  const verticalAttack=sharpenAtlas(images.vertical,80,76,'sword-vertical');
  const diagonalAttack=[images.diagonalDown,images.diagonalUp].map(image=>({
    image,frameWidth:96,frameHeight:84
  }));
  const diagonalWalk={image:images.diagonalWalk,frameWidth:68,frameHeight:66};
  images.swordWood.dataset.atlas='hero-sword:wood';
  const bladeLayer=(weapon,x,y,scale,row)=>({image:swordBladeOverlay(images.swordWood,weapon),x,y,scale,row});
  function drawArmedFrame(atlas,column,row,x,y,layer,weapon,auraTime,shape) {
    drawSpriteFrame(ctx,atlas,column,row,x,y,false,layer,shape);
    if (auraTime===undefined || !swordVisuals[weapon]) return;
    const width=atlas.frameWidth*layer.scale;
    const height=atlas.frameHeight*layer.scale;
    const segment=bladeSegment(images.swordWood,
      layer.x+column*width,layer.y+(layer.row ?? row)*height,width,height);
    if (!segment) return;
    const [[gripX,gripY],[tipX,tipY]]=segment;
    const grip=posePoint(shape,gripX/layer.scale,gripY/layer.scale);
    const tip=posePoint(shape,tipX/layer.scale,tipY/layer.scale);
    drawSwordAura(weapon,x+grip[0],y+grip[1],x+tip[0],y+tip[1],auraTime);
  }

  function drawReadySword(facing,x,y,weapon) {
    drawBlade(ctx,x,y,...swordAngle[facing],weapon);
  }

  const dashArt=createDashArt(ctx,images.heroDash,drawBlade,drawSwordAura);
  const drawWalkingHero=createWalkArt(ctx,images.heroWalk,drawBlade,drawSwordAura);

  function drawJumpBase(direction,pose,weapon,auraTime) {
    const {frame,diagonal:diagonalFrame}=pose;
    const axis=directions[direction];
    ctx.save();
    if (axis.x<0) ctx.scale(-1,1);
    if (axis.x && axis.y) {
      const row=axis.y>0?0:1;
      drawArmedFrame(diagonalWalk,diagonalFrame,row,-34,-60,bladeLayer(weapon,0,1512,3),
        weapon,auraTime,poseShape(pose,diagonalWalk.frameHeight,axis));
    } else {
      const facing=axis.face, row=heroRows[facing];
      const [handX,handY]=swordGrips[facing][frame];
      const shape=poseShape(pose,heroAtlas.frameHeight,axis);
      const [gripX,gripY]=posePoint(shape,handX,handY);
      const x=gripX-24, y=gripY-56;
      if (facing==='up') drawReadySword(facing,x,y,weapon);
      drawSpriteFrame(ctx,heroAtlas,frame,row,-24,-56,false,undefined,shape);
      if (facing!=='up') {
        drawReadySword(facing,x,y,weapon);
        // The knuckles cover the handle while the guard and blade stay in front of the coat.
        ctx.imageSmoothingEnabled=false;
        const width=3, height=3;
        ctx.drawImage(heroAtlas.image,(frame*heroAtlas.frameWidth+handX-1)*spriteScale,
          (row*heroAtlas.frameHeight+handY-1)*spriteScale,width*spriteScale,height*spriteScale,
          x-1,y-1,width,height);
      }
      if (auraTime!==undefined && swordVisuals[weapon]) {
        const [dx,dy]=swordAngle[facing];
        const reach=swordVisuals[weapon].bladeLength/Math.hypot(dx,dy);
        drawSwordAura(weapon,x,y,x+dx*reach,y+dy*reach,auraTime);
      }
    }
    ctx.restore();
  }

  function drawDashPose(direction,t,weapon,auraTime) {
    ctx.save();
    ctx.scale(swordsmanScale,swordsmanScale);
    dashArt.dash(direction,t,weapon,auraTime);
    ctx.restore();
  }

  function drawDashRecovery(direction,weapon,auraTime) {
    ctx.save();
    ctx.scale(swordsmanScale,swordsmanScale);
    dashArt.recovery(direction,weapon,auraTime);
    ctx.restore();
  }

  function drawJumpPose(direction,progress,landing,weapon,auraTime) {
    const airborne=progress!==undefined;
    const index=airborne ? jumpPoses.findIndex(({until})=>progress<=until) : -1;
    const key=airborne ? jumpPoses[index] ?? jumpPoses.at(-1) : landing>.065 ? impactPose : recoveryPose;
    // Interpolate joint landmarks, never texture pixels. The blade overlay and
    // painted grip are projected through exactly the same bands as the hand.
    const previous=index>0 ? jumpPoses[index-1] : key;
    const t=index>0 ? clamp((progress-previous.until)/(key.until-previous.until),0,1) : 1;
    const pose={...key,x:key.x.map((x,i)=>previous.x[i]+t*(x-previous.x[i])),
      y:key.y.map((y,i)=>previous.y[i]+t*(y-previous.y[i]))};
    const diagonal=directions[direction].x && directions[direction].y;
    const scale=swordsmanScale*(diagonal ? 1.08 : 1);
    ctx.save();
    ctx.scale(scale,scale);
    drawJumpBase(direction,pose,weapon,auraTime);
    ctx.restore();
  }

  function drawAttackPose(direction,row,frame,offsetX=0,offsetY=0,weapon,auraTime) {
    const {x,y}=directions[direction];
    const diagonal=x && y;
    const atlas=diagonal?diagonalAttack[y<0?1:0]:x?sideAttack:verticalAttack;
    const blade=diagonal?bladeLayer(weapon,0,y<0?756:0,3)
      :x?bladeLayer(weapon,0,1908,1):bladeLayer(weapon,816,1512,1);
    const atlasRow=!x && y<0?row+3:row;
    ctx.save();
    ctx.scale(x<0?-swordsmanScale:swordsmanScale,swordsmanScale);
    drawArmedFrame(atlas,frame,atlasRow,offsetX-(diagonal?48:39),
      offsetY-(diagonal?73:x?63:66),blade,weapon,auraTime);
    ctx.restore();
  }

  return {drawWalkingHero,drawDashPose,attackBladeTip,drawDashRecovery,drawJumpPose,drawAttackPose};
}
