import {bodyAim} from '../skills/body-combat.js';
import {traceSkillArea} from '../skills/ground-aim.js';

export function drawBodyAim(ctx,project,hero,world,{skill,center}) {
  const plan=bodyAim(skill,hero,center,world);
  if (!plan) return;
  const color=plan.valid ? '#ffbc7c' : '#ff776c';
  ctx.save();
  if (skill.aim==='direction') {
    const {end,axis}=plan;
    const side={x:-axis.y*skill.halfWidth,y:axis.x*skill.halfWidth};
    const points=[
      project(hero.x+side.x,hero.y+side.y),
      project(end.x+side.x,end.y+side.y),
      project(end.x+axis.x*9,end.y+axis.y*9),
      project(end.x-side.x,end.y-side.y),
      project(hero.x-side.x,hero.y-side.y)
    ];
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const [x,y] of points.slice(1)) ctx.lineTo(x,y);
    ctx.closePath();
  } else {
    traceSkillArea(ctx,project,hero,{shape:'circle',radius:skill.range});
    ctx.strokeStyle='#a5ddd5c0';
    ctx.setLineDash([4,5]);
    ctx.stroke();
    ctx.setLineDash([]);
    traceSkillArea(ctx,project,center,skill.area);
  }
  ctx.lineWidth=1.3;
  ctx.fillStyle=plan.valid?'#ffb66a2e':'#e54f4438';
  ctx.strokeStyle=color;
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawBodyImpacts(ctx,project,hits,layer,reduced) {
  for (const hit of hits) {
    const t=hit.age;
    const fade=1-t/.52;
    const slam=hit.kind==='slam';
    const size=slam?(hit.charged?50:43):15;
    const [x,y]=project(hit.x,hit.y,hit.kind==='fist'?12:0);
    ctx.save();
    ctx.translate(x,y);
    if (layer==='back' && slam) {
      const radius=Math.max(2,size*(1-(1-Math.min(1,t/.32))**3));
      ctx.beginPath();
      ctx.ellipse(0,0,radius,radius*.62,0,0,Math.PI*2);
      ctx.fillStyle='#402218';
      ctx.globalAlpha=.34*fade;
      ctx.fill();
      ctx.strokeStyle='#eabc88';
      ctx.lineWidth=2;
      ctx.globalAlpha=.9*fade;
      ctx.stroke();
    }
    if (layer==='front') {
      const color=hit.charged?'#ffdb91':'#ee996a';
      if (t<.12) {
        const r=(slam?27:13)*(1+t*2);
        ctx.globalAlpha=(1-t/.12)*(reduced?.45:.9);
        ctx.fillStyle='#fff1cf';
        ctx.beginPath();
        ctx.moveTo(-r,0);
        ctx.lineTo(-3,-3);
        ctx.lineTo(0,-r*.8);
        ctx.lineTo(3,-3);
        ctx.lineTo(r,0);
        ctx.lineTo(3,3);
        ctx.lineTo(0,r*.48);
        ctx.lineTo(-3,3);
        ctx.closePath();
        ctx.fill();
      }
      if (slam && t<.45) {
        ctx.globalAlpha=fade;
        ctx.fillStyle=color;
        for (let i=0;i<(reduced?6:14);i++) {
          const theta=i*2.39996, distance=(13+i%4*5)*Math.min(1,t*4);
          const rx=Math.cos(theta)*distance, ry=Math.sin(theta)*distance*.57-Math.sin(t/.52*Math.PI)*(5+i%4*4);
          ctx.fillRect(Math.round(rx),Math.round(ry),i%3===0?3:2,2);
        }
      }
    }
    ctx.restore();
  }
}
