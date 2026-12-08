/* Ngự Kiếm Phi Hồng: kết kiếm luân 20 thanh quay sau lưng, rồi phóng thành một tràng.
   Mỗi thanh lúc rời vòng chốt vị trí mục tiêu ngay khoảnh khắc đó và cắm thẳng xuống điểm ấy (không bám đuổi),
   nên chạy hoặc lướt là né được. Thanh cuối cắm xong thì kiếm trận nổ tại điểm của thanh cuối.
   File này chỉ có luật và chuyển động (không vẽ), dùng chung cho người chơi, người khác trong map và máy chủ. */

export const flyingSwordSkillId = 'ngu-kiem-phi-hong';

export const flyingSwordEffect = Object.freeze({
  type:'flying-sword',
  range:150,              // tầm khóa và tầm cắm tính từ chỗ thi triển
  blades:20,
  bladeMultiplier:.32,    // 20 thanh × 32% = 640% nếu đứng yên ăn trọn
  explosionMultiplier:4.4,
  summon:.55,             // kết kiếm luân trước nhát phóng đầu
  interval:.05,           // khoảng cách giữa các nhát phóng: tràng thưa, chạy thấy rõ kiếm cắm đuổi sau lưng
  flight:.45,             // từ lúc rời vòng đến lúc cắm xuống: đủ để thấy vòng báo rồi chạy
  explosionDelay:.14,     // sau nhát cắm cuối
  hitRadius:13,           // vòng trúng của một thanh
  explosionRadius:42,
  defaultReach:90         // không có mục tiêu: cắm vào vùng phía trước mặt
});

const {summon, interval, flight, blades, explosionDelay} = flyingSwordEffect;

export const flyingSwordTiming = Object.freeze({
  launch:index => summon + index * interval,
  impact:index => summon + index * interval + flight,
  explosion:summon + (blades - 1) * interval + flight + explosionDelay,
  // Người thi triển đứng vận chiêu đến khi thanh cuối rời vòng.
  busy:summon + (blades - 1) * interval + .06,
  life:summon + (blades - 1) * interval + flight + explosionDelay + 1.1
});

export const ringRadius = 44, ringHeight = 50;

/** Góc quay của kiếm luân ở thời điểm t: quay nhanh dần khi kết luân, rồi giữ tốc độ. */
export function ringSpin(t) {
  const s = Math.min(t, summon);
  return 1.2 * s + 3 * s ** 3 / summon ** 2 + Math.max(0, t - summon) * 10.2;
}

/** Vị trí một thanh trên kiếm luân (vòng đứng sau lưng, x ngang, z dọc). */
export function ringSlot(cast, index, t) {
  const angle = ringSpin(t) + (index / blades) * Math.PI * 2;
  return {
    x:cast.x + Math.cos(angle) * ringRadius * .86,
    y:cast.y - 3,
    z:ringHeight - Math.sin(angle) * ringRadius * .86,
    angle,
    appear:Math.min(1, Math.max(0, (t - index * .016) / .2))
  };
}

/**
 * Một lần thi triển. options: {x, y, axis:{x,y}, direction, target:()=>{key,x,y}|undefined, id, owner}.
 * update(dt, targets, hooks): targets là {key, x, y, radius?}; hooks.hit(blade, target) mỗi thanh trúng,
 * hooks.explode(explosion, caught) một lần khi nổ, với các mục tiêu trong vùng nổ.
 */
export function createFlyingSwordCast({x, y, axis, direction, target = () => undefined, id = 0, owner = 'local'}) {
  const length = Math.hypot(axis.x, axis.y) || 1;
  const aim = {x:axis.x / length, y:axis.y / length};
  const cast = {id, owner, x, y, axis:aim, direction, t:0, blades:[], events:[], explosion:undefined};
  for (let index = 0; index < blades; index++) {
    cast.blades.push({index, state:'ring', x, y, z:ringHeight, angle:0, trail:[], appear:0});
  }

  // Điểm cắm của một thanh: vị trí mục tiêu lúc thanh rời vòng, hoặc vùng phía trước mặt.
  function strikePoint(index) {
    const goal = target();
    if (goal && Math.hypot(goal.x - cast.x, goal.y - cast.y) <= flyingSwordEffect.range * 1.3) return {x:goal.x, y:goal.y, key:goal.key};
    const spread = Math.sin(index * 2.4) * 16, forward = flyingSwordEffect.defaultReach + Math.cos(index * 1.7) * 10;
    return {x:cast.x + aim.x * forward - aim.y * spread, y:cast.y + aim.y * forward + aim.x * spread};
  }

  function launch(blade) {
    const start = ringSlot(cast, blade.index, cast.t);
    const point = strikePoint(blade.index);
    Object.assign(blade, {state:'fly', from:{x:start.x, y:start.y, z:start.z}, to:point, at:cast.t, key:point.key});
    cast.events.push({type:'launch', blade:blade.index, x:start.x, y:start.y, z:start.z, t:cast.t});
    cast.events.push({type:'mark', blade:blade.index, x:point.x, y:point.y, t:cast.t, until:cast.t + flight});
  }

  function fly(blade, targets, hooks) {
    const u = Math.min(1, (cast.t - blade.at) / flight);
    const {from, to} = blade;
    const e = u * u * .55 + u * .45;                         // lao thẳng một đường chéo, nhanh dần
    blade.x = from.x + (to.x - from.x) * e;
    blade.y = from.y + (to.y - from.y) * e;
    blade.z = Math.max(0, from.z * (1 - e));
    blade.trail.unshift({x:blade.x, y:blade.y, z:blade.z});
    if (blade.trail.length > 10) blade.trail.length = 10;
    if (u < 1) return;
    blade.state = 'stuck';
    blade.x = to.x; blade.y = to.y; blade.z = 0;
    const struck = targets.filter(candidate =>
      Math.hypot(candidate.x - to.x, candidate.y - to.y) <= flyingSwordEffect.hitRadius + (candidate.radius ?? 0));
    cast.events.push({type:'impact', blade:blade.index, x:to.x, y:to.y, z:0, t:cast.t, hit:struck.length > 0});
    for (const candidate of struck) hooks.hit?.(blade, candidate);
  }

  cast.update = (dt, targets = [], hooks = {}) => {
    cast.t += dt;
    for (const blade of cast.blades) {
      if (blade.state === 'ring') {
        if (cast.t >= flyingSwordTiming.launch(blade.index)) launch(blade);
        else { Object.assign(blade, ringSlot(cast, blade.index, cast.t)); continue; }
      }
      if (blade.state === 'fly') fly(blade, targets, hooks);
    }
    if (!cast.explosion && cast.t >= flyingSwordTiming.explosion) {
      const last = cast.blades[blades - 1].to;
      const caught = targets.filter(candidate =>
        Math.hypot(candidate.x - last.x, candidate.y - last.y) <= flyingSwordEffect.explosionRadius);
      cast.explosion = {x:last.x, y:last.y, t:cast.t};
      cast.events.push({type:'explosion', x:last.x, y:last.y, z:0, t:cast.t, hit:caught.length > 0});
      hooks.explode?.(cast.explosion, caught);
    }
  };
  // Vòng báo sớm: trong lúc kết kiếm luân, đánh dấu chỗ mục tiêu đang đứng (thanh đầu sẽ chốt ở đó nếu không chạy).
  cast.aimPoint = () => strikePoint(0);
  cast.busy = () => cast.t < flyingSwordTiming.busy;
  cast.done = () => cast.t >= flyingSwordTiming.life;
  return cast;
}

/** Mục tiêu tự ngắm khi chưa khóa: gần nhất trong tầm, lệch hướng nhìn không quá 70°. */
export function pickFlyingSwordTarget(origin, axis, candidates, range = flyingSwordEffect.range) {
  let best, bestDistance = Infinity;
  const length = Math.hypot(axis.x, axis.y) || 1;
  for (const candidate of candidates) {
    const dx = candidate.x - origin.x, dy = candidate.y - origin.y, distance = Math.hypot(dx, dy);
    if (distance > range || distance < 1) continue;
    const facing = (dx * axis.x + dy * axis.y) / (distance * length);
    if (facing < Math.cos(70 * Math.PI / 180)) continue;
    if (distance < bestDistance) { best = candidate; bestDistance = distance; }
  }
  return best;
}
