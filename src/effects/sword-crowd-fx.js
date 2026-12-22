// Draw other players' fields cheaply when several overlap. Compact casts
// still use the live simulation for every sword, target, boundary and cue.
import {Painter, TAU, canvasViewport, createFrame, outsideViewport, seg} from './pixel-fx/painter.js';
import {GOLD, JADE, WARN} from './pixel-fx/sword-art.js';
import {drawFanWarning, sweepBladeAngle} from './sword-sweep-fx.js';
import {swordSweepEffect} from '../skills/sword-sweep.js';
import {drawSwordSprite} from './sword-sprite.js';
import {flyingSwordEffect, flyingSwordTiming, ringHeight, ringRadius} from '../skills/flying-sword.js';
import {heavenBladeEffect, heavenBladeTiming} from '../skills/heaven-blade.js';
import {moonSwordBladeAxes, moonSwordRecallStage, moonSwordSweepStages, moonSwordTilt, moonSwordVolley} from '../skills/moon-sword.js';
import {swordDomainEffect, swordDomainFlight, swordDomainTiming} from '../skills/sword-domain.js';
import {riftProgress,swordArts} from '../skills/sword-arts.js';

const local = cast => cast.local || cast.owner==='local';

// Bound remote lifetimes independently. Dropping a local cast here would
// also cancel its damage and unlock its gesture on crowded maps.
export function appendRemoteCast(casts, incoming) {
  if (casts.length>=32) {
    let count=0, first=-1;
    for (let i=0;i<casts.length;i++) {
      if (local(casts[i])) continue;
      if (first===-1) first=i;
      if (++count===32) { casts.splice(first,1); break; }
    }
  }
  casts.push(incoming);
}

// Bake only the *static* pixels once. The cache keys are the fixed combat
// radii, never timestamps or per-player positions. No per-cast light maps.
const circles = new Map();
let sword;
function makeCanvas(width,height) {
  if (typeof OffscreenCanvas!=='undefined') return new OffscreenCanvas(width,height);
  const canvas=document.createElement('canvas');
  canvas.width=width;
  canvas.height=height;
  return canvas;
}

function stamp(width,height,paint) {
  const frame=createFrame(width,height);
  paint(new Painter(frame));
  const image=makeCanvas(width,height);
  image.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(frame.color.buffer),width,height),0,0);
  return image;
}

function ring(ctx,x,y,radius,alpha,warning=true,scale=1,tilt=1) {
  if (alpha<=0 || scale<=0) return;
  const key=(warning ? radius : -radius)+tilt;
  let image=circles.get(key);
  const center=radius+2;
  if (!image) {
    image=stamp(center*2,center*2,p=>{
      p.place(center,center);
      const steps=Math.max(24,Math.ceil(radius*1.4));
      for (let i=0;i<steps;i++) {
        const a=i*TAU/steps, b=(i+1)*TAU/steps;
        const c=Math.cos(a), s=Math.sin(a);
        for (const r of [radius+1,radius]) {
          p.line(c*r,s*r,Math.cos(b)*r,Math.sin(b)*r,
            warning ? WARN[r===radius?2:0] : JADE[r===radius?5:1]);
        }
        if (i%Math.ceil(steps/12)===0) {
          p.line(c*radius,s*radius,c*(radius-3),s*(radius-3),warning?WARN[3]:GOLD[5]);
        }
      }
    });
    circles.set(key,image);
  }
  const r=Math.round(center*scale);
  ctx.globalAlpha=alpha;
  const h=Math.round(r*tilt);
  ctx.drawImage(image,Math.round(x)-r,Math.round(y)-h,r*2,h*2);
}

function blade(ctx,x,y,angle,scale,alpha) {
  if (alpha<=0 || scale<=0) return;
  sword ??= stamp(48,16,p=>drawSwordSprite(p,19,8,0,{glow:0}));
  ctx.save();
  ctx.globalAlpha=alpha;
  ctx.translate(Math.round(x),Math.round(y));
  ctx.rotate(angle);
  ctx.drawImage(sword,-19*scale,-8*scale,48*scale,16*scale);
  ctx.restore();
}

function lane(ctx,x,y,axis,start,end,half,warning,alpha) {
  if (end<=start || alpha<=0) return;
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(Math.atan2(axis.y,axis.x));
  ctx.globalAlpha=alpha*.19;
  ctx.fillStyle=warning?'#a41d26':'#289881';
  ctx.fillRect(start,-half,end-start,half*2);
  ctx.globalAlpha=alpha;
  ctx.fillStyle=warning?'#ff6854':'#adffe1';
  for (const side of [-half,half]) ctx.fillRect(start,side,end-start,1);
  ctx.fillRect(end,-half,1,half*2);
  ctx.restore();
}

function flying(ctx,project,cast,front,x,y) {
  const {summon,hitRadius,explosionRadius}=flyingSwordEffect;
  const {t}=cast;
  if (!front) {
    if (t<flyingSwordTiming.busy) {
      const [cx,cy]=project(cast.x,cast.y-3,ringHeight);
      ring(ctx,cx,cy,ringRadius,.65,false);
      for (const b of cast.blades) if (b.state==='ring' && b.index%2===0) {
        blade(ctx,...project(b.x,b.y,b.z),b.angle,.38,.65*b.appear);
      }
    }
    if (t<summon) {
      const target=cast.aimPoint();
      ring(ctx,...project(target.x,target.y),hitRadius,.9);
    }
    for (const e of cast.events) {
      if (e.type==='mark' && t>=e.t && t<=e.until) ring(ctx,...project(e.x,e.y),hitRadius,.7);
    }
    if (cast.explosion) {
      const [ex,ey]=project(cast.explosion.x,cast.explosion.y);
      const progress=seg(t,cast.explosion.t,cast.explosion.t+.4);
      ring(ctx,ex,ey,explosionRadius,1-progress,false,1+progress*.5);
    } else if (t>=flyingSwordTiming.launch(cast.blades.length-1)) {
      const last=cast.blades.at(-1).to;
      if (last) ring(ctx,...project(last.x,last.y),explosionRadius,.85);
    }
  } else if (!cast.explosion) {
    for (const b of cast.blades) {
      if (b.state==='fly') {
        const [px,py]=project(b.x,b.y,b.z);
        const [tx,ty]=project(b.to.x,b.to.y);
        blade(ctx,px,py,Math.atan2(ty-py,tx-px),.51,.86);
      } else if (b.state==='stuck' && b.index%3===0) {
        blade(ctx,...project(b.x,b.y,9),1.73,.38,.6);
      }
    }
  }
}

function domain(ctx,project,cast,front,x,y) {
  const {firstPulse,explosion}=swordDomainTiming;
  const {pulse,tilt}=swordDomainEffect, radius=Math.round(swordDomainEffect.radius*(cast.point.scale ?? 1));
  const t=cast.t;
  const fade=1-seg(t,explosion,explosion+.36);
  if (!front) {
    const charging=t>=explosion-pulse && t<explosion;
    ring(ctx,x,y,radius,charging?1:fade*.8,t<firstPulse || charging,1,tilt);
    if (t>=firstPulse && t<explosion) {
      const phase=(t-firstPulse)%pulse/pulse;
      ring(ctx,x,y,radius,(1-phase)*.44,false,.88+phase*.12,tilt);
    }
  } else {
    const flight=swordDomainFlight(cast,t);
    blade(ctx,...project(flight.x,flight.y,flight.z),flight.angle,1.22,.74*fade);
  }
}

function heaven(ctx,project,cast,front,x,y) {
  const {fallAt,impactAt,shockAt,height,radius,innerRadius,tilt=1}=cast.profile;
  const t=cast.age;
  if (!front) {
    if (t<impactAt) ring(ctx,x,y,innerRadius,.95,true,1,tilt);
    if (t<shockAt) ring(ctx,x,y,radius,.8,true,1,tilt);
    if (t>=impactAt) {
      const progress=seg(t,impactAt,shockAt+.19);
      ring(ctx,x,y,radius,1-progress,false,.5+.8*progress,tilt);
    }
  } else if (t>=fallAt) {
    const z=height*(1-seg(t,fallAt,impactAt)**1.88);
    blade(ctx,...project(cast.x,cast.y,z+36),Math.PI/2,1.35,.88*(1-seg(t,shockAt,shockAt+.45)));
  }
}

function cleave(ctx,project,cast,front,x,y) {
  const {strike,ripple,raised,gather}=heavenBladeTiming;
  const {length,halfWidth}=heavenBladeEffect;
  const {t,aim}=cast;
  if (!front) {
    lane(ctx,x,y,aim,-6,length,halfWidth,t<strike,.88*(1-seg(t,strike,strike+ripple)));
    if (t<strike) {
      const at=length*t/strike;
      lane(ctx,x,y,aim,at-1,at,halfWidth,false,.94);
    }
  } else if (t<strike+.09) {
    const swing=seg(t,raised,strike)**2;
    const angle=Math.atan2(aim.y*swing+swing-1,aim.x*swing);
    blade(ctx,...project(cast.x+aim.x*swing*34,cast.y+aim.y*swing*34,60-55*swing),
      angle,1.6*seg(t,0,gather),.86*(1-seg(t,strike,strike+.09)));
  }
}

function moon(ctx,project,cast,front,x,y) {
  const t=cast.age;
  const {at,duration,inner,lane:half,reach}=moonSwordVolley;
  const next=moonSwordSweepStages.find(stage=>stage.at>t);
  const distance=reach*seg(t,at,at+duration);
  if (!front) {
    const stage=next ?? moonSwordRecallStage;
    const warning=.64+.36*seg(t,stage.at-.18,stage.at);
    if (next) ring(ctx,x,y,next.outer,warning,true,1,moonSwordTilt);
    if (t<at) ring(ctx,x,y,moonSwordRecallStage.outer,warning,true,1,moonSwordTilt);
    if (t>=at-.24 && t<at+duration) {
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(1,moonSwordTilt);
      for (const axis of moonSwordBladeAxes) lane(ctx,0,0,axis,Math.max(inner,distance),reach,half,true,.75);
      ctx.restore();
    }
  } else {
    const [sweep]=moonSwordSweepStages;
    const orbit=(sweep.inner+sweep.outer)/2;
    const radius=t<at ? orbit*(1-seg(t,moonSwordSweepStages.at(-1).at+.11,at)**3) : distance;
    const spin=t<at ? 1.45*t+2.8*t*t : 0;
    for (let i=0;i<moonSwordBladeAxes.length;i++) {
      const a=i*TAU/moonSwordBladeAxes.length+spin;
      blade(ctx,...project(cast.x+Math.cos(a)*radius,cast.y+Math.sin(a)*radius*moonSwordTilt,10),
        t<at?a+Math.PI/2:a,.46,.84*(1-seg(t,at+duration,at+duration+.14)));
    }
  }
}

function guardian(ctx,project,cast,front) {
  for (const b of cast.blades) {
    if (front===(b.phase!=='hover')) blade(ctx,...project(b.x,b.y,b.z),b.angle,.55,.86);
  }
}

function guard(ctx,project,who,front) {
  if (!front) ring(ctx,...project(who.x,who.y,21+(who.jumpHeight??0)),24,.73,false);
}

function arts(ctx,project,cast,front,x,y) {
  const {action,age,origin}=cast;
  const {impactAt,radius,lane:half}=swordArts[action].effect;
  const fade=1-seg(age,impactAt,impactAt+.36);
  if (action==='rift-slash') {
    const [ox,oy]=project(origin.x,origin.y);
    const dx=x-ox,dy=y-oy;
    if (!front) lane(ctx,ox,oy,{x:dx,y:dy},0,Math.hypot(dx,dy),half,age<impactAt,.72*fade);
    else {
      const progress=riftProgress(age);
      blade(ctx,ox+dx*progress,oy+dy*progress-16,Math.atan2(dy,dx),1,.8*fade);
    }
    return;
  }
  if (!front) {
    ring(ctx,x,y,radius,.86*fade,age<impactAt);
    if (action==='star-vortex') ring(ctx,x,y,radius,.6*fade,false,1-(age*2)%1);
  } else {
    const rise=action==='myriad-swords' ? 95*(1-seg(age,impactAt-.32,impactAt)**2) : 0;
    blade(ctx,x,y-21-rise,Math.PI/2,1.2,.83*fade);
  }
}

function sweep(ctx,project,cast,front,x,y) {
  const {strikeAt,swingEnd,radius,tilt}=swordSweepEffect, t=cast.age;
  if (!front) drawFanWarning(ctx,project,cast);
  else if (t<swingEnd+.12) {
    const {angle}=sweepBladeAngle(cast,t), dx=Math.cos(angle),dy=Math.sin(angle)*tilt;
    blade(ctx,x+dx*radius*.5,y+dy*radius*.5-14,Math.atan2(dy,dx),2.3*Math.min(1,t/.2),.86*(1-seg(t,strikeAt+.04,swingEnd+.12)));
  }
}

const renderers={flying,domain,heaven,cleave,moon,guardian,guard,arts,sweeps:sweep};
const names=Object.keys(renderers);
const padding={flying:365,domain:300,heaven:140,cleave:310,moon:160,guardian:245,guard:58,sweeps:160,arts:315};

// Select detail from *visible* work, counting large fields more heavily.
// Once simplified, a remote cast finishes at that level to avoid replaying
// missed particle simulation when another player's effect expires.
export function createSwordCrowdFx() {
  const compact=new WeakSet();
  const surfaces={};
  // A field may cover most of the viewport. Composite overlapping fields
  // once at native pixel-art resolution instead of blending every layer
  // into a display that may be scaled up three to six times.
  function surface(layer,view) {
    const w=view.right-view.left,h=view.bottom-view.top;
    // Avoid allocating an unbounded bitmap when the camera is zoomed far out.
    if (w<=0 || h<=0 || w>2048 || h>2048) return;
    if (!surfaces[layer]) surfaces[layer]=makeCanvas(w,h).getContext('2d');
    const target=surfaces[layer];
    if (target.canvas.width<w) target.canvas.width=w;
    if (target.canvas.height<h) target.canvas.height=h;
    target.setTransform(1,0,0,1,-view.left,-view.top);
    target.clearRect(view.left,view.top,w,h);
    target.imageSmoothingEnabled=false;
    return target;
  }
  return function draw(ctx,project,layer,groups,reduced) {
    // The rich compositor skips drawing without OffscreenCanvas. Keep cues
    // visible on older mobile browsers by using ordinary canvas stamps.
    const fallback=typeof OffscreenCanvas==='undefined';
    if ((fallback && !globalThis.document?.createElement) || !names.some(name=>groups[name]?.length)) return groups;
    const view=canvasViewport(ctx);
    let load=0;
    const visible={};
    for (const name of names) {
      const pad=padding[name];
      visible[name]=(groups[name] ?? []).filter(cast=>{
        const anchor=name==='guardian'?cast.owner:cast;
        const [x,y]=project(anchor.x,anchor.y);
        const above=name==='domain'?560:name==='heaven'?cast.profile.height+210:pad+70;
        if (outsideViewport(view,x,y,pad,above)) return false;
        load+=name==='domain' || cast.action==='myriad-swords' ? 3 : name==='cleave' || name==='arts' ? 2 : 1;
        return true;
      });
    }
    const crowded=load>=(reduced?3:5);
    let target;
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    for (const name of names) {
      visible[name]=visible[name].filter(cast=>{
        if (name==='arts' && local(cast)) return true;
        if (!fallback && (local(cast) || cast===groups.localGuardian || (!crowded && !compact.has(cast)))) return true;
        compact.add(cast);
        // Do not blend a transparent full-screen layer for ground-only cues.
        if (layer==='front' && (name==='guard' ||
            (name==='heaven' && cast.age<cast.profile.fallAt) ||
            (name==='flying' && (cast.t<flyingSwordEffect.summon || cast.explosion)) ||
            (name==='cleave' && cast.t>=heavenBladeTiming.strike+.09))) return false;
        const anchor=name==='guardian'?cast.owner:cast;
        target ??= (view && surface(layer,view)) ?? ctx;
        renderers[name](target,project,cast,layer==='front',...project(anchor.x,anchor.y));
        return false;
      });
    }
    if (target && target!==ctx) {
      const {left,top,right,bottom}=view;
      ctx.globalAlpha*=layer==='front' ? .9 : .69;
      ctx.drawImage(target.canvas,0,0,right-left,bottom-top,left,top,right-left,bottom-top);
    }
    ctx.restore();
    return visible;
  };
}
