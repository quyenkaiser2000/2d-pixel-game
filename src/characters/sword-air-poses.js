// Each key places the shoulders relative to a planted ankle, in map pixels.
// [phase, forward reach, drop, lift, boot swing, knee tuck]. The jump parabola,
// dash travel and strike clock stay entirely in the simulation.
const jump=[
  [0,   0,    0,   0,    0,    0],
  [.05, 1,    1.2, 0,    0,    0],
  [.11, 1.8,  0,   0,   -.3,   0],
  [.16, 2.7, -1.3, 0,   -.9,   .2],
  [.22, 3.6, -1,   0,  -1.6,   .7],
  [.3,  4.1, -.3,  0,  -1.8,  1.1],
  [.38, 3.9,  .4,  0,  -1.6,  1.6],
  [.47, 3.1, 1,    0,  -1,    1.9],
  [.54, 2.1, 1.2,  0,   -.3,  1.8],
  [.6,  1.1,  .8,  0,    .4,  1.6],
  [.68,  .2,  .1,  0,   1.1,  1.2],
  [.76, -.6, -.6,  0,   1.5,   .8],
  [.84, -.8,-1.1,  0,   1.4,   .5],
  [.92, -.3, -.7,  0,    .8,   .2],
  [1,    .6,  0,   0,    0,    0]
];
const land=[
  [0,    .6, 0],
  [.11, 1.7, 1.6],
  [.25, 2.6, 3.1],
  [.39, 2.8, 2.6],
  [.55, 1.9, 1.1],
  [.62, 1.1,  .5],
  [.78, -.2, -.4],
  [.9,  -.3, -.2],
  [1,    0,   0]
];
// The loaded crouch changes to a low glide at .26, the rising leg at .78.
// Extend before the atlas switches to compensate for the higher rising pose.
const dash=[
  [0,    0,   0],
  [.08,  1.5, 1.2],
  [.16,  3.7, 2.4],
  [.24,  5.1, 1.7],
  [.29,  5.6,  .9,  .3],
  [.36,  6.2, 1.5,  .9],
  [.46,  6.5, 2.2, 1.3],
  [.57,  6.1, 2.3, 1.1],
  [.66,  5.2, 1.1,  .6],
  [.75,  4.4, -.8,  .2],
  [.79,  4.1, 3.6],
  [.88,  3.3, 2.7],
  [.95,  2.5, 2],
  [1,    2,   1.7]
];
const recover=[
  [0,    2,   1.7],
  [.13,  2.4, 2.3],
  [.25,  2.5, 2.5],
  [.38,  1.7, 1.8],
  [.5,    .6,  .8],
  [.66,  -.7, -.3],
  [.79,  -.8, -.4],
  [.91,  -.3, -.1],
  [1,     0,   0]
];
// Phá Phong Kiếm loads into the rear leg. Release matches the exact active
// phase even if a network snapshot or a long render frame skips the windup.
const load=[
  [0,     0,   0],
  [.14,  -.7,  .4],
  [.29, -1.6, 1.2],
  [.46, -2.1, 2.1],
  [.62, -1.8, 2.8],
  [.76,  -.5, 3.1],
  [.89,  1.2, 3.2],
  [1,    3.2, 2.9]
];
const lunge=[
  [0,    3.2, 2.9],
  [.06,  4.8, 2.5,  .2],
  [.12,  6.2, 2.2,  .4],
  [.2,   7.1, 2.1,  .7],
  [.28,  7.3, 2.2,  .9],
  [.37,  7.1, 2.7,  .9],
  [.47,  6.6, 3.2,  .6],
  [.57,  6,   3.5,  .3],
  [.67,  5.1, 3.7],
  [.77,  4,   3.4],
  [.86,  2.9, 2.6],
  [.95,  2.1, 1.8],
  [1,    2,   1.7]
];
const tracks={jump,land,dash,recover,load,lunge};

// The low tip of a carried sword can cross the knee line. Only animate
// the central boot patch, leaving the outside of the silhouette intact.
const knee=-8;
function drawJump(ctx,drawPose,swing,tuck) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(-64,-80,128,112);
  ctx.rect(-9,knee,18,24);
  ctx.clip('evenodd');
  drawPose();
  ctx.restore();
  ctx.beginPath();
  ctx.rect(-9,knee,18,24);
  ctx.clip();
  ctx.translate(0,knee);
  ctx.transform(1,0,swing/-knee,1-tuck/-knee,0,0);
  ctx.translate(0,-knee);
  drawPose();
}

export function drawSwordAirPose(ctx,action,progress,axis,drawPose,tip) {
  const track=tracks[action];
  const t=Math.max(0,Math.min(1,progress));
  let i=1;
  while (i<track.length-1 && t>track[i][0]) i++;
  const a=track[i-1], b=track[i];
  const u=(t-a[0])/(b[0]-a[0]);
  const channel=k=>(1-u)*(a[k]??0)+u*(b[k]??0);
  const reach=channel(1), drop=channel(2), lift=channel(3);
  const width=1+drop*.008;
  const shear=-axis.x*reach/36;
  const height=1-(drop+axis.y*reach*.32)/36;
  ctx.save();
  ctx.imageSmoothingEnabled=false;
  ctx.transform(width,0,shear,height,0,-lift);
  if (action==='jump' && t>.05 && t<1) drawJump(ctx,drawPose,axis.x*channel(4),channel(5));
  else drawPose();
  ctx.restore();
  // Transport the arrow origin through the very same transform as the grip.
  if (tip) return [width*tip[0]+shear*tip[1],height*tip[1]-lift];
}
