import {kheDrillTarget,kheDrillReach,kheDrillHalfWidth} from './khe-truc-drill.js';

export function drawKheDrill(ctx,project,drill) {
  const [x,y]=project(kheDrillTarget.x,kheDrillTarget.y);
  ctx.save();
  ctx.translate(Math.round(x),Math.round(y));
  ctx.fillStyle='#172327';
  ctx.fillRect(-12,-3,24,6);
  ctx.fillStyle='#74614a';
  ctx.fillRect(-4,-31,8,32);
  ctx.fillStyle='#ae8c58';
  ctx.fillRect(-9,-28,18,6);
  ctx.fillStyle=drill?.phase==='counter'?'#a7eab1':'#d4c4a2';
  ctx.fillRect(-5,-23,10,8);
  if (drill?.phase==='windup') {
    ctx.save();
    ctx.rotate(Math.atan2(drill.dy,drill.dx));
    ctx.fillStyle='#dc624044';
    ctx.strokeStyle='#ffbc8e';
    ctx.fillRect(0,-kheDrillHalfWidth,kheDrillReach,kheDrillHalfWidth*2);
    ctx.strokeRect(0,-kheDrillHalfWidth,kheDrillReach,kheDrillHalfWidth*2);
    ctx.restore();
  }
  const labels={windup:'Lướt khỏi đường kiếm',counter:'Chém vào bia ngay',missed:'E · Thử lại',complete:'E · Nhận thưởng'};
  const label=labels[drill?.phase]??'E · Luyện né và phản kích';
  ctx.font='bold 11px system-ui';
  ctx.textAlign='center';
  ctx.strokeStyle='#15262e';
  ctx.lineWidth=3;
  ctx.strokeText(label,0,-39);
  ctx.fillStyle=drill?.phase==='counter'?'#a7eab1':'#ffe4bb';
  ctx.fillText(label,0,-39);
  ctx.restore();
}
