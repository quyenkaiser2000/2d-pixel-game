import {daoGrade, daoPatterns, fusedRoots, fusionOf, patternCounts, patternMilestones, patternRank, patternSlots, pendingPatterns, recarveCost} from '../characters/dao-co.js';
import {canPracticeBar} from '../characters/intro-cultivation.js';
import {getSpiritRoot} from '../characters/spirit-roots.js';
import {setText} from './hud.js';

const names = Object.fromEntries(daoPatterns.map(({id, name}) => [id, name]));

// Khung Đạo Cơ nằm dưới bảng Linh căn, chỉ hiện từ Trúc Cơ: phẩm Đạo Cơ và nơi khắc Đạo Văn.
export function bindDaoCoPanel(host, carve) {
  host.className = 'dao-co';
  host.setAttribute('aria-labelledby', 'dao-co-heading');
  host.innerHTML = `
    <header>
      <h3 id="dao-co-heading"></h3>
      <p data-dao-summary></p>
    </header>
    <ol class="dao-lines" data-dao-lines aria-label="Các đường Đạo Văn"></ol>
    <p data-dao-hint role="status"></p>
    <div class="dao-patterns">${daoPatterns.map(({id, name}) => `
      <article data-dao-pattern="${id}">
        <h4>${name} <span data-dao-count></span></h4>
        <p data-dao-each></p>
        <ul data-dao-ranks></ul>
        <button type="button"></button>
      </article>`).join('')}</div>`;
  const lines = host.querySelector('[data-dao-lines]');
  const hint = host.querySelector('[data-dao-hint]');
  const cards = [...host.querySelectorAll('[data-dao-pattern]')];
  let player, picked, busy = false;

  lines.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || busy) return;
    const index = Number(button.dataset.index);
    picked = picked === index ? undefined : index;
    render();
  });
  for (const card of cards) card.querySelector('button').addEventListener('click', async () => {
    if (busy) return;
    busy = true;
    render();
    try {
      if (await carve(card.dataset.daoPattern, picked)) picked = undefined;
    } finally {
      busy = false;
      render();
    }
  });

  function render() {
    const patterns = player.cultivation.initiation.daoCo?.patterns ?? [];
    const pending = pendingPatterns(player), slots = patternSlots(player);
    if (!(picked < patterns.length)) picked = undefined;
    const counts = patternCounts(patterns);
    const fusing = fusionOf(player)?.id;
    const affordable = player.cultivation.initiation.rootFragments >= recarveCost.fragments && player.currency.linhThach >= recarveCost.stones;
    setText(host.querySelector('#dao-co-heading'), `Đạo Cơ ${daoGrade(player)} · ${player.tier.label}`);
    setText(host.querySelector('[data-dao-summary]'), `${fusedRoots(player).length}/5 hành đã nhập`
      + (fusing ? ` · Đang dung hợp ${getSpiritRoot(fusing).name}` : '')
      + (canPracticeBar(player) ? ' · Mọi hành lên tầng cùng Đạo Cơ' : ' · Đạo Cơ đã tới Giả Đan'));
    lines.replaceChildren(...Array.from({length:slots}, (_, index) => {
      const item = document.createElement('li'), id = patterns[index];
      const line = document.createElement(id ? 'button' : 'span');
      line.textContent = id ? names[id].replace(' Văn', '') : '+';
      line.title = id ? `Đường ${index + 1} · ${names[id]}` : `Đường ${index + 1} · Chưa khắc`;
      line.setAttribute('aria-label', line.title);
      if (id) {
        line.type = 'button';
        line.dataset.index = index;
        line.dataset.daoLine = id;
        line.disabled = busy;
        line.setAttribute('aria-pressed', String(picked === index));
      }
      item.append(line);
      return item;
    }));
    setText(hint, picked !== undefined
      ? `Khắc lại đường ${picked + 1} · tốn ${recarveCost.fragments} Mảnh Linh Căn và ${recarveCost.stones} Linh thạch${affordable ? '' : ' · Chưa đủ'}. Chọn loại Đạo Văn mới.`
      : pending ? `Còn ${pending} đường chưa khắc. Mỗi tầng Trúc Cơ được khắc một đường.`
        : 'Mỗi tầng Trúc Cơ được khắc một đường. Bấm vào một đường đã khắc để đổi loại.');
    for (const [index, card] of cards.entries()) {
      const {id, tiers, healing, text:[each, rankText]} = daoPatterns[index];
      const rank = patternRank(counts[id]);
      setText(card.querySelector('[data-dao-count]'), `${counts[id]} đường`);
      setText(card.querySelector('[data-dao-each]'), `Mỗi đường ${each}`);
      card.querySelector('[data-dao-ranks]').replaceChildren(...patternMilestones.map((need, step) => {
        const row = document.createElement('li');
        row.dataset.reached = String(rank > step);
        row.textContent = `${need} đường · ${rankText(tiers[step], healing[step])}`;
        return row;
      }));
      const button = card.querySelector('button');
      const redo = picked !== undefined;
      button.hidden = !redo && !pending;
      button.disabled = busy || redo && (patterns[picked] === id || !affordable);
      setText(button, redo ? 'Đổi sang loại này' : 'Khắc một đường');
    }
  }

  return current => {
    player = current;
    host.hidden = !patternSlots(player) || !player.spiritRoots.awakened;
    if (!host.hidden) render();
  };
}
