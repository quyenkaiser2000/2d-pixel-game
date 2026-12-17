import {daoAim} from '../skills/dao-combat.js';

const flat=(x,y,z=0)=>[x,y-z];
const tau=2*Math.PI;
const clamp=t=>Math.max(0,Math.min(1,t));
const fade=(t,start,end)=>clamp((t-start)/(end-start));
const arc=(p,r,a)=>({x:p.x+r*Math.cos(a),y:p.y+r*Math.sin(a)});
const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
const along=(a,b,d,s=0)=>{
  const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1;
  return {x:a.x+(dx*d-dy*s)/len,y:a.y+(dy*d+dx*s)/len};
};
const heading=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0]);
const valid=p=>Number.isFinite(p?.x) && Number.isFinite(p?.y);

// Three 576px sprite sheets. Rectangles exclude the neighbouring cells' light.
// The gold sword has extra headroom, so that sheet does not have equal rows.
const sprite=(sheet,x,y,w,h)=>[sheet,x,y,w,h];
const cell=(sheet,y,h)=>frame=>sprite(sheet,192*frame+2,y,188,h);
const triad=cell('khi',6,182), dart=cell('khi',243,90), tide=cell('khi',391,177);
const slash=cell('anh',13,169), step=cell('anh',212,151), moon=cell('anh',389,172);
const dome=cell('cuong',3,165), mirror=cell('cuong',169,160), quake=cell('cuong',330,244);
const blade=sprite('khi',277,23,24,75), thunder=sprite('anh',202,259,79,42);
const star=sprite('impact',544,1584,32,32), ice=sprite('impact',576,1584,32,32);
const violet=sprite('impact',608,1584,32,32), shard=sprite('impact',608,1616,32,32);
const seal=sprite('impact',1344,1584,208,128), ripple=sprite('impact',896,1584,224,176);
const sparks={khi:ice,anh:violet,cuong:star};
const detail=(time,span)=>time<span*.22 ? 0 : time<span*.68 ? 1 : 2;

function painter(ctx,project,atlases) {
  const alpha=ctx.globalAlpha;
  // Ground points stay in simulation coordinates, including on slopes and bridges.
  // Only airborne sprites get a Z offset. Pixel snapping happens AFTER projection.
  const at=(p,z=0)=>project(p.x,p.y,z);
  function paint([sheet,sx,sy,sw,sh],pos,w,h,angle=0,opacity=1,flip=false) {
    const atlas=atlases[sheet];
    if (!atlas || !(opacity>0) || !(w>=1 && h>=1)) return;
    ctx.save();
    ctx.globalAlpha=alpha*clamp(opacity);
    ctx.translate(Math.round(pos[0]),Math.round(pos[1]));
    if (angle) ctx.rotate(angle);
    if (flip) ctx.scale(-1,1);
    ctx.drawImage(atlas,sx,sy,sw,sh,-Math.round(w/2),-Math.round(h/2),Math.round(w),Math.round(h));
    ctx.restore();
  }
  return {at,paint};
}

// An angled ground sigil and individually projected boundary sparks serve different
// purposes. The latter sample the actual hit radius, never the height of the art.
function field({paint,at,reduced},p,r,glint,alpha,phase) {
  const count=reduced ? 12 : 32;
  for (let i=0;i<count;i++) {
    const a=tau*i/count, size=i%4 ? 7 : 12;
    paint(glint,at(arc(p,r,a)),size,size,0,alpha*(.76+.24*Math.sin(phase+4*a)));
  }
}

function aerial({paint,at},from,to,q,offset,lift,size,alpha) {
  const sample=t=>{
    const s=Math.sin(Math.PI*t);
    return at(along(mix(from,to,t),to,0,s*offset),14+lift*s);
  };
  const here=sample(q);
  paint(dart(1),here,size,size*.49,heading(sample(q-.02),here),alpha);
}

function flying({front,paint,at,reduced},p,t,profile) {
  const opacity=fade(t,0,135)*(1-fade(t,profile.duration-290,profile.duration));
  if (!front && !reduced) {
    const d=52+4*Math.sin(t*.005);
    paint(triad(1),at(p,4),d,d*.49,0,.5*opacity);
  }
  for (let i=0;i<3;i++) {
    const a=t*.0025+tau*i/3;
    if (front!==(Math.sin(a)>0)) continue;
    const q=arc(p,23,a);
    const height=22+4*Math.cos(a*2);
    paint(blade,at(q,height),8,25,Math.sin(a)*.16,opacity);
    if (!reduced) paint(ice,at(q,height+10),11,11,0,opacity);
  }
}

function pursuit(view,e,t,profile) {
  const {front,actor,at,paint}=view;
  const target=actor(e.targetId) ?? e;
  if (!front || Math.hypot(target.x-view.source.x,target.y-view.source.y)>profile.range+1) return;
  for (let i=0;i<3;i++) {
    const time=t-profile.pulses[i];
    if (time < -180 || time>55) continue;
    const q=clamp(1+time/180);
    aerial(view,e.origin,target,q,(i-1)*24,12+i*5,45,1-fade(time,0,55));
  }
  // The explosion is drawn only for a confirmed fourth hit, not on a timer.
  if (t<profile.duration) paint(ice,at(target,15),17,17,0,.64);
}

function river(view,e,t,profile) {
  const {paint,at,front,reduced}=view;
  const {origin}=e, width=profile.lane*(e.scale ?? 1);
  const alpha=fade(t,0,110)*(1-fade(t,profile.duration-110,profile.duration+160));
  const point=(distance,side)=>along(origin,e,distance,side);
  if (!front) {
    // Keep both edges at the simulation half-width even for diagonal shots.
    for (const side of [-width,width]) {
      for (let i=0;i<=10;i++) {
        if (reduced && i%2) continue;
        const p=point(i*profile.range/10,side);
        paint(ice,at(p),10,10,0,alpha*(.54+.36*Math.cos(i*.8-t*.01)));
      }
    }
  }
  for (const beat of profile.pulses) {
    const u=(t-beat+350)/500;
    if (u<0 || u>1.24) continue;
    const length=profile.range;
    const mid=point(length*clamp(u),0);
    const angle=heading(at(origin),at(e));
    // Flat currents below the combatants. Blades follow the tangent at height.
    if (!front && u<1) {
      const size=width*1.68;
      paint(tide(detail(u,1)),at(mid),size,size*.89,angle+.36,alpha*.77);
    }
    const n=reduced ? 3 : 7;
    for (let i=0;i<n;i++) {
      const q=u-(i%3)*.09;
      if (q<0 || q>1) continue;
      const side=(i/(n-1)-.5)*width*1.6;
      const p=point(12+(length-24)*q,side);
      const lift=9+(i%3)*5+Math.sin(q*Math.PI)*5;
      if (front!==((i%3)===1)) continue;
      const dir=heading(at(point(length*q-5,side),lift),at(point(length*q+5,side),lift));
      paint(dart(1),at(p,lift),i%2 ? 32 : 38,16,dir,alpha*(1-fade(q,.88,1)));
    }
  }
}

function thrust(view,e,t,profile) {
  const {at,paint,front,source}=view;
  for (const [i,beat] of profile.pulses.entries()) {
    const q=(t-beat+105)/210;
    if (q<0 || q>=1 || front!==(i!==1)) continue;
    const dest=along(e.origin,e,profile.range);
    const end={x:source.x+dest.x-e.origin.x,y:source.y+dest.y-e.origin.y};
    const p=along(source,end,profile.range*(.18+.58*clamp(q*2)));
    const angle=heading(at(source),at(end));
    const size=profile.lane*2*(e.scale ?? 1);
    paint(slash(detail(q,1)),at(p,11+i*3),46,size,angle+.36,1-fade(q,.54,1));
  }
}

function afterimage({at,paint,front},from,to,age) {
  if (front || age<0 || age>=260) return;
  const a=at(from,14), b=at(to,14);
  const distance=Math.hypot(b[0]-a[0],b[1]-a[1]);
  if (distance<2) return;
  const opacity=1-fade(age,55,260);
  paint(thunder,at(mix(from,to,.5),14),distance,13,heading(a,b),opacity);
  // Keep the phantom upright when running north/south.
  const left=b[0]<a[0];
  const cell=step(age<50 ? 0 : age<140 ? 1 : 2);
  paint(cell,at(mix(from,to,.55),15),Math.min(distance+10,48),32,
    Math.atan2(b[1]-a[1],Math.abs(b[0]-a[0]))*.3*(left ? -1 : 1),opacity,left);
}

function defense(view,e,t,profile) {
  const {front,paint,at,source,events,status}=view;
  const guard=e.action==='ban-thach-kiem-the';
  if (e.phase==='release') return;
  let end=profile.duration;
  const release=events.find(v=>v.a===e.a && v.phase==='release' && v.at>=e.at && v.action===e.action);
  if (release) end=Math.min(end,release.at-e.at);
  if (t>end+135) return;
  if (!e.a && !release && t<end && status && status.defense!==e.action) return;
  const alpha=1-fade(t,end,end+135);
  const frame=t<82 ? 0 : t<end ? 1 : 2;
  if (guard) {
    const w=62+3*Math.sin(t*.01);
    if (!front) paint(seal,at(source),w,w*.61,0,alpha*.7);
    else paint(dome(frame),at(source,18),w,w*.88,0,alpha*(t<400 ? .75 : .48));
  } else {
    if (!front) paint(mirror(frame),at(source,19),56,49,0,alpha*.88);
    else paint(star,at(source,20),20,20,0,alpha*.7);
  }
}

function slam(view,e,t,profile) {
  const {at,paint,front,source}=view;
  const age=t-profile.pulses[0];
  // Freeze the contact point once. Walking away must never drag the crater.
  if (age>=0) e.contact ??= {x:source.x,y:source.y};
  const p=e.contact ?? source, radius=profile.range*(e.scale ?? 1);
  const alpha=1-fade(age,210,680);
  if (!front) {
    field(view,p,radius,star,alpha,t*.009);
    paint(seal,at(p),radius*1.95,radius*1.2,0,alpha*.82);
    if (age>=0) {
      const d=radius*2.55*(1-(1-clamp(age/265))**3);
      paint(ripple,at(p),d,d*176/224,0,alpha);
      paint(quake(2),at(p,31),96,126,0,alpha);
    }
  } else if (age<0) {
    const q=clamp(1+age/360);
    paint(sprite('impact',416,1584,64,144),at(p,37+90*(1-q**3)),36,81,0,fade(t,0,125));
    paint(star,at(p),22,22,0,q);
  } else if (age<440) {
    paint(quake(age<66 ? 0 : 1),at(p,34),90,116,0,1-fade(age,130,440));
  }
}

function rain(view,e,t) {
  const {paint,at,reduced,front}=view;
  const r=65*(e.scale ?? 1), opacity=1-fade(t,190,410);
  if (!front) field(view,e,r,ice,opacity,t*.012);
  const count=reduced ? 4 : 11;
  for (let i=0;i<count;i++) {
    const p=arc(e,r*Math.sqrt(i/count)*.91,i*2.4);
    if (front!==(p.y>=e.y)) continue;
    const q=fade(t,4*i,180);
    const lift=(1-q*q)*(64+i%3*14);
    if (t<220) paint(blade,at(p,lift+13),9,29,Math.PI,opacity);
    if (t>=165) paint(ice,at(p,1),22,22,0,opacity);
  }
}

function impact(view,e,t) {
  const {front,at,paint}=view;
  if (!front) return;
  const a=e.origin, p=at(e,14);
  const alpha=1-fade(t,72,240);
  if (e.action==='dao-reflect') {
    const target=view.actor(e.targetId) ?? e;
    const dst=at(target,13);
    const q=clamp(t/145);
    paint(mirror(1),at(a,16),34,29,0,alpha);
    paint(star,at(mix(a,target,q),13),30,30,0,alpha);
    if (t>95) paint(star,dst,40,40,0,alpha);
  } else if (e.action==='dao-crit') {
    paint(violet,p,48,42,0,alpha);
  } else if (e.skill==='tam-tai-phi-kiem') {
    const q=clamp(t/100);
    aerial(view,a,e,q,10*(1-e.index),14,42,alpha);
    paint(ice,p,26,26,0,alpha);
  } else if (e.skill==='truy-tinh-kiem' && e.index===3) {
    for (let i=0;i<6;i++) {
      const angle=i*tau/6;
      paint(blade,at(arc(e,7+t*.09,angle),13),8,23,angle+Math.PI/2,alpha);
    }
    paint(ice,p,50,50,0,alpha);
  } else if (e.skill==='kinh-hong-nhat-thuan') {
    const size=56+20*fade(t,0,125);
    paint(moon(detail(t,240)),p,size,size*.77,0,alpha);
  } else {
    if (e.chain) {
      const o=at(a,14);
      paint(thunder,at(mix(a,e,.5),14),Math.hypot(p[0]-o[0],p[1]-o[1]),14,heading(o,p),alpha);
    }
    const glint=e.skill==='truy-tinh-kiem' || e.skill==='thien-ha-dao-quyen' ? ice
      : e.skill==='kim-cuong-tran-kiem' ? star : violet;
    paint(glint,p,22,22,0,alpha);
  }
}

function resources(view,hero,now) {
  const {front,at,paint,status,actor,reduced}=view;
  if (!status || hero.hp<=0 || hero.bodyStance || hero.talismanStance) return;
  if (front && status.shield>0 && !status.defense) paint(dome(0),at(hero,17),57,50,0,.8);
  if (status.dao==='anh' && front) {
    for (const mark of status.marks ?? []) {
      const p=actor(mark.id);
      if (!p || mark.until<=now) continue;
      for (let i=0;i<mark.count;i++) {
        const top=at(p,(p.post ? 47 : 40)+(reduced ? 0 : Math.sin(now*.006)));
        const pos=[top[0]+(i-(mark.count-1)/2)*7,top[1]];
        paint(shard,pos,11,13,0,clamp((mark.until-now)/300));
        if (mark.count===3) paint(violet,pos,10,10,0,.9);
      }
    }
  } else if (status.stacks>=5 && !reduced && sparks[status.dao]) {
    for (let i=0;i<5;i++) {
      const angle=now*.002+i*tau/5;
      if (front!==(Math.sin(angle)>0)) continue;
      paint(sparks[status.dao],at(arc(hero,14,angle),6),10,10,0,.82);
    }
  }
}

export function drawDaoEffects(ctx,project=flat,layer,hero,events,status,reduced,resolveActor,impactAtlas,atlases,now=performance.now()) {
  if (!atlases || (!events.length && !status?.marks?.length && !status?.shield && !(status?.stacks>=5))) return;
  ctx.save();
  ctx.imageSmoothingEnabled=false;
  const view={...painter(ctx,project,{...atlases,impact:impactAtlas}),front:layer==='front',
    reduced,events,status,actor:id=>id!=null ? resolveActor?.(id) : undefined};
  resources(view,hero,now);
  for (const e of events) {
    const t=now-e.at, profile=daoAim(e.action);
    if (!(t>=0) || t>(profile ? profile.duration+700 : 440) || !valid(e.origin)) continue;
    view.source=e.a!=null ? view.actor(e.a) ?? e.origin : hero;
    switch (e.action) {
      case 'tam-tai-phi-kiem': flying(view,view.source,t,profile); break;
      case 'truy-tinh-kiem': if (t<=profile.duration) pursuit(view,e,t,profile); break;
      case 'thien-ha-dao-quyen': river(view,e,t,profile); break;
      case 'luu-tinh-kiem': thrust(view,e,t,profile); break;
      case 'kinh-hong-nhat-thuan':
        if (view.front && t<profile.duration) {
          view.paint(moon(0),view.at(view.actor(e.targetId) ?? e,15),48,43,0,fade(t,0,95));
        }
        break;
      case 'dao-step': afterimage(view,e.origin,e,t); break;
      case 'ban-thach-kiem-the':
      case 'thuy-kinh-hoi-phong': defense(view,e,t,profile); break;
      case 'kim-cuong-tran-kiem': slam(view,e,t,profile); break;
      case 'dao-rain': rain(view,e,t); break;
      case 'dao-hit':
      case 'dao-reflect':
      case 'dao-crit': if (t<240) impact(view,e,t); break;
    }
  }
  ctx.restore();
}
