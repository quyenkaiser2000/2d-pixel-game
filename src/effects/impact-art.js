/* Vết va chạm vẽ sẵn (scripts/bake-impact-art.py): mỗi ô 112 điểm, 6 khung ngang, 8 hướng dọc. */
const cell=112, frames=6, turns=8;
const styles=Object.freeze({
  light:{column:0,ends:[26,58,98,140,182,225]},
  heavy:{column:1,ends:[36,80,130,185,245,305]},
  critical:{column:2,ends:[40,90,145,205,265,330]},
  hurt:{column:3,ends:[26,58,98,140,182,225]},
  'hurt-heavy':{column:4,ends:[36,80,130,185,245,305]}
});
const dustEnds=[45,105,180,270,365,460];
let art, dust;

function picture(name) {
  const image=new Image();
  image.src=new URL(`../../assets/effects/va-cham/${name}.webp`,import.meta.url).href;
  return image;
}
export function impactReady() {
  if (typeof Image==='undefined') return false;
  art ??= picture('vet-chem');
  dust ??= picture('bui');
  return Boolean(art.naturalWidth);
}
export const impactLife=kind=>(styles[kind] ?? styles.light).ends.at(-1);
export const dustLife=dustEnds.at(-1);
export function impactFrame(ends,age) {
  const index=ends.findIndex(end=>age<end);
  return age<0 || index<0 ? -1 : index;
}
export const impactTurn=axis=>(Math.round(Math.atan2(axis.y,axis.x)*turns/(2*Math.PI))+turns)%turns;

/** Vẽ một vết va chạm, tâm ở (x,y), tia lửa văng theo axis. age tính bằng mili giây. */
export function drawImpact(ctx,kind,axis,x,y,age,scale=1) {
  const style=styles[kind] ?? styles.light, frame=impactFrame(style.ends,age);
  if (frame<0 || !impactReady()) return false;
  const size=Math.round(cell*scale), smooth=ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(art,(style.column*frames+frame)*cell,impactTurn(axis)*cell,cell,cell,
    Math.round(x-size/2),Math.round(y-size/2),size,size);
  ctx.imageSmoothingEnabled=smooth;
  return true;
}

/** Bụi tóe quanh chân khi trúng đòn nặng. */
export function drawImpactDust(ctx,x,y,age,scale=1) {
  const frame=impactFrame(dustEnds,age);
  if (frame<0 || !impactReady() || !dust.naturalWidth) return;
  const size=Math.round(cell*scale), smooth=ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(dust,frame*cell,0,cell,cell,Math.round(x-size/2),Math.round(y-size/2-10*scale),size,size);
  ctx.imageSmoothingEnabled=smooth;
}
