import { cultivationPaths, skillTreeColumns, skillTreeFor } from '../skills/skill-tree.js';
import { swordPassives, swordStudy } from '../skills/sword-study.js';
import { getSkillCatalog } from '../skills/skill-catalog.js';
import { hasAwakenedConvergence } from '../skills/five-elements.js';
import { comprehensionChance } from '../skills/comprehension.js';
import { pointsLabel } from '../skills/skill-grades.js';

const icons = new Map([...getSkillCatalog('kiem-tu'), ...swordPassives].map(skill => [skill.id, skill.icon]));

export const skillTreeStates = Object.freeze({
  learned:{text:'Đã ngộ', mark:'●'},
  ready:{text:'Tham ngộ được', mark:'◐'},
  gate:{text:'Chưa tới ngưỡng', mark:'○'},
  locked:{text:'Thiếu bí kíp', mark:'◇'},
  designed:{text:'Sắp mở', mark:'✦'},
  planned:{text:'Dự kiến', mark:'⌛'},
  sealed:{text:'Chưa khai mở', mark:'🔒'}
});

const filters = [
  {id:'all', name:'Tất cả'},
  {id:'active', name:'Võ kỹ'},
  {id:'passive', name:'Tâm pháp'}
];

// Màu theo tỷ lệ: xanh dễ, vàng vừa, đỏ khó.
export const chanceBand = chance => chance > 60 ? 'high' : chance >= 25 ? 'mid' : 'low';

// Trạng thái thật của một nút: chiêu đã có lấy từ bí kíp và ngưỡng Tham Ngộ, chiêu chưa làm hiện "Sắp mở".
export function skillTreeNodeState(player, node) {
  if (node.status !== 'live') return node.status;
  if (node.id === 'ngu-hanh-quy-nguyen') return hasAwakenedConvergence(player?.spiritRoots) ? 'learned' : 'locked';
  const study = swordStudy(player, node.id);
  if (!study) return 'locked';
  if (study.learned) return 'learned';
  if (study.canLearn || study.canComprehend) return 'ready';
  return study.requirements.some(r => r.kind === 'gate' && !r.met) ? 'gate' : 'locked';
}

// Tỷ lệ hiện trên nút. Chiêu đã thiết kế cũng tính thử để người chơi biết sau này khó cỡ nào.
export function skillTreeNodeChance(player, node) {
  if (node.status === 'sealed' || node.status === 'planned' || node.profile?.entry) return null;
  if (node.status === 'live') {
    const study = swordStudy(player, node.id);
    return study && !study.learned ? study.chance : null;
  }
  return comprehensionChance(player, node.profile, {id:node.id}).chance;
}

function element(tag, className, text) {
  const item = document.createElement(tag);
  if (className) item.className = className;
  if (text !== undefined) item.textContent = text;
  return item;
}

function tabButton(text, data, value) {
  const button = element('button', '', text);
  button.type = 'button';
  button.dataset[data] = value;
  return button;
}

export function bindSkillTree(container, {onSelect, onPath, canDrag = () => false}) {
  container.innerHTML = `
    <div class="skills-bar-heading skills-tree-head">
      <h3 id="skills-tree-heading">Cây kỹ năng</h3>
      <div class="skills-tabs" role="group" aria-label="Loại tu" data-tree-paths></div>
      <div class="skills-tabs" role="group" aria-label="Lọc kỹ năng" data-tree-filters></div>
    </div>
    <ul class="skills-tree-legend" aria-label="Chú thích">
      ${Object.entries(skillTreeStates).map(([id, {text, mark}]) =>
        `<li data-state="${id}"><span aria-hidden="true">${mark}</span>${text}</li>`).join('')}
      <li class="skills-tree-odds"><span data-band="high">&gt;60%</span><span data-band="mid">25–60%</span><span data-band="low">&lt;25%</span> tỷ lệ ngộ</li>
    </ul>
    <p class="skills-tree-note" data-tree-note></p>
    <div class="skills-tree-scroll"><div class="skills-tree-grid" data-tree-grid role="table" aria-labelledby="skills-tree-heading"></div></div>
    <aside class="skills-tree-preview" data-tree-preview hidden aria-live="polite"></aside>
  `;
  const paths = container.querySelector('[data-tree-paths]');
  const filterBar = container.querySelector('[data-tree-filters]');
  const grid = container.querySelector('[data-tree-grid]');
  const note = container.querySelector('[data-tree-note]');
  const preview = container.querySelector('[data-tree-preview]');
  let player, pathId = 'kiem-tu', selectedId, previewId, filter = 'all', expanded = false;

  for (const path of cultivationPaths) {
    const button = tabButton(path.open ? path.name : `${path.name} 🔒`, 'treePath', path.id);
    button.disabled = !path.open;
    if (!path.open) button.title = `${path.name} · Chưa khai mở`;
    button.addEventListener('click', () => {
      if (pathId === path.id) return;
      pathId = path.id;
      filter = 'all';
      previewId = undefined;
      render();
      onPath?.(pathId);
    });
    paths.append(button);
  }
  for (const item of filters) {
    const button = tabButton(item.name, 'treeFilter', item.id);
    button.addEventListener('click', () => {
      filter = item.id;
      render();
    });
    filterBar.append(button);
  }

  // Chiêu đã thiết kế chưa chơi được: bấm vào thì xem trước ngay trong cây.
  function renderPreview(node) {
    preview.hidden = !node;
    if (!node) return preview.replaceChildren();
    const {design, profile} = node;
    const secret = design?.hidden;
    const close = element('button', 'skills-tree-preview-close', '×');
    close.type = 'button';
    close.setAttribute('aria-label', 'Đóng xem trước');
    close.addEventListener('click', () => {
      previewId = undefined;
      render();
    });
    const head = element('p', 'skills-tree-preview-head');
    head.style.setProperty('--grade-color', profile.rank.color);
    head.append(element('strong', '', secret ? '???' : node.name), element('span', '', profile.rank.label));
    const rows = [
      ['Ngưỡng thử', pointsLabel(profile.gate)],
      ['Mốc ngộ (50%)', pointsLabel(profile.mark)],
      ['Phát huy đủ', pointsLabel(profile.full)],
      ['Hợp linh căn', profile.affinity.length ? profile.affinity.map(id => ({kim:'Kim', moc:'Mộc', thuy:'Thủy', hoa:'Hỏa', tho:'Thổ'})[id]).join(', ') : 'Không kén'],
      ['Nguồn', secret ? 'Chưa rõ' : design?.source ?? (node.status === 'sealed' ? `Cảnh giới ${node.realm}` : 'Chưa rõ')]
    ];
    const table = element('dl', 'skills-tree-preview-stats');
    for (const [label, value] of rows) table.append(element('dt', '', label), element('dd', '', value));
    const parts = [close, head, table];
    if (secret) parts.push(element('p', 'skills-tree-preview-hint', `Gợi ý: ${design.hint}`));
    else if (design) parts.push(element('p', '', design.description), element('p', 'skills-tree-preview-twist', `Biến số: ${design.twist}`));
    parts.push(element('small', '', node.status === 'designed' ? 'Đã thiết kế, sẽ mở ở bản cập nhật sau.' : 'Mới có tên, chưa thiết kế chi tiết.'));
    preview.replaceChildren(...parts);
  }

  function nodeButton(node, names) {
    const state = skillTreeNodeState(player, node);
    const {text, mark} = skillTreeStates[state];
    const secret = node.design?.hidden;
    const button = element('button', 'skills-tree-node');
    button.type = 'button';
    button.dataset.treeNode = node.id;
    button.dataset.state = state;
    button.style.setProperty('--grade-color', node.rank.color);
    button.setAttribute('aria-pressed', String(node.id === selectedId || node.id === previewId));
    const art = element('span', 'skills-art');
    art.setAttribute('aria-hidden', 'true');
    art.dataset.skillIcon = icons.get(node.id) ?? '';
    const label = element('strong', '', secret ? '???' : node.name);
    const status = element('span', 'skills-tree-state');
    status.append(element('span', 'skills-tree-mark', mark), document.createTextNode(text));
    const chance = state === 'learned' ? null : skillTreeNodeChance(player, node);
    if (chance !== null) {
      const odds = element('span', 'skills-tree-chance', `${chance}%`);
      odds.dataset.band = state === 'gate' ? 'off' : chanceBand(chance);
      status.append(odds);
    }
    button.append(art, label, status);
    const rank = element('small', 'skills-tree-rank', `${node.rank.short ?? node.rank.label}${node.profile?.entry ? ' · Nhập môn' : ` · từ ${pointsLabel(node.gate)}`}`);
    button.append(rank);
    const needs = node.requires.map(id => names.get(id)).filter(Boolean);
    if (needs.length) button.append(element('small', '', `Sau ${needs.join(', ')}`));
    button.title = [secret ? node.design.hint : node.name, node.rank.label, text, chance !== null ? `Tỷ lệ ${chance}%` : '',
      needs.length ? `Sau ${needs.join(', ')}` : ''].filter(Boolean).join(' · ');
    const live = node.status === 'live' && node.id !== 'ngu-hanh-quy-nguyen';
    if (live && canDrag(node.id)) {
      button.dataset.skillEntry = node.id;
      button.dataset.skillDraggable = 'true';
    }
    button.addEventListener('click', () => {
      if (live) {
        previewId = undefined;
        return onSelect(node.id, pathId);
      }
      previewId = previewId === node.id ? undefined : node.id;
      render();
    });
    return button;
  }

  function columnHead(column) {
    const head = element('div', 'skills-tree-col');
    head.setAttribute('role', 'columnheader');
    head.dataset.open = String(column.open);
    head.style.setProperty('--grade-color', column.color);
    head.append(element('strong', '', column.label), element('span', '', 'Hạ · Trung · Thượng'));
    if (!column.open) head.append(element('small', '', '🔒 Chưa khai mở'));
    return head;
  }

  function render() {
    if (!player) return;
    for (const button of paths.children) button.setAttribute('aria-pressed', String(button.dataset.treePath === pathId));
    filterBar.hidden = pathId !== 'kiem-tu';
    for (const button of filterBar.children) button.setAttribute('aria-pressed', String(button.dataset.treeFilter === filter));
    const path = cultivationPaths.find(item => item.id === pathId);
    const tree = skillTreeFor(pathId);
    const branches = tree.filter(item => filter === 'all' || (filter === 'passive') === (item.id === 'tam-phap'));
    const names = new Map(tree.flatMap(item => item.nodes.map(node => [node.id, node.design?.hidden ? '???' : node.name])));
    const locked = skillTreeColumns.filter(column => !column.open);
    const columns = skillTreeColumns.filter(column => column.open || expanded);
    note.textContent = `${path.note} Tỷ lệ trên mỗi nút tính theo tu vi hiện tại của bạn.`;
    grid.style.setProperty('--tree-columns', String(columns.length + (expanded ? 0 : 1)));
    const corner = element('div', 'skills-tree-corner', 'Nhánh · Phẩm giai');
    corner.setAttribute('role', 'columnheader');
    const header = element('div', 'skills-tree-row');
    header.setAttribute('role', 'row');
    header.append(corner, ...columns.map(columnHead));
    const more = element('button', 'skills-tree-more', expanded ? '◂ Thu gọn' : `▸ ${locked.map(column => column.label).join(', ')} · chưa khai mở`);
    more.type = 'button';
    more.setAttribute('aria-expanded', String(expanded));
    more.addEventListener('click', () => {
      expanded = !expanded;
      render();
    });
    if (!expanded) header.append(more);
    const rows = branches.map(item => {
      const row = element('div', 'skills-tree-row');
      row.setAttribute('role', 'row');
      const heading = element('div', 'skills-tree-branch');
      heading.setAttribute('role', 'rowheader');
      heading.append(element('strong', '', item.name), element('span', '', item.role));
      row.append(heading);
      for (const column of columns) {
        const cell = element('div', 'skills-tree-cell');
        cell.setAttribute('role', 'cell');
        cell.dataset.open = String(column.open);
        cell.append(...item.nodes.filter(node => node.column === column.id).map(node => nodeButton(node, names)));
        row.append(cell);
      }
      if (!expanded) {
        const cell = element('div', 'skills-tree-cell skills-tree-folded', '');
        cell.setAttribute('role', 'cell');
        cell.dataset.open = 'false';
        row.append(cell);
      }
      return row;
    });
    if (expanded) header.lastChild.append(more);
    grid.replaceChildren(header, ...rows);
    renderPreview(tree.flatMap(item => item.nodes).find(node => node.id === previewId));
  }

  return {
    show(hero, selection, path) {
      player = hero.player;
      selectedId = selection;
      if (path && cultivationPaths.some(item => item.id === path && item.open)) pathId = path;
      render();
    },
    select(id) {
      selectedId = id;
      render();
    },
    showPath(id) {
      if (!cultivationPaths.some(path => path.id === id && path.open)) return;
      pathId = id;
      render();
    },
    get path() { return pathId; }
  };
}
