import { getSpiritRootSkill } from '../skills/spirit-root-skills.js';

function root(id, name, role, talent) {
  return Object.freeze({id, name, role, talent:Object.freeze(talent), skill:getSpiritRootSkill(id)});
}

export const spiritRoots = Object.freeze([
  root('kim', 'Kim', 'Xuyên giáp', {
    id:'kim-cot', name:'Phá Giáp', description:'Đòn đánh bỏ qua 8% Phòng ngự của mục tiêu.'
  }),
  root('moc', 'Mộc', 'Sinh mệnh', {
    id:'sinh-tuc', name:'Sinh Tức', description:'Tăng 8% Máu tối đa.'
  }),
  root('thuy', 'Thủy', 'Tiết kiệm Chân khí', {
    id:'thuy-mach', name:'Hồi Lưu', description:'Giảm 8% Chân khí tiêu hao khi tung kỹ năng.'
  }),
  root('hoa', 'Hỏa', 'Bộc phát', {
    id:'chich-tam', name:'Cường Viêm', description:'Tăng 5% sát thương kỹ năng.'
  }),
  root('tho', 'Thổ', 'Chống chịu', {
    id:'thach-cot', name:'Hộ Thể', description:'Giảm 5% sát thương nhận từ đòn đánh.'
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

function profileWithRoots(rootIds) {
  return Object.freeze({awakened:rootIds.length > 0, rootIds:Object.freeze(rootIds)});
}

export function createSpiritRootProfile(saved) {
  const rootIds = saved?.awakened === true && Array.isArray(saved.rootIds)
    ? [...new Set(saved.rootIds.filter(id => rootsById.has(id)))]
    : [];
  return profileWithRoots(rootIds);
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
  if (!getSpiritRoot(id) || player.tier.realmId === 'pham-nhan' || !player.spiritRoots.awakened ||
      player.spiritRoots.rootIds.includes(id)) return false;
  const practice = player.cultivation.initiation;
  if (!(practice.rootFragments >= spiritRootUnlockCost)) return false;
  player.setSpiritRootProfile({awakened:true,rootIds:[...player.spiritRoots.rootIds,id]});
  practice.rootFragments -= spiritRootUnlockCost;
  (practice.rootTiers ??= {})[id] = 1;
  (practice.rootProgress ??= {})[id] = 0;
  return true;
}

export function spiritRootCombatEffects(profile) {
  const ids = profile?.rootIds;
  if (!ids?.length) return {};
  const effects = {};
  if (ids.includes('kim')) effects.armorPenetration = .08;
  if (ids.includes('moc')) effects.bonusMaxHp = .08;
  if (ids.includes('thuy')) effects.qiCostReduction = .08;
  if (ids.includes('hoa')) effects.skillDamageBonus = .05;
  if (ids.includes('tho')) effects.hitDamageReduction = .05;
  return effects;
}
