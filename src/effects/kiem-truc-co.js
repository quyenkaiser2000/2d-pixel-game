// Hiệu ứng năm võ kỹ Trúc Cơ, ghép từ ba tấm hình của Kiếm Đạo: khi (ngọc), anh (tím), cuong (vàng).
const row=(sheet,w,h,y,count=8)=>Array.from({length:count},(_,i)=>[sheet,w*i,y,w,h]);
const jade=row('pixel',192,80,0), jadeBurst=row('pixel',192,192,80), jadeWake=row('pixel',192,96,272);
const ring=['pixel',0,368,384,384], gleam=Array.from({length:8},(_,i)=>['pixel',384+144*i,368,144,48]);
const violet=['anh',336,456,88,216], violetGleam=row('anh',160,64,0), violetBurst=row('anh',160,144,304);
const gold=(line,frame)=>['cuong',160*(frame&7),160*line,160,160];
const pi=Math.PI, tau=2*pi;
const clip=x=>Math.max(0,Math.min(1,x));
const ramp=(x,a,b)=>clip((x-a)/(b-a));
const ease=x=>1-(1-clip(x))**3;
const lerp=(a,b,q)=>a+(b-a)*q;
const frame=t=>Math.floor(t/60)&7;
const angle=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0]);
const shift=([x,y],a,r)=>[x+r*Math.cos(a),y+r*Math.sin(a)];
const mix=(a,b,q)=>[lerp(a[0],b[0],q),lerp(a[1],b[1],q)];

// Neo ở mũi kiếm để lúc chạm đích và tia lóe trùng nhau.
function blade({paint},tip,a,length,f,opacity=1) {
  paint(jade[f&7],shift(tip,a,-length*.49),length,length*.42,a,opacity);
}
// Kiếm tím và kiếm vàng vẽ sẵn theo chiều dọc, mũi chúc xuống.
function dagger({paint},tip,a,length,opacity=1) {
  paint(violet,shift(tip,a,-length*.5),length*.41,length,a-pi/2,opacity);
}
function greatSword({paint},tip,a,length,t,opacity=1) {
  paint(gold(5,frame(t)),shift(tip,a,-length*.42),length,length,a-pi/2,opacity);
}
function flash({paint},frames,p,t,size,life=230,turn=0) {
  if (t<0 || t>=life) return;
  const f=Math.min(7,Math.floor(8*t/life));
  paint(frames[f],p,size,size*frames[f][4]/frames[f][3],turn,1-ramp(t,life*.45,life));
}
const sameCast=(e,t)=>h=>h.action==='dao-hit' && h.a===e.a && h.skill===e.action && h.at>=e.at && h.at<=e.at+t;

/** Kiếm Quang Phân Hóa: chủ kiếm bay tới chỗ tách, sáu kiếm ảnh xòe quạt rồi lao xuống từng mục tiêu. */
export function splitLight(view,e,t,profile) {
  const {at,front,events,reduced,paint}=view;
  if (!front) return;
  const mine=events.filter(sameCast(e,t));
  const landed=mine.find(h=>h.index===0);
  const axis=Math.atan2(e.y-e.origin.y,e.x-e.origin.x);
  const split=landed ?? {x:e.x,y:e.y};
  const from=at(e.origin,20), end=at(split,16), first=profile.pulses[0];
  const heading=angle(from,end);
  if (t<first) {
    const tip=mix(from,end,t/first);
    if (!reduced) paint(jadeWake[frame(t)],shift(tip,heading,-92),120,40,heading,.95);
    blade(view,tip,heading,104,frame(t));
    return;
  }
  flash(view,jadeBurst,end,t-first,120,300,axis);
  for (let i=0;i<6;i++) {
    const beat=profile.pulses[i+1], out=ease((t-first)/170);
    // Kiếm ảnh xòe hai bên rồi treo lơ lửng tới nhịp của mình.
    const spread=heading+pi+(i-2.5)*.42, home=shift([end[0],end[1]-22],spread,out*52);
    const hit=mine.find(h=>h.index===i+1);
    if (t<beat || !hit) {
      const alpha=.35+.6*out-(t>beat ? ramp(t,beat,beat+160) : 0);
      blade(view,shift(home,heading,18),heading+(1-out)*.6*(i-2.5),52,frame(t)+i,alpha);
      continue;
    }
    const goal=at(hit,14), q=(t-beat)/110;
    if (q<1) {
      const a=angle(home,goal), tip=mix(home,goal,q);
      if (!reduced) for (let j=3;j>0;j--) paint(gleam[(frame(t)+j)&7],shift(tip,a,-16*j),44,15-j*3,a,.7-j*.17);
      blade(view,tip,a,58,frame(t)+i);
    } else flash(view,jadeBurst,goal,t-beat-110,58,210,i*.8);
  }
}

/** Bản Mệnh Phi Kiếm: một thanh kiếm treo sau vai, tới nhịp thì lao đi rồi bay về. */
export function boundSword(view,e,t,profile) {
  const {at,front,events,source,reduced,paint}=view;
  if (e.a!=null && (!view.actor(e.a) || source.hp<=0)) return;
  const alpha=ramp(t,0,220)*(1-ramp(t,profile.duration-300,profile.duration));
  if (!(alpha>0)) return;
  const side=[2,3,4].includes(source.direction) ? 1 : -1;
  const sway=reduced ? 0 : Math.sin(t*.004);
  const base=at(source,34+sway*4), home=[base[0]+side*22,base[1]];
  const hit=events.findLast(sameCast(e,t));
  const since=hit ? e.at+t-hit.at : Infinity, out=120, back=260;
  if (since<out+back) {
    if (!front) return;
    const goal=at(hit,14);
    if (since<out) {
      const a=angle(home,goal), tip=mix(home,goal,since/out);
      if (!reduced) paint(violetGleam[frame(t)],shift(tip,a,-40),96,30,a,.85);
      dagger(view,tip,a,62);
      return;
    }
    const q=ease((since-out)/back), arc=Math.sin(pi*q)*26;
    const p=mix(goal,home,q);
    flash(view,violetBurst,goal,since-out,66,220,hit.index*.9);
    dagger(view,[p[0],p[1]-arc+22],pi/2+(1-q)*tau*1.5,52,.9);
    return;
  }
  // Phía sau người, để không che mặt nhân vật.
  if (front) return;
  if (!reduced) paint(violetGleam[frame(t)],[home[0],home[1]+4],64,18,pi/2,alpha*.5);
  dagger(view,[home[0],home[1]+28],pi/2+sway*.08,56,alpha);
}

/** Chu Thiên Kiếm Trận: vòng trận nằm trên đất, tám kiếm chạy quanh mép và mưa kiếm theo nhịp. */
export function formation(view,e,t,profile) {
  const {at,front,paint,reduced}=view;
  const r=profile.radius*(e.scale??1), closing=profile.pulses.at(-1);
  const open=ease(t/320), alpha=ramp(t,0,160)*(1-ramp(t,closing,closing+260));
  const turn=t*.0006, last=t-closing;
  const point=(d,a,z=0)=>at({x:e.x+d*Math.cos(a),y:e.y+d*Math.sin(a)},z);
  if (!front) {
    paint(ring,at(e),r*2.12*open,r*2.12*open,turn,alpha*.95);
    if (!reduced) paint(ring,at(e),r*1.12*open,r*1.12*open,-turn*2,alpha*.55);
    // Tia sáng chạy từ mép vào tâm báo địch đang bị kéo.
    const count=reduced ? 6 : 14;
    for (let i=0;i<count;i++) {
      const q=(t/900+i*.37)%1, a=i*tau/count+turn;
      paint(violetGleam[(frame(t)+i)&7],point(r*(1-q*.85),a),30,9,a,alpha*Math.sin(pi*q)*.8);
    }
  }
  for (let i=0;i<8;i++) {
    const a=i*tau/8+t*.0011;
    if (front!==(Math.sin(a)>0)) continue;
    const gather=ease(ramp(t,closing-260,closing));
    const tip=point(r*open*(1-gather),a,8+10*Math.sin(t*.004+i)*(1-gather));
    dagger(view,tip,pi/2,58,alpha*(last>0 ? 0 : 1));
  }
  if (!front) return;
  for (const [index,beat] of profile.pulses.entries()) {
    const age=t-beat;
    if (index===profile.pulses.length-1) {
      flash(view,jadeBurst,at(e,10),age,r*2.2,420);
      flash(view,violetBurst,at(e,16),age-60,r*1.5,380);
      continue;
    }
    if (age<-220 || age>210) continue;
    const swords=reduced ? 3 : 6;
    for (let i=0;i<swords;i++) {
      const a=index*1.7+i*2.4, d=r*.86*Math.sqrt((i+.6)/swords);
      const ground=point(d,a), fall=ramp(age,-220,0);
      if (age<60) dagger(view,[ground[0],ground[1]-(1-fall*fall)*96],pi/2,44,ramp(age,-220,-120)*(1-ramp(age,0,60)));
      flash(view,violetBurst,ground,age,34,200,a);
    }
  }
}

/** Kiếm Cương Bất Hoại: sáu kiếm vàng dựng thành vòng quanh người, vỡ ra khi khiên cạn. */
export function aegis(view,e,t,profile) {
  const {front,paint,at,source,events,status}=view;
  if (e.phase==='release') return;
  const release=events.find(v=>v.a===e.a && v.phase==='release' && v.at>=e.at && v.action===e.action);
  // Khiên của mình theo trạng thái thật: cạn là vỡ, không chờ hết giờ.
  if (e.a==null && status && status.defense!==e.action && t>250) e.brokenAt??=t;
  const end=Math.min(profile.duration,release ? release.at-e.at : Infinity,e.brokenAt??Infinity);
  if (t>=end+320) return;
  const alpha=ramp(t,0,120)*(1-ramp(t,end,end+200)), rise=ease(t/220), spin=t*.0016, burst=ease((t-end)/320);
  const center=at(source,20);
  if (!front) paint(gold(6,3),at(source),74*rise,74*rise,0,alpha*.55);
  for (let i=0;i<6;i++) {
    const a=i*tau/6+spin;
    if (front!==(Math.sin(a)>0)) continue;
    const d=36+burst*34, tip=at({x:source.x+d*Math.cos(a),y:source.y+d*.62*Math.sin(a)},2+(1-rise)*40+burst*18);
    greatSword(view,tip,pi/2+burst*Math.cos(a),48,t+i*90,alpha*.92);
  }
  if (front) {
    paint(gold(1,frame(t)),[center[0],center[1]+4],92*rise,92*rise,0,alpha*.95);
    if (t>=end && end<profile.duration) flash(view,Array.from({length:8},(_,i)=>gold(4,i)),center,t-end,120,320);
  }
}

/** Nhất Kiếm Khai Thiên: dải đất sáng dần trong lúc cự kiếm dựng lên, rồi cả thanh bổ dọc dải. */
export function cleave(view,e,t,profile) {
  const {at,front,paint,reduced}=view;
  const strike=profile.pulses[0], width=profile.lane*(e.scale??1), age=t-strike;
  const dx=e.x-e.origin.x, dy=e.y-e.origin.y, length=Math.hypot(dx,dy)||1, ax=dx/length, ay=dy/length;
  const point=(d,s=0,z=0)=>at({x:e.origin.x+ax*d-ay*s,y:e.origin.y+ay*d+ax*s},z);
  const start=point(0), end=point(profile.range), lie=angle(start,end), reach=Math.hypot(end[0]-start[0],end[1]-start[1]);
  if (!front) {
    // Hai mép dải đất đúng bằng vùng trúng đòn, để người bị nhắm nhìn mà tránh.
    const lit=ramp(t,0,strike), fade=1-ramp(age,120,520), count=reduced ? 6 : 12;
    for (const sign of [-1,1]) for (let i=0;i<=count;i++) {
      const d=profile.range*i/count;
      paint(gold(3,frame(t)+i),point(d,width*sign),30,30,lie,fade*(i/count<=lit ? .95 : .4));
    }
    for (const d of [0,profile.range]) paint(gold(3,frame(t)),point(d),width*2,24,lie+pi/2,fade*.8);
    if (age>=0) for (let i=0;i<5;i++) {
      const crack=age-i*36, size=78*ease(crack/160);
      if (crack>=0 && crack<620) paint(gold(6,Math.min(7,Math.floor(crack/50))),point(profile.range*(i+.6)/5.2),size,size,0,1-ramp(crack,280,620));
    }
    return;
  }
  if (age<0) {
    // Dựng kiếm sau lưng: lớn dần, rung nhẹ, rồi ngả về đích trong 140 ms cuối.
    const grow=ease(t/620), swing=ramp(age,-140,0)**2;
    const hand=point(-6,0,30), side=ax<0 ? -1 : 1;
    const turn=lerp(0,1,swing), rest=-pi/2-side*.35*ramp(t,300,800);
    let delta=lie-rest;
    delta=Math.atan2(Math.sin(delta),Math.cos(delta));
    const a=rest+delta*turn, size=reach*(.45+.65*grow)*.82;
    if (!reduced) paint(gold(4,frame(t)),shift(hand,a,size*.8),64*grow,64*grow,0,.8*grow);
    greatSword(view,shift(hand,a,size),a,size*1.05,t,clip(t/160));
    return;
  }
  if (age<260) {
    const alpha=1-ramp(age,90,260);
    greatSword(view,end,lie,reach*1.05,t,alpha);
    paint(gold(3,frame(t)),mix(start,end,.5),reach*1.35,width*4.2,lie,alpha);
  }
  for (let i=0;i<5;i++) flash(view,Array.from({length:8},(_,k)=>gold(4,k)),point(profile.range*(i+.6)/5.2,0,6),age-i*36,96,300);
}

/** Tia lóe trên từng mục tiêu bị cự kiếm bổ trúng. Các chiêu khác tự vẽ chỗ trúng trong chiêu. */
export function foundationImpact(view,e,t) {
  if (e.skill==='nhat-kiem-khai-thien') flash(view,Array.from({length:8},(_,i)=>gold(4,i)),view.at(e,16),t,110,320);
}
export const foundationArtSkills=new Set(['kiem-quang-phan-hoa','ban-menh-phi-kiem','chu-thien-kiem-tran','nhat-kiem-khai-thien']);
