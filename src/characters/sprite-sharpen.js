import {clamp} from '../engine/pixels.js';

export function sharpenSpritePixels(pixels,width,height,frameWidth,frameHeight) {
  const luminance=new Uint8Array(width*height);
  for (let i=0;i<luminance.length;i++) {
    const p=i*4;
    luminance[i]=(54*pixels[p]+183*pixels[p+1]+19*pixels[p+2])>>8;
  }
  const sharp=pixels.slice();
  for (let y=0;y<height;y++) {
    for (let x=0;x<width;x++) {
      const i=y*width+x, p=i*4;
      if (pixels[p+3]<128) continue;
      let total=0, count=0;
      const neighbors=[
        x%frameWidth>0?i-1:i,
        x%frameWidth<frameWidth-1?i+1:i,
        y%frameHeight>0?i-width:i,
        y%frameHeight<frameHeight-1?i+width:i
      ];
      for (const neighbor of neighbors) {
        if (neighbor===i || pixels[neighbor*4+3]<128) continue;
        total+=luminance[neighbor];
        count++;
      }
      if (count<2) continue;
      const contrast=luminance[i]-total/count;
      if (Math.abs(contrast)<4) continue;
      const gain=clamp(contrast*.65,-18,18);
      sharp[p]=pixels[p]+gain;
      sharp[p+1]=pixels[p+1]+gain;
      sharp[p+2]=pixels[p+2]+gain;
    }
  }
  return new Uint32Array(sharp.buffer);
}
