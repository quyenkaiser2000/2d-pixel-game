import {riderSheet,drawRobeRider} from './ride-poses.js';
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

const outfits={'nu-kiem-tu':0,'thanh-van':1,'nguyet-hoa':2,'truc-anh':3,'lam-phong':4};
// Source bounds are not evenly spaced. Match the saddle pad in each outfit,
// independently of the trailing coat, hat and hair.
const left=[0,250,500,750,1000,1254];
const top=[0,250,499,749,997,1254];
const pads=[
  [[132,177],[393,181],[631,188],[889,188],[1129,179]],
  [[132,426],[392,428],[632,435],[888,434],[1129,426]],
  [[132,674],[393,677],[632,683],[890,682],[1129,676]],
  [[132,925],[393,927],[633,936],[889,936],[1128,926]],
  [[132,1173],[393,1176],[633,1183],[889,1181],[1128,1175]]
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

export function drawTigerRider(ctx,art,player,rank,{row,view,frame,key},far=false,atlases={}) {
  if (!art) return;
  const skin=outfits[player.skin]??(player.appearance==='female'?0:1);
  const [px,py]=pads[skin][view];
  const sx=left[view],sy=top[skin],w=left[view+1]-sx,h=top[skin+1]-sy;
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
  const robes=riderSheet(atlases,player);
  if (robes) {
    drawRobeRider(ctx,robes,view,'tiger',false,player);
    ctx.restore();
    return;
  }
  const scale=.237;
  ctx.scale(scale,scale);
  ctx.imageSmoothingEnabled=Math.abs(ctx.getTransform().a)<.75;
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(art,sx,sy,w,h,sx-px,sy-py,w,h);
  ctx.restore();
}
