import { cultivationTiers } from '../characters/cultivation-tiers.js';

export const skillSlotCount = 8;

const tierOrder = new Map(cultivationTiers.map(({id}, index) => [id, index]));

function isSkillSlot(slot) {
  return Number.isInteger(slot) && slot >= 1 && slot <= skillSlotCount;
}

export function createSkillBook(catalog, saved) {
  const skills = new Map(catalog.map(skill => [skill.id, skill]));
  const learned = new Set(catalog.filter(skill => skill.startsLearned).map(skill => skill.id));
  const fixedSkills = new Map(catalog
    .filter(skill => skill.kind === 'active' && isSkillSlot(skill.fixedSlot))
    .map(skill => [skill.fixedSlot, skill.id]));
  const slots = Array(skillSlotCount).fill(null);

  function canAssignSlot(slot) {
    return isSkillSlot(slot) && slot !== 1 && !fixedSkills.has(slot);
  }

  function canAssignSkill(id) {
    const skill = skills.get(id);
    return learned.has(id) && skill?.kind === 'active' && !isSkillSlot(skill.fixedSlot);
  }

  function placeFixedSkill(skill) {
    if (fixedSkills.get(skill.fixedSlot) === skill.id) slots[skill.fixedSlot - 1] = skill.id;
  }

  if (Array.isArray(saved?.learned)) {
    for (const id of saved.learned) if (skills.has(id)) learned.add(id);
  }
  for (const id of learned) placeFixedSkill(skills.get(id));
  if (Array.isArray(saved?.slots)) {
    for (let index = 0; index < slots.length; index++) {
      const id = saved.slots[index];
      if (canAssignSlot(index + 1) && canAssignSkill(id) && !slots.includes(id)) slots[index] = id;
    }
  }

  function canLearn(skill, tier) {
    if (!skill || learned.has(skill.id)) return false;
    const meetsTier = !skill.minTierId || tierOrder.get(tier?.id) >= tierOrder.get(skill.minTierId);
    return meetsTier && (skill.prerequisites ?? []).every(id => learned.has(id));
  }

  function entries(tier) {
    return catalog.map(skill => {
      const index = slots.indexOf(skill.id);
      return {
        skill,
        learned:learned.has(skill.id),
        slot:index === -1 ? null : index + 1,
        canLearn:canLearn(skill, tier)
      };
    });
  }

  function skillAt(slot) {
    return isSkillSlot(slot) ? skills.get(slots[slot - 1]) ?? null : null;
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
    return {learned:[...learned], slots:[...slots]};
  }

  return {entries, skillAt, canAssignSlot, assign, learn, snapshot};
}
