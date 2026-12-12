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

export function drawSaddleRider(ctx,art,player,view,scale) {
  const skin=outfits[player.skin]??(player.appearance==='female'?0:1);
  const [px,py]=pads[skin][view];
  const sx=left[view],sy=top[skin],w=left[view+1]-sx,h=top[skin+1]-sy;
  ctx.scale(scale,scale);
  ctx.imageSmoothingEnabled=Math.abs(ctx.getTransform().a)<.75;
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(art,sx,sy,w,h,sx-px,sy-py,w,h);
}
