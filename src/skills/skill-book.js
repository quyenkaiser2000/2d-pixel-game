import { cultivationTiers } from '../characters/cultivation-tiers.js';

export const skillSlotCount = 8;

const tierOrder = new Map(cultivationTiers.map(({id}, index) => [id, index]));

function isSkillSlot(slot) {
  return Number.isInteger(slot) && slot >= 1 && slot <= skillSlotCount;
}

export function createSkillBook(catalog, saved, getRootIds = () => []) {
  const skills = new Map(catalog.map(skill => [skill.id, skill]));
  const learned = new Set(catalog.filter(skill => skill.startsLearned && !skill.requiredSpiritRoot).map(skill => skill.id));
  const fixedSkills = new Map(catalog
    .filter(skill => skill.kind === 'active' && isSkillSlot(skill.fixedSlot))
    .map(skill => [skill.fixedSlot, skill.id]));
  const slots = Array(skillSlotCount).fill(null);

  function canAssignSlot(slot) {
    return isSkillSlot(slot) && slot !== 1 && !fixedSkills.has(slot);
  }

  function isLearned(skill) {
    if (!skill) return false;
    return skill.requiredSpiritRoot ? getRootIds().includes(skill.requiredSpiritRoot) : learned.has(skill.id);
  }

  function canAssignSkill(id) {
    const skill = skills.get(id);
    return skill?.kind === 'active' && !isSkillSlot(skill.fixedSlot) && isLearned(skill);
  }

  function placeFixedSkill(skill) {
    if (fixedSkills.get(skill.fixedSlot) === skill.id) slots[skill.fixedSlot - 1] = skill.id;
  }

  if (Array.isArray(saved?.learned)) {
    for (const id of saved.learned) {
      const skill = skills.get(id);
      if (skill && !skill.requiredSpiritRoot) learned.add(id);
    }
  }
  for (const id of learned) placeFixedSkill(skills.get(id));
  if (Array.isArray(saved?.slots)) {
    for (let index = 0; index < slots.length; index++) {
      const id = saved.slots[index];
      if (canAssignSlot(index + 1) && canAssignSkill(id) && !slots.includes(id)) slots[index] = id;
    }
  }

  function canLearn(skill, tier) {
    if (!skill || skill.requiredSpiritRoot || isLearned(skill)) return false;
    const meetsTier = !skill.minTierId || tierOrder.get(tier?.id) >= tierOrder.get(skill.minTierId);
    return meetsTier && (skill.prerequisites ?? []).every(id => isLearned(skills.get(id)));
  }

  function entries(tier) {
    return catalog.map(skill => {
      const index = slots.indexOf(skill.id);
      return {
        skill,
        learned:isLearned(skill),
        slot:index === -1 ? null : index + 1,
        canLearn:canLearn(skill, tier)
      };
    });
  }

  function skillAt(slot) {
    const skill = isSkillSlot(slot) ? skills.get(slots[slot - 1]) : null;
    return isLearned(skill) ? skill : null;
  }

  function assign(slot, skillId) {
    if (!canAssignSlot(slot) || (skillId !== null && !canAssignSkill(skillId))) return false;
    const index = slot - 1;
    const displacedSkill = slots[index];
    if (displacedSkill === skillId) return false;
    const previousIndex = skillId === null ? -1 : slots.indexOf(skillId);
    if (previousIndex !== -1) slots[previousIndex] = displacedSkill;
    slots[index] = skillId;
    return true;
  }

  function learn(skillId, tier) {
    const skill = skills.get(skillId);
    if (!canLearn(skill, tier)) return false;
    learned.add(skillId);
    placeFixedSkill(skill);
    return true;
  }

  function snapshot() {
    const rootSkills = catalog.filter(skill => skill.requiredSpiritRoot && isLearned(skill));
    return {learned:[...learned, ...rootSkills.map(({id}) => id)], slots:slots.map((_, index) => skillAt(index + 1)?.id ?? null)};
  }

  return {entries, skillAt, canAssignSlot, assign, learn, snapshot};
}
