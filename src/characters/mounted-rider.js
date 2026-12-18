import {robeSheets,drawRobeRider} from './robe-poses.js';
// Row order: front, down-right, right, up-right, back, up-left, left, down-left.
const riderSkins={'nu-kiem-tu':0,'thanh-van':1,'nguyet-hoa':2,'truc-anh':3,'lam-phong':4};
const riderSize=64;

// Follow the underside of the hands and the inside seam of the near leg.
// Landmarks are in the left-facing 256px diagonal tile, mirrored at draw time.
const deerSeams={
  [riderSkins['nu-kiem-tu']]:[[93,166],[101,168],[105,166],[110,169],[114,169],[104,186],[105,205]],
  [riderSkins['thanh-van']]:[[90,168],[99,170],[101,168],[107,171],[111,171],[101,188],[103,208]],
  [riderSkins['truc-anh']]:[[96,164],[102,165],[106,164],[111,166],[114,166],[105,183],[110,201]],
  [riderSkins['lam-phong']]:[[94,164],[102,165],[105,163],[111,165],[114,165],[104,181],[105,199]]
};
const deerClips=new Map();

function deerRiderClip(skin,heading) {
  const id=(skin+1)*heading;
  if (deerClips.has(id)) return deerClips.get(id);
  const seam=deerSeams[skin];
  const path=new Path2D();
  path.rect(-32,-42,64,64);
  path.moveTo(heading*32,seam[0][1]/4-42);
  for (const [u,v] of seam) path.lineTo(heading*(32-u/4),v/4-42);
  path.lineTo(heading*32,seam.at(-1)[1]/4-42);
  path.closePath();
  deerClips.set(id,path);
  return path;
}

export function drawMountedRider(ctx,atlases,player,row,x,y,lean,scale=1,mount,rank=0) {
  const robes=robeSheets(atlases,player);
  if (robes?.extra) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(row>4?-scale:scale,scale);
    if (row!==0 && row!==4) ctx.rotate(lean);
    drawRobeRider(ctx,robes,Math.min(row,8-row),mount,rank);
    ctx.restore();
    return;
  }
  const skin=riderSkins[player.skin]??(player.appearance==='female'?0:1);
  // The idle sheet contains three right-facing angles per skin, anchored at the
  // same hip as the gallop. The straight front and back poses are already upright.
  const frontDiagonal=row===1 || row===7;
  // Nguyệt Hoa's running diagonal has a torn leg. Keep the matching seated
  // diagonal and apply the gallop lean and saddle movement to that pose.
  const seatedDiagonal=frontDiagonal && (!deerSeams[skin] || !atlases.craneDiagonalRiders);
  const idle=(mount==='kun' || (mount==='deer' && (!lean || seatedDiagonal))) &&
    row!==0 && row!==4 && atlases.deerIdleRiders;
  const diagonal=!idle && frontDiagonal;
  const art=idle || (diagonal?atlases.craneDiagonalRiders:atlases.craneRiders);
  if (!art) return;
  const tile=art.naturalWidth/(idle?3:diagonal?2:8);
  const column=idle?Math.min(row,8-row)-1:diagonal?Number(row===7):row;
  const heading=Math.sign(row===0 || row===4?0:row<4?1:-1);
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(heading*lean);
  ctx.scale(idle && row>4?-scale:scale,scale);
  if (mount==='deer' && diagonal && deerSeams[skin]) ctx.clip(deerRiderClip(skin,heading),'evenodd');
  const transform=ctx.getTransform();
  ctx.imageSmoothingEnabled=Math.hypot(transform.a,transform.b)<tile/riderSize;
  ctx.drawImage(art,column*tile,skin*tile,tile,tile,-32,-42,riderSize,riderSize);
  ctx.restore();
}

// Keep the hips at the saddle while the torso follows the swimming stroke.
// Side and diagonal tiles contain only the near boot. Axial tiles show both.
const seatedDirections=[2,3,1,4,-2,-3,-1,-4];
export function drawKunRider(ctx,atlases,actor,lean,scale) {
  const row=Math.max(0,seatedDirections.indexOf(actor.direction));
  drawMountedRider(ctx,atlases,actor.player,row,0,0,lean,scale,'kun');
}
