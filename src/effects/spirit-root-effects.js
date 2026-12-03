import {clamp} from '../engine/pixels.js';
import {spiritAttackArt} from './spirit-attack-art.js';
import {drawSpiritCastAura} from './spirit-cast-aura.js';
import {spiritSupportArt} from './spirit-support-art.js';

const art = {...spiritAttackArt,...spiritSupportArt};
const impactLifetimes = {hit:.46, burn:.54, heal:.61, blocked:.36, 'shield-end':.63};
const supportRelease = {heal:.20, shield:.15};
const maxEffects = 24;
const identity = (x,y,z=0) => [x,y-z];

// Paint on the map's backing canvas. Points and specks align to its native pixels,
// including when the map lowers its render resolution on slower devices.
function createSpiritInk(ctx,reduced) {
  const {a,d,e,f}=ctx.getTransform();
  const snapX=x=>(Math.round(x*a+e)-e)/a;
  const snapY=y=>(Math.round(y*d+f)-f)/d;

  function path(points,closed) {
    ctx.beginPath();
    const [x,y]=points[0];
    ctx.moveTo(snapX(x),snapY(y));
    for (let index=1;index<points.length;index++) {
      const [px,py]=points[index];
      ctx.lineTo(snapX(px),snapY(py));
    }
    if (closed) ctx.closePath();
  }

  return {
    stroke(points,paint,width,opacity,closed=false) {
      if (!(opacity>0) || points.length<2) return;
      ctx.globalAlpha=clamp(opacity,0,1);
      ctx.strokeStyle=paint;
      ctx.lineWidth=width;
      path(points,closed);
      ctx.stroke();
    },
    fill(points,paint,opacity) {
      if (!(opacity>0) || points.length<3) return;
      ctx.globalAlpha=clamp(opacity,0,1);
      ctx.fillStyle=paint;
      path(points,true);
      ctx.fill();
    },
    ribbon(points,paint,width,opacity) {
      const last=points.length-1;
      if (!(opacity>0 && width>0) || last<2) return;
      const far=[], near=[];
      for (let index=0;index<=last;index++) {
        const [x,y]=points[index];
        const [beforeX,beforeY]=points[Math.max(0,index-1)];
        const [afterX,afterY]=points[Math.min(last,index+1)];
        const dx=afterX-beforeX, dy=afterY-beforeY;
        const taper=Math.sin(Math.PI*index/last)**.72*width*.5/(Math.hypot(dx,dy) || 1);
        far.push([x-dy*taper,y+dx*taper]);
        near.push([x+dy*taper,y-dx*taper]);
      }
      ctx.globalAlpha=clamp(opacity,0,1);
      ctx.fillStyle=paint;
      ctx.beginPath();
      ctx.moveTo(...far[0]);
      for (let index=1;index<=last;index++) ctx.lineTo(...far[index]);
      for (let index=last;index>=0;index--) ctx.lineTo(...near[index]);
      ctx.closePath();
      ctx.fill();
    },
    dot(x,y,width,height,paint,opacity) {
      if (!(opacity>0)) return;
      ctx.globalAlpha=clamp(opacity,0,1);
      ctx.fillStyle=paint;
      ctx.fillRect(snapX(x),snapY(y),Math.max(1,Math.round(width*a))/a,Math.max(1,Math.round(height*d))/d);
    },
    glow(x,y,radius,paint,opacity) {
      if (reduced || !(opacity>0 && radius>0)) return;
      radius=Math.min(15,radius);
      const gradient=ctx.createRadialGradient(x,y,0,x,y,radius);
      gradient.addColorStop(0,paint);
      gradient.addColorStop(1,`${paint}00`);
      ctx.globalAlpha=clamp(opacity,0,1)*.27;
      ctx.fillStyle=gradient;
      ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
    }
  };
}

function castRelease(type) {
  const {cue,duration}=art[type];
  return cue ? cue[0]*duration : supportRelease[type];
}

function contactTime(cast, hit) {
  const {duration,cue:[start,end],reachAtRelease=0} = art[cast.type];
  if (cast.type==='area') return duration*end;
  const dx=hit.x-cast.x, dy=hit.y-cast.y;
  const travel=cast.type==='line' ? dx*cast.axis.x+dy*cast.axis.y : Math.hypot(dx,dy);
  const stride=Math.max(1,cast.effect.range-reachAtRelease);
  return duration*(start+(end-start)*clamp((travel-reachAtRelease)/stride,0,1));
}

export function createSpiritRootEffects(reducedEffects = {}) {
  const visible = [];

  function add(event,life,delay=0) {
    if (!(life>0)) return;
    if (visible.length===maxEffects) visible.shift();
    visible.push({...event,age:-delay,life});
  }

  function emit(event) {
    const {type,phase,hero,effect}=event;
    const descriptor=art[type];
    if (!descriptor) return;
    if (phase==='shield-end' || phase==='heal-end') {
      for (let index=visible.length-1;index>=0;index--) {
        const active=visible[index];
        if (active.phase==='cast' && active.type===type && (!hero || active.hero===hero)) visible.splice(index,1);
      }
    }
    if (phase==='cast') {
      const life=descriptor.duration ?? (type==='heal' ? effect.ticks*effect.interval : effect.duration);
      add(event,life);
      return;
    }
    const recentCast=phase==='hit' && descriptor.cue && visible.findLast(active=>active.phase==='cast' && active.type===type);
    const delay=recentCast ? Math.max(0,contactTime(recentCast,event)-recentCast.age) : 0;
    const recoil=recentCast && type!=='area' ? recentCast.axis : undefined;
    add({...event,recoil},impactLifetimes[phase],delay);
    if (phase==='hit' && type==='area' && event.target) add({...event,phase:'chill'},(effect?.duration ?? 0)-delay,delay);
  }

  function ageEffects(dt, transientOnly = false) {
    for (let index=visible.length-1;index>=0;index--) {
      const event=visible[index];
      const statusEffect=event.phase==='chill' || (event.phase==='cast' && Object.hasOwn(spiritSupportArt,event.type));
      if (!transientOnly || !statusEffect) event.age+=dt;
      if (event.age>=event.life || event.hero?.hp<=0 || (event.phase==='chill' && event.target.hp<=0)) visible.splice(index,1);
    }
  }

  function draw(ctx,project=identity,layer='front') {
    if (!visible.length) return;
    const reduced=Boolean(reducedEffects.matches);
    const ink=createSpiritInk(ctx,reduced);
    ctx.save();
    try {
      ctx.globalCompositeOperation='source-over';
      ctx.lineCap='butt';
      ctx.lineJoin='miter';
      ctx.miterLimit=3;
      for (const event of visible) {
        const {phase,type,age,life}=event;
        if (age<0) continue;
        const descriptor=art[type];
        if (phase==='cast') {
          drawSpiritCastAura(ink,event,project,castRelease(type),reduced,layer);
          descriptor.cast(ink,event,project,age/life,reduced,layer);
        } else descriptor.impact(ink,event,project,age/life,reduced,layer);
      }
    } finally {
      ctx.restore();
    }
  }

  function casterPose() {
    const cast=visible.findLast(event=>event.phase==='cast');
    if (!cast || cast.hero?.hp<=0) return;
    const {type,age,direction}=cast;
    const release=castRelease(type);
    if (age<release) return {type,direction,frame:1,lean:-age/release};
    const follow=(age-release)/.24;
    if (follow>=1) return;
    return {type,direction,frame:follow<.44 ? 2 : 3,lean:(1-follow)**2};
  }

  function targetRecoil(target) {
    if (reducedEffects.matches) return;
    const hit=visible.findLast(event=>event.recoil && event.target===target && event.age>=0 && event.age<.14);
    if (!hit) return;
    const settle=hit.age/.14;
    const distance=3.5*Math.min(1,settle*8)*(1-settle)**2;
    return {x:hit.recoil.x*distance,y:hit.recoil.y*distance};
  }

  return {
    emit, update:ageEffects, draw, casterPose, targetRecoil,
    recoverEnvironment:dt=>ageEffects(dt,true),
    clear:()=>{visible.length=0;}
  };
}
