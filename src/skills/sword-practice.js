import {gainSwordIntent} from './sword-intent.js';
import {swordFormReward, swordFormThreshold} from './sword-forms.js';
import {getSkillCatalog} from './skill-catalog.js';
import {swordMastery, swordPassives, swordRank, staminaOnHit} from './sword-study.js';

const impacts = new WeakMap();
const sessions = new WeakMap();
const skills = new Map(getSkillCatalog('kiem-tu').map(skill => [skill.id, skill.name]));

function practice(book) {
  if (!sessions.has(book)) sessions.set(book, {ready:new Map(), proofs:{}});
  return sessions.get(book);
}

// Preserve mastery proofs and pending progression when a tower run starts.
export function resetSwordPassives(book) {
  const state=sessions.get(book);
  if(!state) return;
  state.ready.clear();
  state.follow?.clear();
  state.dashUntil=state.echoUntil=undefined;
}

// Dùng chung ở máy chủ và sân tập. Mỗi lần thi triển chỉ ghi nhận lần trúng đầu,
// lần đầu trúng vùng chính xác và lần đầu có thêm mục tiêu, kể cả mưa kiếm 20 nhịp.
export function swordImpact(cast, {targetKey, training = false, precision = false, finisher = false}) {
  if (!cast || typeof cast !== 'object' || !targetKey) return;
  const previous = impacts.get(cast);
  const state = previous ?? {targetKey, training};
  const multiple = !state.multiple && targetKey !== state.targetKey;
  const bonus = !state.bonus && (finisher || precision);
  if (previous && !multiple && !bonus) return;
  state.multiple ||= multiple;
  state.bonus ||= bonus;
  impacts.set(cast, state);
  return {points:(previous ? 0 : state.training ? 1 : 3) + Number(bonus), training:state.training,
    first:!previous, multiple, finisher:bonus && finisher, precision:bonus && precision};
}

export function recordSwordDash(hero, now = performance.now()) {
  if (hero.player?.classId !== 'kiem-tu') return;
  practice(hero.player.skillBook).dashUntil = now + 1200;
}

function restore(hero, qi, stamina) {
  const {maxQi, maxStamina} = hero.player.stats;
  if (qi) hero.qi = Math.min(maxQi, hero.qi + qi);
  if (stamina) hero.stamina = Math.min(maxStamina, hero.stamina + stamina);
}

// Dùng cho cả bộ mô phỏng di chuyển trong bí cảnh và nhân vật ở trình duyệt.
export function swordStaminaReward(state, archive, event, now, names = []) {
  const {skill, first} = event;
  if (!first) return 0;
  const xp = archive?.xp?.(skill) ?? archive?.mastery?.[skill] ?? 0;
  let stamina = staminaOnHit(swordRank(xp));
  for (const {id, name, cooldown} of swordPassives) {
    if (id !== 'dap-tuyet' && id !== 'thu-tran') continue;
    if (!(archive?.equipped?.(id) ?? archive?.passives?.includes(id))) continue;
    state.ready ??= new Map();
    if (state.ready.get(id) > now) continue;
    if (id === 'dap-tuyet' && now <= state.dashUntil && skill !== 'kiem-khi-ho-the') {
      stamina += 10;
      state.dashUntil = undefined;
    } else if (id === 'thu-tran' && ['kiem-vuc','luong-nghi-hoi-kiem'].includes(skill)) stamina += 12;
    else continue;
    state.ready.set(id, now + cooldown * 1000);
    names.push(name);
  }
  return stamina;
}

function triggerForm(hero, state, event, now) {
  const archive = hero.player.skillBook.sword;
  const reward = swordFormReward(archive, event, 'flow');
  if (reward?.trigger === 'follow') {
    // Hồi Phong và Song Hành có thể cùng chờ một đòn Kiếm Khí.
    state.follow ??= new Map();
    state.follow.set(event.skill, {until:now + 3000, qi:reward.reward});
  } else if (reward) restore(hero, reward.reward, 0);
  if (event.first && event.skill === 'kiem-khi' && state.follow) {
    for (const {until, qi} of state.follow.values()) {
      if (now <= until) restore(hero, qi, 0);
    }
    state.follow.clear();
  }
}

function triggerPassives(hero, state, event, now) {
  const {skill} = event;
  const archive = hero.player.skillBook.sword;
  const names = [];
  restore(hero, 0, swordStaminaReward(state, archive, event, now, names));
  for (const {id, name, cooldown} of swordPassives) {
    if (!archive.equipped(id)) continue;
    if (id === 'kiem-anh' && event.first && skill === 'linh-kiem-ho-than') state.echoUntil = now + 4000;
    if (state.ready.get(id) > now) continue;
    if (id === 'dan-khi-quy-kiem' && skill === 'kiem-khi' && event.finisher) restore(hero, 4, 0);
    else if (id === 'kiem-tam' && event.precision) restore(hero, 6, 0);
    else if (id === 'kiem-anh' && skill === 'kiem-khi' && event.first && now <= state.echoUntil) {
      restore(hero, 5, 0);
      state.echoUntil = undefined;
    } else if (id === 'tu-khi' && event.multiple) restore(hero, 5, 0);
    else continue;
    state.ready.set(id, now + cooldown * 1000);
    names.push(name);
  }
  return names;
}

export function applySwordImpact(hero, event, now = performance.now()) {
  const player = hero?.player;
  const {skill, points, training, proof} = event;
  if (player?.classId !== 'kiem-tu' || !skills.has(skill) || !player.skillBook.hasLearned(skill)) return;
  const book = player.skillBook;
  const state = practice(book);
  const before = book.sword.xp(skill);
  const rank = swordRank(before);
  const triggered = hero.hp > 0 ? triggerPassives(hero, state, event, now) : [];
  const filled = hero.hp > 0 && gainSwordIntent(player, event);
  if (hero.hp > 0) triggerForm(hero, state, event, now);
  const gain = book.sword.award(skill, points, Boolean(training));
  if (gain && proof?.xp > (state.proofs[skill]?.xp ?? 0)) state.proofs[skill] = proof;
  const notices = [];
  if (gain && rank !== swordRank(book.sword.xp(skill))) {
    notices.push(skills.get(skill) + ' · ' + swordMastery(player, skill).name);
    if (before < swordFormThreshold && before + gain >= swordFormThreshold) notices.push('Đã mở Biến thức');
  }
  if (hero.hp > 0 && skill === 'kiem-khi' && event.finisher && rank >= 3) restore(hero, 1, 0);
  if (filled) notices.push('Kiếm Ý viên mãn');
  notices.push(...triggered);
  if (gain || notices.length) {
    state.update ??= {changed:false, notices:[]};
    state.update.changed ||= gain > 0;
    state.update.notices.push(...notices);
  }
  return gain;
}

export function recordSwordHit(hero, skill, cast, detail) {
  const event = swordImpact(cast, detail);
  if (event) return applySwordImpact(hero, {skill, ...event, empowered:detail.empowered});
}

export function takeSwordUpdate(player) {
  const state = sessions.get(player?.skillBook);
  if (!state?.update) return;
  const update = state.update;
  state.update = undefined;
  return update;
}

export function attachSwordProofs(player, snapshot) {
  const proofs = sessions.get(player.skillBook)?.proofs;
  if (proofs && Object.keys(proofs).length) snapshot.skills.proofs = {...proofs};
}
