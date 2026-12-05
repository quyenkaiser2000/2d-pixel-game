import { getSpiritRootSkill } from '../skills/spirit-root-skills.js';

function root(id, name, role, talent) {
  return Object.freeze({id, name, role, talent:Object.freeze(talent), skill:getSpiritRootSkill(id)});
}

export const spiritRoots = Object.freeze([
  root('kim', 'Kim', 'Xuyên giáp', {
    id:'kim-cot', name:'Kim Cốt', description:'Ngưng linh lực thành phong mang, tăng khả năng xuyên phòng ngự.'
  }),
  root('moc', 'Mộc', 'Hồi phục', {
    id:'sinh-tuc', name:'Sinh Tức', description:'Hấp thu sinh khí để tăng hiệu quả hồi phục theo thời gian.'
  }),
  root('thuy', 'Thủy', 'Khống chế', {
    id:'thuy-mach', name:'Thủy Mạch', description:'Điều hòa kinh mạch để hồi Chân khí đều hơn.'
  }),
  root('hoa', 'Hỏa', 'Bộc phát', {
    id:'chich-tam', name:'Chích Tâm', description:'Tụ hỏa trong đan điền, khuếch đại sát thương lên mục tiêu đang bị thiêu đốt.'
  }),
  root('tho', 'Thổ', 'Chống chịu', {
    id:'thach-cot', name:'Thạch Cốt', description:'Ổn định thân thể, giảm sức đẩy lùi từ đòn nặng.'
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
  return profile?.awakened ? profile : rollSpiritRoots(roll);
}
