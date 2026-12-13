import {masteryThresholds, swordPassives} from './sword-study.js';
import {swordForms, swordFormThreshold} from './sword-forms.js';

export const dailyTrainingLimit = 30;
const dayOffset = 7 * 60 * 60 * 1000; // Cùng giờ đổi ngày với lượt vào bí cảnh.
export function trainingDay(now = Date.now()) {
  if (!Number.isFinite(now)) return;
  const date = new Date(now + dayOffset);
  if (Number.isFinite(date.getTime())) return date.toISOString().slice(0, 10);
}

const passiveIds = new Set(swordPassives.map(skill => skill.id));
const passiveCount = 3;
const presetCount = 3;
const isPreset = index => Number.isInteger(index) && index >= 0 && index < presetCount;
const isPassiveSlot = slot => Number.isInteger(slot) && slot >= 1 && slot <= passiveCount;
const pointsUpTo = (value, limit) => Number.isSafeInteger(value) && value > 0 ? Math.min(value, limit) : 0;
const maxXP = masteryThresholds.at(-1);
const saveForms = forms => forms.size ? {forms:Object.fromEntries(forms)} : {};

function readTraining(record) {
  const day = record?.day;
  if (typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day) && trainingDay(Date.parse(day)) === day) {
    return {day, points:pointsUpTo(record.points, dailyTrainingLimit)};
  }
  return {day:trainingDay(), points:0};
}

export function createSwordArchive(catalog, saved, {getSlots, setSlots, normalizeSlots, isLearned}) {
  const activeIds = new Set(catalog.filter(skill => skill.kind === 'active').map(skill => skill.id));
  const enabled = activeIds.has('kiem-khi');
  if (!enabled) saved = undefined;
  const learned = new Set();
  if (Array.isArray(saved?.learned)) {
    for (const id of saved.learned) if (passiveIds.has(id)) learned.add(id);
  }
  const mastery = new Map();
  // Confirmed combat points are a subset of mastery, tracked apart from daily post training.
  const confirmed = new Map();
  for (const id of activeIds) {
    const points = pointsUpTo(saved?.mastery?.[id], maxXP);
    if (!points || !isLearned(id)) continue;
    mastery.set(id, points);
    const combat = pointsUpTo(saved?.confirmed?.[id], points);
    if (combat) confirmed.set(id, combat);
  }
  const training = readTraining(saved?.training);

  function allowsForm(id, form) {
    return mastery.get(id) >= swordFormThreshold && swordForms(id).some(choice => choice.id === form);
  }

  function readForms(source) {
    const choices = new Map();
    if (source) for (const id of mastery.keys()) {
      if (allowsForm(id, source[id])) choices.set(id, source[id]);
    }
    return choices;
  }

  let forms = readForms(saved?.forms);
  function selectForm(id, form) {
    if (form === null) return forms.delete(id);
    if (forms.get(id) === form || !allowsForm(id, form)) return false;
    forms.set(id, form);
    return true;
  }

  function passiveSlots(ids) {
    const result = Array(passiveCount).fill(null);
    if (Array.isArray(ids)) {
      for (let i=0; i<result.length; i++) {
        const id = ids[i];
        if (learned.has(id) && !result.includes(id)) result[i] = id;
      }
    }
    return result;
  }
  let passives = passiveSlots(saved?.passives);
  let preset = isPreset(saved?.preset) ? saved.preset : 0;
  // The current layout lives in skills.slots, sword.passives and sword.forms.
  // Only inactive presets own a second set of slots.
  const presets = Array.from({length:presetCount}, (_, index) => {
    const layout = Array.isArray(saved?.presets) && saved.presets[index];
    if (index === preset || !Array.isArray(layout?.slots)) return null;
    return {slots:normalizeSlots(layout.slots), passives:passiveSlots(layout.passives), forms:readForms(layout.forms)};
  });

  function switchPreset(index) {
    if (!enabled || !isPreset(index) || index === preset) return false;
    presets[preset] = {slots:getSlots(), passives:passives.slice(), forms:new Map(forms)};
    const next = presets[index];
    // First use copies the current layout, so all equipped skills stay usable.
    if (next) {
      setSlots(next.slots);
      passives = next.passives;
      forms = next.forms;
    }
    presets[index] = null;
    preset = index;
    return true;
  }

  function learnPassive(id) {
    if (!enabled || !passiveIds.has(id) || learned.has(id)) return false;
    learned.add(id);
    return true;
  }

  function assignPassive(slot, id) {
    if (!isPassiveSlot(slot) || (id !== null && !learned.has(id))) return false;
    const index = slot - 1;
    if (passives[index] === id) return false;
    const previous = id === null ? -1 : passives.indexOf(id);
    if (previous !== -1) passives[previous] = passives[index];
    passives[index] = id;
    return true;
  }

  function trainingLeft(now) {
    const day = trainingDay(now);
    if (!day) return 0;
    return dailyTrainingLimit - (training.day === day ? training.points : 0);
  }

  function award(id, points, onPost = false, now = Date.now()) {
    if (!enabled || !activeIds.has(id) || !isLearned(id) || typeof onPost !== 'boolean') return 0;
    const current = mastery.get(id) ?? 0;
    let gain = pointsUpTo(points, maxXP - current);
    if (onPost) {
      const left = trainingLeft(now);
      gain = Math.min(gain, left);
      if (gain) {
        training.day = trainingDay(now);
        training.points = dailyTrainingLimit - left + gain;
      }
    }
    if (gain) {
      mastery.set(id, current + gain);
      if (!onPost) confirmed.set(id, (confirmed.get(id) ?? 0) + gain);
    }
    return gain;
  }

  function snapshot() {
    if (!mastery.size && !learned.size && !training.points && !preset && !presets.some(Boolean)) return;
    return {
      mastery:Object.fromEntries(mastery), training:{...training},
      ...(confirmed.size ? {confirmed:Object.fromEntries(confirmed)} : {}),
      learned:[...learned], passives:passives.slice(), preset, ...saveForms(forms),
      presets:presets.map(layout => layout && {
        slots:layout.slots.slice(), passives:layout.passives.slice(), ...saveForms(layout.forms)
      })
    };
  }

  return {
    get preset() { return preset; },
    switchPreset, selectForm, learnPassive, assignPassive, award, trainingLeft, snapshot,
    form:id => forms.get(id) ?? null,
    hasLearned:id => learned.has(id),
    equipped:id => learned.has(id) && passives.includes(id),
    passiveAt:slot => isPassiveSlot(slot) ? passives[slot - 1] : null,
    xp:id => mastery.get(id) ?? 0,
    confirmed:id => confirmed.get(id) ?? 0
  };
}
