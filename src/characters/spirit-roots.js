import { perfectedTier, qiRefiningTier } from './cultivation-tiers.js';
import { fusionOf } from './dao-co.js';

function root(id, name, role, talent) {
  return Object.freeze({id, name, role, talent:Object.freeze(talent)});
}

export const spiritRoots = Object.freeze([
  root('kim', 'Kim', 'Xuyên giáp', {
    id:'kim-cot', name:'Kim Cốt', description:'Đòn trực tiếp xuyên một phần Phòng ngự của mục tiêu. Có lợi khi đánh kẻ địch giáp dày.'
  }),
  root('moc', 'Mộc', 'Hồi phục', {
    id:'sinh-tuc', name:'Sinh Tức', description:'Hồi Máu chậm trong giao tranh và tăng tốc hồi Máu khi ngồi thiền.'
  }),
  root('thuy', 'Thủy', 'Hồi Chân khí', {
    id:'thuy-mach', name:'Thủy Mạch', description:'Hồi Chân khí tự nhiên nhanh hơn sau 3 giây không tiêu Chân khí.'
  }),
  root('hoa', 'Hỏa', 'Bộc phát', {
    id:'chich-tam', name:'Chích Tâm', description:'Tăng sát thương nhịp trực tiếp đầu tiên của mỗi đòn lên mục tiêu đang có từ 70% Máu trở lên.'
  }),
  root('tho', 'Thổ', 'Chống chịu', {
    id:'thach-cot', name:'Thạch Cốt', description:'Giảm sát thương nhận vào sau khi tính Phòng ngự, trước khi tính lớp giáp bảo hộ.'
  })
]);

export const spiritRootColors = Object.freeze({
  kim:'#f3d68c', moc:'#b0e49e', thuy:'#98e4fa', hoa:'#ffad90', tho:'#e5bb8f'
});

export const spiritRootOdds = Object.freeze([
  {count:1, chance:70},
  {count:2, chance:23},
  {count:3, chance:6},
  {count:4, chance:.9},
  {count:5, chance:.1}
].map(Object.freeze));

const rootsById = new Map(spiritRoots.map(entry => [entry.id, entry]));

export function getSpiritRoot(id) {
  return rootsById.get(id);
}

function profileWithRoots(rootIds, primaryId, convergenceAwakened) {
  const awakened = rootIds.length > 0;
  const primary = rootIds.includes(primaryId) ? primaryId : rootIds[0];
  return Object.freeze({awakened, rootIds:Object.freeze(rootIds), ...(awakened && {primaryId:primary}),
    ...(convergenceAwakened && rootIds.length===spiritRoots.length && {convergenceAwakened:true})});
}

export function createSpiritRootProfile(saved) {
  const rootIds = saved?.awakened === true && Array.isArray(saved.rootIds)
    ? [...new Set(saved.rootIds.filter(id => rootsById.has(id)))]
    : [];
  return profileWithRoots(rootIds, saved?.primaryId, saved?.convergenceAwakened === true);
}

export function awakenConvergence(player) {
  const profile=player.spiritRoots;
  if (!profile?.awakened || profile.rootIds.length!==spiritRoots.length || profile.convergenceAwakened || fusionOf(player)) return false;
  player.setSpiritRootProfile({...profile,convergenceAwakened:true});
  return true;
}

export function withPrimarySpiritRoot(profile, id) {
  if (!profile?.awakened || !profile.rootIds.includes(id) || profile.primaryId === id) return profile;
  return profileWithRoots(profile.rootIds, id, profile.convergenceAwakened);
}

function rollRootCount(value) {
  let threshold = 0;
  for (const {count, chance} of spiritRootOdds) {
    // Sum whole basis points before converting to the range of Math.random.
    threshold += Math.round(chance * 100);
    if (value < threshold / 10000) return count;
  }
  return spiritRoots.length;
}

export function rollSpiritRoots(roll = Math.random) {
  const count = rollRootCount(roll());
  const remaining = spiritRoots.map(({id}) => id);
  const rootIds = Array.from({length:count}, () => {
    const index = Math.min(remaining.length - 1, Math.floor(roll() * remaining.length));
    return remaining.splice(index, 1)[0];
  });
  return profileWithRoots(rootIds);
}

export function awakenSpiritRoots(profile, roll = Math.random) {
  return profile?.awakened ? profile : typeof roll === 'string' ? createSpiritRootProfile({awakened:true,rootIds:[roll]}) : rollSpiritRoots(roll);
}

export const spiritRootUnlockCost = 3;

export function unlockSpiritRoot(player, id) {
  // Sau Trúc Cơ, hành mới phải dung hợp vào Đạo Cơ (dao-fusion.js) và tốn hơn.
  if (!getSpiritRoot(id) || player.tier.realmId === 'pham-nhan' || player.tier.realmId === 'truc-co' || !player.spiritRoots.awakened ||
      player.spiritRoots.rootIds.includes(id)) return false;
  const practice = player.cultivation.initiation;
  if (!(practice.rootFragments >= spiritRootUnlockCost)) return false;
  player.setSpiritRootProfile({...player.spiritRoots,rootIds:[...player.spiritRoots.rootIds,id]});
  practice.rootFragments -= spiritRootUnlockCost;
  (practice.rootTiers ??= {})[id] = 1;
  (practice.rootProgress ??= {})[id] = 0;
  // Có căn mới ở tầng 1 thì không còn Viên Mãn.
  if (player.tier === perfectedTier) player.tier = qiRefiningTier(9);
  return true;
}
