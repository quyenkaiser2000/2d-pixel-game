import {drawSaddleRider} from './saddle-rider.js';
import {clipTigerWing} from './tiger-geometry.js';

// The animal atlas tracks the seat in source pixels. These are small world-space
// corrections from the center of the cushion to the rider's hip, in pose order:
// idle, push-off, extension, landing, collection and alert.
export const tigerSeats=[
  [
    [[0,1],[0,1],[0,0],[0,1],[0,1],[0,4]],
    [[0,1],[0,1],[0,1],[0,1],[-1,1],[0,1]],
    [[0,0],[0,0],[0,1],[0,1],[0,0],[0,0]],
    [[0,0],[0,0],[0,0],[0,0],[0,1],[0,0]],
    [[0,0],[0,0],[0,0],[0,0],[0,0],[0,1]]
  ],[
    [[0,3],[0,3],[0,3],[0,4],[0,3],[0,6]],
    [[1,1],[1,0],[2,0],[0,0],[1,1],[0,0]],
    [[0,1],[0,1],[0,1],[0,1],[0,2],[0,0]],
    [[2,1],[1,0],[0,0],[1,0],[3,1],[0,0]],
    [[0,1],[0,1],[0,1],[0,1],[0,2],[0,1]]
  ],[
    [[0,1],[0,1],[0,2],[0,1],[0,2],[0,4]],
    [[0,2],[1,1],[1,2],[0,2],[2,3],[0,2]],
    [[1,1],[1,1],[0,1],[0,0],[1,1],[0,1]],
    [[1,1],[1,1],[1,1],[1,1],[1,2],[2,0]],
    [[0,2],[0,2],[0,2],[0,2],[0,2],[0,1]]
  ],[
    [[0,1],[0,0],[0,1],[0,0],[0,1],[0,3]],
    [[2,0],[2,-1],[2,1],[2,1],[2,1],[0,0]],
    [[1,-1],[1,-1],[1,0],[1,-1],[1,0],[1,0]],
    [[-2,1],[-2,0],[-2,1],[-2,0],[-2,2],[-2,0]],
    [[0,2],[0,2],[0,2],[0,2],[0,3],[0,2]]
  ],[
    // Keep the chin above the sun crest as the head dips and the paws reach forward.
    [[0,0],[-1,-1],[-1,-1],[-1,-1]],
    [[13,-6],[16,-6],[14,-4],[13,-4],[7,-5]],
    [[-4,3],[-4,1],[-4,2],[-4,1],[-4,0],[-4,3]],
    [[-10,2],[-6,1],[-6,2],[-6,2],[-6,1],[-10,2]],
    [[0,5],[1,5],[1,6],[1,5]]
  ]
];

// Clip only the rider, leaving the underlying wing and crown pixels untouched.
function nearWing(ctx,key) {
  const x=[6,9,7,6,0][key];
  const y=[-4,-3,0,-1,0][key];
  ctx.beginPath();
  ctx.moveTo(-50,-65);
  ctx.lineTo(50,-65);
  ctx.lineTo(50,y+4);
  ctx.lineTo(x+22,y+4);
  ctx.bezierCurveTo(x+7,y-3,x-3,y-12,x,y-26);
  ctx.quadraticCurveTo(x+1,y-39,x-24,y-53);
  ctx.lineTo(-50,y-53);
  ctx.clip();
}

export function drawTigerRider(ctx,art,player,rank,{row,view,frame,key},far=false) {
  if (!art) return;
  const [x,y]=tigerSeats[rank][view][key];
  ctx.save();
  if (row>4) ctx.scale(-1,1);
  if (rank>=3 && !far) clipTigerWing(ctx,rank,{frame,view,key});
  ctx.translate(0,frame[6]);
  if (rank===4 && view===1) nearWing(ctx,key);
  ctx.translate(x,y);
  if (rank===4 && view===0) {
    // The mane hides the lower coat even in the gaps between the rays of the crest.
    ctx.beginPath();
    ctx.rect(-40,-60,80,54);
    ctx.clip();
  }
  if (view>0 && view<4) ctx.rotate([0,.038,.082,.048,.016,0][key]);
  if (view===1) {
    // The far boot runs behind the neck. Retain the hand, rein and near stirrup.
    ctx.beginPath();
    ctx.moveTo(-48,-60);
    ctx.lineTo(48,-60);
    ctx.lineTo(48,-7);
    ctx.lineTo(10,-7);
    ctx.lineTo(7,-3);
    ctx.lineTo(6,0);
    ctx.lineTo(1,2);
    ctx.lineTo(0,32);
    ctx.lineTo(-48,32);
    ctx.closePath();
    if (far) ctx.rect(-50,-64,100,100);
    ctx.clip('evenodd');
  }
  drawSaddleRider(ctx,art,player,view,.237);
  ctx.restore();
}
