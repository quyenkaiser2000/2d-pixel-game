import {swordArtMultiplier, vortexPullScale} from './sword-forms.js';

// Seconds and world pixels. Both combat simulations and the sprite tracks use these beats.
const myriad = Object.freeze({
  range:182, defaultReach:115, radius:80,
  waveTimes:Object.freeze([1.08,1.34,1.60,1.86]), waveMultiplier:1.05,
  impactAt:2.48, damageMultiplier:6.2, recoveryAt:2.74, life:3.34,
  // Root only while the fan is called. The caster then glides with it.
  rootUntil:.5, moveRate:.6,
  // Until the last wave leaves, the swords behind the caster soak part of each hit.
  shelterUntil:1.4, shelter:.4,
  // The circle follows one player, then stays put so the great sword can be dodged.
  trackFrom:.5, trackUntil:1.86, trackSpeed:55, trackReach:40,
  slowMs:600, slowFraction:.3
});
const rift = Object.freeze({
  chargeTime:1.2, minRange:94, range:196, lane:14, windup:.045, duration:.15,
  minDamage:1.65, damageMultiplier:4.5, impactAt:.695, recoveryAt:.35, life:1.32
});
const vortex = Object.freeze({
  range:166, defaultReach:105, radius:88,
  pullAt:.46, pullSpeed:85, pvpPullSpeed:23,
  impactAt:2, damageMultiplier:2.35, recoveryAt:.45, life:2.78
});

function art(id, name, action, qiCost, cooldown, effect, description, stages) {
  return Object.freeze({id, name, action, kind:'active', icon:id, qiCost, cooldown, effect, description,
    damageStages:Object.freeze(stages.map(stage=>Object.freeze(stage)))});
}

export const swordArts = Object.freeze({
  'myriad-swords':art('van-kiem-quy-tong','Vạn Kiếm Quy Tông','myriad-swords',38,60,myriad,
    'Kéo để chọn vùng giáng kiếm hoặc bấm nhanh để đánh vào vị trí mục tiêu đang khóa. ' +
    'Kết trận rồi vừa bay chậm vừa phóng bốn đợt phi kiếm, sau đó gọi thần kiếm giáng xuống. ' +
    'Vòng trận trôi theo người chơi địch và làm chậm khi trúng, rồi dừng lại trước khi thần kiếm rơi. ' +
    'Khi dàn kiếm còn sau lưng, sát thương nhận vào giảm 40%.', [
      {name:'Phi kiếm ×4',count:myriad.waveTimes.length,damageMultiplier:myriad.waveMultiplier,
        description:'Mỗi đợt đánh một lần vào từng mục tiêu còn trong trận.'},
      {name:'Thần kiếm',damageMultiplier:myriad.damageMultiplier,description:'Đòn kết thúc đánh toàn bộ vùng trận.'}
    ]),
  'rift-slash':art('nhat-kiem-cach-the','Nhất Kiếm Cách Thế','rift-slash',18,12,rift,
    'Giữ tối đa 1,2 giây để tăng tầm lướt và sát thương. Kéo chọn hướng, thả để lướt xuyên địch. ' +
    'Vật cản chặn đường lướt. Sau khi dừng 0,5 giây, vết chém phát nổ trên những mục tiêu đã lướt qua.', [
      {name:'Bấm nhanh',damageMultiplier:rift.minDamage,description:'Lướt ngay theo hướng đang ngắm.'},
      {name:'Đủ lực',damageMultiplier:rift.damageMultiplier,description:'Sát thương tăng theo thời gian giữ.'}
    ]),
  'star-vortex':art('kiem-dan-tinh-ha','Kiếm Dẫn Tinh Hà','star-vortex',22,14,vortex,
    'Kéo chọn điểm hoặc bấm nhanh để cắm linh kiếm tại vị trí mục tiêu đang khóa. ' +
    'Xoáy tinh tú hút quái về tâm rồi nổ sau 2 giây. Lực hút yếu hơn với người chơi. Thủ lĩnh chỉ chịu sát thương.', [
      {name:'Tinh bạo',damageMultiplier:vortex.damageMultiplier,description:'Đánh một lần lên mỗi mục tiêu còn trong vòng.'}
    ])
});

const unit = value => Math.max(0,Math.min(1,value));
export const riftRange = (charge=0) => rift.minRange + (rift.range-rift.minRange)*unit(charge);
export const riftDamage = (charge=0) => rift.minDamage + (rift.damageMultiplier-rift.minDamage)*unit(charge);
export const riftProgress = age => 1 - (1-unit((age-rift.windup)/rift.duration))**2;

export function riftContains({origin,x,y},target,extraRadius=0) {
  const dx=x-origin.x, dy=y-origin.y, distance=Math.hypot(dx,dy);
  if (!distance) return false;
  const a=target.x-origin.x, b=target.y-origin.y;
  const along=(a*dx+b*dy)/distance;
  return along>=-extraRadius && along<=distance+extraRadius &&
    Math.abs(a*dy-b*dx)<=distance*(rift.lane+extraRadius);
}

export function artContains(cast,target,extraRadius=0) {
  return Math.hypot(target.x-cast.x,target.y-cast.y)<=swordArts[cast.action].effect.radius*(cast.scale ?? 1)+extraRadius;
}

// Share of incoming damage that still gets through while the sword fan stands.
export function myriadExposure(age) {
  return age>=0 && age<myriad.shelterUntil ? 1-myriad.shelter : 1;
}

// Slide the circle toward its target between two ages of the cast.
export function trackMyriad(cast,target,from,to) {
  const dt=Math.min(to,myriad.trackUntil)-Math.max(from,myriad.trackFrom);
  const dx=target.x-cast.x, dy=target.y-cast.y, distance=Math.hypot(dx,dy);
  if (!(dt>0) || distance<1) return false;
  const step=Math.min(distance,myriad.trackSpeed*dt);
  cast.x+=dx/distance*step;
  cast.y+=dy/distance*step;
  return true;
}

// The caller resolves terrain and immunity. A large frame may reach the centre but never cross it.
export function pullPoint(cast,target,dt,pvp=false) {
  const dx=cast.x-target.x, dy=cast.y-target.y;
  const distance=Math.hypot(dx,dy);
  const travel=(pvp ? vortex.pvpPullSpeed : vortex.pullSpeed)*vortexPullScale(cast)*Math.max(0,dt);
  const fraction=distance>0 ? Math.min(1,travel/distance) : 0;
  return {x:target.x+dx*fraction,y:target.y+dy*fraction};
}

export function advanceSwordArt(cast,age,onHit) {
  const timing=swordArts[cast.action].effect;
  if (cast.impacted) return;
  const waves=timing.waveTimes;
  if (waves) {
    cast.waveIndex ??= 0;
    while (cast.waveIndex<waves.length && age>=waves[cast.waveIndex]) {
      cast.waveIndex++;
      (cast.spots??=[]).push({x:cast.x,y:cast.y});
      onHit(swordArtMultiplier(cast,timing.waveMultiplier,false),false);
    }
  }
  if (age>=timing.impactAt) {
    cast.impacted=true;
    const damage=cast.action==='rift-slash' ? riftDamage(cast.charge) : timing.damageMultiplier;
    onHit(swordArtMultiplier(cast,damage,true),true);
  }
}
