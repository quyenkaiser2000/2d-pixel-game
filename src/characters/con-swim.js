import {regalia,train} from './beast-frames.js';
import {bodyFrame,rideMotion} from './ride-evolution.js';
import {riderSheet} from './ride-poses.js';
import {drawKunRider} from './mounted-rider.js';
import {createKunMotion} from './kun-motion.js';
import {kunMountIds} from './kun.js';
import {drawTide,drawYoungKun,kunHeights} from './kun-art.js';
import {tigerNameplateHeight} from './tiger-art.js';
import {drawJadeFins,drawTideWake} from '../effects/hunt-appearance.js';
import {equippedHuntLook} from './hunt-cosmetics.js';
import {directions} from './directions.js';
import {deerNameplateHeight} from './deer-art.js';
import {isCrane,isDeer,isTiger,isMounted} from './mounts.js';
import {craneNameplateHeight} from './crane-flight-art.js';
import {drawConSaddle} from './con-saddle.js';
import {conPairImage} from './con-pair-art.js';
import {conPairAtlasOrigin, conPairBounds, conPairDensity} from './con-pair-frames.js';
import {conSwimFrames, createConMotion} from './con-pair-motion.js';
import {crestBox, seatPose,
  swimAtlasOrigin, swimBounds, swimDensity, swimSeats} from './con-seat-motion.js';

export const conSeatHeight = 81;

const east = {row:0, shadow:[46,10]};
const southEast = {row:1, shadow:[40,12]};
const northEast = {row:2, shadow:[40,12]};
const south = {row:3, shadow:[21,19], forelock:true};
const north = {row:4, shadow:[20,18]};
const views = {
  1:east, '-1':{...east, flip:true},
  3:southEast, '-4':{...southEast, flip:true},
  4:northEast, '-3':{...northEast, flip:true},
  2:south, '-2':north
};

const artScale = .88;

export function mountNameplateHeight(hero) {
  if (kunMountIds.includes(hero.mounted)) return kunHeights[kunMountIds.indexOf(hero.mounted)]-3;
  if (isCrane(hero.mounted)) return craneNameplateHeight(hero);
  if (isTiger(hero.mounted)) return tigerNameplateHeight(hero);
  if (isDeer(hero.mounted)) return deerNameplateHeight(hero);
  return isMounted(hero.mounted) ? conSeatHeight - 3 : hero.jumpHeight;
}

export function createConRenderer(ctx, atlases) {
  const {conCrest}=atlases;
  const motion = createConMotion();
  const youngMotion=createKunMotion();


  return function drawCon(hero, now, reduced, withRider=true) {
    const {direction, stride, player} = hero;
    const {row,shadow,flip,forelock} = views[direction] ?? south;
    const axis = directions[direction] ?? directions[2];
    const sprint=hero.kunMode==='sprint'||hero.lootSpeedBoost;
    const rate=hero.ridePath===1?1.2:hero.ridePath===2 ? .82 : 1;
    const frame=motion(now,stride>0,reduced,rate*(hero.ridePath && sprint?1.35:1));
    const tier=kunMountIds.indexOf(hero.mounted)+1;
    const [shadowX,shadowY] = shadow;
    const shadowScale=tier && tier<5 ? .39+tier*.11 : 1;

    ctx.save();
    ctx.fillStyle = '#182d4a32';
    ctx.beginPath();
    ctx.ellipse(-axis.x*16*shadowScale, -axis.y*8*shadowScale+2, shadowX*shadowScale, shadowY*shadowScale, axis.x * axis.y * .49, 0, Math.PI*2);
    ctx.fill();
    if (tier) drawTide(ctx,tier,hero,now,reduced);
    if (tier && tier<5) {
      drawYoungKun(ctx,atlases,hero,tier,youngMotion(hero,tier-1,now,reduced),withRider,now,reduced);
      ctx.restore();
      return;
    }
    const colors=rideMotion(ctx,hero,'kun',now,reduced,-conSeatHeight,frame/conSwimFrames);
    train(ctx,atlases.branchRegalia,hero,'kun',tier,0,-conSeatHeight,now,reduced);
    const wake=equippedHuntLook(player,'mountWake');
    if (wake && stride>0) drawTideWake(ctx,axis,now,reduced);
    const fin=equippedHuntLook(player,'mountFin');
    ctx.translate(0,-conSeatHeight);
    ctx.scale(flip ? -artScale : artScale, artScale);
    const {a,b} = ctx.getTransform();
    const screenScale = Math.hypot(a,b);
    // Filter reductions only. Enlarging a frame should preserve the drawn pixels.
    ctx.imageSmoothingQuality = 'medium';
    if (fin) drawJadeFins(ctx,row,now,reduced,{behind:true});
    const customRider = withRider && riderSheet(atlases,player);
    const paired = !colors && withRider && !customRider && conPairImage(player);
    if (paired) {
      const [left,top,width,height] = conPairBounds[row];
      const [sourceX,sourceY] = conPairAtlasOrigin(row,frame);
      ctx.imageSmoothingEnabled = screenScale < conPairDensity;
      ctx.drawImage(paired,sourceX,sourceY,width*conPairDensity,height*conPairDensity,
        left,top,width,height);
      if (fin) drawJadeFins(ctx,row,now,reduced);
      ctx.restore();
      return;
    }
    const fallback=frame<conSwimFrames?frame:
      colors && !reduced?[0,1,0,conSwimFrames-1][frame-conSwimFrames]:0;
    const [seatX,seatY] = swimSeats[row];
    const [left,top,width,height] = swimBounds[row];
    const [sourceX,sourceY] = swimAtlasOrigin(row,fallback);
    const seat = seatPose(row,fallback);
    ctx.imageSmoothingEnabled = screenScale < swimDensity;
    // con-swim.webp loads on demand (mount-art.js); callers wait for it first.
    bodyFrame(ctx,colors,atlases.conSwim,sourceX,sourceY,width*swimDensity,height*swimDensity,
      left-seatX,top-seatY,width,height);

    ctx.save();
    if (fin) drawJadeFins(ctx,row,now,reduced);
    ctx.save();
    ctx.scale(flip?-1:1,1);
    regalia(ctx,atlases.branchRegalia,hero,'kun',tier,flip?-seat.x:seat.x,seat.y,now,reduced);
    ctx.restore();
    ctx.translate(seat.x,seat.y);
    ctx.rotate(seat.pitch);
    drawConSaddle(ctx,row,!customRider);
    ctx.scale(flip ? -1 : 1, 1);
    if (withRider) drawKunRider(ctx,atlases,hero,0,1);
    ctx.restore();

    // Only the blue center horn occludes the rider, using its painted silhouette.
    if (forelock) {
      const [x,y,w,h] = crestBox;
      bodyFrame(ctx,colors,conCrest,fallback*w*swimDensity,0,w*swimDensity,h*swimDensity,x-seatX,y-seatY,w,h);
    }
    ctx.restore();
  };
}
