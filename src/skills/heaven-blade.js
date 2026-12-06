/* Thiên Kiếm Trảm: 46 thanh kiếm từ bốn phía bay về hội tụ trên đầu người thi triển thành một cự kiếm,
   cự kiếm ngả ra sau lấy đà rồi bổ xuống một dải thẳng phía trước, dải đất nổ nối tiếp từ gần ra xa.
   Ai đứng trong dải lúc kiếm chém trúng: 280% Tấn công, nửa gần người thi triển thêm 20%.
   File này chỉ có luật và thời gian, dùng chung cho người chơi, người khác trong map và máy chủ. */

export const heavenBladeSkillId = 'thien-kiem-tram';

export const heavenBladeEffect = Object.freeze({
  type:'heaven-blade',
  swords:46,
  length:170,             // dải chém dài
  halfWidth:15,           // dải chém rộng 30
  multiplier:2.8,
  nearBonus:.2,           // nửa gần thêm 20%
  gather:.55,             // kiếm bay về hội tụ
  raise:.28,              // cự kiếm thành hình, ngả ra sau lấy đà
  swing:.14               // bổ xuống
});

const {gather, raise, swing} = heavenBladeEffect;

export const heavenBladeTiming = Object.freeze({
  gather,
  raised:gather + raise,
  strike:gather + raise + swing,          // lúc kiếm chạm đất và trừ máu
  busy:gather + raise + swing + .08,      // người thi triển đứng vận chiêu tới lúc này
  ripple:.28,                             // dải nổ chạy từ gần ra xa
  life:gather + raise + swing + 1.7
});

export function heavenBladeLockEnd(cast) {
  if (!cast.pvp) return heavenBladeTiming.busy;
  return heavenBladeTiming.strike + (cast.result === 'hit' ? .14 : .34);
}

/** Hướng chém (vectơ đơn vị) từ mục tiêu đang khóa hoặc hướng nhìn. */
export function heavenBladeAim(origin, facing, target) {
  const dx = target ? target.x - origin.x : facing.x, dy = target ? target.y - origin.y : facing.y;
  const length = Math.hypot(dx, dy) || 1;
  return {x:dx / length, y:dy / length};
}

/** Một điểm có nằm trong dải chém không, và hệ số sát thương ở đó (0 nếu ngoài dải). */
export function heavenBladeMultiplier(origin, aim, point, slack = 0) {
  const dx = point.x - origin.x, dy = point.y - origin.y;
  const along = dx * aim.x + dy * aim.y, across = Math.abs(-dx * aim.y + dy * aim.x);
  const {length, halfWidth, multiplier, nearBonus} = heavenBladeEffect;
  if (along < -6 || along > length + slack || across > halfWidth + slack) return 0;
  return along <= length / 2 ? multiplier + nearBonus : multiplier;
}

/**
 * Một lần thi triển. options: {x, y, aim:{x,y}, id, owner}.
 * update(dt, targets, hooks): targets là {key, x, y}; hooks.strike(target, multiplier) một lần lúc chém trúng.
 */
export function createHeavenBladeCast({x, y, aim, id = 0, owner = 'local'}) {
  const cast = {id, owner, x, y, aim:{x:aim.x, y:aim.y}, t:0, events:[], struck:false};
  cast.update = (dt, targets = [], hooks = {}) => {
    cast.t += dt;
    if (!cast.struck && cast.t >= heavenBladeTiming.strike) {
      cast.struck = true;
      cast.events.push({type:'strike', t:heavenBladeTiming.strike, x:cast.x, y:cast.y});
      for (const target of targets) {
        const multiplier = heavenBladeMultiplier(cast, cast.aim, target);
        if (multiplier > 0) hooks.strike?.(target, multiplier);
      }
    }
  };
  cast.busy = () => cast.t < heavenBladeLockEnd(cast);
  cast.done = () => cast.t >= heavenBladeTiming.life;
  return cast;
}
