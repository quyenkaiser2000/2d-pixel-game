import {canEnterRetreat} from '../maps/cultivation-retreat.js';
import {pillCount} from '../characters/alchemy.js';
import { allCultivationRootsFull, cultivationRate, cultivationRank, cultivationRootCount, cultivationRootProgress,
  cultivationTimeMultiplier, formatCultivationPercent, practiceAdvancePlan, rootCultivationRank, rootCultivationTier,
  stoneDuration } from '../characters/intro-cultivation.js';
import { canCultivateTier, canFinishCultivationTraining, chapterOneView } from '../quests/chapter-one.js';
import { foundationTier, mortalTier, perfectedTier } from '../characters/cultivation-tiers.js';
import { getSpiritStones } from '../characters/currency.js';
import {getSpiritRoot, spiritRootColors} from '../characters/spirit-roots.js';
import { setText } from './hud.js';

const ratePercent = new Intl.NumberFormat('vi-VN',{style:'percent',maximumFractionDigits:5});

function practiceSource(player, pool) {
  const roots = cultivationRootCount(player);
  if (roots === 1) return pool ? '1% mỗi 10 giây trong Linh Trì' : '0,001% mỗi giây ngoài Linh Trì';
  const rate = ratePercent.format(cultivationRate(pool,roots));
  const extra = ratePercent.format(cultivationTimeMultiplier(roots)-1);
  return `${rate}/giây cho căn đang luyện ${pool ? 'trong' : 'ngoài'} Linh Trì · Tổng thời gian mỗi tầng +${extra}`;
}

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
  getHero, isCultivating, inPool, inRetreat, canAdvanceHere, selectElement, toggle, boost, advance
}) {
  const field = name => dialog.querySelector(`[data-practice-${name}]`);
  const element = field('element');
  const meter = dialog.querySelector('#practice-progress');
  const start = field('toggle');
  const stone = field('stone');
  const count = field('stone-count');
  const next = field('advance');
  const route = dialog.querySelector('#go-to-spirit-pool');
  const rootList = field('roots');
  let busy = false;
  let rootRows = [];

  element.addEventListener('change', async () => { await selectElement(element.value); render(); });
  count.addEventListener('input', render);
  for (const [button, action] of [[start,toggle],[stone,()=>boost(count.valueAsNumber)],[next,advance]]) {
    button.addEventListener('click', async () => {
      if (busy) return;
      busy = true;
      render();
      try { await action(); }
      finally { busy = false; render(); }
    });
  }

  function renderRoots(player) {
    const ids = player.spiritRoots.rootIds;
    const {element:selected} = player.cultivation.initiation;
    if (ids.length !== rootRows.length || ids.some((id,index) => rootRows[index]?.id !== id)) {
      rootRows = ids.map(id => {
        const row = document.createElement('li');
        const label = document.createElement('span');
        const progress = document.createElement('progress');
        const value = document.createElement('strong');
        label.textContent = getSpiritRoot(id).name;
        progress.max = 1;
        progress.setAttribute('aria-label', `Tu vi ${label.textContent}`);
        row.append(label,progress,value);
        return {id,row,label,progress,value};
      });
      rootList.replaceChildren(...rootRows.map(({row})=>row));
      element.replaceChildren(...ids.map(id=>new Option(getSpiritRoot(id).name,id)));
    }
    for (const {id,row,label,progress,value} of rootRows) {
      const tier = rootCultivationTier(player,id);
      setText(label,player.tier === mortalTier ? getSpiritRoot(id).name : `${getSpiritRoot(id).name} · Tầng ${tier.level}`);
      row.toggleAttribute('data-selected',id === selected);
      progress.value = cultivationRootProgress(player,id);
      setText(value,formatCultivationPercent(progress.value));
    }
    if (element.value !== selected && selected) element.value = selected;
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
    const lagging = player.spiritRoots.rootIds.find(id => rootCultivationRank(player,id) < cultivationRank(player.tier));

    const allowed = canCultivateTier(player);
    const balance = getSpiritStones(player);
    const plan = practiceAdvancePlan(player);
    const pill = plan?.pill;
    const pills = pill ? pillCount(player,pill.id) : 0;
    setText(field('tier'),player.tier.label);
    setText(field('location'),pool ? 'Trong vùng nước Linh Trì' : inRetreat() ? 'Trên bờ Linh Trì' : 'Ngoài Linh Trì');
    setText(field('source'),practiceSource(player,pool));
    const nextTier = plan?.next;
    setText(field('state'), !initiation.learned ? 'Gặp Giáo tập Nội môn để học Pháp quyết.' :
      player.tier===foundationTier ? 'Đã đạt cảnh giới cao nhất hiện tại.' : ready ? (plan.catchUp ? `Đủ điều kiện tu đuổi lên ${nextTier.label}.` : firstTier ? 'Dùng Nhập Môn Đan để lên thẳng Luyện Khí tầng 1.' : `Đủ điều kiện lên ${nextTier.label}.`) :
      introRite ? (pool ? 'Cần 1 Nhập Môn Đan. Luyện thêm trong Đan Phòng.' : 'Xuống vùng nước Linh Trì để dùng Nhập Môn Đan.') :
      full && !canFinishCultivationTraining(player) ? `Còn bài nhập môn «${chapterOneView(player).title}».` :
      plan?.catchUp && progress < 1 ? 'Căn đang chọn cần tu đuổi đến tầng hiện tại.' :
      plan?.catchUp && pills < plan.cost ? 'Cần thêm đan dược để tu đuổi.' :
      full && plan && pills < plan.cost ? 'Cần thêm đan dược để tiến tầng.' :
      full && player.tier===mortalTier && !pool ? 'Xuống vùng nước Linh Trì để tiến tầng.' :
      progress===1 && lagging ? `Chọn căn ${getSpiritRoot(lagging).name} để tu đuổi.` :
      progress===1 && !full ? 'Căn này đã đầy. Chọn Linh căn tiếp theo.' :
      active ? 'Đang vận công.' : meditating ? 'Đang xác nhận lượt vận công…' : 'Chọn hệ dẫn khí và bắt đầu vận công.');
    renderRoots(player);
    element.disabled = busy || !initiation.learned || Boolean(meditating);
    meter.value = progress;
    setText(field('percent'),formatCultivationPercent(progress));
    setText(field('pill'),pill && initiation.learned ? `Đan cần dùng · ${pill.name} (${pills}/${plan.cost})` : '');
    setText(field('stones'),`· Có ${balance}`);
    count.max = balance;
    const amount = count.valueAsNumber;
    const validCount = Number.isSafeInteger(amount) && amount>0 && amount<=balance;
    field('stone-controls').hidden = !pool || !allowed;
    setText(field('stone-note'),`×1,5 · 60 giây mỗi viên${validCount ? ` · Nạp thêm ${amount * stoneDuration} giây` : ''}${initiation.stoneTime > 0 ? ` · Còn ${Math.ceil(initiation.stoneTime)} giây` : ''}`);
    stone.disabled = busy || !active || !validCount || progress>=1;
    setText(start, !initiation.learned ? 'Tìm Giáo tập Nội môn' : meditating ? 'Dừng vận công' : 'Vận công');
    start.hidden = ready || introRite;
    start.disabled = busy || (initiation.learned && (!allowed || progress===1 && !meditating));
    setText(next,plan?.catchUp ? 'Tu đuổi Linh căn' : firstTier ? 'Dùng Nhập Môn Đan' : player.tier===perfectedTier ? 'Đột phá Trúc Cơ' : 'Tiến tầng');
    next.hidden = !ready;
    next.disabled = busy;
    route.hidden = pool || !allowed || !canEnterRetreat(player);
    setText(route,inRetreat() ? 'Xuống Linh Trì' : 'Đến Linh Trì');
  }

  return {render, advance, toggle, open() { openDialog(dialog); render(); }};
}
