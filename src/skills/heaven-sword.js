const baseProfile = Object.freeze({
  rank:1,
  range:160,
  defaultReach:102,
  releaseAt:.52,
  fallAt:.42,
  impactAt:.88,
  shockAt:1.02,
  life:2.28,
  scale:1,
  height:235,
  // Vùng đánh là hình elip nằm trên mặt sàn: bán kính ngang, còn chiều dọc nhân tilt như sàn Tông Môn.
  innerRadius:41,
  radius:82,
  tilt:.64,
  fractures:9,
  intensity:1,
  impactMultiplier:5.2,
  shockMultiplier:2.6
});

// New cultivation ranks can add a complete profile here. Both the simulation and the
// renderer read the selected profile from the cast, so it stays fixed during flight.
const profiles = Object.freeze([baseProfile]);

export function getHeavenSwordProfile(rank = 1) {
  return profiles[rank-1] ?? baseProfile;
}

export const heavenSwordSkill = Object.freeze({
  id:'thien-kiem-liet-dia', name:'Thiên Kiếm Liệt Địa', kind:'active',
  icon:'thien-kiem-liet-dia', action:'heaven-sword', qiCost:24, cooldown:15,
  effect:baseProfile,
  description:'Kéo để chọn điểm đại kiếm giáng xuống. Khi đang khóa mục tiêu trong tầm, bấm nhanh để đánh vào vị trí của mục tiêu lúc xuất chiêu. ' +
    'Đại kiếm chém vùng tâm, rồi mặt đất rạn ra tạo sóng xung kích ở vành ngoài. Mỗi mục tiêu chỉ chịu sát thương một lần.',
  damageStages:Object.freeze([
    Object.freeze({name:'Thiên Kiếm', damageMultiplier:baseProfile.impactMultiplier, description:'Đại kiếm cắm xuống tâm trận.'}),
    Object.freeze({name:'Liệt Địa', damageMultiplier:baseProfile.shockMultiplier, description:'Sóng chấn động quét vành ngoài.'})
  ])
});

export function heavenSwordSeed(x,y) {
  return (Math.imul(Math.round(x*10),73856093)^Math.imul(Math.round(y*10),19349663)) >>> 0 || 1;
}

// The same damage windows and eligibility rules apply in PvE and on the PvP server.
export function advanceHeavenSword(cast, age, getTargets, hit) {
  const {profile} = cast;
  if (age < profile.impactAt || cast.shocked) return Boolean(cast.shocked);
  const struck = cast.struck ??= new Set();
  function strike(isShock, damageMultiplier) {
    const stage = {damageMultiplier, isShock};
    for (const target of getTargets()) {
      if (struck.has(target.key)) continue;
      const distance = Math.hypot(target.x-cast.x,(target.y-cast.y)/(profile.tilt ?? 1));
      const inside = isShock ? distance>profile.innerRadius && distance<=profile.radius : distance<=profile.innerRadius;
      if (!inside) continue;
      struck.add(target.key);
      hit(target,stage);
    }
  }
  if (!cast.impacted) {
    cast.impacted = true;
    strike(false,profile.impactMultiplier);
  }
  if (age < profile.shockAt) return false;
  cast.shocked = true;
  strike(true,profile.shockMultiplier);
  return true;
}
