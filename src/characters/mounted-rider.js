// Row order: front, down-right, right, up-right, back, up-left, left, down-left.
const riderSkins={'nu-kiem-tu':0,'thanh-van':1,'nguyet-hoa':2,'truc-anh':3,'lam-phong':4};
const riderSize=64;

export function drawMountedRider(ctx,atlases,player,row,x,y,lean,scale=1) {
  const skin=riderSkins[player.skin]??(player.appearance==='female'?0:1);
  const diagonal=row===1 || row===7;
  const art=diagonal?atlases.craneDiagonalRiders:atlases.craneRiders;
  if (!art) return;
  const tile=art.naturalWidth/(diagonal?2:8);
  const column=diagonal?Number(row===7):row;
  const heading=Math.sign(row===0 || row===4?0:row<4?1:-1);
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(heading*lean);
  ctx.scale(scale,scale);
  const transform=ctx.getTransform();
  ctx.imageSmoothingEnabled=Math.hypot(transform.a,transform.b)<tile/riderSize;
  ctx.drawImage(art,column*tile,skin*tile,tile,tile,-32,-42,riderSize,riderSize);
  ctx.restore();
}
