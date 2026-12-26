import {daoGrade, daoGrades, daoPatterns, fusedRoots, fusionOf, fusionShare, fusionStages, patternCounts, patternMilestones, patternRank, patternSlots, pendingPatterns, recarveCost} from '../characters/dao-co.js';
import {fusionQuote} from '../characters/dao-fusion.js';
import {falseCoreTier} from '../characters/cultivation-tiers.js';
import {formatCultivationPercent} from '../characters/intro-cultivation.js';
import {spiritRootModifiers} from '../characters/spirit-root-passives.js';
import {getSpiritRoot, spiritRoots} from '../characters/spirit-roots.js';
import {setText} from './hud.js';
import {rootContributionText, rootContributionView} from './root-contribution.js';
import {spiritRootEffectText} from './spirit-root-text.js';

const names = Object.fromEntries(daoPatterns.map(({id, name}) => [id, name]));
const maxSlots = falseCoreTier.level;
// Vị trí trên vòng tròn, bắt đầu từ đỉnh và đi theo chiều kim đồng hồ.
const around = (index, total, radius) => {
  const angle = (index / total - .25) * 2 * Math.PI;
  return `left:${(50 + radius * Math.cos(angle)).toFixed(2)}%;top:${(50 + radius * Math.sin(angle)).toFixed(2)}%`;
};

// Trang Đạo Cơ, mở từ Trúc Cơ. Bên trái là đồ hình: vòng ngoài các đường Đạo Văn, vòng trong năm hành, giữa là phẩm.
// Tu vi không thuộc trang này. Chỉ thanh dung hợp hành mới là việc của Đạo Cơ.
// Bên phải khắc Đạo Văn hoặc dung hợp hành còn thiếu.
export function bindDaoCoPanel(host, {carve, fuse, practice, recipe}) {
  host.innerHTML = `
    <div class="dao-stage">
      <header><h3 data-dao-grade></h3></header>
      <div class="dao-ring">
        <ol class="dao-lines" data-dao-lines aria-label="Các đường Đạo Văn"></ol>
        <div class="dao-elements" role="group" aria-label="Năm hành trong Đạo Cơ">${spiritRoots.map(({id, name}, index) => `
          <button type="button" data-dao-element="${id}" data-root-element="${id}" style="${around(index, 5, 25)}">
            <i class="spirit-root-glyph" aria-hidden="true"></i><span>${name}</span>
          </button>`).join('')}
        </div>
        <div class="dao-core" data-dao-core><strong data-dao-percent></strong><small data-dao-bar></small></div>
      </div>
      <p data-dao-summary></p>
      <button type="button" class="dao-button" data-dao-practice hidden></button>
    </div>
    <div class="dao-side">
      <nav class="item-workspace-tabs" aria-label="Phần của Đạo Cơ">
        <button type="button" data-dao-tab="patterns">Khắc Đạo Văn</button>
        <button type="button" data-dao-tab="elements">Dung hợp Ngũ hành</button>
      </nav>
      <section data-dao-view="patterns">
        <p data-dao-hint role="status"></p>
        <div class="dao-patterns">${daoPatterns.map(({id, name}) => `
          <article data-dao-pattern="${id}">
            <h4>${name} <span data-dao-count></span></h4>
            <p data-dao-each></p>
            <ul data-dao-ranks></ul>
            <button type="button" class="dao-button"></button>
          </article>`).join('')}</div>
      </section>
      <section data-dao-view="elements" class="dao-fusion">
        <header><i class="spirit-root-glyph" aria-hidden="true"></i><div><h4 data-dao-name></h4><p data-dao-role></p></div><span data-dao-state></span></header>
        <p data-dao-gift></p>
        <ul class="dao-costs" data-dao-costs></ul>
        <div class="dao-actions">
          <button type="button" class="dao-button" data-dao-fuse></button>
          <button type="button" class="dao-button" data-dao-recipe></button>
        </div>
        <p data-dao-advice></p>
        <ol class="dao-stages" data-dao-stages aria-label="Giá dung hợp theo kỳ">${fusionStages.map(({label, fragments, pills, hours}) => `
          <li><strong>${label}</strong><span>${fragments} Mảnh Linh Căn</span><span>${pills} viên đan</span><span>${hours} giờ vận công</span></li>`).join('')}</ol>
      </section>
    </div>`;
  const find = selector => host.querySelector(selector);
  const lines = find('[data-dao-lines]');
  const cards = [...host.querySelectorAll('[data-dao-pattern]')];
  const elements = [...host.querySelectorAll('[data-dao-element]')];
  const tabs = [...host.querySelectorAll('[data-dao-tab]')];
  const views = [...host.querySelectorAll('[data-dao-view]')];
  const info = find('.dao-fusion'), core = find('[data-dao-core]');
  const fuseButton = find('[data-dao-fuse]'), recipeButton = find('[data-dao-recipe]');
  let player, picked, element, tab = 'patterns', busy = false, shownFusion;

  async function run(action) {
    if (busy) return;
    busy = true;
    render();
    try { return await action(); }
    finally { busy = false; render(); }
  }
  lines.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || busy) return;
    const index = Number(button.dataset.index);
    tab = 'patterns';
    picked = picked === index ? undefined : index;
    render();
    lines.querySelector(`[data-index="${index}"]`)?.focus({preventScroll:true});
  });
  for (const button of elements) button.addEventListener('click', () => {
    tab = 'elements';
    element = button.dataset.daoElement;
    render();
  });
  for (const button of tabs) button.addEventListener('click', () => { tab = button.dataset.daoTab; render(); });
  for (const card of cards) card.querySelector('button').addEventListener('click', () => run(async () => {
    if (await carve(card.dataset.daoPattern, picked)) picked = undefined;
  }));
  fuseButton.addEventListener('click', () => run(() => fuse(element)));
  recipeButton.addEventListener('click', () => recipe(recipeButton.dataset.pill));
  find('[data-dao-practice]').addEventListener('click', () => practice());

  function renderPatterns() {
    const patterns = player.cultivation.initiation.daoCo?.patterns ?? [];
    const pending = pendingPatterns(player), slots = patternSlots(player);
    if (!(picked < patterns.length)) picked = undefined;
    const counts = patternCounts(patterns);
    const affordable = player.cultivation.initiation.rootFragments >= recarveCost.fragments && player.currency.linhThach >= recarveCost.stones;
    lines.replaceChildren(...Array.from({length:maxSlots}, (_, index) => {
      const item = document.createElement('li'), id = patterns[index];
      const line = document.createElement(id ? 'button' : 'span');
      item.style.cssText = around(index, maxSlots, 43);
      line.textContent = id ? names[id].replace(' Văn', '') : index < slots ? '+' : '';
      line.title = id ? `Đường ${index + 1} · ${names[id]}` : index < slots ? `Đường ${index + 1} · Chưa khắc` : `Đường ${index + 1} · Mở khi lên tầng ${index + 1}`;
      line.setAttribute('aria-label', line.title);
      line.dataset.open = String(index < slots);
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
    setText(find('[data-dao-hint]'), picked !== undefined
      ? `Khắc lại đường ${picked + 1} · tốn ${recarveCost.fragments} Mảnh Linh Căn và ${recarveCost.stones} Linh thạch${affordable ? '' : ' · Chưa đủ'}. Chọn loại Đạo Văn mới.`
      : pending ? `Còn ${pending} đường chưa khắc. Mỗi tầng Trúc Cơ được khắc một đường.`
        : 'Mỗi tầng Trúc Cơ được khắc một đường. Bấm vào một đường đã khắc trên vòng tròn để đổi loại. Chỉ số gốc là chưa tính trang bị.');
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
    setText(tabs[0], pending ? `Khắc Đạo Văn · còn ${pending}` : 'Khắc Đạo Văn');
  }

  function renderElements() {
    const fused = new Set(fusedRoots(player)), fusing = fusionOf(player)?.id;
    if (!element) element = fusing ?? spiritRoots.find(({id}) => !fused.has(id))?.id ?? player.spiritRoots.primaryId;
    for (const button of elements) {
      const id = button.dataset.daoElement;
      const state = fused.has(id) ? 'fused' : fusing === id ? 'fusing' : 'missing';
      button.dataset.state = state;
      button.style.setProperty('--share', fusing === id ? fusionShare(player, id) : 0);
      button.setAttribute('aria-pressed', String(tab === 'elements' && element === id));
      button.setAttribute('aria-label', `${getSpiritRoot(id).name} · ${{fused:'đã nhập', fusing:'đang dung hợp', missing:'chưa nhập'}[state]}`);
    }
    const root = getSpiritRoot(element), quote = fusionQuote(player, element), own = fused.has(element);
    info.dataset.rootElement = element;
    setText(find('[data-dao-name]'), `Hành ${root.name}`);
    setText(find('[data-dao-role]'), `${root.talent.name} · ${root.role}`);
    setText(find('[data-dao-state]'), own ? 'Đã nhập' : fusing === element ? `Dung hợp ${formatCultivationPercent(fusionShare(player, element))}` : 'Chưa nhập');
    const contribution = quote.owned ? rootContributionView(player).get(element) : undefined;
    setText(find('[data-dao-gift]'), contribution ? rootContributionText(contribution, true)
      : `Khi nhập xong: ${spiritRootEffectText(element, spiritRootModifiers({awakened:true, rootIds:[element], primaryId:element, rootLayers:{[element]:9}}))}, cùng phần chỉ số riêng của hành ${root.name}.`);
    const costs = find('[data-dao-costs]');
    costs.hidden = quote.owned;
    if (!quote.owned) costs.replaceChildren(...[
      ['Mảnh Linh Căn', `${quote.fragments}/${quote.cost.fragments}`, quote.fragments >= quote.cost.fragments],
      [quote.pill.name, `${quote.pills}/${quote.cost.pills}`, quote.pills >= quote.cost.pills],
      ['Vận công trong Linh Trì · tính vào 3 giờ mỗi ngày', `${quote.cost.hours} giờ`]
    ].map(([label, value, enough]) => {
      const row = document.createElement('li'), amount = document.createElement('strong');
      amount.textContent = value;
      if (enough !== undefined) row.dataset.enough = String(enough);
      row.append(label, amount);
      return row;
    }));
    fuseButton.hidden = recipeButton.hidden = quote.owned;
    fuseButton.disabled = busy || !quote.ready;
    setText(fuseButton, `Dung hợp ${root.name} vào Đạo Cơ`);
    recipeButton.dataset.pill = quote.pill.id;
    setText(recipeButton, `Xem công thức ${quote.pill.name}`);
    const missing = spiritRoots.length - player.spiritRoots.rootIds.length;
    setText(find('[data-dao-advice]'), fusing && !quote.owned
      ? `Đang dung hợp hành ${getSpiritRoot(fusing).name}. Xong hành này mới mở được hành tiếp theo.`
      : missing ? 'Hành dung hợp ở Trúc Cơ mạnh ngang hành mở từ Luyện Khí, chỉ tốn công hơn và đắt dần theo kỳ:'
        : fusing ? `Vận công để đầy thanh dung hợp. Đây là hành cuối cùng của Đạo Cơ.` : 'Đạo Cơ đã đủ năm hành.');
    const stages = find('[data-dao-stages]');
    stages.hidden = !missing;
    for (const [index, row] of [...stages.children].entries()) row.toggleAttribute('data-now', index === quote.stage);
    setText(tabs[1], `Dung hợp Ngũ hành · ${fused.size}/5`);
  }

  // Lõi hiện phẩm và số hành. Khi đang dung hợp thì hiện hành đó đã nhập được bao nhiêu.
  function tick() {
    if (!player) return;
    const fusing = fusionOf(player)?.id;
    if (fusing !== shownFusion) return render();
    const count = fusedRoots(player).length, share = fusing ? fusionShare(player, fusing) : count / spiritRoots.length;
    core.style.setProperty('--share', share);
    core.dataset.fusing = String(Boolean(fusing));
    setText(find('[data-dao-percent]'), fusing ? formatCultivationPercent(share) : `${count}/${spiritRoots.length}`);
    setText(find('[data-dao-bar]'), fusing ? `Dung hợp ${getSpiritRoot(fusing).name}` : 'hành');
    if (fusing) find(`[data-dao-element="${fusing}"]`).style.setProperty('--share', share);
  }

  function render() {
    const count = fusedRoots(player).length, practiceButton = find('[data-dao-practice]');
    shownFusion = fusionOf(player)?.id;
    setText(find('[data-dao-grade]'), `Đạo Cơ ${daoGrade(player)}`);
    setText(find('[data-dao-summary]'), count < spiritRoots.length
      ? `${count}/${spiritRoots.length} hành đã nhập · Thêm một hành để lên ${daoGrades[count]}`
      : 'Đủ năm hành · Phẩm cao nhất');
    practiceButton.hidden = !shownFusion;
    if (shownFusion) setText(practiceButton, `Vận công dung hợp ${getSpiritRoot(shownFusion).name}`);
    renderPatterns();
    renderElements();
    for (const button of tabs) button.setAttribute('aria-pressed', String(button.dataset.daoTab === tab));
    for (const view of views) view.hidden = view.dataset.daoView !== tab;
    tick();
  }

  // focus: mã hành cần xem ngay, dùng khi đi từ bảng Linh căn sang.
  function show(current, focus) {
    if (player !== current) picked = undefined;
    player = current;
    if (focus) { tab = 'elements'; element = focus; }
    render();
  }
  return {show, tick};
}
