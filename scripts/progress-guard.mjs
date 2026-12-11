import {craneJourney,craneProgress} from '../src/characters/crane.js';
import {huntCosmetics,huntLookKey} from '../src/characters/hunt-cosmetics.js';
import {learnedPlanKey,studyPlans} from '../src/characters/collections.js';
import {restorePlayer, snapshotPlayer} from '../src/characters/player-save.js';
import {previewDecompose} from '../src/characters/equipment-crafting.js';
import {bagMaxSize, bagSlotPrice, bagSlotsPerPurchase, enhancementMetalId} from '../src/characters/equipment.js';
import {acceptChapterWork, chapterOneKey, chapterOneView, recordChapterCampDefeat, recordChapterOne, recordInitiationLesson, restoreChapterOne} from '../src/quests/chapter-one.js';
import {initiationLessonIds} from '../src/quests/initiation-lessons.js';
import {starterStones} from '../src/characters/intro-cultivation.js';
import {mortalTier} from '../src/characters/cultivation-tiers.js';

/* Bản lưu do trình duyệt gửi chỉ được "tiêu" hoặc đổi chỗ tài sản, không được tự sinh thêm.
   Phần tăng thêm chỉ chấp nhận khi có nguồn hợp lệ mà máy chủ kiểm lại được:
   thưởng việc mới xong, hoàn trả khi phân giải trang bị, đồ nhập môn, và mọi khoản mua phải đủ tiền, đủ nguyên liệu.
   Chế tạo, bán, thưởng Tuyết Lang và tu luyện đã do máy chủ ghi thẳng nên không đi qua đường này. */
const tutorialSupplies = {hide:8, 'tung-moc-chi-tuy':2};
const enhanceStones = level => 10 + 5 * level + level ** 2;

export function guardProgress(saved, incoming) {
  const {player:base} = restorePlayer(saved ?? undefined);
  const {player, location:claimed} = restorePlayer(incoming);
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

  if (base.journeys?.[craneJourney]) player.journeys[craneJourney]=structuredClone(base.journeys[craneJourney]);
  else delete player.journeys[craneJourney];
  for (const key of Object.values(craneProgress)) {
    if (Object.hasOwn(before.materials,key)) equipment.materials[key]=before.materials[key];
    else delete equipment.materials[key];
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
  let reward = replayChapter(base, player, incoming?.journeys?.[chapterOneKey], notes);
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
    while (level < to && stones >= enhanceStones(level) && metal >= 1 + level) {
      stones -= enhanceStones(level);
      metal -= 1 + level;
      level++;
    }
    if (level !== to) {
      notes.push(`cuong-hoa:${id}:${to}>${level}`);
      if (level) equipment.enhancements[id] = level; else delete equipment.enhancements[id];
    }
  }

  // Kỹ năng đã học: chỉ nhận kỹ năng đủ cảnh giới và điều kiện tiên quyết theo cảnh giới đang lưu.
  // Kỹ năng gắn linh căn do máy chủ cấp (protectCultivation giữ đúng danh sách đã lưu).
  const catalog = new Map(base.skillBook.entries(base.tier).map(({skill}) => [skill.id, skill]));
  const learned = new Set(base.skillBook.snapshot().learned);
  const proposed = Array.isArray(incoming?.skills?.learned) ? incoming.skills.learned : [];
  const rest = [...new Set(proposed)].filter(id => catalog.has(id) && !catalog.get(id).requiredSpiritRoot && !learned.has(id));
  for (let progress = true; progress && rest.length;) {
    progress = false;
    for (const id of [...rest]) if (base.skillBook.learn(id, base.tier)) {
      learned.add(id); rest.splice(rest.indexOf(id), 1); progress = true;
    }
  }
  if (rest.length) notes.push('ky-nang:' + rest.join(','));
  const result = snapshotPlayer(player, location);
  // Ô kỹ năng giữ nguyên như trình duyệt gửi; khi ghi, máy chủ tự loại ô không hợp lệ theo linh căn đã lưu.
  result.skills = {slots:Array.isArray(incoming?.skills?.slots) ? incoming.skills.slots : player.skillProgress.slots,
    learned:[...learned]};
  return {progress:result, notes};
}

// Đồ ngoài túi vẫn kiểm theo trạng thái mới (đã cắt), còn cờ và việc chương 1 bắt đầu từ bản đã lưu.
const serverFlags = new Set(['wolf', 'lesson-craft']);        // chỉ máy chủ ghi (thưởng Tuyết Lang, rèn áo tập)
const legacyFlags = new Set(['drill','bridge','ice','compare','camp','report','breath','tablet','stability','pill','first-practice','lesson-target']);
function replayChapter(base, player, claimed, notes) {
  const saved = restoreChapterOne(base.journeys?.[chapterOneKey]);
  const wanted = restoreChapterOne(claimed);
  player.journeys[chapterOneKey] = structuredClone(saved);
  const stones = player.currency.linhThach;
  player.currency.linhThach = 0;
  const flags = wanted.flags.filter(flag => !saved.flags.includes(flag));
  const work = wanted.work.filter(key => !saved.work.includes(key));
  const savedAccepted = new Set(saved.work.filter(key => key.startsWith('accepted/')));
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
        ok = recordChapterOne(player, id).changed && player.journeys[chapterOneKey].work.includes(key);
        if (ok) finished++;
      }
      if (ok) { work.splice(work.indexOf(key), 1); progress = true; }
    }
  }
  if (flags.length || work.length) notes.push('nhiem-vu:' + [...flags, ...work].join(','));
  const reward = player.currency.linhThach;
  player.currency.linhThach = stones;
  return reward;
}
function isSectJob(player, id) {
  return chapterOneView(player).work.find(job => job.id === id)?.map === 'tong-mon';
}
