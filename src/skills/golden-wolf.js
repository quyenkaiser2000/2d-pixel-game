export const goldenWolfEffect = Object.freeze({
  type:'golden-wolf',
  range:160,
  defaultReach:98,
  radius:56,
  riseAt:.22,
  openAt:.55,
  biteAt:.76,
  recoveryAt:.92,
  sinkAt:.96,
  life:1.38,
  knockdownMs:650,
  damageMultiplier:2.25
});

export const goldenWolfSkill = Object.freeze({
  id:'kim-lang-phe',
  name:'Kim Lang Phệ',
  kind:'active',
  icon:'kim-lang-phe',
  action:'golden-wolf',
  qiCost:24,
  cooldown:14,
  effect:goldenWolfEffect,
  description:`Kéo để đặt pháp trận bán kính ${goldenWolfEffect.radius} trong tầm ${goldenWolfEffect.range}, hoặc bấm nhanh để nhắm mục tiêu đang khóa. Kim Lang trồi lên và đớp thẳng lên trời. Mọi mục tiêu còn trong vòng lúc hàm khép chịu sát thương một lần. Trong PvP, đối thủ trúng đòn bị hất ngã và choáng ${String(goldenWolfEffect.knockdownMs/1000).replace('.',',')} giây. Hộ thể đỡ được.`,
  damageStages:Object.freeze([
    Object.freeze({name:'Kim Lang đớp', damageMultiplier:goldenWolfEffect.damageMultiplier,
      description:'Một lần trên mỗi mục tiêu trong vòng khi hàm khép.'})
  ])
});

export function goldenWolfContains(center, target, extraRadius=0) {
  return Math.hypot(target.x-center.x,target.y-center.y) <= goldenWolfEffect.radius + extraRadius;
}

export function advanceGoldenWolf(cast, age, onBite) {
  if (cast.bitten || age < goldenWolfEffect.biteAt) return;
  cast.bitten = true;
  onBite();
}
