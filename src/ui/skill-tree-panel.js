import { skillTreeFor, skillTreeNodes } from '../skills/skill-tree.js';
import { ancestors, treeRows, drawConnections } from './skill-tree-layout.js';
import { swordPassives, swordStudy } from '../skills/sword-study.js';
import { getSkillCatalog } from '../skills/skill-catalog.js';
import { hasAwakenedConvergence } from '../skills/five-elements.js';
import { pointsLabel } from '../skills/skill-grades.js';
import { daoBuilds } from '../skills/dao-builds.js';
import { daoSchools } from '../skills/sword-dao.js';

const icons = new Map([...getSkillCatalog('kiem-tu'), ...swordPassives].map(skill => [skill.id, skill.icon]));

export const skillTreeStates = Object.freeze({
  learned:{text:'Đã ngộ', mark:'✓'},
  ready:{text:'Tham ngộ được', mark:'◇'},
  gate:{text:'Chưa tới ngưỡng', mark:'◆'},
  locked:{text:'Thiếu bí kíp', mark:'◆'},
  designed:{text:'Sắp mở', mark:'✦'},
  planned:{text:'Dự kiến', mark:'⌛'},
  sealed:{text:'Chưa khai mở', mark:'🔒'}
});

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

function element(tag, className, text) {
  const item = document.createElement(tag);
  if (className) item.className = className;
  if (text !== undefined) item.textContent = text;
  return item;
}

const convergence = 'ngu-hanh-quy-nguyen';
const sections = new Map([
  ['active', 'Kiếm Tu · Võ kỹ'], ['passive', 'Kiếm Tu · Tâm pháp'], ['foundation', 'Căn Cơ']
]);
const branches = [...skillTreeFor('kiem-tu'), ...skillTreeFor('can-co')];
const names = new Map(branches.map(branch => [branch.id, branch.name]));
const allNodes = [...skillTreeNodes('kiem-tu'), ...skillTreeNodes('can-co')];
const live = new Map(allNodes.filter(node => node.status === 'live').map(node => [node.id, node]));
const schoolSections = new Map(daoSchools.map(school => ['dao-' + school.id, school]));
const sectionOf = node => skillTreeFor('can-co').some(branch => branch.id === node.branch)
  ? 'foundation' : node.branch === 'tam-phap' ? 'passive' : 'active';

export function visibleTreeNodes(section) {
  if (sections.has(section)) return new Map([...live].filter(([, node]) => sectionOf(node) === section));
  const build = daoBuilds[schoolSections.get(section)?.id];
  const result = new Map();
  for (const [id, node] of live) {
    if (build ? !build.skills.includes(id) : node.branch !== section) continue;
    for (const parent of ancestors(live, id)) result.set(parent, live.get(parent));
    result.set(id, node);
  }
  return result;
}

export function bindSkillTree(container, {onSelect, onOpen}) {
  container.innerHTML = `
    <div class="skills-tree-head">
      <select data-tree-section aria-label="Nhánh kỹ năng"></select>
      <div class="skills-tree-legend" aria-label="Chú thích">
        <span data-state="learned">✓ Đã ngộ</span><span data-state="ready">◇ Có thể học</span><span>◆ Chưa đủ</span>
      </div>
    </div>
    <div class="skills-tree-scroll">
      <div class="skills-tree-grid" data-tree-grid role="group" aria-label="Sơ đồ kỹ năng">
        <div class="skills-tree-links" aria-hidden="true"><svg></svg></div>
      </div>
      <div class="skills-future" hidden></div>
      <aside class="skills-tree-preview" data-tree-preview hidden aria-live="polite"></aside>
    </div>
    <footer class="skills-tree-footer">
      <div aria-live="polite"><h3></h3><p></p></div>
      <button type="button" data-tree-open>Xem bí kíp →</button>
    </footer>`;
  const picker = container.querySelector('[data-tree-section]');
  const grid = container.querySelector('[data-tree-grid]');
  const links = grid.querySelector('.skills-tree-links');
  const scroll = container.querySelector('.skills-tree-scroll');
  const future = container.querySelector('.skills-future');
  const preview = container.querySelector('[data-tree-preview]');
  const legend = container.querySelector('.skills-tree-legend');
  const footer = container.querySelector('footer');
  const open = footer.querySelector('button');
  let player, selectedId, nodes, trail, compact, redraw;
  for (const [key, label] of sections) picker.add(new Option(label, key));
  const schools = element('optgroup');
  schools.label = 'Theo Kiếm Đạo';
  for (const [key, school] of schoolSections) schools.append(new Option('Đạo · ' + school.name, key));
  picker.append(schools);
  const group = element('optgroup');
  group.label = 'Theo nhánh võ kỹ';
  for (const branch of skillTreeFor('kiem-tu')) {
    if (branch.id !== 'tam-phap') group.append(new Option(branch.name, branch.id));
  }
  picker.append(group);
  picker.add(new Option('Xem trước · Kiếm Tu', 'future-sword'));
  picker.add(new Option('Xem trước · Căn Cơ', 'future-base'));

  function select(id) {
    selectedId = id;
    if (id === convergence) showSelected();
    else onSelect(id);
  }

  function changeSection() {
    scroll.scrollTop = 0;
    if (picker.value.startsWith('future-')) return renderFuture();
    nodes = visibleTreeNodes(picker.value);
    const branch = [...nodes.values()].find(node => node.branch === picker.value);
    const focus = schoolSections.get(picker.value)?.trialSkill;
    const id = nodes.has(selectedId) ? selectedId : focus ?? branch?.id ?? nodes.keys().next().value;
    select(id);
  }
  picker.addEventListener('change', changeSection);
  open.addEventListener('click', () => onOpen(selectedId));

  function renderFuture() {
    grid.hidden = footer.hidden = legend.hidden = true;
    future.hidden = false;
    preview.hidden = true;
    future.replaceChildren();
    for (const branch of skillTreeFor(picker.value === 'future-base' ? 'can-co' : 'kiem-tu')) {
      const pending = branch.nodes.filter(node => node.status !== 'live');
      if (!pending.length) continue;
      const section = element('section');
      section.append(element('h3', '', branch.name));
      for (const node of pending) {
        const button = element('button');
        button.type = 'button';
        button.dataset.treeNode = node.id;
        button.append(element('strong', '', node.design?.hidden ? '???' : node.name),
          element('small', '', skillTreeStates[node.status].text + ' · ' + node.rank.short));
        button.addEventListener('click', () => {
          const top = scroll.scrollTop;
          renderPreview(node);
          future.hidden = true;
          scroll.scrollTop = 0;
          const close = preview.querySelector('button');
          close.addEventListener('click', () => {
            preview.hidden = true;
            future.hidden = false;
            scroll.scrollTop = top;
            button.focus({preventScroll:true});
          });
          close.focus({preventScroll:true});
        });
        section.append(button);
      }
      future.append(section);
    }
  }

  function renderPreview(node) {
    preview.hidden = !node;
    if (!node) return preview.replaceChildren();
    const {design, profile} = node;
    const secret = design?.hidden;
    const close = element('button', 'skills-tree-preview-close', '×');
    close.type = 'button';
    close.setAttribute('aria-label', 'Đóng xem trước');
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

  function needsCompactLayout() {
    // Landscape uses smaller labels, leaving room for five columns beside the summary.
    return scroll.clientWidth < (window.innerHeight <= 540 ? 420 : 545);
  }

  function position() {
    compact = needsCompactLayout();
    const rows = treeRows(nodes, picker.value, compact);
    const columns = Math.max(...rows.map(row => row.length));
    grid.toggleAttribute('data-dense', !compact && rows.length > 3);
    grid.style.setProperty('--tree-rows', rows.length);
    grid.style.setProperty('--tree-cols', columns);
    rows.forEach((row, y) => row.forEach((id, x) => {
      if (!id) return;
      const cell = grid.querySelector('[data-tree-node="' + id + '"]');
      cell.classList.toggle('last-row', y === rows.length - 1);
      cell.style.gridRow = y + 1;
      cell.style.gridColumn = x + 1;
    }));
    scheduleLines();
  }

  function scheduleLines() {
    cancelAnimationFrame(redraw);
    redraw = requestAnimationFrame(() => {
      if (!grid.hidden && nodes) drawConnections(links, nodes, selectedId, trail);
    });
  }

  const resize = new ResizeObserver(() => {
    if (!nodes || grid.hidden || !scroll.clientWidth) return;
    if (compact !== needsCompactLayout()) position();
    else scheduleLines();
  });
  resize.observe(grid);
  resize.observe(scroll);

  function highlight() {
    trail = ancestors(nodes, selectedId);
    const school = schoolSections.get(picker.value);
    const schoolRole = id => daoBuilds[school.id].skills.includes(id) ? 'Hợp ' + school.name : 'Chiêu tiên quyết';
    for (const button of grid.querySelectorAll('[data-tree-node]')) {
      const id = button.dataset.treeNode;
      button.setAttribute('aria-pressed', String(selectedId === id));
      button.classList.toggle('on-route', trail.has(id));
      const node = nodes.get(id);
      const state = skillTreeNodeState(player, node);
      button.dataset.state = state;
      button.querySelector('.skills-tree-mark').textContent = skillTreeStates[state].mark;
      const status = id === convergence && state === 'locked' ? 'Cần đủ năm linh căn' : skillTreeStates[state].text;
      button.title = [node.name, names.get(node.branch), node.rank.label, status, school && schoolRole(id)].filter(Boolean).join(' · ');
      button.setAttribute('aria-label', button.title);
    }
    const node = nodes.get(selectedId);
    const study = swordStudy(player, selectedId);
    const heading = footer.querySelector('h3');
    heading.replaceChildren(document.createTextNode(node.name),
      element('small', '', (school ? schoolRole(selectedId) : names.get(node.branch)) + ' · ' + node.rank.short));
    const note = footer.querySelector('p');
    if (selectedId === convergence) {
      note.textContent = hasAwakenedConvergence(player.spiritRoots) ? 'Đã thức tỉnh' : 'Thức tỉnh đủ năm linh căn để mở.';
    } else if (study?.learned) {
      const xp = player.skillBook.sword.xp(selectedId);
      note.textContent = sectionOf(node) === 'active' ? 'Đã ngộ · ' + xp + ' điểm thông thạo' : 'Đã ngộ · ' + study.source;
    } else {
      const missing = study?.requirements.filter(r => !r.met).map(r => r.text);
      note.textContent = missing?.join(' · ') || (study?.canLearn ? 'Có thể học' : 'Có thể Tham Ngộ');
    }
    open.hidden = selectedId === convergence;
    const current = grid.querySelector('[aria-pressed="true"]');
    if (current && scroll.clientHeight) current.scrollIntoView({block:'nearest', inline:'nearest'});
    scheduleLines();
  }

  function renderNodes() {
    grid.hidden = footer.hidden = legend.hidden = false;
    future.hidden = preview.hidden = true;
    grid.replaceChildren(links);
    for (const [id, node] of nodes) {
      const button = element('button', 'skills-tree-node');
      button.type = 'button';
      button.dataset.treeNode = id;
      const icon = element('span', 'skills-art');
      icon.setAttribute('aria-hidden', 'true');
      icon.dataset.skillIcon = icons.get(id) ?? id;
      icon.append(element('span', 'skills-tree-mark'));
      button.append(icon, element('strong', '', node.name));
      button.addEventListener('click', () => select(id));
      grid.append(button);
    }
    grid.dataset.section = picker.value;
    position();
  }

  function showSelected() {
    if (grid.hidden || grid.dataset.section !== picker.value) {
      scroll.scrollTop = 0;
      renderNodes();
    }
    highlight();
  }

  return {
    showDao(id) {
      picker.value = 'dao-' + id;
      selectedId = schoolSections.get(picker.value).trialSkill;
      changeSection();
      picker.focus();
    },
    show(hero, id) {
      player = hero.player;
      if (!live.has(id)) return;
      selectedId = id;
      if (!nodes?.has(id) || picker.value.startsWith('future-')) {
        picker.value = sectionOf(live.get(id));
        nodes = visibleTreeNodes(picker.value);
      }
      showSelected();
    }
  };
}
