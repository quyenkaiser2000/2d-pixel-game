import {WHITE, canvasViewport, ease, hex, mix, outsideViewport, rand, seg, smooth} from './pixel-fx/painter.js';
import {bake, place} from './pixel-fx/bake.js';
import {stamp} from './qi-art.js';
import {swordSweepEffect, sweepAngle} from '../skills/sword-sweep.js';

/* Hoành Tảo Thiên Quân: hoàng kim cự kiếm tụ sau vai, quét một vòng cung sát đất rồi hất ra một luồng kiếm khí hình quạt.
   Mọi hình nằm trên mặt sàn, khớp đúng vùng trúng đòn. */
const {radius, tilt, halfAngle, swingAt, strikeAt, swingEnd, life} = swordSweepEffect;
const GOLD = ['#7c3d0c','#d9791a','#ffb52e','#ffe08a','#fffbe8'].map(hex);
const windBack = .30, follow = .12, turn = 2*halfAngle+windBack+follow, spans = [.6,1.2,1.8,turn];
const swordArt = [104,4,220,410], goldCut = [846,1412,391,113], lift = 15;

function grain(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x-xi, fy = y-yi, sx = fx*fx*(3-2*fx), sy = fy*fy*(3-2*fy);
  const a = rand(xi,yi), b = rand(xi+1,yi), c = rand(xi,yi+1), d = rand(xi+1,yi+1);
  return a+(b-a)*sx+(c+(d-c)*sx-a-(b-a)*sx)*sy;
}
const goldAt = d => d<.14 ? mix(WHITE,GOLD[3],d/.14) : d<.45 ? mix(GOLD[3],GOLD[2],(d-.14)/.31) : mix(GOLD[2],GOLD[1],Math.min(1,(d-.45)/.55));

// Vệt quét: đầu vệt ở góc 0, đuôi lùi về phía góc âm.
function paintSmear(p, span) {
  const R = radius;
  for (let y=-R-2;y<=R+2;y++) for (let x=-R-2;x<=R+2;x++) {
    const r = Math.hypot(x+.5,y+.5);
    if (r>R+1 || r<R*.30) continue;
    const back = -Math.atan2(y+.5,x+.5), v = 1-(back<-.02 ? back+2*Math.PI : back)/span;
    if (v<=0 || v>1) continue;
    const width = 8+82*Math.sin(Math.PI*v**1.6)**.8*Math.min(1,span/1.6), d = Math.max(0,R-r)/width;
    if (d>=1) continue;
    const strand = grain(r*.36,v*span*1.5), body = (1-d)**1.3*(.45+.8*strand);
    p.blendPx(x,y,goldAt(d*(1.3-.5*strand)),Math.min(1,v**.8*Math.max(body,d<.09 ? 1-d*5 : 0))*Math.min(1,R+1-r));
  }
}

// Luồng khí hất ra: vành quạt dày, mép ngoài gắt, phía trong kéo sợi về tâm.
function paintWave(p) {
  const R = radius;
  for (let y=-R-2;y<=R+2;y++) for (let x=0;x<=R+2;x++) {
    const r = Math.hypot(x+.5,y+.5), a = Math.atan2(y+.5,x+.5), side = Math.abs(a)/halfAngle;
    if (side>1 || r>R+1 || r<R*.25) continue;
    const strand = grain(a*17,r*.035), d = Math.max(0,R-r)/(R*(.28+.42*strand));
    if (d>=1) continue;
    const alpha = Math.max((1-d)**1.5*(.5+.6*strand),d<.07 ? 1-d*7 : 0)*Math.min(1,(1-side)*5)*Math.min(1,R+1-r);
    p.blendPx(x,y,goldAt(d),Math.min(1,alpha));
  }
}

const box = 2*radius+8, middle = radius+4;
const builders = {
  smear:() => spans.map(span=>bake(box,box,middle,middle,p=>paintSmear(p,span))),
  wave:() => bake(radius+8,box,3,middle,paintWave)
};
const art = {};
const build = name => (art[name] ??= builders[name]());
let warmed = false;
function warm() {
  if (warmed || typeof window==='undefined') return;
  warmed = true;
  const later = globalThis.requestIdleCallback ?? (run=>setTimeout(run,400));
  for (const name in builders) later(()=>{ if (typeof OffscreenCanvas!=='undefined') build(name); },{timeout:5000});
}

/** Vẽ đường viền hình quạt trên mặt đất, uốn theo địa hình. */
export function traceFan(ctx, project, origin, axis, reach=radius) {
  const heading = sweepAngle(axis);
  ctx.beginPath();
  ctx.moveTo(...project(origin.x,origin.y));
  for (let i=0;i<=24;i++) {
    const a = heading+halfAngle*(i/12-1);
    ctx.lineTo(...project(origin.x+Math.cos(a)*reach,origin.y+Math.sin(a)*reach*tilt));
  }
  ctx.closePath();
}

export function drawFanWarning(ctx, project, cast) {
  const t = cast.age;
  if (t>=strikeAt) return;
  const alpha = seg(t,0,.1);
  ctx.save();
  traceFan(ctx,project,cast,cast.axis);
  ctx.globalAlpha = .16*alpha; ctx.fillStyle = '#c21f1f'; ctx.fill();
  ctx.globalAlpha = .75*alpha; ctx.lineWidth = 3; ctx.strokeStyle = '#4a0c10'; ctx.stroke();
  ctx.globalAlpha = alpha; ctx.lineWidth = 1.5; ctx.strokeStyle = t>strikeAt-.12 ? '#ffb09a' : '#ff4a3a'; ctx.stroke();
  traceFan(ctx,project,cast,cast.axis,radius*seg(t,0,strikeAt));
  ctx.globalAlpha = .24*alpha; ctx.fillStyle = '#ff5a3a'; ctx.fill();
  ctx.restore();
}

// Góc cự kiếm tại thời điểm t. Quét từ sau vai sang bên kia, chiều quét theo phía người chơi đang nhìn.
export function sweepBladeAngle(cast, t) {
  const side = cast.axis.x<0 ? -1 : 1, heading = sweepAngle(cast.axis);
  const swing = ease.inOutCubic(seg(t,swingAt,swingEnd));
  return {side, swing, angle:heading+side*(-halfAngle-windBack-.12*Math.sin(Math.PI*seg(t,.1,swingAt))+turn*swing)};
}

function drawSword(ctx, atlas, x, y, angle, size, alpha) {
  const dx = Math.cos(angle), dy = Math.sin(angle)*tilt, reach = Math.hypot(dx,dy), length = radius*1.02*reach*size;
  const at = [x+dx*radius*.53*size,y+dy*radius*.53*size-lift], options = {angle:Math.atan2(dy,dx)-Math.PI/2,alpha};
  stamp(ctx,atlas,swordArt,...at,64*size,length,options);
  stamp(ctx,atlas,swordArt,...at,64*size,length,{...options,alpha:alpha*.35,light:true});
}

export function createSwordSweepFx(reducedEffects={}) {
  warm();
  function draw(ctx, project, layer, casts, {rite}={}) {
    if (!casts.length || typeof OffscreenCanvas==='undefined') return;
    for (const name in builders) build(name);
    const reduced = Boolean(reducedEffects.matches), view = canvasViewport(ctx), front = layer==='front';
    for (const cast of casts) {
      const t = cast.age, [x,y] = project(cast.x,cast.y);
      if (t>=life || outsideViewport(view,x,y,radius+50)) continue;
      const {side,swing,angle} = sweepBladeAngle(cast,t), heading = sweepAngle(cast.axis);
      // Kiếm ở nửa trên màn hình thì nằm sau lưng nhân vật.
      const bladeFront = Math.sin(angle)>=0;
      if (!front) {
        drawFanWarning(ctx,project,cast);
        const after = t-strikeAt;
        if (after>=0 && after<.5) {
          const u = after/.5;
          place(ctx,art.wave,x,y,{alpha:(1-u)**1.2*.9,boost:reduced ? 0 : (1-u)**2*.6,angle:heading,squash:tilt,scale:.80+.22*ease.outCubic(u)});
        }
      }
      if (t<swingEnd+.2 && bladeFront===front) {
        const formed = ease.outBack(seg(t,.03,.30)), fade = seg(t,.02,.14)*(1-seg(t,swingEnd+.04,swingEnd+.2));
        // Vệt sáng dài dần theo quãng đã quét, tắt nhanh khi kiếm dừng.
        const swept = turn*swing, gone = 1-smooth(swingEnd,swingEnd+.18,t);
        if (swept>.12) {
          let index = spans.findIndex(span=>span>=swept-.01);
          if (index<0) index = spans.length-1;
          const alpha = gone*Math.min(1,swept/.4);
          ctx.save();
          ctx.translate(x,y-lift);
          ctx.scale(1,tilt);
          ctx.rotate(angle);
          if (side<0) ctx.scale(1,-1);
          ctx.imageSmoothingEnabled = false;
          for (const [mode,a] of [['source-over',alpha],['lighter',reduced ? 0 : alpha*.45]]) {
            ctx.globalCompositeOperation = mode; ctx.globalAlpha = a;
            const image = art.smear[index];
            if (a>0) ctx.drawImage(image.color,-image.ox,-image.oy);
          }
          ctx.restore();
        }
        drawSword(ctx,rite,x,y,angle,formed,fade);
        if (t<swingAt && !reduced) {
          // Kim quang từ bốn phía dồn vào lưỡi kiếm.
          for (let i=0;i<7;i++) {
            const u = (t*2.6+i*.37)%1, a = angle+i*2.4, r = 62*(1-u);
            const cx = x+Math.cos(angle)*radius*.55, cy = y+Math.sin(angle)*radius*.55*tilt-lift;
            stamp(ctx,rite,goldCut,cx+Math.cos(a)*r,cy+Math.sin(a)*r*.8,30,8,{angle:Math.atan2(Math.sin(a)*.8,Math.cos(a)),alpha:u*fade,light:true});
          }
        }
        const glint = seg(t,swingAt-.12,swingAt)*(1-seg(t,swingAt,swingAt+.06));
        if (glint>0) for (const [w,a] of [[96,0],[64,Math.PI/2]]) {
          stamp(ctx,rite,goldCut,x+Math.cos(angle)*radius,y+Math.sin(angle)*radius*tilt-lift,w*glint+8,26,{angle:a,alpha:glint,light:true});
        }
      }
      if (front) {
        const after = t-strikeAt;
        if (after>=0 && after<.42) {
          const u = after/.42, count = reduced ? 5 : 13;
          for (let i=0;i<count;i++) {
            // Tàn kim quang văng lệch nhau, không xếp đều như nan quạt.
            const a = heading+halfAngle*.95*(2*rand(i,11)-1), r = radius*(.30+.42*rand(i,5)+(.20+.34*rand(i,7))*ease.outCubic(u));
            const dx = Math.cos(a), dy = Math.sin(a)*tilt;
            stamp(ctx,rite,goldCut,x+dx*r,y+dy*r-5,(22+44*rand(i,3))*(1-.5*u),6+6*rand(i,9),{angle:Math.atan2(dy,dx),alpha:(1-u)*.95,light:true});
          }
        }
      }
    }
  }
  return {draw};
}
