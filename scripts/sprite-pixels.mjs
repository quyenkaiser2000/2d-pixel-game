import {execFileSync} from 'node:child_process';

export const imageMagick = (args, input) => execFileSync('convert', args, {input, maxBuffer:48 * 1024 * 1024});
export const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

export function smoothEdge(value) {
  const t = clamp(value,0,1);
  return t*t*(3-2*t);
}

export function cleanAlpha(data, threshold) {
  for (let i = 3; i < data.length; i += 4) {
    data[i] = clamp(Math.round((data[i] - threshold) * 255 / (255-threshold)), 0, 255);
  }
}

export function packWebp(path, width, height, data) {
  imageMagick(['-size', `${width}x${height}`, '-depth', '8', 'rgba:-',
    '-define', 'webp:lossless=true', '-quality', '85', path],data);
}

// Interpolate premultiplied color so clear pixels never leave a fringe on the sprite.
export function writeSample(image, w, h, x, y, target, index) {
  const u = Math.floor(x), v = Math.floor(y);
  const s = x-u, t = y-v;
  let alpha = 0, r = 0, g = 0, b = 0;
  for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) {
    const xi = u+k, yi = v+j;
    if (xi < 0 || yi < 0 || xi >= w || yi >= h) continue;
    const p = (yi*w+xi)*4;
    const a = image[p+3] * (k ? s : 1-s) * (j ? t : 1-t);
    alpha += a;
    r += image[p] * a;
    g += image[p+1] * a;
    b += image[p+2] * a;
  }
  if (alpha < 6) return;
  target[index] = Math.round(r/alpha);
  target[index+1] = Math.round(g/alpha);
  target[index+2] = Math.round(b/alpha);
  target[index+3] = Math.round(alpha);
}
