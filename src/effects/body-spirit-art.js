const views = {
  1:'', 2:'-front', 3:'-front-diagonal', 4:'-rear-diagonal',
  '-1':'', '-2':'-rear', '-3':'-rear-diagonal', '-4':'-front-diagonal'
};
let images;

export function loadBodySpirits() {
  if (images || typeof Image==='undefined') return;
  images=new Map();
  for (const view of new Set(Object.values(views))) {
    const image=new Image();
    image.src=new URL(`../../assets/effects/ban-long-vuc-dragon${view}.webp`,import.meta.url).href;
    images.set(view,image);
  }
}

export function spiritImage(direction) {
  return images?.get(views[direction] ?? views[2]);
}

export function spiritFlipped(direction) {
  return direction<0 && direction!==-2;
}

/** Draw the face and horns, leaving the moving spirit trail to the caller. */
export function drawSpiritHead(ctx, x, y, direction, width, alpha, angle=0) {
  const image=spiritImage(direction);
  if (!image?.naturalWidth || alpha<=0) return;
  const height=Math.round(image.naturalHeight*.55);
  const ratio=width/image.naturalWidth;
  ctx.save();
  ctx.translate(Math.round(x),Math.round(y));
  if (angle) ctx.rotate(angle);
  if (spiritFlipped(direction)) ctx.scale(-1,1);
  ctx.imageSmoothingEnabled=false;
  ctx.globalAlpha*=alpha;
  ctx.drawImage(image,0,0,image.naturalWidth,height,
    -Math.round(width*.5),-Math.round(height*ratio*.66),Math.round(width),Math.round(height*ratio));
  ctx.restore();
}
