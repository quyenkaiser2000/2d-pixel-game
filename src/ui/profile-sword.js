import {swordGradeScale, swordVisuals} from '../characters/sword-visuals.js';
import {swordProfiles, swordPalette, paintSwordDetails} from '../characters/sword-design.js';

const rgb = color => 'rgb('+color.join(',')+')';

function sheen(ctx, x1, y1, x2, y2, ...colors) {
  const fill=ctx.createLinearGradient(x1,y1,x2,y2);
  colors.forEach((c,i)=>fill.addColorStop(i/(colors.length-1),rgb(c)));
  return fill;
}

// Use the original icon's outlines and ornament paths at portrait resolution.
// Keep the hilt in proportion to the hand and give the blade the extra reach.
export function drawProfileSword(ctx, length, weapon) {
  const art=swordVisuals[weapon?.visualId];
  if (!art) return;
  const size=swordGradeScale(weapon.gradeId);
  const palette=swordPalette(art);
  const {ink,white,dark,mid,bright,edge,base,metal,gleam,shadow,deep}=palette;
  const hiltEnd=20, tip=64, hiltScale=2.55;
  // Leave room between the knuckles and the guard even on lower grades.
  const gripRoom=6;
  const bladeScale=(length*size-hiltEnd*hiltScale-gripRoom)/(tip-hiltEnd);
  const uToX = u => Math.min(u,hiltEnd)*hiltScale + Math.max(0,u-hiltEnd)*bladeScale
    + Math.min(1,Math.max(0,u/3))*gripRoom;
  const vToY = v => v*2.1*size;
  ctx.save();
  ctx.lineJoin='round';
  ctx.lineCap='round';

  const trim = sheen(ctx,10,-28,48,22,metal,gleam,metal,gleam,metal);
  const inlays = new Map([
    [base,sheen(ctx,10,-15,40,15,base,metal,base,metal,base)],
    [metal,trim],
    [dark,sheen(ctx,14,-18,50,20,dark,mid,dark,mid,dark)],
    [mid,sheen(ctx,10,-25,58,24,mid,bright,mid,bright,mid)],
    [bright,sheen(ctx,12,-24,64,25,mid,edge,bright,edge,mid)]
  ]);

  function trace(coords) {
    ctx.beginPath();
    for(let i=0;i<coords.length;i+=2) ctx.lineTo(uToX(coords[i]),vToY(coords[i+1]));
  }
  function line(color,...coords) {
    trace(coords);
    ctx.strokeStyle=rgb(color);
    ctx.lineWidth=1.5;
    ctx.stroke();
  }
  function poly(color,...coords) {
    trace(coords);
    ctx.closePath();
    ctx.strokeStyle=rgb(ink);
    ctx.lineWidth=2;
    ctx.stroke();
    ctx.fillStyle=inlays.get(color) ?? rgb(color);
    ctx.fill();
  }
  function jewel(u,v,r,color) {
    const cx=uToX(u), cy=vToY(v), w=r*(u<0 ? 1.38 : 1.62);
    ctx.save();
    ctx.translate(cx,cy);
    ctx.beginPath();
    ctx.roundRect(-w,-w,2*w,2*w,w*.35);
    ctx.fillStyle=sheen(ctx,-w,-w,w,w,gleam,metal,gleam,metal);
    ctx.fill();
    ctx.strokeStyle=rgb(ink);
    ctx.lineWidth=1.45;
    ctx.stroke();
    const orb=(art.motif==='sun'||art.motif==='moon') && u===8;
    ctx.beginPath();
    ctx.roundRect(-w*.74,-w*.74,w*1.48,w*1.48,orb?w:w*.15);
    ctx.fillStyle=sheen(ctx,-w*.5,-w*.7,w*.6,w*.8,white,color,mid,dark,color);
    ctx.fill();
    ctx.stroke();
    ctx.clip();
    for (const [dx,dy,tint] of [[0,-1,'#ffffff70'],[-1,0,'#efffff38'],[0,1,'#100b3840']]) {
      ctx.fillStyle=tint;
      ctx.beginPath();
      ctx.moveTo(-w*.1,-w*.14);
      ctx.lineTo(w*(dx-dy),w*(dy+dx));
      ctx.lineTo(w*(dx+dy),w*(dy-dx));
      ctx.fill();
    }
    if(art.motif==='moon' && orb) {
      ctx.beginPath();
      ctx.arc(1.2,-1.3,w*.52,0,2*Math.PI);
      ctx.fillStyle=rgb(dark);
      ctx.fill();
    }
    ctx.restore();
  }

  const profile=swordProfiles[art.motif];
  const contour=new Path2D();
  for(const [u,w] of profile) contour.lineTo(uToX(u),-vToY(w));
  for(const [u,w] of [...profile].reverse()) contour.lineTo(uToX(u),vToY(w));
  contour.closePath();
  ctx.save();
  ctx.shadowColor=art.light;
  ctx.shadowBlur=art.bladeLength>=23?16:7;
  ctx.strokeStyle=rgb(ink);
  ctx.lineWidth=3.4;
  ctx.stroke(contour);
  ctx.restore();
  ctx.fillStyle=sheen(ctx,0,0,length*size,0,mid,deep?dark:edge,mid,deep?dark:bright,white,mid);
  ctx.fill(contour);
  ctx.save();
  ctx.clip(contour);
  ctx.fillStyle=sheen(ctx,0,0,length*size,0,mid,shadow,deep?dark:mid,dark,mid,edge);
  ctx.fillRect(0,0,length,20);
  ctx.strokeStyle=rgb(bright);
  ctx.lineWidth=3.6;
  ctx.stroke(contour);
  ctx.restore();
  line(white,...profile.flatMap(([u,w])=>[u,-w]));
  line(art.motif==='pine'?metal:edge,12,0,63,0);
  paintSwordDetails(art,palette,{line,poly,jewel});

  // Limit contact shadows to the wrapping, underneath the foreground fingers.
  const contact=ctx.createLinearGradient(-22,0,17,0);
  contact.addColorStop(0,'#110d2300');
  contact.addColorStop(.28,'#110d23aa');
  contact.addColorStop(.74,'#110d23d0');
  contact.addColorStop(1,'#110d2300');
  ctx.fillStyle=contact;
  ctx.fillRect(-22,-vToY(2),39,vToY(4));
  ctx.restore();
}
