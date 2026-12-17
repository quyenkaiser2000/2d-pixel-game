// All strips in khi-pixel.webp use eight frames.
const strip=(y,h)=>Array.from({length:8},(_,i)=>['pixel',192*i,y,192,h]);
const sword=strip(0,80),burst=strip(80,192),wake=strip(272,96);
const arcSeal=['pixel',0,368,384,384];
const gleam=Array.from({length:8},(_,i)=>['pixel',384+144*i,368,144,48]);
const pi=Math.PI, tau=2*pi;
const clip=x=>Math.max(0,Math.min(1,x));
const ramp=(x,a,b)=>clip((x-a)/(b-a));
const frame=t=>Math.floor(t/55)&7;
const angle=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0]);
const shift=([x,y],a,r)=>[x+r*Math.cos(a),y+r*Math.sin(a)];
const lerp=(a,b,q)=>a+(b-a)*q;

// Anchor the tip rather than the centre, so contact and the flash coincide.
function blade({paint},tip,a,length,f,opacity=1) {
  paint(sword[f],shift(tip,a,-length*.49),length,length*.42,a,opacity);
}

function strike({paint,reduced},p,t,size,rotation=0) {
  if (t<0) return;
  const f=Math.floor(t/28);
  if (f<8) paint(burst[f],p,size,size,rotation,1-ramp(t,88,224));
  if (reduced || size<50 || t>390) return;
  // The cut disappears first. Small, warm splinters keep their momentum and drop.
  const age=t/390;
  for (let i=0;i<9;i++) {
    const a=rotation+i*2.4, r=size*(.31+.089*(i%3));
    const end=shift(p,a,r*(1-(1-age)**3));
    end[1]+=size*.28*age*age;
    const len=4+15*(1-age)**3;
    paint(gleam[i&7],end,len,len*.4,a+age*i,.95*(1-ramp(age,.52,1)));
  }
}

// Trace the last section of the actual trajectory, instead of rotating a rigid trail.
function flight(view,from,to,q,bend,lift,size,t,opacity) {
  const a=angle(from,to);
  function sample(u) {
    const s=Math.sin(pi*u);
    return [lerp(from[0],to[0],u)-Math.sin(a)*bend*s,
      lerp(from[1],to[1],u)+(Math.cos(a)*bend-lift)*s];
  }
  const f=frame(t),tip=sample(q);
  const n=view.reduced?2:7;
  for (let i=n;i>0;i--) {
    const u=q-i*.62/n;
    if (u<0) continue;
    const p=sample(u),b=angle(p,sample(u+.03));
    view.paint(gleam[(f+i)&7],shift(p,b,-8),size*.77,size*(.35-.24*i/n),b,opacity*(1-i/(n+1)));
  }
  const heading=angle(sample(q-.025),tip);
  const length=size*(.55+.45*ramp(q,0,.22));
  blade(view,tip,heading,length,f,opacity);
  if (!view.reduced) view.paint(burst[0],tip,13,13,heading,opacity*.86);
}

function orbit(at,p,i,t) {
  const a=i*tau/3+t*.0023;
  const r=39+3*Math.sin(t*.006);
  return {tip:at({x:p.x+r*Math.cos(a),y:p.y+r*.53*Math.sin(a)},51+6*Math.sin(a*2)),
    angle:-pi/2+.28*Math.cos(a),front:Math.sin(a)>0};
}
export function triad(view,e,t,profile) {
  const {paint,at,front,reduced,source,events}=view;
  const alpha=ramp(t,0,130)*(1-ramp(t,profile.duration-260,profile.duration));
  if (!alpha) return;
  if (!front) {
    paint(arcSeal,at(source,1),108,54,0,alpha*.88);
  }
  for (let i=0;i<3;i++) {
    const orb=orbit(at,source,i,t);
    if (orb.front!==front) continue;
    // A pulse can miss. Only an actual launch consumes an orbiting sword.
    if (events.some(h=>h.action==='dao-hit' && h.a===e.a && h.skill===e.action &&
        h.index===i && h.at>=e.at && h.at<=e.at+t)) continue;
    const charge=clip(1-Math.abs(t-profile.pulses[i])/170);
    if (!reduced) {
      for(let j=2;j>0;j--) {
        const ghost=orbit(at,source,i,t-35*j);
        blade(view,ghost.tip,ghost.angle,48,frame(t),alpha*(3-j)*.055);
      }
    }
    blade(view,orb.tip,orb.angle,54+charge*6,frame(t+i*140),alpha);
  }
}

export function pursuit(view,e,t,profile) {
  const {actor,at,paint,front,events}=view;
  const target=actor(e.targetId)??e;
  if (!front || Math.hypot(target.x-view.source.x,target.y-view.source.y)>profile.range+1) return;
  const tip=at(target,15);
  for (let i=0;i<3;i++) {
    const q=1+(t-profile.pulses[i])/180;
    if (q>=0 && q<=1) {
      flight(view,at(e.origin,19),tip,q,[-25,29,0][i],[9,7,48][i],63+i*6,t,1);
    }
  }
  // Only landed hits illuminate the three points of the mark.
  let marks=0;
  for (const h of events) {
    if (h.action!=='dao-hit' || h.a!==e.a || h.skill!==e.action || h.at<e.at ||
        h.at>e.at+t || h.targetId!==e.targetId || h.index>=3) continue;
    marks++;
    const a=-pi/2+h.index*tau/3+t*.002;
    const r=20-13*ramp(t,840,1040);
    blade(view,shift(tip,a,r),a+pi,29,frame(t));
    paint(burst[0],shift(tip,a,r),14,14,a);
  }
  if (marks && !view.reduced) {
    const d=35+marks*9;
    paint(arcSeal,tip,d,d,t*.002,.44+.15*marks);
  }
}

export function river(view,e,t,profile) {
  const {paint,at,front,reduced}=view;
  const origin=view.source, width=profile.lane*(e.scale??1);
  const axis=Math.atan2(e.y-e.origin.y,e.x-e.origin.x);
  const dx=Math.cos(axis),dy=Math.sin(axis);
  const point=(d,s,z=0)=>at({x:origin.x+dx*d-dy*s,y:origin.y+dy*d+dx*s},z);
  const a=angle(at(origin),point(profile.range,0)), f=frame(t);
  const alpha=ramp(t,0,170)*(1-ramp(t,profile.duration-120,profile.duration+120));
  if (!alpha) return;
  if (!front) {
    // Keep the two banks on the actual damage boundary, including diagonal casts.
    for (const sign of [-1,1]) {
      const count=reduced?3:5;
      for (let i=0;i<count;i++) {
        const d=profile.range*((i+t/800)%count)/count;
        paint(gleam[f],point(d,width*sign),32,4,a,alpha*.6);
      }
    }
    const gate=point(-6,0,21);
    const open=1-(1-ramp(t,0,280))**3;
    paint(arcSeal,gate,90*open,90*open,a+t*.0005,alpha*.88);
    // Two wings of blades frame the caster. Leave an opening along the firing axis.
    const limit=reduced?3:6;
    for (let j=-limit;j<=limit;j++) {
      const rot=a+pi+j*1.62/limit;
      const rise=1-(1-ramp(t,Math.abs(j)*23,310+Math.abs(j)*23))**3;
      const large=j%2===0;
      const radius=(large?82:67)+3*Math.cos(j+t*.008);
      const tip=shift(gate,rot,radius*rise);
      blade(view,tip,rot,(large?46:31)*rise,(f+j+16)&7,alpha*rise);
      if (large && !reduced) paint(burst[0],tip,14,14,rot,alpha*rise*.85);
    }
  }
  for (const [index,beat] of profile.pulses.entries()) {
    const elapsed=t-beat;
    if (elapsed< -350 || elapsed>290) continue;
    const last=index===profile.pulses.length-1;
    const u=(elapsed+350)/500;
    const strength=last?1.28:1;
    const n=reduced?3:5;
    for (let i=0;i<n;i++) {
      const side=i-(n-1)/2;
      if (front!==(side===0)) continue;
      // Send the centre sword first. Side blades sweep out of the gate in pairs.
      const q=u-Math.abs(side)*.117-(i%2)*.024;
      if (q<0 || q>1) continue;
      const spread=side*width*1.8/(n-1);
      const sample=v=>{
        const wave=Math.sin(pi*v);
        const lateral=spread*(1+.19*wave)+wave*5*Math.sin(index+i+v*5);
        return point(profile.range*v,lateral,16+wave*(8+5*Math.cos(index+i)));
      };
      const tip=sample(q),rot=angle(sample(q-.04),tip);
      const len=(side===0?68:42+4*((i+index)%3))*strength;
      const opacity=alpha*ramp(q,0,.16)*(1-ramp(q,.91,1));
      if (!reduced) {
        const trail=side===0?wake:gleam;
        paint(trail[(f+i)&7],shift(tip,rot,-len*.92),len*1.28,side===0?21:10,rot,opacity*.9);
      }
      blade(view,tip,rot,len,(f+i)&7,opacity);
    }
  }
}

export function qiImpact(view,e,t,profile) {
  const p=view.at(e,14);
  if (e.skill==='tam-tai-phi-kiem') {
    if (!Number.isFinite(profile.pulses[e.index])) return;
    // Auto-targeting happens at the pulse. Keep the hit flash behind the travelling blade.
    const start=orbit(view.at,e.origin,e.index,profile.pulses[e.index]);
    const duration=110;
    if (t<duration) flight(view,start.tip,p,t/duration,(1-e.index)*17,14,53,t,1);
    else strike(view,p,t-duration,57,e.index*.7);
  } else if (e.skill==='truy-tinh-kiem') {
    if (e.index===3) {
      strike(view,p,t,105,pi/4);
      if (!view.reduced && t<230) {
        for (let i=0;i<3;i++) {
          const a=i*tau/3+t*.002+pi/6;
          blade(view,shift(p,a,24+41*(1-(1-clip(t/230))**3)),a,30,frame(t),1-ramp(t,85,226));
        }
      }
    } else strike(view,p,t,43,e.index*.85);
  } else strike(view,p,t,e.index===9?83:36,e.index*.65);
}
