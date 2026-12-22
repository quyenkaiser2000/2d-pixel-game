/* Hoành Tảo Thiên Quân: vung cự kiếm quét ngang một hình quạt trước mặt, trúng ai thì choáng người đó, trừ boss.
   Thay cho Kim Lang Phệ và giữ nguyên id của chiêu cũ, để người đã học không mất chiêu, ô phím và độ thông thạo. */
export const swordSweepEffect = Object.freeze({
  type:'sword-sweep',
  radius:135,            // bán kính ngang, chiều dọc nhân tilt theo mặt sàn
  tilt:.64,
  halfAngle:Math.PI/3,   // quạt mở 120 độ
  swingAt:.46,
  strikeAt:.55,
  swingEnd:.63,
  recoveryAt:.80,
  life:1.25,
  stunMs:1000,
  damageMultiplier:3.4
});

export const swordSweepSkill = Object.freeze({
  id:'kim-lang-phe',
  name:'Hoành Tảo Thiên Quân',
  kind:'active',
  icon:'hoanh-tao-thien-quan',
  action:'sword-sweep',
  qiCost:24,
  cooldown:14,
  effect:swordSweepEffect,
  description:`Tụ kiếm khí thành cự kiếm rồi quét ngang hình quạt 120 độ trước mặt, tầm ${swordSweepEffect.radius}. Kéo để chọn hướng, hoặc bấm nhanh để quét về mục tiêu đang khóa. Mọi mục tiêu trong quạt chịu sát thương một lần và choáng ${swordSweepEffect.stunMs/1000} giây. Boss không bị choáng. Hộ thể đỡ được.`,
  damageStages:Object.freeze([
    Object.freeze({name:'Quét ngang', damageMultiplier:swordSweepEffect.damageMultiplier,
      description:'Một lần trên mỗi mục tiêu trong hình quạt.'})
  ])
});

// Góc của hướng quét tính trên mặt sàn, sau khi trải phẳng độ nghiêng.
export const sweepAngle = axis => Math.atan2(axis.y/swordSweepEffect.tilt,axis.x);

/** Một điểm có nằm trong hình quạt không. extraRadius là bán kính thân mục tiêu. */
export function swordSweepContains(origin, axis, target, extraRadius=0) {
  const {radius,tilt,halfAngle} = swordSweepEffect;
  const dx = target.x-origin.x, dy = (target.y-origin.y)/tilt, distance = Math.hypot(dx,dy);
  if (distance>radius+extraRadius) return false;
  if (distance<=14+extraRadius) return true;       // sát người thì không lọt qua kẽ quạt
  const turn = Math.atan2(dy,dx)-sweepAngle(axis);
  return Math.abs(Math.atan2(Math.sin(turn),Math.cos(turn)))<=halfAngle+Math.asin(Math.min(1,extraRadius/distance));
}

export function advanceSwordSweep(cast, age, onStrike) {
  if (cast.struck || age<swordSweepEffect.strikeAt) return;
  cast.struck = true;
  onStrike();
}
