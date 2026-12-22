import {swordArts, riftProgress} from '../skills/sword-arts.js';
import {drawMyriad} from './myriad-fx.js';

const tau=2*Math.PI;
const flat=(x,y,z=0)=>[x,y-z];
const unit=n=>Math.min(1,Math.max(0,n));
const phase=(t,start,end)=>unit((t-start)/(end-start));
const out=t=>1-(1-t)**3;
const myriad=swordArts['myriad-swords'].effect;
const rift=swordArts['rift-slash'].effect;
const vortex=swordArts['star-vortex'].effect;

// The original atlas supplies Nhất Kiếm Cách Thế.
const sunBlade=[104,4,220,410];
const cut=[1,950,414,148],crack=[418,878,418,284],flare=[838,831,413,391];
const gold=[846,1412,391,113];
const mintSeal=[32,2091,358,364],glass=[544,2105,158,332],wind=[842,2202,397,146];

function paint(ctx,atlas) {
  const alpha=ctx.globalAlpha;
  ctx.imageSmoothingEnabled=false;
  return ([sx,sy,sw,sh],x,y,w,h,angle=0,opacity=1,light=false)=>{
    if (!atlas || opacity<=0 || w<.4 || h<.4) return;
    ctx.save();
    ctx.globalAlpha=alpha*unit(opacity);
    if (light) ctx.globalCompositeOperation='lighter';
    ctx.translate(x,y);
    if (angle) ctx.rotate(angle);
    ctx.drawImage(atlas,sx,sy,sw,sh,-w/2,-h/2,w,h);
    ctx.restore();
  };
}

export function drawRiftCharge(ctx,project=flat,hero,aim,atlas) {
  if (!atlas || !aim?.valid || !aim.axis) return;
  const q=aim.charge ?? 0;
  const [x,y]=project(hero.x,hero.y,0);
  const d=54+18*q;
  ctx.save();
  const stamp=paint(ctx,atlas);
  stamp(mintSeal,x,y,d,d,-q*2,.42+q*.5);
  for (let i=0;i<8;i++) {
    const a=tau*i/8+q*3;
    const r=11+21*((i*.37+1-q)%1);
    stamp(glass,x+Math.cos(a)*r,y-17+Math.sin(a)*r,3,6+q*4,a+1.1,.38+.6*q);
  }
  const size=9+18*q;
  stamp(flare,x+aim.axis.x*12,y-15+aim.axis.y*7,size,size,0,.55+q*.45,true);
  ctx.restore();
}

export function drawSwordArts(ctx,project=flat,layer,casts,atlas,impactAtlas,reduced=false) {
  if (!atlas || !casts?.length) return;
  ctx.save();
  const stamp=paint(ctx,atlas), pixel=paint(ctx,impactAtlas);
  for (const cast of casts) {
    const draw=tracks[cast.action];
    if (!draw || cast.age<0 || cast.age>=swordArts[cast.action].effect.life) continue;
    draw(ctx,stamp,project,cast,layer==='front',reduced,pixel,atlas,impactAtlas);
  }
  ctx.restore();
}
const tracks={'myriad-swords':drawMyriadCast,'rift-slash':drawRift,'star-vortex':drawVortex};

// All positions are sampled from spell age. The late frames of a remote
// cast therefore need no catch-up simulation and never replay an impact.
// kiem-tran.webp: eight 224×176 cells per row. The impact layers share
// a world-space contact point but reserve different amounts of headroom.
const starburst={row:4,lift:8,end:.76}, spiral=6;
const day={edge:[0,1584,208,208],seal:[1344,1584,208,128],blade:[416,1584,64,144],
  spark:[544,1584,32,32]};
const night={edge:[208,1584,208,208],blade:[480,1584,64,104],
  wave:[1120,1584,224,176],spark:[576,1584,32,32]};
const crystal=[608,1616,32,32],ice=[576,1616,32,32];
const cell=(row,i)=>[i%8*224,(row+Math.floor(i/8))*176,224,176];

function impact(pixel,{row,lift,end},x,y,age,reduced) {
  if (age<0 || age>=end) return;
  // Brief contact flash, then fast expansion with a longer debris tail.
  const n=age<.3?Math.floor(age*30):9+Math.floor(7*(age-.3)/(end-.3));
  pixel(cell(row,n),x,y-lift,224,176,0,(1-phase(age,.46,end))*(reduced ? .77 : 1));
}

// Gameplay uses a circular hit test. The narrow outer cue stays fixed at
// its exact radius while only the inner runes follow the plane of the floor.
function field(pixel,palette,x,y,t,arrival,reduced) {
  const fade=phase(t,0,.14)*(1-phase(arrival,0,.16));
  pixel(palette.edge,x,y,208,208,0,fade);
  if (!fade) return;
  const open=out(phase(t,0,.36));
  // Pre-projected runes turn independently of the faster inward flow.
  const rune=Math.floor(t*13)%16;
  const seal=palette.seal ?? [rune%8*208,1792+128*Math.floor(rune/8),208,128];
  pixel(seal,x,y,208*open,128*open,0,fade*.84);
  if (reduced) return;
  const r=(palette===night?vortex:myriad).radius*open;
  for (let i=0;i<4;i++) {
    const a=t*1.16+i*tau/4;
    const d=12+5*Math.sin(7*t+i);
    pixel(palette.spark,x+r*Math.cos(a),y+.64*r*Math.sin(a),d,d,0,fade);
  }
}

// Kiếm Ý. Companion blades close in on the central impact. These tracks
// all stay behind actors, within the original telegraph and on its clock.
function swordCrown(pixel,x,y,t,arrival,reduced) {
  const opacity=phase(t,.04,.37)*(1-phase(arrival,.17,.54));
  if (!opacity) return;
  const close=phase(arrival,-.49,0)**2;
  const landing=phase(arrival,-.20,0)**3;
  const count=reduced ? 2 : 5;
  for (let i=0;i<count;i++) {
    const a=i*tau/count+Math.min(t,myriad.impactAt)*.70;
    const orbit=myriad.radius*(.77-.31*close);
    const dx=Math.cos(a)*orbit, dy=Math.sin(a)*orbit*.63;
    const rise=(1-landing)*(33+Math.sin(4*t+i)*6+40*close);
    const px=Math.round(x+dx), py=Math.round(y+dy-rise);
    const length=36+30*close;
    pixel(day.blade,px,py-length*.46,length*64/144,length,dx*.006,opacity);
    pixel(day.spark,px,py,18,18,0,opacity);
  }
}

function drawMyriadCast(ctx,stamp,project,cast,front,reduced,pixel,atlas,impactAtlas) {
  drawMyriad(ctx,{atlas,impactAtlas,project,cast,front,reduced,drawField(x,y,t,arrival) {
    field(pixel,day,x,y,t,arrival,reduced);
    if (cast.empowered) swordCrown(pixel,x,y,t,arrival,reduced);
  }});
}

// A gold and violet constellation counter-rotates against the vortex.
// Its nodes collapse on contact and recoil as the crystal burst opens.
function constellation(pixel,stamp,x,y,t,arrival,open,close,reduced) {
  const k=out(phase(arrival,0,.28));
  const r=vortex.radius*open*(.88-.65*close+.74*k);
  const opacity=open*(1-phase(arrival,.15,.56));
  if (!opacity) return;
  const count=reduced ? 3 : 6;
  for (let i=0;i<count;i++) {
    const a=i*tau/count-t*.79;
    const b=a+tau/3;
    const px=x+r*Math.cos(a), py=y+r*Math.sin(a)*.67;
    const dx=x+r*Math.cos(b)-px, dy=y+r*Math.sin(b)*.67-py;
    stamp(gold,px+dx/2,py+dy/2,Math.hypot(dx,dy),11,Math.atan2(dy,dx),opacity*.8,true);
    pixel(day.spark,px,py,28,28,0,opacity);
    if (!reduced) pixel(crystal,px,py-11,24,27,a,opacity);
  }
}

function drawVortex(ctx,stamp,project,cast,front,reduced,pixel) {
  const [x,y]=project(cast.x,cast.y);
  const t=cast.age, arrival=t-vortex.impactAt;
  const open=out(phase(t,0,vortex.pullAt));
  const close=phase(arrival,-.36,0)**2;
  const turns=.82*t+.28*t*t+close*.45;
  if (!front) {
    field(pixel,night,x,y,t,arrival,reduced);
    if (arrival<0) {
      // A complete 24-frame loop advances the three arms by 120 degrees.
      const frame=Math.floor(turns*24)%24;
      const k=open*(1-.93*close);
      pixel(cell(spiral,frame),x,y,224*k,176*k,0,open);
      const ring=phase(t,vortex.pullAt,vortex.pullAt+.35);
      if (ring>0 && ring<1) {
        const d=out(ring);
        pixel(night.wave,x,y,224*d,176*d,0,1-ring);
      }
    }
    if (cast.empowered) constellation(pixel,stamp,x,y,t,arrival,open,close,reduced);
  }
  if (t>=vortex.pullAt && !reduced && arrival<0) {
    for (let i=0;i<20;i++) {
      const f=(i*.381+(t-vortex.pullAt)*(.65+(i%5)*.07))%1;
      const a=tau*(turns/3+f*.63+i*.618);
      if (front!==(Math.sin(a)>0)) continue;
      const reach=vortex.radius*(1-.93*f)*(1-close);
      const px=x+Math.cos(a)*reach,py=y+Math.sin(a)*reach*.64-(6+Math.sin(f*Math.PI)*14)*(1-close);
      const opacity=Math.sin(Math.PI*f)*phase(t,vortex.pullAt,vortex.pullAt+.12);
      if (i%3===0) pixel(i%2?crystal:ice,px,py,20,20,a+.44,opacity);
      else pixel(night.spark,px,py,12,14,0,opacity);
    }
  }
  if (!front) return;
  if (arrival<.24) {
    const fall=phase(t,.07,vortex.pullAt)**3;
    const tip=y-144*(1-fall);
    const fade=phase(t,0,.16)*(1-phase(arrival,-.02,.24));
    pixel(night.blade,x,tip-46,64,104,0,fade);
    const d=20+4*Math.sin(t*13)+22*close;
    pixel(night.spark,x,tip,d,d,0,fall*fade);
    pixel(night.spark,x,tip-64,18,18,0,fade);
  }
  impact(pixel,starburst,x,y,arrival,reduced);
}

function drawRift(ctx,stamp,project,cast,front,reduced) {
  const t=cast.age, split=t-rift.impactAt;
  const q=cast.charge ?? 0;
  const [x,y]=project(cast.origin.x,cast.origin.y,14);
  const [ex,ey]=project(cast.x,cast.y,14);
  const dx=ex-x, dy=ey-y, len=Math.hypot(dx,dy);
  const angle=Math.atan2(dy,dx);
  const progress=riftProgress(t);
  const cutX=x+dx*progress,cutY=y+dy*progress;
  if (!front) {
    const d=43+26*q;
    stamp(mintSeal,x,y+14,d,d*.75,t*1.2,1-phase(t,.08,.44));
    if (cast.empowered && progress>0 && split<.4) {
      const cx=(x+cutX)/2, cy=(y+cutY)/2;
      const width=len*progress;
      const spread=phase(t,rift.windup,.19)*(1-phase(split,-.16,0)*.67)+out(phase(split,0,.18))*2.5;
      const fade=1-phase(split,.1,.4);
      // Two gold cuts cross the rift and spring apart on the delayed shatter.
      for (const side of [-1,1]) {
        const a=angle+side*spread*.18;
        stamp(gold,cx,cy,width+22,31,a,fade,true);
        if (!reduced) {
          const offset=width*.32;
          for (const d of [-offset,offset]) {
            stamp(sunBlade,cx+Math.cos(a)*d,cy+Math.sin(a)*d,15,38,a-Math.PI/2,fade);
          }
        }
      }
    }
    if (t<.36 && progress>0) {
      stamp(wind,(x+cutX)*.5,(y+cutY)*.5,len*progress+26,62,angle,1-phase(t,.14,.36));
    }
    return;
  }
  const hit=out(phase(split,0,.14));
  const fade=1-phase(split,.12,.43);
  if (progress>0 && fade>0) {
    const start=1-phase(t,.17,.32);
    const w=len*progress;
    const cx=(x+cutX)/2, cy=(y+cutY)/2;
    const width=w+26+hit*33;
    // The sweep hangs as a hairline before the delayed shatter.
    stamp(cut,cx,cy,width,11+26*start+hit*32,angle,fade);
    if (t<.35) stamp(flare,cutX,cutY,42,52,angle,.85*start,true);
    if (split>=0) {
      stamp(crack,cx,cy,width,(69+42*q)*hit,angle,fade);
      stamp(wind,cx,cy,width+33,30,angle,fade,true);
    }
    if (!reduced && split<0) {
      for (let i=1;i<=4;i++) {
        const p=(i*.249+t*1.33)%1;
        if (p<progress) stamp(flare,x+dx*p,y+dy*p,10,14,angle,.92,true);
      }
    }
  }
  for (const target of cast.markedTargets ?? []) {
    const [px,py]=project(target.x,target.y,17);
    if (split<0) {
      const d=22+7*phase(t,.35,rift.impactAt);
      stamp(mintSeal,px,py,d,d,-t*4,.96);
      stamp(cut,px,py,d+10,9,-.62,.95,true);
    } else {
      stamp(crack,px,py,54,41*hit,-.62,fade);
      stamp(flare,px,py,51,60,.6,fade,true);
    }
  }
  if (split<=0 || reduced) return;
  for (let i=0;i<28;i++) {
    const p=(i*.618)%1;
    const f=unit(split/(.33+(i%9)*.034));
    const a=angle+(i%2===0?1:-1)*(1.19+i%8*.11);
    const distance=(14+((i*23)%39))*(.75+.37*q)*(1-(1-f)**3);
    const px=x+dx*p+Math.cos(a)*distance;
    const py=y+dy*p+Math.sin(a)*distance+f*f*18;
    const size=6+(i*3)%11;
    stamp(glass,px,py,size*.54,size,a+f*4,1-f*f);
    if (i%4===0) stamp(flare,px,py,14,14,0,1-f,true);
  }
}
