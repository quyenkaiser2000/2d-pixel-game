// Trận nằm trên mặt sàn: bán kính ngang, chiều dọc nhân tilt.
export const moonSwordTilt = .64;
const outer = 120, inner = 55;
export const moonSwordSweepStages = Object.freeze([.60, .84, 1.08].map((at, index) => Object.freeze({
  name:`Khai Nguyệt · Nhịp ${index+1}`, at, inner, outer, damageMultiplier:.60,
  description:'Kiếm xoay sát thương ở vành ngoài.'
})));
export const moonSwordRecallStage = Object.freeze({
  name:'Quy Tâm', at:1.58, inner:0, outer:inner, damageMultiplier:2.40,
  description:'Sáu kiếm tụ lại, chém vùng tâm.'
});
export const moonSwordVolley = Object.freeze({
  name:'Tản Kiếm', at:moonSwordRecallStage.at, duration:.26, inner, reach:145, lane:15, damageMultiplier:.90,
  description:'Sáu kiếm bay tỏa ra. Mỗi mục tiêu chỉ trúng một lần ở pha này.'
});
export const moonSwordBladeAxes = Object.freeze(Array.from({length:6}, (_, i) => {
  const angle = i*Math.PI/3;
  return Object.freeze({x:Math.cos(angle), y:Math.sin(angle)});
}));
export const moonSwordLife = 2.03;

const pulses = [...moonSwordSweepStages, moonSwordRecallStage];

export const moonSwordSkill = Object.freeze({
  id:'luong-nghi-hoi-kiem', name:'Lưỡng Nghi Hồi Kiếm', kind:'active',
  icon:'luong-nghi-hoi-kiem', action:'moon-sword', qiCost:16, cooldown:9,
  description:'Dựng sáu kiếm quanh vị trí thi triển. Kiếm xoay và chém vành ngoài 3 nhịp, thu lại chém vùng tâm, rồi phóng ra sáu hướng. Có thể di chuyển khi kiếm xoay. Tâm trận giữ nguyên.',
  damageStages:Object.freeze([...pulses, moonSwordVolley])
});

function inPulse(cast, point, stage) {
  const distance = Math.hypot(point.x - cast.x, (point.y - cast.y) / moonSwordTilt);
  return distance < stage.outer && distance >= stage.inner;
}

function inVolley(cast, point, start, end) {
  const dx = point.x - cast.x, dy = (point.y - cast.y) / moonSwordTilt;
  return moonSwordBladeAxes.some(axis => {
    const forward = dx*axis.x + dy*axis.y;
    const sideways = dx*axis.y - dy*axis.x;
    return forward >= start && forward <= end && Math.abs(sideways) <= moonSwordVolley.lane;
  });
}

// Shared by PvE and the PvP server. Return true when all damage windows are closed.
export function advanceMoonSword(cast, age, getTargets, hit) {
  while (cast.stage < pulses.length && age >= pulses[cast.stage].at) {
    const stage = pulses[cast.stage++];
    const struck = new Set();
    for (const target of getTargets()) {
      if (struck.has(target.key) || !inPulse(cast,target,stage)) continue;
      struck.add(target.key);
      hit(target,stage);
    }
  }

  const {at,duration,reach,inner} = moonSwordVolley;
  const front = Math.min(reach, reach * (age-at) / duration);
  if (front < inner || cast.volleyFront === reach) return cast.volleyFront === reach;
  const start = cast.volleyFront ?? inner;
  cast.volleyFront = front;
  const struck = cast.volleyHits ??= new Set();
  for (const target of getTargets()) {
    if (struck.has(target.key) || !inVolley(cast,target,start,front)) continue;
    struck.add(target.key);
    hit(target,moonSwordVolley);
  }
  return front === reach;
}
