import {scale} from './character.js';
import {locomotionPose,drawRest} from './locomotion.js';
import {swordPose,castPose} from './sword-poses.js';
import {drawSupport} from './boots.js';
export function pick(s,time){
  if(s.gesture&&(s.gesture.action!=='sword-guard'||s.action==='idle'))return castPose(s);
  if(s.action==='dash'){
    const pose=locomotionPose({...s,action:'run',age:1,pace:1,phase:(.27+.53*s.progress)%1},time);
    pose.y=-3.3*Math.sin(Math.PI*s.progress)**2;
    return pose;
  }
  if(s.action==='idle'&&s.age<.095&&(s.previous==='attack'||s.previous==='skill'))
    return swordPose(s,time);
  if(s.action==='idle'||s.action==='run')return locomotionPose(s,time);
  return swordPose(s,time);
}

export function paintPose(ctx,pose,x,y,atlas) {
  const {cel,face,x:ox,y:oy}=pose;
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(face*scale,scale);
  ctx.translate(ox,oy);
  if(pose.roll){
    const [px,py]=pose.pivot;
    ctx.translate(px/scale,py/scale);ctx.rotate(pose.roll);ctx.translate(-px/scale,-py/scale);
  }
  ctx.imageSmoothingEnabled=true;
  ctx.imageSmoothingQuality='high';
  const img=atlas ? atlas['lien-'+cel.id] : document.getElementById(cel.id);
  if(pose.foot)drawSupport(ctx,img,pose);
  else{
    ctx.scale(cel.k,cel.k);
    ctx.translate(-cel.ax,-cel.ay);
    if(cel.soles)drawRest(ctx,img,pose);
    else ctx.drawImage(img,cel.x,cel.y,cel.w,cel.h,cel.x,cel.y,cel.w,cel.h);
  }
  ctx.restore();
}
