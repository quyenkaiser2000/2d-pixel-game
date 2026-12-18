import {canvas} from '../engine/pixels.js';
import {sharpenSpritePixels} from './sprite-sharpen.js';

// Cache only the current zoom per pose. Share frames across actors without
// keeping unloaded costume sheets alive.
const sheets = new WeakMap();
const maxFrames = 48;

function reducedFrame(sheet, sx, sy, sw, sh, width, height) {
  let frames = sheets.get(sheet);
  if (!frames) sheets.set(sheet, frames = new Map());
  const key = [sx, sy, sw, sh].join(',');
  let frame = frames.get(key);
  frames.delete(key);
  if (!frame || frame.width !== width || frame.height !== height) {
    frame = canvas(width, height);
    const g = frame.getContext('2d', {willReadFrequently:true});
    g.drawImage(sheet, sx, sy, sw, sh, 0, 0, width, height);
    // Preserve a share of the original hard pixel edges before sharpening.
    g.imageSmoothingEnabled = false;
    g.globalAlpha = 0.3;
    g.drawImage(sheet, sx, sy, sw, sh, 0, 0, width, height);
    const pixels = g.getImageData(0, 0, width, height);
    new Uint32Array(pixels.data.buffer).set(sharpenSpritePixels(pixels.data, width, height, width, height));
    g.putImageData(pixels, 0, 0);
  }
  if (frames.size >= maxFrames) frames.delete(frames.keys().next().value);
  frames.set(key, frame);
  return frame;
}

// The caller saves/restores the context. Snap only axis-aligned poses, after
// camera zoom and player scale. Keep the sign for west-facing attack frames.
export function drawCostumeFrame(ctx, sheet, sx, sy, sw, sh, x, y, w, h) {
  const {a,b,c,d,e,f} = ctx.getTransform();
  // An even width keeps the feet centered on the same pixel in both directions.
  const width = 2*Math.round(Math.abs(a*w)/2), height = Math.round(Math.abs(d*h));
  ctx.imageSmoothingEnabled = false;
  if (b || c || !width || !height) {
    ctx.drawImage(sheet,sx,sy,sw,sh,x,y,w,h);
    return;
  }
  const left = Math.round(e) + Math.round(a*x);
  const top = Math.round(f) + Math.round(d*y);
  ctx.setTransform(Math.sign(a),0,0,Math.sign(d),left,top);
  if (width < sw && height < sh) {
    ctx.drawImage(reducedFrame(sheet,sx,sy,sw,sh,width,height),0,0);
  } else {
    ctx.drawImage(sheet,sx,sy,sw,sh,0,0,width,height);
  }
}
