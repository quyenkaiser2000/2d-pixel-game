/* Hình vẽ tay dùng chung cho kiếm khí, lấy từ khi-pixel.webp và tuyet-ky.webp.
   Mỗi dải trong khi-pixel có tám khung. */
export const qiArt = {
  sword:i => [192*(i&7),0,192,80], burst:i => [192*i,80,192,192], wake:i => [192*(i&7),272,192,96],
  ring:[0,368,384,384], gleam:i => [384+144*(i&7),368,144,48]
};
export const riteArt = {cut:[1,950,414,148], crack:[418,878,418,284], flare:[838,831,413,391], wind:[842,2202,397,146]};

export function stamp(ctx, image, [sx,sy,sw,sh], x, y, w, h=w*sh/sw, {angle=0, alpha=1, light=false, squash=1}={}) {
  if (!image || !(alpha>0) || w<1 || h<1) return;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha *= Math.min(1,alpha);
  if (light) ctx.globalCompositeOperation = 'lighter';
  ctx.translate(x,y);
  if (squash!==1) ctx.scale(1,squash);
  if (angle) ctx.rotate(angle);
  ctx.drawImage(image,sx,sy,sw,sh,-w/2,-h/2,w,h);
  ctx.restore();
}

// Bản bạch kim của cùng bộ hình: giữ sáng tối, bỏ sắc ngọc.
const pales = new WeakMap();
export function paleArt(image) {
  if (!image || typeof OffscreenCanvas==='undefined') return image;
  let sheet = pales.get(image);
  if (sheet) return sheet;
  const width = image.naturalWidth || image.width, height = image.naturalHeight || image.height;
  if (!width) return image;
  sheet = new OffscreenCanvas(width,height);
  const g = sheet.getContext('2d');
  const wash = (mode,color,alpha) => { g.globalCompositeOperation = mode; g.globalAlpha = alpha; g.fillStyle = color; g.fillRect(0,0,width,height); };
  g.drawImage(image,0,0);
  wash('color','#dfe6ff',.9);
  wash('color-dodge','#8f98c8',.3);
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(image,0,0);
  pales.set(image,sheet);
  return sheet;
}

/* Kiếm bay theo đường path(t) kèm vệt sáng bám đúng quỹ đạo.
   path trả về toạ độ màn hình; facing là góc mũi kiếm, bỏ trống thì theo hướng bay. */
export function flyingBlade(ctx, sheet, path, t, {length=60, alpha=1, tail=.16, width=1, facing, frame=0, reduced=false}={}) {
  const [x,y] = path(t), steps = reduced ? 3 : 8;
  for (let i=steps;i>0;i--) {
    const [ax,ay] = path(t-tail*i/steps), [bx,by] = path(t-tail*(i-1)/steps), d = Math.hypot(bx-ax,by-ay);
    if (d<.6) continue;
    const u = i/steps;
    stamp(ctx,sheet,qiArt.gleam(frame+i),(ax+bx)/2,(ay+by)/2,d*1.7+9,(17-11*u)*width,
      {angle:Math.atan2(by-ay,bx-ax),alpha:alpha*(1-u)**.8,light:!reduced && i<4});
  }
  const [px,py] = path(t-.016), angle = facing ?? Math.atan2(y-py,x-px);
  stamp(ctx,sheet,qiArt.sword(frame),x,y,length,length*.417,{angle,alpha});
}
