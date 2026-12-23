/* Kiếm Vực mở quanh vị trí xuất chiêu. Trận kiếm lơ lửng ở tâm cho tới khi kiếm khí hội tụ và nổ.
   Nhịp đầu mỗi mục tiêu trúng sẽ choáng rồi chậm. Số liệu ở đây là bậc Thượng, các bậc khác xem tuyet-hoc.js. */

export const swordDomainSkillId = 'kiem-vuc';

export const swordDomainEffect = Object.freeze({
  type:'sword-domain',
  // Trận nằm trên mặt sàn: bán kính ngang, chiều dọc nhân tilt. Cả trận nằm gọn trong màn hình để còn né.
  radius:280,
  tilt:.64,
  release:.56,
  open:.22,
  duration:3,
  pulse:.3,
  swordHeight:132,
  pulseMultiplier:.24,
  explosionMultiplier:3.6,
  stunSeconds:2,
  slowSeconds:2,
  slowFraction:.4
});

const {release, open, duration, pulse} = swordDomainEffect;
// Khoảng thời gian trong một cú lướt mà người chơi né được phần choáng.
export const swordDomainPvpControl = Object.freeze({
  dodgeStartMs:50, dodgeEndMs:160
});
const firstPulse = release + open;
const explosion = firstPulse + duration;
const unit = value => Math.min(1,Math.max(0,value));
const ease = value => value*value*(3-2*value);

export const swordDomainTiming = Object.freeze({
  release,
  firstPulse,
  pulses:Math.floor(duration / pulse),
  pulseAt:index => firstPulse + index * pulse,
  explosion,
  busy:.94,
  life:explosion + .76
});

export function swordDomainCasterPose(direction, t) {
  if (!(t>=0 && t<swordDomainTiming.busy)) return;
  const rise=ease(unit(t/.44));
  const landing=ease(unit((t-release)/(swordDomainTiming.busy-release)));
  return {type:'domain',direction,height:48*rise*(1-landing),progress:t/swordDomainTiming.busy};
}

export function swordDomainFlight(cast, t) {
  const {swordHeight}=swordDomainEffect;
  const hover=Math.max(0,t-release);
  const hand=38+(swordDomainCasterPose(cast.direction,t)?.height ?? 0);
  const rise=ease(unit((t-.13)/(release-.13)));
  const turn=ease(unit((t-release+.07)/.34));
  const angle=-Math.PI/2+(Math.PI-.12)*turn+Math.sin(hover*1.9)*.035*turn;
  return {x:cast.point.x,y:cast.point.y,z:hand+(swordHeight-hand)*rise+Math.sin(hover*3.5)*3,
    angle};
}

export function swordDomainContains(center, target) {
  const {radius,tilt} = swordDomainEffect;
  return Math.hypot(target.x-center.x,(target.y-center.y)/tilt)<=radius*(center.scale ?? 1);
}

// Ngũ Hành Quy Nguyên nổ trong trận đồ nằm phẳng trên đất, đúng bằng hình vẽ. Diện tích bằng vòng tròn bán kính 248 trước đây.
const elementRadius = 310;
export function elementBurstContains(center, target) {
  return Math.hypot(target.x-center.x,(target.y-center.y)/swordDomainEffect.tilt)<=elementRadius*(center.scale ?? 1);
}

/**
 * Một lần thi triển. options: {x, y, direction, id, owner}.
 * update(dt, targets, hooks): targets là {key, x, y}; hooks.pulse(target, index, first) mỗi nhịp chém trúng
 * (first là lần đầu người đó bị chém trong lần thi triển này: choáng), hooks.explode(caught) một lần khi nổ.
 */
export function createSwordDomainCast({x, y, scale=1, grade, direction = 2, id = 0, owner = 'local'}) {
  const cast = {id, grade, owner, direction, x, y, point:{x,y,scale}, t:0, pulsed:0, struck:new Set(), exploded:false};
  const inside = candidate => swordDomainContains(cast.point,candidate);

  cast.update = (dt, targets = [], hooks = {}) => {
    cast.t += dt;
    while (cast.pulsed < swordDomainTiming.pulses && cast.t >= swordDomainTiming.pulseAt(cast.pulsed)) {
      const index = cast.pulsed++;
      for (const candidate of targets) {
        if (!inside(candidate)) continue;
        const first = !cast.struck.has(candidate.key);
        cast.struck.add(candidate.key);
        hooks.pulse?.(candidate, index, first);
      }
    }
    if (!cast.exploded && cast.t >= swordDomainTiming.explosion) {
      cast.exploded = true;
      hooks.explode?.(targets.filter(inside));
    }
  };
  cast.busy = () => cast.t < swordDomainTiming.busy;
  cast.done = () => cast.t >= swordDomainTiming.life;
  return cast;
}

/** Trạng thái choáng và chậm trên một nhân vật (đồng hồ tính bằng giây). */
export function createStatus() {
  const status = {stunUntil:0, slowUntil:0, slowFraction:0};
  function clearSlow() {
    status.slowUntil = status.slowFraction = 0;
  }
  return {
    status,
    clearSlow,
    stun(now, seconds) { status.stunUntil = Math.max(status.stunUntil, now + seconds); },
    slow(now, seconds, fraction = swordDomainEffect.slowFraction) {
      status.slowUntil = Math.max(status.slowUntil, now + seconds);
      status.slowFraction = fraction;
    },
    stunned:now => now < status.stunUntil,
    speedScale:now => (now < status.stunUntil ? 0 : now < status.slowUntil ? 1 - status.slowFraction : 1),
    clear() { status.stunUntil = 0; clearSlow(); }
  };
}

/** Choáng rồi chậm theo đúng thứ tự của Kiếm Vực (chậm tính sau khi hết choáng). */
export function applySwordDomainStatus(statusApi, now, first) {
  const {stunSeconds, slowSeconds} = swordDomainEffect;
  if (first) {
    statusApi.stun(now, stunSeconds);
    statusApi.slow(now, stunSeconds + slowSeconds);
  } else if (!statusApi.stunned(now)) statusApi.slow(now, Math.min(slowSeconds, pulse * 4));
}
