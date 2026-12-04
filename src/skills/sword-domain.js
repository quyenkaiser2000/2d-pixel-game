/* Kiếm Vực: phóng một thanh kiếm từ người lên cao rồi bay cong chúi xuống cắm đất tại điểm chọn,
   mở kiếm trận tròn quanh thanh kiếm, kiếm khí chém loạn trong vùng 3 giây rồi nổ.
   Ai trong vùng: lần đầu bị chém thì choáng 1 giây (không làm gì được), sau đó chậm 2 giây; mỗi người chỉ bị
   choáng một lần cho mỗi lần thi triển. Ở lại trong vùng thì vẫn bị chém và bị làm chậm tiếp.
   File này chỉ có luật và chuyển động, dùng chung cho người chơi, người khác trong map và máy chủ. */

export const swordDomainSkillId = 'kiem-vuc';

export const swordDomainEffect = Object.freeze({
  type:'sword-domain',
  range:150,              // tầm đặt kiếm trận tính từ người thi triển
  defaultReach:90,        // không có mục tiêu: đặt phía trước mặt
  radius:52,
  throw:.45,              // kiếm bay lên rồi cắm xuống
  open:.2,                // kiếm trận lan ra quanh thanh kiếm
  duration:3,             // kiếm khí chém loạn
  pulse:.3,               // mỗi nhịp chém
  pulseMultiplier:.1,
  explosionMultiplier:1.2,
  stunSeconds:1,
  slowSeconds:2,
  slowFraction:.4
});

const {throw:throwTime, open, duration, pulse} = swordDomainEffect;

export const swordDomainTiming = Object.freeze({
  // Mở vùng ngay khi kiếm cắm đất; nhịp chém đầu tiên trúng lúc kiếm trận vừa lan xong.
  landed:throwTime,
  firstPulse:throwTime + open,
  pulses:Math.floor(duration / pulse),
  pulseAt:index => throwTime + open + index * pulse,
  explosion:throwTime + open + duration,
  busy:.22,               // người thi triển chỉ đứng ném kiếm, sau đó đi lại tự do
  life:throwTime + open + duration + 1.1
});

/** Điểm đặt kiếm trận: mục tiêu đang khóa trong tầm, hoặc phía trước mặt. */
export function swordDomainPoint(origin, axis, target) {
  if (target && Math.hypot(target.x - origin.x, target.y - origin.y) <= swordDomainEffect.range) return {x:target.x, y:target.y};
  const length = Math.hypot(axis.x, axis.y) || 1;
  return {x:origin.x + axis.x / length * swordDomainEffect.defaultReach, y:origin.y + axis.y / length * swordDomainEffect.defaultReach};
}

/** Vị trí thanh kiếm đang bay ở thời điểm t: vút lên trên đầu rồi cong chéo chúi xuống điểm cắm. */
export function swordDomainFlight(cast, t) {
  const u = Math.min(1, Math.max(0, t / throwTime));
  const rise = .4;
  if (u < rise) {
    const k = u / rise, e = 1 - (1 - k) ** 2;
    return {x:cast.x, y:cast.y, z:30 + 50 * e, angle:-Math.PI / 2};
  }
  const k = (u - rise) / (1 - rise), e = k * k;
  const peak = {x:cast.x + (cast.point.x - cast.x) * .25, y:cast.y + (cast.point.y - cast.y) * .25, z:96};
  const start = {x:cast.x, y:cast.y, z:80}, end = {x:cast.point.x, y:cast.point.y, z:0};
  const b = (a, m, c) => (1 - e) * (1 - e) * a + 2 * (1 - e) * e * m + e * e * c;
  return {x:b(start.x, peak.x, end.x), y:b(start.y, peak.y, end.y), z:Math.max(0, b(start.z, peak.z, end.z)), k};
}

/**
 * Một lần thi triển. options: {x, y, point:{x,y}, id, owner}.
 * update(dt, targets, hooks): targets là {key, x, y}; hooks.pulse(target, index, first) mỗi nhịp chém trúng
 * (first là lần đầu người đó bị chém trong lần thi triển này: choáng), hooks.explode(caught) một lần khi nổ.
 */
export function createSwordDomainCast({x, y, point, id = 0, owner = 'local'}) {
  const cast = {id, owner, x, y, point:{x:point.x, y:point.y}, t:0, pulsed:0, struck:new Set(), events:[], exploded:false};
  const inside = candidate => Math.hypot(candidate.x - cast.point.x, candidate.y - cast.point.y) <= swordDomainEffect.radius;

  cast.update = (dt, targets = [], hooks = {}) => {
    const before = cast.t;
    cast.t += dt;
    if (before < swordDomainTiming.landed && cast.t >= swordDomainTiming.landed) {
      cast.events.push({type:'land', x:cast.point.x, y:cast.point.y, t:swordDomainTiming.landed});
    }
    while (cast.pulsed < swordDomainTiming.pulses && cast.t >= swordDomainTiming.pulseAt(cast.pulsed)) {
      const index = cast.pulsed++;
      cast.events.push({type:'pulse', index, t:swordDomainTiming.pulseAt(index)});
      for (const candidate of targets) {
        if (!inside(candidate)) continue;
        const first = !cast.struck.has(candidate.key);
        cast.struck.add(candidate.key);
        hooks.pulse?.(candidate, index, first);
      }
    }
    if (!cast.exploded && cast.t >= swordDomainTiming.explosion) {
      cast.exploded = true;
      cast.events.push({type:'explosion', x:cast.point.x, y:cast.point.y, t:swordDomainTiming.explosion});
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
  return {
    status,
    stun(now, seconds) { status.stunUntil = Math.max(status.stunUntil, now + seconds); },
    slow(now, seconds, fraction = swordDomainEffect.slowFraction) {
      status.slowUntil = Math.max(status.slowUntil, now + seconds);
      status.slowFraction = fraction;
    },
    stunned:now => now < status.stunUntil,
    speedScale:now => (now < status.stunUntil ? 0 : now < status.slowUntil ? 1 - status.slowFraction : 1),
    clear() { status.stunUntil = status.slowUntil = 0; status.slowFraction = 0; }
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
