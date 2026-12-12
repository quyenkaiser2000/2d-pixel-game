import {directions} from './directions.js';

// Each half-step is seven world pixels. At contact the boot travels against
// the ground velocity, then lifts to pass the supporting leg. The sword arm
// follows the aiming direction, irrespective of the direction of travel.
export function footPlant(stride,side) {
  const t=(stride/14+(side<0?.5:0))%1;
  if (t<.5) return {travel:3.5-14*t,lift:0};
  const swing=t*2-1;
  return {travel:7*swing*swing*(3-2*swing)-3.5,lift:2*Math.sin(Math.PI*swing)};
}

// The outer arm is free of the costume only in the extended, sideways poses.
// Hatted looks need a wider shoulder margin to keep the brim completely still.
// The projection fixes every vertex at the hinge, including both edges of
// the sleeve. The glint and the launch point follow the very same joint.
export function swordArm(pose,tip,hatted) {
  const axis=directions[pose.direction];
  if (!axis?.x || pose.frame!==2 || !Number.isFinite(pose.arm) || Math.abs(pose.arm)<.5) return;
  const sign=Math.sign(axis.x);
  const raised=pose.row===1 || tip[1]<-30;
  const pivot=sign*(raised ? hatted?17:12 : 14);
  if (sign*(tip[0]-pivot)<2) return;
  const radians=pose.arm*Math.PI/180;
  const scale=Math.cos(radians), slope=sign*Math.sin(radians);
  return {pivot,sign,scale,slope,top:raised?-58:-29,bottom:raised?-22:8,
    tip:[pivot+(tip[0]-pivot)*scale,tip[1]+(tip[0]-pivot)*slope]};
}

function armPath(ctx,arm) {
  ctx.rect(arm.pivot,arm.top,arm.sign*34,arm.bottom-arm.top);
}

export function drawSwordFootwork(ctx,stride,moveDirection,pose,drawPose,arm) {
  const moving=stride && !pose.height && directions[moveDirection];
  if (!moving && !arm) return drawPose();
  // Keep the center boot patch and the outer weapon patch disjoint.
  const knee=-8, half=13;
  ctx.save();
  ctx.beginPath();
  ctx.rect(-56,-72,112,96);
  if (arm) armPath(ctx,arm);
  if (moving) ctx.rect(-half,knee,2*half,24);
  ctx.clip('evenodd');
  drawPose();
  ctx.restore();
  if (arm) {
    const {pivot,scale,slope}=arm;
    ctx.save();
    ctx.transform(scale,slope,0,1,pivot*(1-scale),-pivot*slope);
    ctx.beginPath();
    armPath(ctx,arm);
    ctx.clip();
    drawPose();
    ctx.restore();
  }
  if (!moving) return;
  const crosses=pose.row===0 || (pose.direction===2 && pose.row===2);
  const crossingSide=crosses ? Math.sign(directions[pose.direction].x)||1 : 0;
  for (const side of [-1,1]) {
    const {travel,lift}=footPlant(stride,side);
    const dx=side===crossingSide ? 0 : moving.x*travel;
    const dy=side===crossingSide ? 0 : moving.y*travel*.4-lift;
    ctx.save();
    ctx.beginPath();
    ctx.rect(side<0?-half:0,knee,half,24);
    ctx.clip();
    ctx.translate(0,knee);
    ctx.transform(1,0,dx/-knee,1+dy/-knee,0,0);
    ctx.translate(0,-knee);
    drawPose();
    ctx.restore();
  }
}
