import { cultivationTiers } from '../characters/cultivation-tiers.js';
import { createSwordArchive } from './sword-archive.js';

export const skillSlotCount = 8;

const tierOrder = new Map(cultivationTiers.map(({id}, index) => [id, index]));

function isSkillSlot(slot) {
  return Number.isInteger(slot) && slot >= 1 && slot <= skillSlotCount;
}

export function createSkillBook(catalog, saved, {passiveLimit} = {}) {
  const skills = new Map(catalog.map(skill => [skill.id, skill]));
  const learned = new Set(catalog.filter(skill => skill.startsLearned).map(skill => skill.id));
  const fixedSkills = new Map(catalog
    .filter(skill => skill.kind === 'active' && isSkillSlot(skill.fixedSlot))
    .map(skill => [skill.fixedSlot, skill.id]));

  function canAssignSlot(slot) {
    return isSkillSlot(slot) && slot !== 1 && !fixedSkills.has(slot);
  }

  const hasLearned = id => learned.has(id);
  const isLearned = skill => Boolean(skill && hasLearned(skill.id));

  function canAssignSkill(id) {
    const skill = skills.get(id);
    return skill?.kind === 'active' && !isSkillSlot(skill.fixedSlot) && isLearned(skill);
  }

  function placeFixedSkill(skill, layout) {
    if (fixedSkills.get(skill.fixedSlot) === skill.id) layout[skill.fixedSlot - 1] = skill.id;
  }

  function normalizeSlots(source) {
    const layout = Array(skillSlotCount).fill(null);
    for (const id of learned) placeFixedSkill(skills.get(id), layout);
    if (Array.isArray(source)) {
      for (let index = 0; index < layout.length; index++) {
        const id = source[index];
        if (canAssignSlot(index + 1) && canAssignSkill(id) && !layout.includes(id)) layout[index] = id;
      }
    }
    return layout;
  }

  if (Array.isArray(saved?.learned)) {
    for (const id of saved.learned) {
      const skill = skills.get(id);
      if (skill) learned.add(id);
    }
  }
  let slots = normalizeSlots(saved?.slots);
  const sword = createSwordArchive(catalog, saved?.sword, {
    getSlots:() => slots.slice(),
    setSlots:layout => { slots = normalizeSlots(layout); },
    normalizeSlots,
    isLearned:hasLearned,
    passiveLimit
  });

  function canLearn(skill, tier) {
    if (!skill || isLearned(skill)) return false;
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
    placeFixedSkill(skill, slots);
    return true;
  }

  function snapshot() {
    const progress = {learned:[...learned], slots:slots.slice()};
    const archive = sword.snapshot();
    if (archive) progress.sword = archive;
    return progress;
  }

  return {entries, skillAt, canAssignSlot, assign, learn, hasLearned, sword, snapshot};
}
