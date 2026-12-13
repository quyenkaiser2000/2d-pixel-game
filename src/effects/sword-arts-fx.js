import {swordArts, riftProgress} from '../skills/sword-arts.js';
import {myriadHeight} from '../skills/sword-poses.js';

const tau=2*Math.PI;
const flat=(x,y,z=0)=>[x,y-z];
const unit=n=>Math.min(1,Math.max(0,n));
const phase=(t,start,end)=>unit((t-start)/(end-start));
const out=t=>1-(1-t)**3;
const myriad=swordArts['myriad-swords'].effect;
const rift=swordArts['rift-slash'].effect;
const vortex=swordArts['star-vortex'].effect;

// Tight atlas regions. Each sprite is pivoted on the painted centre, except
// the impact column which touches the ground near the bottom of its cell.
const sunBlade=[104,4,220,410],sunWheel=[420,4,414,405],sunPillar=[838,0,415,411];
const pillarLight=[1012,15,64,2];
const moonBlade=[104,419,220,414],galaxy=[420,416,398,402],nova=[838,418,410,390];
const cut=[1,950,414,148],crack=[418,878,418,284],flare=[838,831,413,391];
const sunSeal=[16,1270,388,386],sunWave=[420,1256,408,397],gold=[846,1412,391,113];
const starSeal=[15,1677,390,391],starWave=[423,1675,403,383],amethyst=[956,1691,170,359];
const mintSeal=[32,2091,358,364],glass=[544,2105,158,332],wind=[842,2202,397,146];

function paint(ctx,atlas) {
  const alpha=ctx.globalAlpha;
  ctx.imageSmoothingEnabled=false;
  return ([sx,sy,sw,sh],x,y,w,h,angle=0,opacity=1,light=false)=>{
    if (opacity<=0 || w<.4 || h<.4) return;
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

export function drawSwordArts(ctx,project=flat,layer,casts,atlas,reduced=false) {
  if (!atlas || !casts?.length) return;
  ctx.save();
  const stamp=paint(ctx,atlas);
  for (const cast of casts) {
    const draw=tracks[cast.action];
    if (!draw || cast.age<0 || cast.age>=swordArts[cast.action].effect.life) continue;
    draw(ctx,stamp,project,cast,layer==='front',reduced);
  }
  ctx.restore();
}
const tracks={'myriad-swords':drawMyriad,'rift-slash':drawRift,'star-vortex':drawVortex};

// All positions are sampled from spell age. The late frames of a remote
// cast therefore need no catch-up simulation and never replay an impact.
function burst(stamp,x,y,age,radius,solar,reduced) {
  if (age<0) return;
  const e=out(phase(age,0,.52));
  const flash=phase(age,-.01,.063)*(1-phase(age,.1,.42));
  const shock=radius*(.5+2.55*e);
  stamp(solar ? sunWave : starWave,x,y,shock,shock*.76,0,1-phase(age,.14,.51));
  const size=radius*(.28+2.45*out(phase(age,0,.22)));
  const opacity=1-phase(age,.15,.54);
  if (solar) {
    // The beam exits the painted upper edge of the blast. Continue its
    // actual light profile into the sky so that edge is never visible.
    const height=540;
    stamp(pillarLight,x,y-.777*size-height/2,size*64/415,height,0,opacity);
  }
  stamp(solar ? sunPillar : nova,x,y-(solar ? .31*size : 14),size,size,0,opacity);
  if (reduced) return;
  stamp(solar ? gold : cut,x,y-9,3.55*radius,58,0,flash,true);
  stamp(flare,x,y-10,radius,radius*1.6,.1,flash*.85,true);
  // Launch fragments on arcs with independent speeds and landing times.
  for (let i=0;i<34;i++) {
    const a=i*2.4;
    const t=age/(.47+(i*13%19)*.018);
    if (t>=1) continue;
    const r=radius*(.47+i*37%17/18)*(1-(1-t)**2);
    const px=x+Math.cos(a)*r;
    const py=y+Math.sin(a)*r*.61-(25+(i*31%47))*4*t*(1-t);
    const s=4+(i*7%11)+i%5;
    if (solar) stamp(gold,px,py,s*2.5,s*.8,a+t*3,1-t*t,true);
    else stamp(amethyst,px,py,s*.68,s*1.45,a+t*4,1-t*t);
    if (i%4===0) stamp(flare,px,py,12,12,a,1-t,true);
  }
}

// 108 blades open in three tiers. Each wave pulls every fourth blade from
// the fan. Small travel offsets keep their arrival tight around the damage beat.
const fan=[48,36,24].flatMap((count,row)=>Array.from({length:count},(_,i)=>{
  const p=i/(count-1)-.5;
  const wave=i%4;
  const angle=p*3.91;
  const land=(i+row*.47)*2.39996;
  const r=9+(i*37+row*23)%54;
  return {row,angle,delay:.06+.10*row+Math.abs(p)*.44,hit:myriad.waveTimes[wave]+(i%7-3)*.018,
    offsetX:r*Math.cos(land),offsetY:r*Math.sin(land)*.72,arc:38+(i%9)*6,large:i%3===0};
}));

function drawMyriad(ctx,stamp,project,cast,front,reduced) {
  const t=cast.age;
  const [x,y]=project(cast.x,cast.y);
  const [cx,cy]=project(cast.origin.x,cast.origin.y,myriadHeight(t)+21);
  const arrival=t-myriad.impactAt;
  if (!front) {
    if (cast.local && !reduced) {
      // Local exposure change only. HUD and actor layers stay readable.
      ctx.save();
      ctx.setTransform(1,0,0,1,0,0);
      ctx.fillStyle='rgba(14,6,37,0.24)';
      ctx.globalAlpha*=phase(t,0,.44)*(1-phase(arrival,-.08,.21));
      ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);
      ctx.restore();
    }
    const open=out(phase(t,.02,.55));
    const fade=1-phase(t,1.83,2.41);
    const d=123*open;
    stamp(sunSeal,cx,cy,d*1.64,d*1.64,-t*.36,.73*fade);
    stamp(sunWheel,cx,cy,d,d,t*.54,.97*fade);
    stamp(sunSeal,cx,cy,d*.72,d*.72,-t*.84,.9*fade);
    const size=myriad.radius*2.92;
    stamp(sunSeal,x,y,size,size,t*.35,phase(t,0,.23)*(1-phase(arrival,0,.27))*.88);
    const grow=out(phase(t,.06,.69));
    stamp(sunWave,x,y,163*grow,163*grow,-t*.9,.72*(1-phase(arrival,-.15,.1)));
    for (const [i,hit] of myriad.waveTimes.entries()) {
      const k=phase(t,hit,hit+.29);
      const w=36+152*out(k);
      if (k>0 && k<1) stamp(sunWave,x,y,w,w*.7,i*.3,.92*(1-k),true);
    }
  }
  if (t<2.08) {
    for (const b of fan) {
      if (t<b.delay || t>b.hit+.115 || (reduced && !b.large)) continue;
      const flight=phase(t,b.hit-.36,b.hit);
      if (front!==(flight>0)) continue;
      const rise=out(phase(t,b.delay,b.delay+.31));
      const r=(107-b.row*24)*rise;
      const a=b.angle+.026*Math.sin(t*4+b.row);
      const startX=cx+Math.sin(a)*r*1.14,startY=cy-Math.cos(a)*r*.74;
      const len=(b.large?37:23)*(1-.08*b.row)*rise;
      if (!front) {
        stamp(sunBlade,startX,startY,len*.47,len,Math.PI+a,rise);
        if (b.large && !reduced) stamp(gold,startX,startY,len*1.17,5,a-Math.PI/2,.58,true);
        continue;
      }
      const f=flight*flight;
      const dx=x+b.offsetX-startX, dy=y+b.offsetY-startY;
      const px=startX+dx*f, py=startY+dy*f-4*b.arc*flight*(1-flight);
      const angle=Math.atan2(dy*2*flight-4*b.arc*(1-2*flight),dx*2*flight);
      if (t<b.hit) {
        if (!reduced) stamp(gold,px-Math.cos(angle)*17,py-Math.sin(angle)*17,56,6,angle,.82,true);
        stamp(sunBlade,px,py,12,len,angle-Math.PI/2);
      } else {
        const flash=1-phase(t,b.hit,b.hit+.115);
        stamp(gold,px,py,35,12,0,flash,true);
        stamp(sunPillar,px,py-7,31,30,0,flash);
      }
    }
  }
  if (!front) return;
  if (arrival>-.65 && arrival<.43) {
    const gather=out(phase(arrival,-.65,-.16));
    const fall=phase(arrival,-.23,0)**3;
    const fade=1-phase(arrival,.08,.43);
    const h=145*gather;
    const bladeY=y-h*.48-103*(1-fall);
    if (!reduced) {
      for (let i=0;i<16 && arrival<0;i++) {
        const a=i*tau/16+t*2, r=(1-gather)*93;
        stamp(gold,x+Math.cos(a)*r,bladeY+Math.sin(a)*r,20,6,a,gather,true);
      }
    }
    stamp(sunBlade,x,bladeY,h*.53,h,0,fade);
    stamp(gold,x,bladeY+h*.21,h*.78,12,Math.PI/2,fade*.79,true);
  }
  burst(stamp,x,y,arrival,myriad.radius,true,reduced);
}

// The boundary stays at gameplay radius while inner material accelerates
// towards the sword. The last fraction of a second is a visible implosion.
function drawVortex(ctx,stamp,project,cast,front,reduced) {
  const [x,y]=project(cast.x,cast.y);
  const t=cast.age, arrival=t-vortex.impactAt;
  const open=out(phase(t,0,vortex.pullAt));
  const close=phase(arrival,-.36,0)**2;
  const turn=t*(1+t*.62)+close*.85;
  const r=vortex.radius;
  if (!front) {
    const outer=r*2.92;
    stamp(starSeal,x,y,outer,outer,-t*.44,phase(t,0,.15)*(1-phase(arrival,0,.25)));
    const size=r*1.96*open*(1-close*.82);
    const alpha=1-phase(arrival,-.05,.13);
    stamp(galaxy,x,y,size,size,turn,.85*alpha);
    stamp(galaxy,x,y,size*.68,size*.68,turn*1.46,.55*alpha);
    stamp(starWave,x,y,size*1.08,size*1.08,turn*.33,.88*alpha);
    if (!reduced) {
      for (let i=0;i<2;i++) {
        const p=(t*1.17+i*.5)%1;
        const d=(1-p)*size;
        stamp(starSeal,x,y,d,d,-turn,.65*Math.sin(p*Math.PI)*alpha,true);
      }
    }
  }
  if (t>=vortex.pullAt && !reduced && arrival<0) {
    for (let i=0;i<22;i++) {
      const f=(i*.381+t*(.52+(i%5)*.06))%1;
      const a=turn+tau*(f*.45+i*.618);
      if (front!==(Math.sin(a)>0)) continue;
      const reach=r*(1-.83*f)*(1-close);
      const px=x+Math.cos(a)*reach,py=y+Math.sin(a)*reach*.85-7-Math.sin(f*Math.PI)*16;
      const opacity=Math.sin(Math.PI*f);
      if (i%3===0) stamp(amethyst,px,py,6,13,a+.44,opacity);
      else stamp(flare,px,py,10,14,a,opacity,true);
    }
  }
  if (!front) return;
  if (arrival<.26) {
    const fall=phase(t,.07,vortex.pullAt)**3;
    const h=91+close*19;
    const sy=y-h*.45-144*(1-fall);
    const fade=phase(t,0,.16)*(1-phase(arrival,-.03,.26));
    stamp(moonBlade,x,sy,h*.53,h,0,fade);
    stamp(cut,x,sy-h*.19,38,14,0,fade,true);
    stamp(flare,x,y,34+close*42,34+close*92,0,fall*fade,true);
    const ring=phase(t,vortex.pullAt,vortex.pullAt+.38);
    if (ring>0 && ring<1) stamp(starWave,x,y,140*out(ring),74*out(ring),0,1-ring);
  }
  burst(stamp,x,y,arrival,r,false,reduced);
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
