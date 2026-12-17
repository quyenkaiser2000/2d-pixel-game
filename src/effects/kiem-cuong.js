// Eight 160px frames per row. The guard's two layers leave the hero unobscured.
const tile=(row,frame)=>['cuong',160*frame,160*row,160,160];
const loop=t=>Math.floor(t/65)%8;
const clamp=t=>Math.min(1,Math.max(0,t));
const ease=t=>1-(1-clamp(t))**3;
const burst=t=>tile(4,Math.min(7,Math.floor(8*t)));

export function stoneGuard({front,paint,at},source,t,alpha=1) {
  const w=87*(.65+.35*ease(t/165));
  paint(tile(front?1:0,loop(t)),at(source,w*.33),w,w,0,alpha);
}

export function defense(view,e,t,profile) {
  const {front,paint,at,source,events,status}=view;
  if (e.phase==='release') return;
  const release=events.find(v=>v.a===e.a && v.phase==='release' && v.at>=e.at && v.action===e.action);
  const end=release ? Math.min(profile.duration,release.at-e.at) : profile.duration;
  if (t>=end+135 || (e.a==null && !release && status && status.defense!==e.action)) return;
  const alpha=1-clamp((t-end)/135);
  if (e.action==='ban-thach-kiem-the') return stoneGuard(view,source,t,alpha);
  if (front) return;
  const [x,y]=at(source,19);
  const side=source.direction<0?-1:1;
  const size=78*(.3+.7*ease(t/115))*alpha;
  paint(tile(2,loop(t)),[x+side*21,y],size*.62,size,.22*side,alpha*.94);
}

export function reflect({paint,at,actor,reduced},e,t) {
  if (t>=350) return;
  const [x,y]=at(e.origin,15);
  const dest=at(actor(e.targetId) ?? e,14);
  const dx=dest[0]-x,dy=dest[1]-y;
  if (!reduced && t<180) paint(burst(t/180),[x,y],60,60);
  if (t<160) {
    const q=t/160,w=Math.min(67,Math.hypot(dx,dy)*.65);
    paint(tile(3,loop(t)),[x+dx*q,y+dy*q],w,48,Math.atan2(dy,dx));
  }
  if (t>=130) paint(burst((t-130)/220),dest,69,69,0,1-clamp((t-240)/110));
}

export function slam({at,paint,front,source,reduced},e,t,profile) {
  const age=t-profile.pulses[0];
  if (age>=610) return;
  // The blade tracks the caster during wind-up. The fracture stays at impact.
  if (age>=0) e.contact ??= {x:source.x,y:source.y};
  const p=e.contact ?? source,r=profile.range*(e.scale ?? 1);
  const q=clamp(1+age/300);
  if (!front) {
    if (age<0) {
      if (!reduced) paint(tile(1,loop(t)),at(p,26),92,73,0,.7*q);
    } else {
      const frame=Math.min(7,Math.floor(age/46));
      paint(tile(6,frame),at(p),r*2.13,r*2.13,0,1-clamp((age-236)/374));
    }
    const lift=95*(1-q**4);
    paint(tile(5,loop(t)),at(p,57+lift),130,130,0,clamp(t/120)*(1-clamp((age-105)/260)));
  } else if (age>=0 && age<300) {
    paint(burst(age/300),at(p,5),135,108,0,1-clamp(age/300));
  }
}
