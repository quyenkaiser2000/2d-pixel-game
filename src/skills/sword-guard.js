/* Kiếm Khí Hộ Thể: duy trì tối đa 4 giây. Kỹ năng đầu tiên của người khác trúng mình
   bị chặn trọn cả lần thi triển đó (mọi nhát, mọi trạng thái, cả vụ nổ), rồi hộ thể vỡ. Chém thường (Kiếm Khí)
   không làm vỡ hộ thể. Không phản đòn. Máy chủ là bên quyết định đỡ; máy khách chỉ vẽ. */

export const swordGuardSkillId = 'kiem-khi-ho-the';

export const swordGuardEffect = Object.freeze({
  type:'sword-guard',
  duration:4
});

/** Hộ thể trên máy chủ: bật, đỡ một lần thi triển, và nhớ lần thi triển đã bị đỡ để chặn nốt các nhát còn lại. */
export function createGuardState() {
  return {since:0, until:0, blocked:new Map()};       // blocked: khóa lần thi triển -> hết hạn (ms)
}

export function raiseGuard(guard, now) {
  guard.since = now;
  guard.until = now + swordGuardEffect.duration * 1000;
}

/** Trả true nếu nhát của lần thi triển castKey bị đỡ (và tiêu hộ thể ở nhát đầu tiên). broke=true khi vừa vỡ. */
export function guardAgainst(guard, castKey, now) {
  for (const [key, expires] of guard.blocked) if (expires <= now) guard.blocked.delete(key);
  if (guard.blocked.has(castKey)) return {blocked:true, broke:false};
  if (guard.since > now || guard.until <= now) return {blocked:false, broke:false};
  guard.until = 0;
  guard.blocked.set(castKey, now + 8000);
  return {blocked:true, broke:true};
}
