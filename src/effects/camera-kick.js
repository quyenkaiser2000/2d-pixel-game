/* Rung màn hình: đẩy khung nhìn theo hướng nhát chém rồi bật về. Chỉ dời khung nhìn, không dời nhân vật hay chỗ ngắm. */
import {graphics} from '../engine/graphics.js';

let kick;
const maximum=6.5;

/** axis: hướng lực. force: điểm ảnh thế giới. seconds: thời gian tắt. rough: thêm rung ngang cho đòn nặng. */
export function kickCamera(axis,force,seconds,{rough=0,reduced=false}={},now=performance.now()) {
  if (!graphics.shake || reduced || !axis || !(force>0)) return;
  const size=Math.min(maximum,force);
  // Cú nhẹ dồn dập không cắt ngang cú nặng đang rung.
  if (kick) {
    const left=1-(now-kick.at)/kick.ms;
    if (left>0 && kick.size*left**2>size) return;
  }
  kick={x:axis.x,y:axis.y,size,ms:seconds*1000,rough,at:now};
}

const still=Object.freeze({x:0,y:0});
export function cameraKick(now=performance.now()) {
  if (!kick) return still;
  const t=(now-kick.at)/kick.ms;
  if (t<0 || t>=1) { kick=undefined; return still; }
  const fade=kick.size*(1-t)**2, along=fade*Math.cos(t*Math.PI*2.3), across=fade*kick.rough*Math.sin(t*Math.PI*5.5);
  return {x:kick.x*along-kick.y*across,y:kick.y*along+kick.x*across};
}
export const stopCameraKick=()=>{ kick=undefined; };
