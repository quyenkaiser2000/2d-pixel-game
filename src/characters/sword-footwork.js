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

export function drawSwordFootwork(ctx,stride,moveDirection,pose,drawPose) {
  const moving=directions[moveDirection];
  if (!stride || !moving || pose.height>0) return drawPose();
  // Only articulate the boot band of the illustrated stance. Draw the body
  // and weapon together above the knee, including any low blade crossing
  // the feet. This keeps the grip and the tip in the same coordinate space.
  const knee=-8;
  const crosses=pose.row===0 || (pose.direction===2 && pose.row===2);
  const crossingSide=crosses ? Math.sign(directions[pose.direction].x)||1 : 0;
  ctx.save();
  ctx.beginPath();
  ctx.rect(-52,-72,104,72+knee);
  ctx.clip();
  drawPose();
  ctx.restore();
  for (const side of [-1,1]) {
    const {travel,lift}=footPlant(stride,side);
    const dx=side===crossingSide ? 0 : moving.x*travel;
    const dy=side===crossingSide ? 0 : moving.y*travel*.4-lift;
    ctx.save();
    ctx.translate(0,knee);
    ctx.transform(1,0,dx/-knee,1+dy/-knee,0,0);
    ctx.beginPath();
    ctx.rect(side<0?-52:0,0,52,24);
    ctx.clip();
    ctx.translate(0,-knee);
    drawPose();
    ctx.restore();
  }
}
