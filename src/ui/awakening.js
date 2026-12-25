import {canEnterRetreat} from '../maps/cultivation-retreat.js';
import {bestPillQuality, pillCount} from '../characters/alchemy.js';
import { advanceOdds, defaultGrades, allCultivationRootsFull, barSeconds, cultivationBars, foundationChance, cultivationRootProgress, fieldSlowdown, formatCultivationPercent, practiceAdvancePlan,
  rootCultivationLevel, separateRootCultivation, stoneDuration } from '../characters/intro-cultivation.js';
import { canCultivateTier, canFinishCultivationTraining, chapterOneView } from '../quests/chapter-one.js';
import { falseCoreTier, mortalTier, qiRefiningMaxLevel } from '../characters/cultivation-tiers.js';
import { getSpiritStones } from '../characters/currency.js';
import {getSpiritRoot, spiritRootColors} from '../characters/spirit-roots.js';
import { daoBarId, fusionOf } from '../characters/dao-co.js';
import { setText } from './hud.js';
import { spanText } from './phase-two.js';
import { poolQuota } from '../characters/offline-retreat.js';

const chancePercent = new Intl.NumberFormat('vi-VN',{style:'percent',maximumFractionDigits:0});

function practiceSource(player, pool) {
  const time = spanText(1000 * barSeconds(player));
  const rate = pool ? `${time} đầy một thanh trong Linh Trì` : `Ngoài Linh Trì chậm hơn ${fieldSlowdown} lần, trong Linh Trì ${time} một thanh`;
  return player.tier !== mortalTier && separateRootCultivation(player) ? `${rate} · Mỗi Linh căn tu riêng, lên tầng riêng` : rate;
}

// Quỹ giờ online trong ngày, dùng chung cho tu vi và dung hợp hành.
export function poolTimeText(left) {
  return left > 0 ? `Hôm nay còn ${spanText(left)} / ${spanText(poolQuota)} tu trong Linh Trì`
    : 'Hôm nay đã tu đủ 3 giờ trong Linh Trì · 0 giờ đặt lại';
}

// Dòng giải thích tỷ lệ Trúc Cơ: gốc theo số Linh căn, cộng dồn sau thất bại, thưởng Ngũ hành.
export function foundationChanceText(chance) {
  const parts = [`Gốc ${chancePercent.format(chance.base)}`];
  if (chance.persistence > 0) parts.push(`+${chancePercent.format(chance.persistence)} sau ${chance.failures} lần thất bại`);
  if (chance.convergence > 0) parts.push(`+${chancePercent.format(chance.convergence)} Ngũ Hành Hội Tụ`);
  if (chance.pill > 0) parts.push(`+${chancePercent.format(chance.pill)} phẩm chất Trúc Cơ Đan`);
  if (chance.guard > 0) parts.push(`+${chancePercent.format(chance.guard)} Hộ Mạch Đan mang theo`);
  return `Tỷ lệ thành công ${chancePercent.format(chance.total)} · ${parts.join(' · ')}`;
}

// Tỷ lệ ngưng Giả Đan, cùng cách trình bày với Trúc Cơ.
function falseCoreChanceText(preview) {
  const parts = [`Gốc ${chancePercent.format(preview.base)}`];
  if (preview.persistence > 0) parts.push(`+${chancePercent.format(preview.persistence)} sau ${preview.failures} lần thất bại`);
  if (preview.pill > 0) parts.push(`+${chancePercent.format(preview.pill)} phẩm chất Kết Nguyên Đan`);
  if (preview.guard > 0) parts.push(`+${chancePercent.format(preview.guard)} Hộ Mạch Đan mang theo`);
  return `Tỷ lệ thành công ${chancePercent.format(preview.total)} · ${parts.join(' · ')}`;
}

const barName = id => id === daoBarId ? 'Tu vi' : getSpiritRoot(id)?.name ?? '';

export function bindAwakeningNotice(notice, openRoots, onContinue) {
  const summary = notice.querySelector('[data-awakening-summary]');
  const roots = notice.querySelector('[data-awakening-roots]');
  const view = notice.querySelector('[data-awakening-view]');
  const next = notice.querySelector('[data-awakening-continue]');
  let timer;

  function hide() {
    clearTimeout(timer);
    notice.hidden = true;
  }

  view.addEventListener('click', () => { if (openRoots()) hide(); });
  next.addEventListener('click', () => { hide(); onContinue(); });
  notice.addEventListener('focusin', () => clearTimeout(timer));
  notice.addEventListener('focusout', () => { if (!notice.hidden && notice.dataset.earned !== 'true') timer = setTimeout(hide, 8500); });

  return ({rootIds}, earned) => {
    clearTimeout(timer);
    const cards = rootIds.map(id => {
      const item = document.createElement('li');
      item.style.setProperty('--element', spiritRootColors[id]);
      const icon = document.createElement('img');
      icon.src = new URL(`../../assets/ui/linh-can/${id}.png`, import.meta.url).href;
      icon.alt = '';
      const name = document.createElement('span');
      const root = getSpiritRoot(id);
      name.textContent = root.name;
      item.append(icon, name);
      if (earned) {
        const description = document.createElement('small');
        description.textContent = root.talent.description;
        item.append(description);
      }
      return item;
    });
    roots.replaceChildren(...cards);
    notice.style.setProperty('--root-light', spiritRootColors[rootIds[0]]);
    notice.hidden = true;
    notice.dataset.earned = String(earned);
    // Restart the presentation on later visits to the stone.
    void notice.offsetWidth;
    notice.hidden = false;
    setText(summary, earned ? 'Đã thức tỉnh Linh căn' : 'Linh căn của bạn');
    if (!earned) timer = setTimeout(hide, 8500);
  };
}

export function bindQuietSeat(dialog, openDialog, {
  getHero, isCultivating, inPool, poolLeft, inRetreat, canAdvanceHere, selectElement, toggle, boost, advance, faceHeart
}) {
  const field = name => dialog.querySelector(`[data-practice-${name}]`);
  const element = field('element');
  const meter = dialog.querySelector('#practice-progress');
  const start = field('toggle');
  const stone = field('stone');
  const count = field('stone-count');
  const next = field('advance');
  const heart = field('heart');
  const route = dialog.querySelector('#go-to-spirit-pool');
  const rootList = field('roots');
  const foundation = field('foundation');
  const chanceLine = field('chance');
  const protect = field('protect');
  const protectLabel = field('protect-label');
  let busy = false;
  let rootRows = [];

  element.addEventListener('change', async () => { await selectElement(element.value); render(); });
  count.addEventListener('input', render);
  protect.addEventListener('change', render);
  for (const [button, action] of [[start,toggle],[stone,()=>boost(count.valueAsNumber)],[next,()=>advance(protect.checked && !foundation.hidden)],[heart,()=>faceHeart()]]) {
    button.addEventListener('click', async () => {
      if (busy) return;
      busy = true;
      render();
      try { await action(); }
      finally { busy = false; render(); }
    });
  }

  function renderRoots(player) {
    const merged = !separateRootCultivation(player);
    const ids = cultivationBars(player);
    const {element:selected} = player.cultivation.initiation;
    if (ids.length !== rootRows.length || ids.some((id,index) => rootRows[index]?.id !== id)) {
      rootRows = ids.map(id => {
        const row = document.createElement('li');
        const label = document.createElement('span');
        const progress = document.createElement('progress');
        const value = document.createElement('strong');
        label.textContent = barName(id);
        progress.max = 1;
        progress.setAttribute('aria-label', !merged ? `Tu vi ${label.textContent}` : id===daoBarId ? 'Tu vi' : `Dung hợp ${label.textContent}`);
        row.append(label,progress,value);
        return {id,row,label,progress,value};
      });
      rootList.replaceChildren(...rootRows.map(({row})=>row));
      element.replaceChildren(...ids.map(id=>new Option(merged && id!==daoBarId ? 'Dung hợp '+barName(id) : barName(id),id)));
    }
    for (const {id,row,label,progress,value} of rootRows) {
      const level = rootCultivationLevel(player,id);
      setText(label,player.tier === mortalTier || id === daoBarId ? barName(id) : merged ? `Dung hợp ${barName(id)}` : `${barName(id)} · Tầng ${level}`);
      row.toggleAttribute('data-selected',id === selected);
      row.toggleAttribute('data-max-layer',!merged && level === qiRefiningMaxLevel);
      progress.value = cultivationRootProgress(player,id);
      setText(value,formatCultivationPercent(progress.value));
    }
    if (element.value !== selected && selected) element.value = selected;
  }

  function layerState(player, plan, {pool, pills, active, meditating, onFusion}) {
    if (active) return onFusion ? `Đang dung hợp hành ${barName(player.cultivation.initiation.element)}. Chỉ số tăng dần theo thanh.` : 'Đang vận công.';
    if (meditating) return 'Đang xác nhận lượt vận công…';
    if (onFusion) return 'Vận công để đầy thanh dung hợp.';
    if (cultivationRootProgress(player, daoBarId) < 1) return 'Vận công để đầy tu vi.';
    if (plan.heart && !plan.heartCleared) return `Muốn ${plan.falseCore ? 'ngưng Giả Đan' : `lên ${plan.next.label}`} phải thắng Tâm Ma. Nó có đủ chiêu của bạn nhưng đánh nhẹ hơn, thua thì đấu lại ngay.`;
    if (pills < plan.cost) return `Cần thêm ${plan.pill.name}.`;
    return plan.falseCore && !pool ? 'Xuống vùng nước Linh Trì để ngưng Giả Đan.' : 'Kiểm tra điều kiện tiến tầng.';
  }

  function render() {
    if (!dialog.open) return;
    const {player, meditating:seated, cultivationIntent} = getHero();
    const meditating = seated && cultivationIntent;
    const {progress, initiation} = player.cultivation;
    const active = isCultivating(), pool = inPool(), ready = canAdvanceHere();
    const firstTier = player.tier === mortalTier;
    const introRite = firstTier && chapterOneView(player).step === 'lesson-retreat-practice';
    const full = allCultivationRootsFull(player);
    const allowed = canCultivateTier(player);
    const balance = getSpiritStones(player);
    const plan = practiceAdvancePlan(player);
    const pill = plan?.pill;
    const pills = pill ? pillCount(player,pill.id) : 0;
    const rootName = barName;
    const atMax = plan?.kind === 'foundation';
    const layer = plan?.kind === 'layer';
    const fusing = fusionOf(player);
    const onFusion = fusing?.id === initiation.element;
    const misses=(plan?.kind==='root'?initiation.rootFailures?.[plan.element]:layer?initiation.daoCo?.failures:0)??0;
    const lowest = player.spiritRoots.rootIds.find(id => rootCultivationLevel(player,id) < qiRefiningMaxLevel || cultivationRootProgress(player,id) < 1);
    setText(field('tier'),player.tier.label);
    setText(field('location'),pool ? 'Trong vùng nước Linh Trì' : inRetreat() ? 'Trên bờ Linh Trì' : 'Ngoài Linh Trì');
    setText(field('source'),practiceSource(player,pool));
    const left = poolLeft(), spent = left <= 0;
    field('quota').hidden = !allowed;
    field('quota').dataset.spent = String(spent);
    setText(field('quota'),poolTimeText(left));
    const nextTier = plan?.next;
    setText(field('state'), !initiation.learned ? 'Gặp Giáo tập Nội môn để học Pháp quyết.' :
      player.tier===falseCoreTier && !fusing ? 'Đã đạt cảnh giới cao nhất hiện tại.'+(player.spiritRoots.rootIds.length<5 ? ' Vẫn có thể dung hợp thêm hành ở trang Đạo Cơ.' : '') :
      pool && spent && !meditating && !firstTier && progress<1 ? 'Hết giờ tu trong Linh Trì hôm nay.' :
      layer && !ready ? layerState(player, plan, {pool, pills, active, meditating, onFusion}) :
      layer ? `Đủ điều kiện ${plan.falseCore ? 'ngưng Giả Đan' : `lên ${nextTier.label}`}.` :
      ready ? (firstTier ? 'Dùng Nhập Môn Đan để lên thẳng Luyện Khí tầng 1.' : atMax ? `Đủ điều kiện đột phá ${nextTier.label}.` : `Linh căn ${rootName(plan.element)} đủ điều kiện lên tầng ${nextTier.level}.`) :
      introRite ? (pool ? 'Cần 1 Nhập Môn Đan. Luyện thêm trong Đan Phòng.' : 'Xuống vùng nước Linh Trì để dùng Nhập Môn Đan.') :
      progress===1 && !canFinishCultivationTraining(player) ? `Còn bài nhập môn «${chapterOneView(player).title}».` :
      atMax && full && pills < 1 ? 'Cần 1 Trúc Cơ Đan để đột phá.' :
      atMax && full && !pool ? 'Xuống vùng nước Linh Trì để đột phá Trúc Cơ.' :
      atMax && progress===1 && lowest ? `Mọi Linh căn phải tầng 9 và đầy Tu vi. Chọn căn ${rootName(lowest)} để tu tiếp.` :
      !atMax && progress===1 && plan && pills < plan.cost ? `Cần thêm ${pill.name} để Linh căn ${rootName(plan.element)} lên tầng.` :
      active ? 'Đang vận công.' : meditating ? 'Đang xác nhận lượt vận công…' : 'Chọn Linh căn dẫn khí và bắt đầu vận công.');
    foundation.hidden = !(atMax || plan?.falseCore) || !initiation.learned;
    if (!foundation.hidden) {
      const guarded = protect.checked && plan.protection.owned > 0;
      setText(chanceLine, atMax ? foundationChanceText(foundationChance(player,{protect:guarded})) : falseCoreChanceText(advanceOdds(player,plan,pills ? defaultGrades(player,plan) : [],guarded ? bestPillQuality(player,plan.protection.id) : undefined)));
      const owned = plan.protection.owned;
      protect.disabled = busy || owned < 1;
      if (owned < 1) protect.checked = false;
      setText(protectLabel, owned > 0
        ? `Dùng Hộ Mạch Đan (${owned}) · thất bại vẫn giữ nguyên Tu vi`
        : atMax ? 'Không có Hộ Mạch Đan · thất bại thì mọi Linh căn còn 50% Tu vi tầng 9' : 'Không có Hộ Mạch Đan · thất bại thì Tu vi còn 80%');
    }
    renderRoots(player);
    // Từ Trúc Cơ chỉ còn một thanh tu vi thì thanh lớn phía trên đã đủ.
    rootList.hidden = rootRows.length < 2 && !separateRootCultivation(player);
    element.disabled = busy || !initiation.learned || Boolean(meditating);
    // Từ Trúc Cơ không còn tu theo hệ, chỉ chọn vận công vào tu vi hay vào hành đang dung hợp.
    element.closest('label').firstChild.data = separateRootCultivation(player) ? 'Hệ dẫn khí ' : 'Vận công vào ';
    element.closest('label').hidden = rootRows.length < 2 && !separateRootCultivation(player);
    setText(dialog.querySelector('label[for="practice-progress"]'),onFusion ? `Dung hợp hành ${barName(fusing.id)}` : separateRootCultivation(player) ? 'Tu vi căn đang luyện' : 'Tu vi');
    meter.value = progress;
    setText(field('percent'),formatCultivationPercent(progress));
    setText(field('pill'),pill && initiation.learned ? `Đan cần dùng · ${pill.name} (${pills}/${plan.cost})${misses?' · Tích lũy +'+misses*5+'% sau '+misses+' lần thất bại':''}${atMax ? ' · Tốn 1 viên mỗi lần · Từ Trúc Cơ, mở thêm hành tốn nhiều hơn' : ''}` : '');
    const guide=field('recipe');
    guide.hidden=!pill||!initiation.learned;
    if(pill){
      guide.dataset.pill=pill.id;
      guide.textContent='Xem công thức · '+pill.name;
    }
    setText(field('stones'),`· Có ${balance}`);
    count.max = balance;
    const amount = count.valueAsNumber;
    const validCount = Number.isSafeInteger(amount) && amount>0 && amount<=balance;
    field('stone-controls').hidden = !pool || !allowed;
    setText(field('stone-note'),`×1,5 · 60 giây mỗi viên${validCount ? ` · Nạp thêm ${amount * stoneDuration} giây` : ''}${initiation.stoneTime > 0 ? ` · Còn ${Math.ceil(initiation.stoneTime)} giây` : ''}`);
    stone.disabled = busy || !active || !validCount || progress>=1;
    setText(start, !initiation.learned ? 'Tìm Giáo tập Nội môn' : meditating ? 'Dừng vận công' : 'Vận công');
    start.hidden = ready && !onFusion || introRite || layer && progress===1 && !meditating || player.tier === falseCoreTier && !fusing;
    start.disabled = busy || (initiation.learned && (!allowed || progress===1 && !meditating || pool && spent && !meditating));
    setText(next,firstTier ? 'Dùng Nhập Môn Đan' : atMax ? 'Đột phá Trúc Cơ' : plan?.falseCore ? 'Ngưng Giả Đan' : layer ? `Lên ${nextTier.label}` : `Lên tầng ${nextTier?.level ?? ''}`);
    heart.hidden = !plan?.heart || plan.heartCleared;
    heart.disabled = busy || Boolean(meditating);
    next.hidden = !ready;
    next.disabled = busy;
    route.hidden = pool || !allowed || !canEnterRetreat(player);
    setText(route,inRetreat() ? 'Xuống Linh Trì' : 'Đến Linh Trì');
  }

  return {render, advance, toggle, open() { openDialog(dialog); render(); }};
}
