import {kingArts,lanes} from '../npcs/wolf-king.js';

export function drawKingArt(ctx,wolf,drawWolfMotion,reduced) {
  const skill=kingArts[wolf.art];
  const t=Math.min(1,wolf.age/skill.windup);
  ctx.save();
  ctx.strokeStyle='#8a2635';
  ctx.lineWidth=1.5;
  ctx.fillStyle='#d1373740';
  if (skill.radius) {
    ctx.beginPath();
    ctx.arc(wolf.x,wolf.y,skill.radius,0,Math.PI*2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle='#fff6b9';
    ctx.beginPath();
    ctx.arc(wolf.x,wolf.y,t*skill.radius,0,Math.PI*2);
    ctx.stroke();
  }
  for (const {x,y,dx,dy} of lanes(wolf)) {
    const {length,width}=skill;
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(Math.atan2(dy,dx));
    ctx.fillRect(0,-width,length,2*width);
    ctx.strokeRect(0,-width,length,2*width);
    ctx.fillStyle='#ffeca6';
    ctx.fillRect(0,-1,length*t,2);
    if (wolf.art==='pack') {
      ctx.translate(length*t,0);
      ctx.rotate(-Math.atan2(dy,dx));
      ctx.scale(Math.sign(dx||1)*.62,.62);
      ctx.globalAlpha=.85;
      drawWolfMotion(reduced?3:3+Math.floor(t*12)%2);
    } else {
      for(let i=8;i<length*t;i+=14) {
        ctx.fillStyle='#92f6ff';
        ctx.strokeStyle='#2b6085';
        ctx.beginPath();
        ctx.moveTo(i-5,6);
        ctx.lineTo(i+4,-11);
        ctx.lineTo(i+5,7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  ctx.restore();
}
