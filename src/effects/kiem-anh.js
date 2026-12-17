// All distances are in world pixels. Compute angles after projection, so streaks
// terminate on their targets even across slopes and changes in elevation.
const strip=(y,h)=>Array.from({length:8},(_,i)=>['anh',160*i,y,160,h]);
const ray=strip(0,64),bolt=strip(64,72),cut=strip(136,160),flash=strip(296,160);
const ghost=['anh',0,456,144,112],moon=['anh',144,456,192,192];
const sword=['anh',336,456,88,216],crystal=['anh',424,456,24,48];
const halves=[['anh',144,456,96,192],['anh',240,456,96,192]];
const meteor='luu-tinh-kiem', storm='phong-loi-bo-kiem', eclipse='kinh-hong-nhat-thuan';
export const shadowSkills=new Set([meteor,storm,eclipse]);
const pi=Math.PI;
const unit=t=>Math.max(0,Math.min(1,t));
const out=t=>1-(1-unit(t))**3;
const angle=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0]);
const shift=([x,y],a,d)=>[x+Math.cos(a)*d,y+Math.sin(a)*d];
const mix=([x,y],[u,v],q)=>[x+(u-x)*q,y+(v-y)*q];

function streak(view,cell,start,end,height,alpha) {
  const length=Math.hypot(end[0]-start[0],end[1]-start[1]);
  if (length<2) return;
  view.paint(cell,mix(start,end,.5),length,height,angle(start,end),alpha);
}

function shards(view,p,t,n,radius) {
  if (view.reduced || t>=380) return;
  const q=t/380;
  for (let i=0;i<n;i++) {
    const a=2.4*i+.16;
    const tip=shift(p,a,radius*(.63+.18*(i%3))*out(q));
    tip[1]+=radius*q*q*.55;
    const size=(7+i%4*3)*(1-q*.7);
    view.paint(crystal,tip,size*.48,size,a+q*4,1-q*q);
  }
}

// Three beats, rising and falling points followed by a longer central thrust.
export function meteorThrust(view,e,t,profile) {
  const {at,source,front,paint,events,reduced}=view;
  const theta=Math.atan2(e.y-e.origin.y,e.x-e.origin.x);
  const end={x:source.x+Math.cos(theta)*profile.range,y:source.y+Math.sin(theta)*profile.range};
  const origin=at(source,16),full=at(end,16),a=angle(origin,full);
  for(const [i,beat] of profile.pulses.entries()) {
    const age=t-beat,last=i===2;
    if (age< -94 || age>(last?218:126)) continue;
    const q=unit((age+94)/94),alpha=unit(q*4)*(1-unit(age/(last?218:126)));
    const contact=!last && events.find(h=>h.action==='dao-hit' && h.skill===meteor &&
      h.a===e.a && h.at>=e.at && h.at<=t+e.at && h.index===i);
    const lane=last?0:i===0?-1:1;
    const target=contact?at(contact,15):mix(origin,full,last?1:.74);
    const tip=shift(mix(origin,target,q*q),a+pi/2,lane*7*Math.sin(q*pi));
    const tail=shift(origin,a+pi/2,lane*10);
    const start=mix(tail,tip,unit(age/190)*.82);
    if (front) {
      streak(view,ray[Math.min(7,Math.floor((age+94)/28))],start,tip,last?30:19,alpha);
      if (q<1) paint(flash[0],tip,18,18,a,alpha);
    } else if (!last && !reduced) {
      const f=Math.floor((age+94)/28);
      const pos=mix(origin,target,.43);
      paint(cut[f],pos,48,46,a+(lane<0?-.92:1.98),alpha*.8);
    } else if (last && !reduced) {
      for(const sign of [-1,1]) {
        streak(view,ray[5],shift(start,a+pi/2,sign*11),tip,9,alpha*.62);
      }
    }
  }
}

// A movement event contains the actual clipped segment, not the intended range.
export function shadowStep(view,e,t) {
  if (t>=310 || !shadowSkills.has(e.skill)) return;
  const {at,paint,front,reduced}=view;
  const start=at(e.origin,16),end=at(e,16),a=angle(start,end);
  if (Math.hypot(end[0]-start[0],end[1]-start[1])<1) return;
  const alpha=1-unit((t-35)/275),quick=e.skill===eclipse;
  if (front) {
    if (!quick && t<200) {
      const d=(e.index===2?87:68)*(.73+.27*out(t/95));
      paint(cut[Math.floor(t/25)],end,d,d,a-.55,alpha,e.index===1);
    }
    return;
  }
  streak(view,ray[Math.min(7,Math.floor(t/35))],mix(start,end,unit(t/310)),end,quick?23:14,alpha);
  if (!quick && t<165) streak(view,bolt[Math.floor(t/33)],start,end,23,alpha);
  if (!reduced) {
    const left=end[0]<start[0];
    for(let i=0;i<(quick?3:2);i++) {
      const p=mix(start,end,.08+i*.29);
      paint(ghost,p,42,33,0,alpha*(.77-i*.2),left);
    }
  }
}

export function moonCharge(view,e,t,profile) {
  if (view.front || t>=profile.duration) return;
  const q=t/profile.duration;
  const target=view.actor(e.targetId)??e;
  const p=view.at(target,17),size=66*out(q);
  view.paint(moon,p,size,size,0,.87*out(q));
  view.paint(sword,[p[0],p[1]-47+26*q*q],23,58,0,out(q));
}

// Moonlight parts only on a landed strike. The two halves separate behind the
// target, leaving the sword and the damage number clear in the foreground.
function splitMoon(view,p,t) {
  const {paint,front}=view;
  const q=out(t/320),alpha=1-unit((t-70)/290);
  if (!front) {
    for (let i=0;i<2;i++) {
      const sign=i?1:-1;
      paint(halves[i],[p[0]+sign*(16+27*q),p[1]+sign*q*9],33,66,sign*q*.42,alpha);
    }
  } else {
    paint(sword,[p[0],p[1]-19+18*out(t/68)],34,86,0,alpha);
    if (t<224) {
      const f=Math.floor(t/28);
      paint(cut[f],p,115,115,-.74,alpha);
      paint(flash[f],p,102,92,-.48,alpha);
    }
    shards(view,p,t,12,68);
  }
}

export function shadowHit(view,e,t) {
  const {at,paint,front}=view;
  const p=at(e,16);
  if (e.skill===eclipse) return splitMoon(view,p,t);
  if (!front || t>=224) return;
  if (e.chain && t<160) {
    // Chain from the closest direct contact in this step, even in a crowd.
    let from=e.origin,nearest=Infinity;
    for (const h of view.events) {
      if (h.action!=='dao-hit' || h.chain || h.skill!==storm || h.a!==e.a ||
          h.index!==e.index || h.at>e.at || e.at-h.at>180) continue;
      const d=Math.hypot(h.x-e.x,h.y-e.y);
      if (d<nearest) {from=h;nearest=d;}
    }
    streak(view,bolt[Math.floor(t/20)],at(from,16),p,24,1-t/190);
  }
  const last=e.index===2, size=e.chain?32:last?62:43;
  paint(flash[Math.floor(t/28)],p,size,size,e.index*.81,1-t/240);
  if (last && !e.chain) shards(view,p,t,5,31);
}
