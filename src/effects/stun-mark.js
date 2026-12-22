import {pixel} from '../engine/pixels.js';

// Ba sao xoay trên đầu quái đang choáng. (x, y) là đỉnh đầu.
export function drawStunMark(ctx, x, y, now, width=16) {
  for (let i=0;i<3;i++) {
    const a = now*.006+i*2.094, sx = x+Math.cos(a)*width/2, sy = y+Math.sin(a)*width*.17, near = Math.sin(a)>0 ? 3 : 2;
    pixel(ctx,sx-near-1,sy-1,near*2+3,3,'#3a1c0a');
    pixel(ctx,sx-near,sy,near*2+1,1,'#ffd34d');
    pixel(ctx,sx,sy-near,1,near*2+1,'#ffd34d');
    pixel(ctx,sx,sy,1,1,'#fffbe0');
  }
}
