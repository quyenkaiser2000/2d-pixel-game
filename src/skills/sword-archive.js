import {masteryThresholds, swordPassives} from './sword-study.js';
import {swordForms, swordFormThreshold} from './sword-forms.js';
import {isSwordDao, swordDefenseSkills} from './sword-dao.js';
import {cultivationPoints} from './skill-grades.js';

export const dailyTrainingLimit = 30;
const dayOffset = 7 * 60 * 60 * 1000; // Cùng giờ đổi ngày với lượt vào bí cảnh.
export function trainingDay(now = Date.now()) {
  if (!Number.isFinite(now)) return;
  const date = new Date(now + dayOffset);
  if (Number.isFinite(date.getTime())) return date.toISOString().slice(0, 10);
}

const passiveIds = new Set(swordPassives.map(skill => skill.id));
const maxPassives = 4;
/** Số ô tâm pháp theo cảnh giới: Luyện Khí 3 ô, từ Trúc Cơ (hơn 10 điểm tu vi) có ô thứ 4. */
export const passiveSlotCount = tier => cultivationPoints(tier) > 10 ? maxPassives : maxPassives - 1;
export const swordPresetCount = 3;
const isPreset = index => Number.isInteger(index) && index >= 0 && index < swordPresetCount;
const pointsUpTo = (value, limit) => Number.isSafeInteger(value) && value > 0 ? Math.min(value, limit) : 0;
const maxXP = masteryThresholds.at(-1);
const saveForms = forms => forms.size ? {forms:Object.fromEntries(forms)} : {};
const readDao = id => isSwordDao(id) ? id : null;
const saveDao = dao => dao ? {dao} : {};

function readTraining(record) {
  const day = record?.day;
  if (typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day) && trainingDay(Date.parse(day)) === day) {
    return {day, points:pointsUpTo(record.points, dailyTrainingLimit)};
  }
  return {day:trainingDay(), points:0};
}

// passiveLimit đọc lại mỗi lần dùng: đột phá Trúc Cơ xong là có ô mới ngay, không phải nạp lại sổ.
export function createSwordArchive(catalog, saved, {getSlots, setSlots, normalizeSlots, isLearned, passiveLimit = () => maxPassives - 1}) {
  const isPassiveSlot = slot => Number.isInteger(slot) && slot >= 1 && slot <= passiveLimit();
  const openPassives = list => list.slice(0, passiveLimit());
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

  let forms, passives, dao, preset, presets;
  function selectForm(id, form) {
    if (form === null) return forms.delete(id);
    if (forms.get(id) === form || !allowsForm(id, form)) return false;
    forms.set(id, form);
    return true;
  }

  function passiveSlots(ids) {
    const result = Array(maxPassives).fill(null);
    if (Array.isArray(ids)) {
      for (let i=0; i<result.length; i++) {
        const id = ids[i];
        if (learned.has(id) && !result.includes(id)) result[i] = id;
      }
    }
    return result;
  }
  function setDao(id) {
    if (!enabled || id === dao || (id !== null && !isSwordDao(id))) return false;
    dao = id;
    return true;
  }
  // The current layout lives in skills.slots, sword.passives, sword.forms and sword.dao.
  // Only inactive presets own a second set of slots.
  function readLayouts(source) {
    forms = readForms(source?.forms);
    passives = passiveSlots(source?.passives);
    dao = readDao(source?.dao);
    preset = isPreset(source?.preset) ? source.preset : 0;
    presets = Array.from({length:swordPresetCount}, (_, index) => {
      const layout = Array.isArray(source?.presets) && source.presets[index];
      if (index === preset || !Array.isArray(layout?.slots)) return null;
      return {slots:normalizeSlots(layout.slots), passives:passiveSlots(layout.passives), forms:readForms(layout.forms), dao:readDao(layout.dao)};
    });
  }
  readLayouts(saved);

  // Có thể vừa vào giao chiến khi yêu cầu đổi bộ tới máy chủ. Khôi phục bố trí
  // đã duyệt mà không ghi đè các điểm thông thạo vừa nhận trong lúc chờ.
  function restoreLayout(skills) {
    if (!enabled || !Array.isArray(skills?.slots)) return false;
    setSlots(skills.slots);
    readLayouts(skills.sword);
    return true;
  }

  function switchPreset(index) {
    if (!enabled || !isPreset(index) || index === preset) return false;
    presets[preset] = {slots:getSlots(), passives:passives.slice(), forms:new Map(forms), dao};
    const next = presets[index];
    // First use copies the current layout, so all equipped skills stay usable.
    if (next) {
      setSlots(next.slots);
      passives = next.passives;
      forms = next.forms;
      dao = next.dao;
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
      // Cọc gỗ không thể đánh trả. Chiêu đỡ đòn chỉ tính điểm thực chiến.
      if (swordDefenseSkills.includes(id)) return 0;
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
    if (!mastery.size && !learned.size && !training.points && !preset && !presets.some(Boolean) && !dao) return;
    return {
      mastery:Object.fromEntries(mastery), training:{...training},
      ...(confirmed.size ? {confirmed:Object.fromEntries(confirmed)} : {}),
      learned:[...learned], passives:openPassives(passives), preset, ...saveForms(forms), ...saveDao(dao),
      presets:presets.map(layout => layout && {
        slots:layout.slots.slice(), passives:openPassives(layout.passives), ...saveForms(layout.forms), ...saveDao(layout.dao)
      })
    };
  }

  return {
    get preset() { return preset; },
    get dao() { return dao; },
    get passiveCount() { return passiveLimit(); },
    switchPreset, setDao, restoreLayout, selectForm, learnPassive, assignPassive, award, trainingLeft, snapshot,
    form:id => forms.get(id) ?? null,
    hasLearned:id => learned.has(id),
    equipped:id => learned.has(id) && isPassiveSlot(passives.indexOf(id) + 1),
    passiveAt:slot => isPassiveSlot(slot) ? passives[slot - 1] : null,
    xp:id => mastery.get(id) ?? 0,
    confirmed:id => confirmed.get(id) ?? 0
  };
}
