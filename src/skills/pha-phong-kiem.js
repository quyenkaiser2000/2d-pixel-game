export const phaPhongKiemEffect = Object.freeze({
  windup:.075,
  duration:.32,
  distance:116,
  passDistance:24,
  bladeReach:26,
  lane:9,
  damageMultiplier:1.15
});

export const phaPhongKiemSkill = Object.freeze({
  id:'tang-phong-bo',
  name:'Phá Phong Kiếm',
  kind:'active',
  gradeLabel:'Hoàng giai Hạ cấp',
  icon:'tang-phong-bo',
  action:'sword-lunge',
  qiCost:6,
  cooldown:4,
  description:'Hạ người, chĩa mũi kiếm về phía trước rồi lao thẳng theo hướng nhắm. Trượt qua mục tiêu đang khóa trong tầm ' +
    'và đâm trúng mỗi mục tiêu trên đường lao một lần. Vật cản chặn đường lao. Có thể nhấn Kiếm Khí để nối đòn khi dừng lại.',
  damageStages:Object.freeze([
    Object.freeze({name:'Đâm lướt', damageMultiplier:phaPhongKiemEffect.damageMultiplier})
  ])
});

export function swordLungeHits(from, to, axis, target, extra=0) {
  const dx=target.x-from.x, dy=target.y-from.y;
  const forward=dx*axis.x+dy*axis.y;
  const travel=(to.x-from.x)*axis.x+(to.y-from.y)*axis.y;
  const lateral=dx*axis.y-dy*axis.x;
  return travel>0 && forward>=0 && forward<=travel+phaPhongKiemEffect.bladeReach+extra &&
    Math.abs(lateral)<=phaPhongKiemEffect.lane+extra;
}
