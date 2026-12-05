import { canPracticeAdvance, stoneDuration, stoneMultiplier } from '../characters/intro-cultivation.js';
import { perfectedTier } from '../characters/cultivation-tiers.js';
import { getSpiritStones } from '../characters/currency.js';
import { getSpiritRoot, spiritRootColors } from '../characters/spirit-roots.js';
import { setText } from './hud.js';

export function bindAwakeningNotice(notice, openRoots) {
  const summary = notice.querySelector('[data-awakening-summary]');
  const roots = notice.querySelector('[data-awakening-roots]');
  const view = notice.querySelector('[data-awakening-view]');
  let timer;

  function hide() {
    clearTimeout(timer);
    notice.hidden = true;
  }

  view.addEventListener('click', () => { if (openRoots()) hide(); });
  notice.addEventListener('focusin', () => clearTimeout(timer));
  notice.addEventListener('focusout', () => { if (!notice.hidden) timer = setTimeout(hide, 8500); });

  return ({rootIds}, earned) => {
    clearTimeout(timer);
    const cards = rootIds.map(id => {
      const item = document.createElement('li');
      item.style.setProperty('--element', spiritRootColors[id]);
      const icon = document.createElement('img');
      icon.src = new URL(`../../assets/ui/linh-can/${id}.png`, import.meta.url).href;
      icon.alt = '';
      const name = document.createElement('span');
      name.textContent = getSpiritRoot(id).name;
      item.append(icon, name);
      return item;
    });
    roots.replaceChildren(...cards);
    notice.style.setProperty('--root-light', spiritRootColors[rootIds[0]]);
    notice.hidden = true;
    // Restart the presentation on later visits to the stone.
    void notice.offsetWidth;
    notice.hidden = false;
    setText(summary, earned ? 'Đã thức tỉnh Linh căn' : 'Linh căn của bạn');
    timer = setTimeout(hide, 8500);
  };
}

export function bindQuietSeat(dialog, openDialog, {getHero, isCultivating, selectElement, toggle, boost, advance}) {
  const field = name => dialog.querySelector(`[data-practice-${name}]`);
  const element = field('element');
  const meter = dialog.querySelector('#practice-progress');
  const start = field('toggle');
  const stone = field('stone');
  const next = field('advance');
  const percent = new Intl.NumberFormat('vi-VN',{style:'percent',maximumFractionDigits:1});
  element.addEventListener('change', () => { selectElement(element.value); render(); });
  start.addEventListener('click', () => { toggle(); render(); });
  stone.addEventListener('click', () => { boost(); render(); });
  next.addEventListener('click', () => { advance(); render(); });

  function render() {
    if (!dialog.open) return;
    const {player, meditating} = getHero();
    const {progress, initiation} = player.cultivation;
    const active = isCultivating();
    const roots = player.spiritRoots.rootIds;
    const balance = getSpiritStones(player);
    const isRefining = player.tier.realmId === 'luyen-khi';
    const ready = canPracticeAdvance(player);
    const time = Math.ceil(initiation.stoneTime);
    const fullMessage = player.tier === perfectedTier
      ? 'Tu vi đã đầy. Đột phá Trúc Cơ cần chuẩn bị riêng.'
      : 'Tu vi đã đầy. Mốc kế tiếp cần ổn định căn cơ.';
    const source = time ? `Thiên địa và Linh thạch · hỗ trợ còn ${time} giây` : 'Thiên địa · Khẩu quyết nhập môn';

    setText(field('state'), !initiation.learned ? 'Học khẩu quyết từ Đệ tử dẫn đường ở Sơn Môn để bắt đầu.' :
      ready ? 'Tu vi đã đầy. Chọn Tiến tầng khi đang vận công.' :
      !isRefining ? 'Khẩu quyết nhập môn dùng trong Luyện Khí.' :
      progress === 1 ? fullMessage :
      active ? 'Đang hấp thu linh khí và luyện hóa thành tu vi.' :
      meditating ? 'Đang xác nhận lượt vận công…' : 'Chọn hệ linh căn, rồi vận công để bắt đầu.');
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
    setText(field('note'), `1 Linh thạch tăng gấp ${stoneMultiplier} tốc độ luyện hóa trong ${stoneDuration} giây vận công. Chân khí dùng để thi triển kỹ năng.`);
    setText(start, meditating ? 'Dừng vận công' : 'Vận công');
    start.disabled = !initiation.learned || !isRefining;
    next.hidden = !ready;
    next.disabled = !active;
    stone.disabled = !active || !isRefining || !balance || time > 0 || progress >= 1;
  }

  return {render, open() { openDialog(dialog); render(); }};
}
