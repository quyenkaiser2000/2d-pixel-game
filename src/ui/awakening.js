import { qiAbsorptionRate, stoneDuration, stoneMultiplier } from '../characters/intro-cultivation.js';
import { canCultivateTier, canFinishCultivationTraining, chapterOneView } from '../quests/chapter-one.js';
import { foundationTier, perfectedTier } from '../characters/cultivation-tiers.js';
import { getSpiritStones } from '../characters/currency.js';
import { getSpiritRoot, spiritRootColors } from '../characters/spirit-roots.js';
import { setText } from './hud.js';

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

export function bindQuietSeat(dialog, openDialog, {getHero, isCultivating, inPool, canAdvanceHere, selectElement, toggle, boost, advance}) {
  const field = name => dialog.querySelector(`[data-practice-${name}]`);
  const element = field('element');
  const meter = dialog.querySelector('#practice-progress');
  const start = field('toggle');
  const stone = field('stone');
  const next = field('advance');
  const percent = new Intl.NumberFormat('vi-VN',{style:'percent',maximumFractionDigits:3});
  const amount = new Intl.NumberFormat('vi-VN',{maximumFractionDigits:1});
  element.addEventListener('change', () => { selectElement(element.value); render(); });
  start.addEventListener('click', () => { toggle(); render(); });
  stone.addEventListener('click', () => { boost(); render(); });
  next.addEventListener('click', () => { advance(); render(); });

  function render() {
    if (!dialog.open) return;
    const {player, meditating: seated, cultivationIntent} = getHero();
    const meditating = seated && cultivationIntent;
    const {progress, initiation} = player.cultivation;
    const active = isCultivating();
    const roots = player.spiritRoots.rootIds;
    const balance = getSpiritStones(player);
    const isRefining = player.tier !== foundationTier;
    const permitted = canCultivateTier(player);
    const pool = inPool();
    const ready = canAdvanceHere();
    const time = Math.ceil(initiation.stoneTime);
    const fullMessage = !canFinishCultivationTraining(player)
      ? `Tu vi đã đầy. Hoàn thành nhiệm vụ «${chapterOneView(player).title}» để tiến tầng.`
      : player.tier === perfectedTier
      ? 'Tu vi đã đầy. Đột phá Trúc Cơ cần chuẩn bị riêng.'
      : 'Tu vi đã đầy. Mốc kế tiếp cần ổn định căn cơ.';
    const source = !pool ? 'Ngoài Linh Trì · 0,001% Tu vi/giây' : time ? `Thiên địa · hấp thu ×${stoneMultiplier} · còn ${time} giây vận công` : 'Thiên địa · Khẩu quyết nhập môn';
    const capacity = player.tier.cultivationQi;
    const qi = field('qi');
    qi.hidden = !capacity;
    if (capacity) setText(qi, `${amount.format(progress * capacity)} / ${amount.format(capacity)} linh khí`);

    setText(field('state'), !initiation.learned ? 'Gặp Giáo tập Nội môn ở quảng trường Thiên Môn Phong để học pháp quyết.' :
      ready ? 'Tu vi đã đầy. Có thể tiến cảnh.' :
      !isRefining ? 'Đã đạt cảnh giới cao nhất hiện tại.' :
      !permitted ? 'Học Pháp quyết vận công để luyện hóa Linh khí.' :
      (progress === 1 ? (player.tier.realmId === 'pham-nhan' && !pool && canFinishCultivationTraining(player) ? 'Xuống vùng nước Linh Trì để lên Luyện Khí tầng 1.' : fullMessage) :
      active ? 'Đang hấp thu linh khí và luyện hóa thành tu vi.' :
      meditating ? 'Đang xác nhận lượt vận công…' : 'Chọn hệ linh căn, rồi vận công để bắt đầu.'));
    if (element.options.length !== roots.length || roots.some((id,i)=>element.options[i]?.value !== id)) {
      element.replaceChildren(...roots.map(id=>new Option(getSpiritRoot(id).name,id)));
    }
    if (initiation.element && element.value !== initiation.element) element.value = initiation.element;
    element.disabled = !initiation.learned || Boolean(meditating);
    meter.value = progress;
    setText(field('percent'), percent.format(progress));
    setText(field('source'), initiation.learned ? source : 'Chưa học khẩu quyết');
    setText(field('stones'), String(balance));
    const selected = getSpiritRoot(initiation.element);
    if (selected) dialog.style.setProperty('--root-light', spiritRootColors[selected.id]);
    else dialog.style.removeProperty('--root-light');
    setText(field('hint'), selected
      ? `Đang chọn ${selected.name}. Khẩu quyết nhập môn có cùng hiệu quả với cả năm hệ tại đây.`
      : 'Đá Thử Linh xác định hệ khí nhân vật có thể dẫn.');
    setText(field('note'), pool ? `Hấp thu tự nhiên ${qiAbsorptionRate} linh khí/giây. Mỗi Linh thạch Hạ phẩm tăng tốc hấp thu ×${stoneMultiplier} trong ${stoneDuration} giây vận công.` : 'Vào vùng nước Linh Trì để hấp thu nhanh và dùng Linh thạch.');
    setText(start, meditating ? 'Dừng vận công' : 'Vận công');
    start.disabled = !permitted || !isRefining || (progress === 1 && !meditating);
    setText(next, player.tier === perfectedTier ? 'Đột phá Trúc Cơ' : 'Tiến tầng');
    next.hidden = !ready;
    next.disabled = !ready;
    stone.hidden = !pool;
    stone.disabled = !active || !isRefining || !balance || time > 0 || progress >= 1;
  }

  return {render, advance, toggle, open() { openDialog(dialog); render(); }};
}
