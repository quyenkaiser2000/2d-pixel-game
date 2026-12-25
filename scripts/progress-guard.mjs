import {isDeepStrictEqual} from 'node:util';
import {createSkillBook} from '../src/skills/skill-book.js';
import {getSkillCatalog} from '../src/skills/skill-catalog.js';
import {dailyTrainingLimit, passiveSlotCount, swordPresetCount, trainingDay} from '../src/skills/sword-archive.js';
import {canChooseDao, isSwordDao} from '../src/skills/sword-dao.js';
import {learnSwordSkill, swordPassives} from '../src/skills/sword-study.js';
import {verifiedSwordXP} from './sword-ledger.mjs';
import {journeyKeys} from '../src/characters/mount-stable.js';
import {huntCosmetics,huntLookKey} from '../src/characters/hunt-cosmetics.js';
import {learnedPlanKey,studyPlans} from '../src/characters/collections.js';
import {restorePlayer, snapshotPlayer} from '../src/characters/player-save.js';
import {previewDecompose} from '../src/characters/equipment-crafting.js';
import {realmAllows} from '../src/characters/realm.js';
import {bagMaxSize, bagSlotPrice, bagSlotsPerPurchase, enhancementMetalId} from '../src/characters/equipment.js';
import {acceptChapterWork, chapterOneKey, isMainEvent, chapterOneView, recordChapterCampDefeat, recordChapterOne, recordHuntFlag, recordInitiationLesson, restoreChapterOne} from '../src/quests/chapter-one.js';
import {sceneEvents} from '../src/quests/act-two.js';
import {initiationLessonIds} from '../src/quests/initiation-lessons.js';
import {handOverPill} from '../src/characters/alchemy.js';
import {starterStones} from '../src/characters/intro-cultivation.js';
import {mortalTier} from '../src/characters/cultivation-tiers.js';
import {tuyetHocJourney} from '../src/skills/tuyet-hoc.js';
import {comprehensionJourney} from '../src/skills/comprehension.js';

/* Bản lưu do trình duyệt gửi chỉ được "tiêu" hoặc đổi chỗ tài sản, không được tự sinh thêm.
   Phần tăng thêm chỉ chấp nhận khi có nguồn hợp lệ mà máy chủ kiểm lại được:
   thưởng việc mới xong, hoàn trả khi phân giải trang bị, đồ nhập môn, và mọi khoản mua phải đủ tiền, đủ nguyên liệu.
   Chế tạo, bán, thưởng Tuyết Lang và tu luyện đã do máy chủ ghi thẳng nên không đi qua đường này. */
const tutorialSupplies = {hide:8, 'tung-moc-chi-tuy':2};
const enhanceStones = level => 10 + 5 * level + level ** 2;

export function guardProgress(saved, incoming, accountId, {swordLocked = false} = {}) {
  const {player:base} = restorePlayer(saved ?? undefined);
  // Only the revision-checked artifact endpoint may change ownership, levels or the active slot.
  const {player, location:claimed} = restorePlayer({
    ...incoming, equipment:{...incoming?.equipment, artifacts:base.equipment.artifacts, flightGear:base.equipment.flightGear}
  });
  // The tower settles its rewards and times on the server, independently of autosave.
  player.tower=base.tower;
  // location === null: máy chủ không thấy vị trí trực tiếp, giữ vị trí đã lưu thay vì tin trình duyệt.
  const location = incoming?.location === null ? restorePlayer(saved ?? undefined).location : claimed;
  const notes = [];
  const had = new Set(base.equipment.inventory);
  const {equipment} = player, before = base.equipment;

  // Trang bị mới chỉ có thể là kiếm tập hoặc áo tập của bài nhập môn (chế tạo đi qua /api/forge).
  // Áo tập do máy chủ rèn (/api/forge) nên đã có sẵn trong bản lưu; chỉ kiếm tập là quà trao tay ở đúng bài nhận kiếm.
  const baseStep = chapterOneView(base).step;
  const free = new Set(baseStep === 'lesson-receive-sword' ? ['hoang-ha-weapon'] : []);
  const forged = equipment.inventory.filter(id => !had.has(id) && !free.has(id));
  if (forged.length) {
    notes.push('vat-pham-la:' + forged.join(','));
    equipment.inventory = equipment.inventory.filter(id => !forged.includes(id));
    for (const id of forged) delete equipment.enhancements[id];
  }

  // Nguyên liệu: tối đa bằng số cũ cộng hoàn trả từ trang bị vừa phân giải và đồ tập của bài nhập môn.
  const allowance = {};
  for (const id of before.inventory) {
    if (equipment.inventory.includes(id)) continue;
    if (!realmAllows(base,'decompose')) {
      equipment.inventory.push(id);
      if (before.enhancements[id]) equipment.enhancements[id]=before.enhancements[id];
      notes.push('phan-ra:'+id);
      continue;
    }
    for (const [material, amount] of Object.entries(previewDecompose(base, id)?.refunds ?? {})) {
      allowance[material] = (allowance[material] ?? 0) + amount;
    }
  }
  // Nguyên liệu thợ rèn trao đúng một lần, ở bài nhận nguyên liệu.
  if (base.tier === mortalTier && baseStep === 'lesson-smith-supplies') {
    for (const [material, cap] of Object.entries(tutorialSupplies)) {
      allowance[material] = (allowance[material] ?? 0) + Math.max(0, cap - (before.materials[material] ?? 0));
    }
  }
  for (const [material, amount] of Object.entries(equipment.materials)) {
    const limit = (before.materials[material] ?? 0) + (allowance[material] ?? 0);
    if (amount > limit) {
      notes.push(`nguyen-lieu:${material}:${amount}>${limit}`);
      equipment.materials[material] = limit;
    }
  }

  for (const key of [...journeyKeys, comprehensionJourney, tuyetHocJourney, 'realm']) {
    if (base.journeys?.[key]) player.journeys[key]=structuredClone(base.journeys[key]);
    else delete player.journeys[key];
  }
  for (const {id} of huntCosmetics) {
    const key=huntLookKey(id);
    if (before.materials[key]) equipment.materials[key]=1;
  }
  for (const {id} of studyPlans) {
    const key=learnedPlanKey(id);
    if (before.materials[key]) equipment.materials[key]=1;
  }

  // Nhiệm vụ chương 1: máy chủ chạy lại từng bước mới bằng chính hàm kiểm tra của game; bước không hợp lệ bị bỏ.
  const replayed = replayChapter(base, player, incoming?.journeys?.[chapterOneKey], notes);
  let reward = replayed.stones;
  // Học Pháp quyết vận công lần đầu được tặng Linh thạch khởi đầu (chỉ một lần, đã thức tỉnh Linh căn).
  if (!base.cultivation.initiation.learned && player.cultivation.initiation.learned && base.spiritRoots.awakened) reward += starterStones;
  // Linh thạch: chỉ tăng bằng thưởng việc mới hoàn thành.
  const stoneLimit = base.currency.linhThach + reward;
  if (player.currency.linhThach > stoneLimit) {
    notes.push(`linh-thach:${player.currency.linhThach}>${stoneLimit}`);
    player.currency.linhThach = stoneLimit;
  }
  let stones = stoneLimit - player.currency.linhThach;           // số Linh thạch đã tiêu, dùng cho các khoản mua
  let metal = (before.materials[enhancementMetalId] ?? 0) + (allowance[enhancementMetalId] ?? 0)
    - (equipment.materials[enhancementMetalId] ?? 0);

  // Ô túi mua thêm: mỗi lần phải trả đúng giá bằng Linh thạch đã tiêu.
  let extra = before.bagExtra ?? 0;
  const wanted = Math.min(equipment.bagExtra ?? 0, bagMaxSize);
  while (extra < wanted) {
    const price = bagSlotPrice({bagExtra:extra});
    if (price === null || price > stones) break;
    stones -= price;
    extra += bagSlotsPerPurchase;
  }
  if (extra !== equipment.bagExtra) { notes.push(`o-tui:${equipment.bagExtra}>${extra}`); equipment.bagExtra = extra; }

  // Cường hóa: mỗi cấp tăng phải có Linh Thiết và Linh thạch tương ứng đã bị trừ.
  for (const id of equipment.inventory) {
    const from = before.enhancements[id] ?? 0;
    let to = equipment.enhancements[id] ?? 0;
    if (to <= from) continue;
    let level = from;
    while (level < to && realmAllows(base,'enhancement') && stones >= enhanceStones(level) && metal >= 1 + level) {
      stones -= enhanceStones(level);
      metal -= 1 + level;
      level++;
    }
    if (level !== to) {
      notes.push(`cuong-hoa:${id}:${to}>${level}`);
      if (level) equipment.enhancements[id] = level; else delete equipment.enhancements[id];
    }
  }

  const result = snapshotPlayer(player, location);
  base.journeys[chapterOneKey] = player.journeys[chapterOneKey];
  result.skills = guardSwordBook(base, incoming?.skills, accountId, notes, swordLocked);
  return {progress:result, notes, gifts:replayed.gifts, handed:replayed.handed};
}

// Kho đan phòng chỉ lấy theo bản máy chủ giữ, nên quà nhiệm vụ và viên đan đã giao phải tính sau khi giữ lại kho cũ.
export function settleChapterStock(progress, {gifts, handed} = {}) {
  if (!handed?.length && !Object.keys(gifts ?? {}).length) return progress;
  const {cultivation} = progress, {initiation} = cultivation;
  const alchemy = {...initiation?.alchemy, materials:{...initiation?.alchemy?.materials}, pills:{...initiation?.alchemy?.pills}, graded:{...initiation?.alchemy?.graded}};
  for (const [id, count] of Object.entries(gifts ?? {})) alchemy.materials[id] = (alchemy.materials[id] ?? 0) + count;
  const player = {cultivation:{...cultivation, initiation:{...initiation, alchemy}}};
  for (const id of handed ?? []) handOverPill(player, id);
  return {...progress, cultivation:player.cultivation};
}

export function progressCorrections({progress, notes, gifts, handed}, stored) {
  const corrected = notes.length ? {currency:{linhThach:progress.currency.linhThach}} : {};
  if (notes.some(note => note.startsWith('bo-chieu:'))) corrected.skills = progress.skills;
  // Vừa cộng quà nhiệm vụ: trả kho nguyên liệu đã ghi để màn hình khớp với máy chủ.
  if (stored && Object.keys(gifts ?? {}).length) corrected.materials = stored.cultivation.initiation.alchemy.materials;
  if (stored && handed?.length) corrected.pills = stored.cultivation.initiation.alchemy.pills;
  return Object.keys(corrected).length ? {corrected} : {};
}

function guardSwordBook(base, claim, accountId, notes, swordLocked) {
  const book = base.skillBook;
  if (!claim) return book.snapshot();
  const catalog = getSkillCatalog(base.classId);
  const sword = book.sword;
  const now = Date.now();
  const training = claim.sword?.training;
  const used = dailyTrainingLimit - sword.trainingLeft(now);
  let budget = training?.day === trainingDay(now) && Number.isSafeInteger(training.points)
    ? Math.max(0, Math.min(dailyTrainingLimit, training.points) - used) : 0;
  const wanted = new Set(Array.isArray(claim.learned) ? claim.learned : []);
  const pending = catalog.filter(skill => book.hasLearned(skill.id) || (wanted.has(skill.id) && !skill.requiredSpiritRoot));
  // Có thể vừa đạt mốc, học chiêu và dùng ngay giữa hai lượt tự lưu. Chỉ duyệt
  // chiêu đã học hoặc đủ điều kiện ở lượt trước, không tin cấp hay điểm tự khai.
  for (let changed = true; changed && pending.length;) {
    changed = false;
    for (const skill of [...pending]) {
      const {id} = skill;
      if (!book.hasLearned(id) && !learnSwordSkill(base, id)) continue;
      pending.splice(pending.indexOf(skill), 1);
      changed = true;
      const desired = claim.sword?.mastery?.[id];
      if (!Number.isSafeInteger(desired) || desired <= sword.xp(id)) continue;
      const verified = verifiedSwordXP(accountId, id, claim.proofs?.[id]);
      sword.award(id, Math.min(desired - sword.xp(id), verified - sword.confirmed(id)));
      budget -= sword.award(id, Math.min(desired - sword.xp(id), budget), true, now);
      if (sword.xp(id) < desired) notes.push('thong-thao:' + id);
    }
  }
  for (const {id} of pending) notes.push('ky-nang:' + id);
  if (Array.isArray(claim.sword?.learned)) {
    for (const {id} of swordPassives) {
      if (claim.sword.learned.includes(id) && !sword.hasLearned(id) && !learnSwordSkill(base, id)) notes.push('tam-phap:' + id);
    }
  }

  // Giữ điểm vừa xác nhận kể cả khi yêu cầu đổi bộ đến giữa trận.
  if (swordLocked && claim.sword?.preset != null && claim.sword.preset !== sword.preset) {
    notes.push('bo-chieu:giao-chien');
    return book.snapshot();
  }
  // Đổi bộ đã duyệt trước, sau đó ghép dữ liệu theo đúng số bộ. Các cờ phiên
  // bản phân biệt gỡ hết lựa chọn với bản lưu của trình duyệt chưa hỗ trợ.
  sword.switchPreset(claim.sword?.preset);
  const accepted = book.snapshot();
  const prior = accepted.sword;
  if (Array.isArray(claim.slots)) accepted.slots = claim.slots;
  if (claim.sword || claim.daoVersion === 1) {
    function choices(incoming, saved) {
      let dao = incoming?.dao;
      if (dao === undefined && claim.daoVersion !== 1) dao = saved?.dao;
      if (dao != null && (!isSwordDao(dao) || !canChooseDao(base))) {
        notes.push('bo-chieu:kiem-dao');
        dao = saved?.dao;
      }
      return {dao, passives:incoming?.passives ?? saved?.passives,
        forms:incoming?.forms ?? (claim.formsVersion !== 1 ? saved?.forms : undefined)};
    }
    const presets = claim.sword?.presets;
    const layouts = Array.from({length:swordPresetCount}, (_, i) => {
      const saved = prior?.presets[i];
      const incoming = Array.isArray(presets) && presets[i];
      if (!Array.isArray(incoming?.slots)) return saved;
      return {slots:incoming.slots, ...choices(incoming, saved)};
    });
    accepted.sword = {...prior, ...choices(claim.sword, prior), presets:layouts};
  }
  // Lọc lại mọi ô và Biến thức theo chiêu đã học và điểm máy chủ vừa xác nhận.
  const result = createSkillBook(catalog, accepted, {passiveLimit:() => passiveSlotCount(base.tier)}).snapshot();
  if (swordLocked && !isDeepStrictEqual(prior, result.sword)) {
    notes.push('bo-chieu:giao-chien');
    if (prior) result.sword = prior;
    else delete result.sword;
  }
  return result;
}

// Đồ ngoài túi vẫn kiểm theo trạng thái mới (đã cắt), còn cờ và việc chương 1 bắt đầu từ bản đã lưu.
// Chỉ máy chủ ghi: thưởng Tuyết Lang, rèn áo tập và các cảnh riêng của cốt truyện.
const serverFlags = new Set(['wolf', 'lesson-craft', ...sceneEvents]);
const legacyFlags = new Set(['stability','pill','first-practice','lesson-target']);
function replayChapter(base, player, claimed, notes) {
  const saved = restoreChapterOne(base.journeys?.[chapterOneKey]);
  const wanted = restoreChapterOne(claimed);
  player.journeys[chapterOneKey] = structuredClone(saved);
  const stones = player.currency.linhThach;
  player.currency.linhThach = 0;
  const flags = wanted.flags.filter(flag => !saved.flags.includes(flag));
  const work = wanted.work.filter(key => !saved.work.includes(key));
  const savedAccepted = new Set(saved.work.filter(key => key.startsWith('accepted/')));
  const gifts = {}, handed = [];
  // Trình duyệt đã tự trừ đan vừa giao; chỉ tin số đan máy chủ đang giữ. Kho này được thay bằng bản máy chủ khi ghi.
  player.cultivation.initiation.alchemy = structuredClone(base.cultivation.initiation.alchemy);
  const finish = event => {
    const result = recordChapterOne(player, event);
    if (result.handed) handed.push(result.handed);
    for (const [id, count] of Object.entries(result.gifts ?? {})) gifts[id] = (gifts[id] ?? 0) + count;
    return result.changed;
  };
  let finished = 0;
  for (let progress = true; progress;) {
    progress = false;
    for (const flag of [...flags]) {
      const state = player.journeys[chapterOneKey];
      let ok = false;
      if (serverFlags.has(flag)) ok = false;
      else if (initiationLessonIds.includes(flag) || flag === 'lesson-retreat-entrance') {
        ok = recordInitiationLesson(player, flag, flag === 'lesson-channel-root' ? player.cultivation.initiation.element : undefined);
      } else if (flag.startsWith('camp/')) {
        const [, id, spawn] = flag.split('/');
        ok = recordChapterCampDefeat(player, id, spawn);
      } else if (flag.startsWith('hunt/')) {
        ok = recordHuntFlag(player, flag);
      } else if (isMainEvent(flag)) {
        // Chính tuyến: chỉ nhận đúng bước hiện tại, thưởng Linh thạch tính qua hàm ghi nhận của game.
        ok = finish(flag);
      } else if (legacyFlags.has(flag)) { state.flags.push(flag); ok = true; }
      if (ok) { flags.splice(flags.indexOf(flag), 1); progress = true; }
    }
    for (const key of [...work]) {
      const [id] = key.startsWith('accepted/') ? key.slice(9).split('/') : key.split('/');
      let ok = false;
      if (key.startsWith('accepted/')) ok = acceptChapterWork(player, id).changed && player.journeys[chapterOneKey].work.includes(key);
      // Mỗi lần lưu chỉ nhận một việc hoàn thành; việc ở Tông Môn phải được nhận từ lần lưu trước.
      else if (!finished) {
        // Nhận việc và làm xong trong cùng một lần lưu (trình duyệt lưu mỗi 2,5 giây): nhận hộ rồi mới ghi hoàn thành.
        if (isSectJob(player, id) && !savedAccepted.has('accepted/' + key)) acceptChapterWork(player, id);
        ok = finish(id) && player.journeys[chapterOneKey].work.includes(key);
        if (ok) finished++;
      }
      if (ok) { work.splice(work.indexOf(key), 1); progress = true; }
    }
  }
  if (flags.length || work.length) notes.push('nhiem-vu:' + [...flags, ...work].join(','));
  const reward = player.currency.linhThach;
  player.currency.linhThach = stones;
  return {stones:reward, gifts, handed};
}
function isSectJob(player, id) {
  return chapterOneView(player).work.find(job => job.id === id)?.map === 'tong-mon';
}
