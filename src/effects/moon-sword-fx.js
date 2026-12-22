import {TAU, WHITE, canvasViewport, clamp, ease, hex, mix, outsideViewport, seg, smooth} from './pixel-fx/painter.js';
import {JADE} from './pixel-fx/sword-art.js';
import {bake, place} from './pixel-fx/bake.js';
import {flyingBlade, paleArt, qiArt, riteArt, stamp} from './qi-art.js';
import {moonSwordBladeAxes, moonSwordRecallStage, moonSwordSweepStages, moonSwordTilt as tilt, moonSwordVolley} from '../skills/moon-sword.js';

/* Lưỡng Nghi Hồi Kiếm: ba kiếm ngọc và ba kiếm bạch kim xoay trên trận thái cực, mỗi nhịp quét sáng vành ngoài,
   thu về tâm nổ một lượt rồi bắn ra sáu hướng. Mọi khoảng cách trên đất dẹt theo mặt sàn, khớp vùng trúng đòn. */
const [firstSweep] = moonSwordSweepStages, lastSweep = moonSwordSweepStages.at(-1), recall = moonSwordRecallStage;
const blades = moonSwordBladeAxes.length, {outer, inner} = firstSweep;
const orbit = (outer+inner)/2, release = .30, endOfSweep = lastSweep.at+.11;
const spin = t => 1.45*t+2.8*t*t;
const identity = (x,y,z=0) => [x,y-z];
const PALE = ['#6d78a8','#a9b4dc','#e2e9ff'].map(hex);

function paintDisc(p) {
  const R = outer;
  for (let y=-R-2;y<=R+2;y++) for (let x=-R-2;x<=R+2;x++) {
    const px = x+.5, py = y+.5, d = Math.hypot(px,py)/R;
    if (d>1.01) continue;
    const up = Math.hypot(px,py+R/2), down = Math.hypot(px,py-R/2);
    const eye = up<R*.115 || down<R*.115;
    const bright = (up<R/2 ? true : down<R/2 ? false : px>0)!==eye;
    // Vành và đường lượn sáng, lòng nhạt để không che người đứng trong trận.
    const seam = Math.abs((px<0 ? up : down)-R/2);
    const edge = Math.max(clamp(1-Math.abs(d-1+.008)*R/2.2),clamp(1-Math.abs(d*R-inner)/1.5)*.8,
      clamp(1-seam/2)*.8);
    const base = bright ? .20+.22*d*d : .46+.22*d*d;
    p.blendPx(x,y,edge>.3 ? mix(JADE[5],WHITE,edge) : bright ? PALE[2] : JADE[1],Math.max(base,edge*.95)*Math.min(1,(1.01-d)*R));
  }
}

// Cung quét sau lưng mỗi kiếm: mép ngoài trắng gắt, đuôi thuôn mờ.
const arcSpan = 1.02, arcRadius = Math.round(orbit+15);
function paintArc(p, colors) {
  for (let y=-arcRadius-2;y<=arcRadius+2;y++) for (let x=0;x<=arcRadius+2;x++) {
    const r = Math.hypot(x+.5,y+.5), v = 1+Math.atan2(y+.5,x+.5)/arcSpan;
    if (v<=0 || v>1 || r>arcRadius+1) continue;
    const width = 5+29*Math.sin(Math.PI*v**1.5)**.8, d = Math.max(0,arcRadius-r)/width;
    if (d>=1) continue;
    const color = d<.2 ? mix(WHITE,colors[0],d/.2) : mix(colors[0],colors[1],(d-.2)/.8);
    p.blendPx(x,y,color,v**.9*(1-d)**1.25*Math.min(1,arcRadius+1-r));
  }
}

const span = 2*arcRadius+6;
const builders = {
  disc:() => bake(2*outer+6,2*outer+6,outer+3,outer+3,paintDisc),
  jade:() => bake(arcRadius+5,span,2,arcRadius+3,p=>paintArc(p,[JADE[6],JADE[4]])),
  pale:() => bake(arcRadius+5,span,2,arcRadius+3,p=>paintArc(p,[PALE[2],PALE[0]]))
};
const art = {};

function bladePoint(cast, project, index, t) {
  const form = ease.outCubic(seg(t,index*.022,.27)), open = smooth(release,firstSweep.at-.03,t);
  const turning = seg(t,endOfSweep,recall.at), inward = ease.inCubic(turning);
  const radius = orbit*(1-inward), angle = index*TAU/blades+spin(t)-.65*turning*turning, coil = 17+18*form;
  const lx = Math.cos(angle)*coil, lz = 45+Math.sin(angle)*coil;
  return project(cast.x+lx*(1-open)+Math.cos(angle)*radius*open,cast.y-5*(1-open)+Math.sin(angle)*radius*tilt*open,
    lz*(1-open)+(12+9*Math.sin(turning*Math.PI))*open);
}

function outline(ctx, cast, project, radius, color, width, alpha, dash) {
  if (alpha<=0) return;
  ctx.save();
  ctx.beginPath();
  for (let i=0;i<=72;i++) {
    const a = i*TAU/72;
    ctx.lineTo(...project(cast.x+Math.cos(a)*radius,cast.y+Math.sin(a)*radius*tilt));
  }
  if (dash) ctx.setLineDash(dash);
  ctx.globalAlpha = alpha; ctx.lineWidth = width; ctx.strokeStyle = color; ctx.stroke();
  ctx.restore();
}

function drawGround(ctx, cast, project, sheets, reduced) {
  const t = cast.age, [x,y] = project(cast.x,cast.y);
  const after = t-recall.at, shown = seg(t,.06,.34)*(1-smooth(.02,.40,after));
  const next = moonSwordSweepStages.find(stage=>stage.at>t), beat = moonSwordSweepStages.findLast(stage=>stage.at<=t);
  const pulse = beat && after<0 ? 1-seg(t-beat.at,0,.26) : 0;
  const grow = ease.outCubic(seg(t,.04,.36));
  place(ctx,art.disc,x,y,{alpha:shown*.88,scale:grow,angle:spin(t)*.55,squash:tilt,boost:reduced ? 0 : shown*(.08+.2*pulse)+(after>0 ? .5*(1-seg(after,0,.2)) : 0)});
  if (pulse>0 && !reduced) stamp(ctx,sheets.qi,qiArt.ring,x,y,outer*2.32*(1+.08*(1-pulse)),undefined,{squash:tilt,angle:-t*.8,alpha:pulse,light:true});
  if (t<recall.at) {
    const at = next?.at ?? recall.at, build = seg(t,at-.18,at), alpha = seg(t,0,.1)*(.55+.4*build);
    outline(ctx,cast,project,next ? next.outer : recall.outer,'#4a0c10',3,alpha*.7);
    outline(ctx,cast,project,next ? next.outer : recall.outer,build>.8 ? '#ffb09a' : '#ff4a3a',1.5,alpha);
    if (next) outline(ctx,cast,project,next.inner,'#ff4a3a',1,alpha*.8,[5,4]);
  }
  // Sáu lối phóng báo trước khi kiếm thu về.
  const {at,duration,reach,lane} = moonSwordVolley, age = t-at;
  if (age>-.24 && age<duration) {
    ctx.save();
    ctx.globalAlpha = .75*seg(age,-.24,0); ctx.strokeStyle = '#ff6a55'; ctx.lineWidth = 1;
    const from = Math.max(moonSwordVolley.inner,reach*seg(age,0,duration));
    for (const axis of moonSwordBladeAxes) for (const side of [-lane,lane]) {
      const point = d => project(cast.x+axis.x*d-axis.y*side,cast.y+(axis.y*d+axis.x*side)*tilt);
      ctx.beginPath(); ctx.moveTo(...point(from)); ctx.lineTo(...point(reach)); ctx.stroke();
    }
    ctx.restore();
  }
  if (after>=0 && after<.34) {
    const u = after/.34;
    stamp(ctx,sheets.qi,qiArt.ring,x,y,inner*2.3*(.35+.75*ease.outCubic(u)),undefined,{squash:tilt,alpha:1-u*u,angle:u});
  }
}

function drawSweeps(ctx, cast, project, reduced) {
  const t = cast.age;
  if (t<release+.08 || t>=recall.at) return;
  const beat = moonSwordSweepStages.findLast(stage=>stage.at<=t), pulse = beat ? 1-seg(t-beat.at,0,.22) : 0;
  const closing = seg(t,endOfSweep,recall.at), alpha = seg(t,release+.08,firstSweep.at)*(1-closing)*(.42+.58*pulse);
  const [x,y] = project(cast.x,cast.y,10);
  for (let i=0;i<blades;i++) {
    place(ctx,art[i%2 ? 'pale' : 'jade'],x,y,{alpha,boost:reduced ? 0 : alpha*(.15+.28*pulse),angle:i*TAU/blades+spin(t),
      squash:tilt,scale:(1+.05*pulse)*(1-.55*ease.inCubic(closing))});
  }
}

function drawBlades(ctx, cast, project, sheets, front, reduced) {
  const t = cast.age;
  if (t>=recall.at) return;
  const frame = Math.floor(t*18), [, cy] = project(cast.x,cast.y,12);
  for (let i=0;i<blades;i++) {
    const start = i*.022, alpha = seg(t,start,start+.11), path = at => bladePoint(cast,project,i,Math.max(start,at));
    const [x,y] = path(t);
    if (alpha<=0 || (t<release+.1 ? !front : (y>=cy)!==front)) continue;
    let facing;
    if (t<release+.09) {
      const [mx,my] = project(cast.x,cast.y-5,45), [nx,ny] = path(t+.018), [px,py] = path(t-.018);
      const out = Math.atan2(y-my,x-mx), heading = Math.atan2(ny-py,nx-px);
      facing = out+Math.atan2(Math.sin(heading-out),Math.cos(heading-out))*smooth(release-.07,release+.085,t);
    }
    flyingBlade(ctx,i%2 ? sheets.pale : sheets.qi,path,t,{length:64,alpha,tail:t<release ? .08 : .15,facing,frame:frame+i,reduced});
  }
}

function drawRecall(ctx, cast, project, sheets, reduced) {
  const age = cast.age-recall.at;
  if (age<0 || age>.46) return;
  const [x,y] = project(cast.x,cast.y,12), frame = Math.floor(age/.045);
  if (frame<8) stamp(ctx,sheets.qi,qiArt.burst(frame),x,y,188,188,{alpha:1-seg(age,.26,.4)});
  if (frame<8 && !reduced) stamp(ctx,sheets.pale,qiArt.burst(Math.min(7,Math.floor(age/.036))),x,y,128,128,{alpha:.95*(1-seg(age,.2,.32)),angle:.6,light:true});
  const pop = 1-seg(age,0,.17);
  stamp(ctx,sheets.rite,riteArt.flare,x,y,74+110*seg(age,0,.12),undefined,{alpha:pop,light:true});
}

function drawVolley(ctx, cast, project, sheets, reduced) {
  const {at,duration,reach} = moonSwordVolley, age = cast.age-at;
  if (age<0 || age>duration+.2) return;
  const frame = Math.floor(cast.age*18), fade = 1-seg(age,duration,duration+.12);
  for (const [i,axis] of moonSwordBladeAxes.entries()) {
    const sheet = i%2 ? sheets.pale : sheets.qi;
    const path = time => {
      const d = Math.max(0,reach*seg(time,0,duration)-20);
      return project(cast.x+axis.x*d,cast.y+axis.y*d*tilt,12-6*seg(time,0,duration));
    };
    if (fade>0) flyingBlade(ctx,sheet,path,Math.min(age,duration),{length:74,alpha:fade,tail:.13,width:1.7,frame:frame+i,reduced,
      facing:Math.atan2(axis.y*tilt,axis.x)});
    const landed = age-duration;
    if (landed>=0 && landed<.2) {
      const [ex,ey] = project(cast.x+axis.x*reach,cast.y+axis.y*reach*tilt,6);
      stamp(ctx,sheet,qiArt.burst(Math.min(7,Math.floor(landed/.028))),ex,ey,54,54,{alpha:1-landed/.2});
    }
  }
}

export function createMoonSwordFx(reducedEffects={}) {
  function draw(ctx, project=identity, layer, casts, {qi, rite}={}) {
    if (!casts.length || typeof OffscreenCanvas==='undefined') return;
    for (const name in builders) art[name] ??= builders[name]();
    const reduced = Boolean(reducedEffects.matches), view = canvasViewport(ctx);
    const sheets = {qi,rite,pale:paleArt(qi)}, pad = moonSwordVolley.reach+45;
    for (const cast of casts) {
      const [x,y] = project(cast.x,cast.y);
      if (outsideViewport(view,x,y,pad,pad+30)) continue;
      if (layer==='back') {
        drawGround(ctx,cast,project,sheets,reduced);
        drawSweeps(ctx,cast,project,reduced);
        drawBlades(ctx,cast,project,sheets,false,reduced);
      } else {
        drawBlades(ctx,cast,project,sheets,true,reduced);
        drawRecall(ctx,cast,project,sheets,reduced);
        drawVolley(ctx,cast,project,sheets,reduced);
      }
    }
  }
  return {draw};
}
