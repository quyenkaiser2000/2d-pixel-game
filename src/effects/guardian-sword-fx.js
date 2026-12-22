import {canvasViewport, outsideViewport, seg, smooth} from './pixel-fx/painter.js';
import {paleArt, qiArt, stamp} from './qi-art.js';

/* Linh Kiếm Hộ Thân: kiếm bạch kim lượn quanh người, phóng đi kéo vệt sáng ngọc rồi quay về.
   Dưới chân có vòng ấn nằm theo mặt sàn. */
const flatProjection = (x,y,z=0) => [x,y-z];
const birthTime = .34, sparkLife = .18, swordLength = 47;

function drawTrail(ctx, sheet, x, y, points, scale, alpha, launching, frame, reduced) {
  let fromX = x, fromY = y, traveled = 0;
  const length = (launching ? 104 : 46)*scale;
  for (const [nextX,nextY] of points) {
    const segment = Math.hypot(nextX-fromX,nextY-fromY);
    if (segment<.5) continue;
    const portion = Math.min(1,(length-traveled)/segment), toX = fromX+(nextX-fromX)*portion, toY = fromY+(nextY-fromY)*portion;
    const u = traveled/length, d = segment*portion;
    stamp(ctx,sheet,qiArt.gleam(frame),(fromX+toX)/2,(fromY+toY)/2,d*1.7+8,(launching ? 21 : 12)*(1-.7*u)*scale,
      {angle:Math.atan2(fromY-toY,fromX-toX),alpha:alpha*(1-u)**.8,light:!reduced && u<.5});
    traveled += d;
    if (traveled>=length) break;
    fromX = toX; fromY = toY;
  }
}

export function createGuardianSwordFx(reducedEffects={}) {
  function draw(ctx, project=flatProjection, layer, casts, {qi}={}) {
    if (!qi || (layer!=='front' && layer!=='back')) return;
    const front = layer==='front', view = canvasViewport(ctx), reduced = Boolean(reducedEffects.matches), pale = paleArt(qi);
    for (const {owner,heading,age,profile,blades} of casts) {
      const fade = 1-smooth(profile.duration-.38,profile.duration,age), {scale} = profile;
      if (age<=0 || fade<=0) continue;
      const jump = owner.jumpHeight ?? 0, frame = Math.floor(age*15);
      if (!front) {
        const [x,y] = project(owner.x,owner.y), open = smooth(0,.3,age);
        if (!outsideViewport(view,x,y,60)) {
          stamp(ctx,pale,qiArt.ring,x,y,84*(.4+.6*open),undefined,{squash:.64,angle:age*.55,alpha:fade*open*(.62+.14*Math.sin(age*3))});
        }
      }
      const neckX = owner.x-Math.cos(heading)*7, neckY = owner.y-Math.sin(heading)*7, neckZ = 33+jump;
      for (const [index,blade] of blades.entries()) {
        const hovering = blade.phase==='hover', launching = blade.phase==='out';
        const entry = age-Math.min(index*.047,.16), emerging = hovering && entry<birthTime;
        if (entry>0 && front!==emerging) {
          const glide = emerging ? smooth(.036,birthTime,entry) : 1;
          const [x,y] = emerging ? project(neckX+(blade.x-neckX)*glide,neckY+(blade.y-neckY)*glide,neckZ+(blade.z-neckZ)*glide)
            : project(blade.x,blade.y,blade.z);
          if (!outsideViewport(view,x,y,90)) {
            const alpha = fade*smooth(0,.084,entry);
            if (!hovering) drawTrail(ctx,qi,x,y,blade.trail.map(point=>project(point.x,point.y,point.z)),scale,alpha*(launching ? 1 : .6),launching,frame,reduced);
            const size = swordLength*scale*(launching ? 1.22 : 1);
            stamp(ctx,pale,qiArt.sword(frame+index*3),x,y,size,undefined,{angle:blade.angle,alpha});
            if (emerging) stamp(ctx,pale,qiArt.burst(0),x,y,34*scale,34*scale,{alpha:1-entry/birthTime,light:true});
          }
        }
        if (front && blade.impact && blade.impact.age<sparkLife+.06) {
          const [x,y] = project(blade.impact.x,blade.impact.y,10), u = seg(blade.impact.age,0,sparkLife+.06);
          stamp(ctx,qi,qiArt.burst(Math.min(7,Math.floor(u*8))),x,y,64*scale,64*scale,{alpha:1-u**3});
        }
      }
    }
  }
  return {draw};
}
