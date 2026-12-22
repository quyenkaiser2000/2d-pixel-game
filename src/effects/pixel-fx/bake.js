import {Painter, createFrame, writeLightLayer} from './painter.js';

/* Vẽ một hình một lần bằng bộ vẽ pixel rồi giữ thành ảnh, để lúc tung chiêu chỉ còn dán ảnh.
   (ox, oy) là gốc của hình trong ảnh. */
export function bake(width, height, ox, oy, paint) {
  if (typeof OffscreenCanvas==='undefined') return;
  width = Math.ceil(width); height = Math.ceil(height); ox = Math.round(ox); oy = Math.round(oy);
  const frame = createFrame(width,height,-ox,-oy);
  paint(new Painter(frame));
  const image = pixels => {
    const canvas = new OffscreenCanvas(width,height);
    canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(pixels.buffer),width,height),0,0);
    return canvas;
  };
  const light = new Uint32Array(width*height);
  return {ox,oy,color:image(frame.color),light:writeLightLayer(light,frame.light) ? image(light) : undefined};
}

// Dán hình tại (x, y). squash nén chiều dọc theo mặt sàn, áp sau khi xoay. glow là độ sáng cộng thêm.
export function place(ctx, art, x, y, {alpha=1, glow=alpha, scale=1, angle=0, squash=1, boost=0}={}) {
  if (!art || alpha<=0 && glow<=0 || scale<=0) return;
  const plain = scale===1 && !angle && squash===1;
  if (plain) { x = Math.round(x); y = Math.round(y); }
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(x,y);
  if (!plain) {
    ctx.scale(scale,scale*squash);
    if (angle) ctx.rotate(angle);
  }
  if (alpha>0) {
    ctx.globalAlpha = Math.min(1,alpha);
    ctx.drawImage(art.color,-art.ox,-art.oy);
  }
  // boost dán chính hình màu thêm một lượt cộng sáng, cho hình vẽ bằng độ trong suốt thật.
  if (boost>0) {
    ctx.globalAlpha = Math.min(1,boost);
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(art.color,-art.ox,-art.oy);
  }
  if (art.light && glow>0) {
    ctx.globalAlpha = Math.min(1,glow);
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(art.light,-art.ox,-art.oy);
  }
  ctx.restore();
}
