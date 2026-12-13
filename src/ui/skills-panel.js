import { calculateHitDamage } from '../skills/combat-stats.js';
import { getSpiritRoot } from '../characters/spirit-roots.js';
import { spiritRootModifiers, spiritRootWeight } from '../characters/spirit-root-passives.js';
import { getGuardianSwordProfileForTier } from '../skills/guardian-sword.js';
import { skillSlotCount } from '../skills/skill-book.js';
import { formatNumber, setText } from './hud.js';
import { bindTalismanPanel } from './talisman-panel.js';
import { bindSkillDrag } from './skill-drag.js';
import { formatRootPercent, spiritRootEffectText } from './spirit-root-text.js';

const slots = Array.from({length:skillSlotCount}, (_, index) => index + 1);

function icon() {
  const element = document.createElement('span');
  element.className = 'skills-art';
  element.setAttribute('aria-hidden', 'true');
  return element;
}

function skillKind(skill) {
  const kind = skill.kind === 'passive' ? 'Bị động' : 'Chủ động';
  const classification = skill.gradeLabel;
  return classification ? `${kind} · ${classification}` : kind;
}

function skillState(entry) {
  if (!entry.learned) return entry.canLearn ? 'Có thể học' : 'Chưa thể học';
  if (entry.skill.fixedSlot && entry.slot) return `Ô ${entry.slot} cố định`;
  if (entry.slot) return `Ô ${entry.slot}`;
  return 'Đã học';
}

function canMoveSkill(entry) {
  return Boolean(entry?.learned && entry.skill.kind === 'active' && !entry.skill.fixedSlot);
}

function damageRow(stage, damage) {
  const row = document.createElement('tr');
  const stageInfo = document.createElement('th');
  const name = document.createElement('span');
  const multiplier = document.createElement('td');
  const value = document.createElement('td');
  stageInfo.scope = 'row';
  name.setAttribute('data-skill-stage-name', '');
  name.textContent = stage.name;
  stageInfo.append(name);
  if (stage.description) {
    const description = document.createElement('small');
    description.className = 'skills-stage-description';
    description.textContent = stage.description;
    stageInfo.append(description);
  }
  multiplier.setAttribute('data-skill-stage-multiplier', '');
  multiplier.textContent = `×${formatNumber(stage.damageMultiplier)}`;
  value.setAttribute('data-skill-stage-damage', '');
  value.textContent = formatNumber(damage);
  row.append(stageInfo, multiplier, value);
  return row;
}

function rootPassiveChip(profile, id, primaryId, modifiers) {
  const {talent} = getSpiritRoot(id);
  const chip = document.createElement('li');
  chip.className = 'skills-root-chip';
  chip.dataset.rootElement = id;
  chip.dataset.rootRank = id === primaryId ? 'primary' : 'secondary';
  const role = id === primaryId ? 'Chủ căn' : 'Phụ căn';
  chip.title = `${role} · ${formatRootPercent(spiritRootWeight(profile,id))} hiệu lực · ${spiritRootEffectText(id,modifiers)}. ${talent.description}`;

  const glyph = document.createElement('span');
  glyph.className = 'spirit-root-glyph';
  glyph.setAttribute('aria-hidden', 'true');
  const label = document.createElement('div');
  label.className = 'skills-root-chip-label';
  const name = document.createElement('strong');
  name.textContent = talent.name;
  const rank = document.createElement('span');
  rank.className = 'skills-root-rank';
  rank.textContent = role;
  const effect = document.createElement('span');
  effect.className = 'skills-root-effect';
  effect.textContent = spiritRootEffectText(id,modifiers,true);
  label.append(name,rank,effect);
  chip.append(glyph,label);
  return chip;
}

export function bindSkillsPanel(panel, {assignSkill, learnSkill, practicePath, setPracticePath}) {
  panel.classList.add('skills-panel');
  panel.innerHTML = `
    <div class="skills-layout">
      <div class="skills-column">
        <section class="skills-library skills-frame" aria-labelledby="skills-library-heading">
          <h3 id="skills-library-heading">Danh sách kỹ năng</h3>
          <ul class="skills-list" aria-labelledby="skills-library-heading"></ul>
        </section>
        <div class="skills-stage skills-frame">
          <div class="skills-seal" aria-hidden="true"><span class="skills-art" data-skills-seal></span></div>
          <div class="skills-stage-caption">
            <h3 data-skills-name></h3>
            <p data-skills-kind></p>
          </div>
        </div>
      </div>
      <div class="skills-column">
        <section class="skills-bar skills-frame" aria-labelledby="skills-bar-heading">
          <div class="skills-bar-heading">
            <h3 id="skills-bar-heading">Thanh kỹ năng</h3>
            <p data-skills-status role="status"></p>
          </div>
          <ol class="skills-hotbar">
            ${slots.map(slot => `
              <li><button type="button" data-skill-slot="${slot}"><span class="skills-art" aria-hidden="true"></span><kbd>${slot}</kbd></button></li>
            `).join('')}
          </ol>
        </section>
        <section class="skills-detail skills-frame" data-skills-detail aria-labelledby="skills-detail-heading">
          <h3 id="skills-detail-heading">Chi tiết kỹ năng</h3>
          <p class="skills-description" data-skills-description></p>
          <dl class="skills-meta">
            <div class="skills-keys" data-skills-keys-row>
              <dt>Thi triển</dt>
              <dd><span data-skills-keys></span><span class="skills-touch-keys"></span></dd>
            </div>
            <div data-skills-qi-cost-row><dt>Chân khí</dt><dd data-skills-qi-cost></dd></div>
            <div data-skills-cooldown-row><dt>Hồi chiêu</dt><dd data-skills-cooldown></dd></div>
          </dl>
          <p class="skills-note" data-skills-note hidden></p>
          <div class="skills-edit" data-skills-edit hidden>
            <button type="button" class="skills-primary" data-skills-action="learn" hidden>Học kỹ năng</button>
            <button type="button" class="skills-primary" data-skills-action="assign" hidden>Gán vào thanh</button>
            <button type="button" data-skills-action="cancel" hidden>Hủy chọn ô</button>
            <button type="button" data-skills-action="remove" hidden>Gỡ khỏi thanh</button>
          </div>
          <div class="skills-damage" data-skills-damage hidden>
            <table class="skills-combo" aria-describedby="skills-damage-note">
              <thead><tr><th scope="col" data-skills-damage-heading>Thức kiếm</th><th scope="col">Hệ số</th><th scope="col">Sát thương</th></tr></thead>
              <tbody data-skill-stages></tbody>
              <tfoot data-skills-damage-total><tr><th scope="row" colspan="2">Tổng sát thương</th><td data-skills-combo-damage></td></tr></tfoot>
            </table>
            <p class="skills-note" id="skills-damage-note" data-skills-damage-note>Ước tính với mục tiêu có 0 phòng ngự.</p>
          </div>
        </section>
      </div>
    </div>
  `;

  const showTalisman = bindTalismanPanel(panel, {practicePath, setPracticePath});
  panel.insertAdjacentHTML('beforeend', `
    <section class="skills-root-passives skills-frame" data-skills-root-passives aria-labelledby="skills-root-passives-heading" hidden>
      <h3 id="skills-root-passives-heading">Nội tại Linh căn</h3>
      <ul class="skills-root-list"></ul>
    </section>
  `);
  const find = selector => panel.querySelector(selector);
  const passives = find('[data-skills-root-passives]');
  const rootList = passives.querySelector('.skills-root-list');
  const list = find('.skills-list');
  const details = find('[data-skills-detail]');
  const seal = find('[data-skills-seal]');
  const name = find('[data-skills-name]');
  const kind = find('[data-skills-kind]');
  const description = find('[data-skills-description]');
  const damage = find('[data-skills-damage]');
  const damageHeading = find('[data-skills-damage-heading]');
  const damageTotal = find('[data-skills-damage-total]');
  const damageTotalLabel = damageTotal.querySelector('th');
  const stages = find('[data-skill-stages]');
  const comboDamage = find('[data-skills-combo-damage]');
  const metadata = find('.skills-meta');
  const keysRow = find('[data-skills-keys-row]');
  const keys = find('[data-skills-keys]');
  const touchKeys = find('.skills-touch-keys');
  const qiCostRow = find('[data-skills-qi-cost-row]');
  const qiCost = find('[data-skills-qi-cost]');
  const cooldownRow = find('[data-skills-cooldown-row]');
  const cooldown = find('[data-skills-cooldown]');
  const slotButtons = Array.from(panel.querySelectorAll('[data-skill-slot]'));
  const status = find('[data-skills-status]');
  const note = find('[data-skills-note]');
  const edit = find('[data-skills-edit]');
  const learn = find('[data-skills-action="learn"]');
  const assign = find('[data-skills-action="assign"]');
  const cancel = find('[data-skills-action="cancel"]');
  const remove = find('[data-skills-action="remove"]');

  let player;
  let selectedId;
  let assigning = false;
  let selected;
  let entries = [];

  function render() {
    entries = player.skillBook.entries(player.tier);
    selected = entries.find(entry => entry.skill.id === selectedId) ?? entries[0];
    selectedId = selected?.skill.id;
    const {skill, learned, slot, canLearn} = selected ?? {};
    const editable = canMoveSkill(selected);
    if (!editable) assigning = false;

    list.replaceChildren(...entries.map(entry => {
      const {skill: listed, learned} = entry;
      const item = document.createElement('li');
      const button = document.createElement('button');
      const art = icon();
      const label = document.createElement('strong');
      const state = document.createElement('span');
      const draggable = !assigning && canMoveSkill(entry);
      button.type = 'button';
      button.dataset.skillEntry = listed.id;
      button.dataset.learned = String(learned);
      button.dataset.skillDraggable = String(draggable);
      button.setAttribute('aria-pressed', String(listed.id === selectedId));
      art.dataset.skillIcon = listed.icon ?? '';
      label.textContent = listed.name;
      state.className = 'skills-entry-state';
      state.textContent = skillState(entry);
      button.append(art, label, state);
      if (draggable) {
        const handle = document.createElement('span');
        handle.className = 'skill-drag-handle';
        handle.setAttribute('data-skill-drag-handle', '');
        handle.setAttribute('aria-hidden', 'true');
        handle.textContent = '⋮⋮';
        button.append(handle);
      }
      item.append(button);
      return item;
    }));

    seal.dataset.skillIcon = skill?.icon ?? '';
    seal.parentElement.hidden = !skill;
    setText(name, skill?.name ?? 'Chưa có kỹ năng');
    name.parentElement.toggleAttribute('data-long-title', name.textContent.length > 11);
    kind.hidden = !skill;
    details.hidden = !skill;
    if (skill) {
      setText(kind, skillKind(skill));
      const summary = skill.action === 'guardian-sword'
        ? `Số linh kiếm ở cảnh giới hiện tại là ${getGuardianSwordProfileForTier(player.tier).bladeCount}. ${skill.description}`
        : skill.description ?? '';
      setText(description, summary);
      description.hidden = !skill.description;
      damage.hidden = !skill.damageStages?.length;
      if (!damage.hidden) {
        const attack = player.stats?.attack ?? 0;
        const hitValues = skill.damageStages.map(hit => calculateHitDamage(hit.damageMultiplier, attack, 0));
        stages.replaceChildren(...skill.damageStages.map((hit, index) => damageRow(hit, hitValues[index])));
        setText(damageHeading, 'Thức kiếm');
        damageTotal.hidden = skill.damageStages.length === 1 || skill.action === 'heaven-sword' || skill.action === 'rift-slash';
        const repeated = skill.action === 'moon-sword' || skill.action === 'myriad-swords';
        setText(damageTotalLabel, repeated ? 'Tổng nếu trúng mọi nhịp' : 'Tổng sát thương');
        const total = hitValues.reduce((sum, hit, index) => sum + hit * (skill.damageStages[index].count ?? 1), 0);
        setText(comboDamage, formatNumber(total));
      }
      keysRow.hidden = !slot;
      if (slot) {
        const charge = skill.action === 'rift-slash';
        setText(keys, charge ? `Giữ phím ${slot}` : skill.action === 'basic-attack' ? `${slot} · J` : String(slot));
        setText(touchKeys, charge ? `Giữ ô ${slot}` : `Chạm ô ${slot}`);
      }
      qiCostRow.hidden = skill.kind !== 'active' || !Number.isFinite(skill.qiCost);
      cooldownRow.hidden = skill.kind !== 'active' || !Number.isFinite(skill.cooldown);
      metadata.hidden = keysRow.hidden && qiCostRow.hidden && cooldownRow.hidden;
      if (!qiCostRow.hidden) setText(qiCost, formatNumber(skill.qiCost));
      if (!cooldownRow.hidden) setText(cooldown, `${formatNumber(skill.cooldown)} giây`);
      note.hidden = learned || canLearn;
      if (!note.hidden) setText(note, 'Chưa đủ điều kiện học');
      learn.hidden = learned || !canLearn;
      assign.hidden = !editable || assigning;
      cancel.hidden = !assigning;
      remove.hidden = !editable || !slot || assigning;
      edit.hidden = learn.hidden && assign.hidden && cancel.hidden && remove.hidden;
      setText(assign, slot ? 'Đổi vị trí' : 'Gán vào thanh');
    }

    for (const [index, button] of slotButtons.entries()) {
      const number = slots[index];
      const equipped = player.skillBook.skillAt(number);
      const isFixed = equipped?.fixedSlot === number;
      const available = assigning && player.skillBook.canAssignSlot(number) && number !== slot;
      const label = equipped ? equipped.name : 'Trống';
      button.dataset.slotState = isFixed ? 'fixed' : equipped ? 'filled' : 'empty';
      button.dataset.assignable = String(available);
      button.dataset.skillDraggable = String(!assigning && equipped?.kind === 'active' && !isFixed);
      button.querySelector('.skills-art').dataset.skillIcon = equipped?.icon ?? '';
      button.disabled = assigning ? !available : !equipped;
      button.setAttribute('aria-pressed', String(Boolean(equipped && equipped.id === selectedId)));
      button.setAttribute('aria-label', `Ô ${number}, ${label}${isFixed ? ', cố định' : ''}`);
      const action = slot ? 'Đổi chỗ với' : 'Thay';
      button.title = available && equipped ? `${action} ${equipped.name} ở ô ${number}` : `Ô ${number} · ${label}`;
    }
  }

  function select(id, focusList = false) {
    selectedId = id;
    assigning = false;
    setText(status, '');
    render();
    if (focusList) list.querySelector('[aria-pressed="true"]')?.focus();
  }

  function cancelAssignment() {
    assigning = false;
    setText(status, '');
    render();
    assign.focus();
  }

  function placeSkill(id, slot) {
    if (!assignSkill(slot, id)) {
      setText(status, `Không thể gán vào ô ${slot}`);
      return false;
    }
    const entry = entries.find(({skill}) => skill.id === id);
    selectedId = id;
    assigning = false;
    setText(status, `Đã gán ${entry.skill.name} vào ô ${slot}`);
    render();
    slotButtons[slot - 1].focus({preventScroll:true});
    return true;
  }

  function getSource(button) {
    const skillId = button.dataset.skillEntry ?? player.skillBook.skillAt(Number(button.dataset.skillSlot))?.id;
    const entry = entries.find(({skill}) => skill.id === skillId);
    if (!canMoveSkill(entry)) return null;
    const {id, icon, name} = entry.skill;
    return {id, icon, name};
  }

  function canDrop(source, slot) {
    const entry = entries.find(({skill}) => skill.id === source.id);
    return !assigning && canMoveSkill(entry) && entry.slot !== slot && player.skillBook.canAssignSlot(slot);
  }

  bindSkillDrag(panel, {
    getSource,
    canDrop,
    onDrop(source, slot) {
      if (canDrop(source, slot)) placeSkill(source.id, slot);
    }
  });

  list.addEventListener('click', event => {
    const entry = event.target.closest('[data-skill-entry]');
    if (entry) select(entry.dataset.skillEntry, true);
  });

  assign.addEventListener('click', () => {
    assigning = true;
    setText(status, `Chọn ô cho ${selected.skill.name}`);
    render();
    const available = slotButtons.find(button => button.dataset.assignable === 'true');
    (available ?? cancel).focus();
  });

  for (const [index, button] of slotButtons.entries()) {
    const slot = slots[index];
    button.addEventListener('click', () => {
      if (!assigning) {
        const equipped = player.skillBook.skillAt(slot);
        if (equipped) select(equipped.id);
        return;
      }
      placeSkill(selectedId, slot);
    });
  }

  cancel.addEventListener('click', cancelAssignment);
  panel.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !assigning) return;
    event.preventDefault();
    cancelAssignment();
  });

  remove.addEventListener('click', () => {
    if (!assignSkill(selected.slot, null)) return;
    setText(status, `Đã gỡ ${selected.skill.name} khỏi thanh`);
    render();
    assign.focus();
  });

  learn.addEventListener('click', () => {
    if (!learnSkill(selectedId)) return;
    setText(status, `Đã học ${selected.skill.name}`);
    render();
    const next = assign.hidden ? list.querySelector('[aria-pressed="true"]') : assign;
    next?.focus();
  });

  return function showSkills(hero) {
    player = hero.player;
    showTalisman(hero);
    const {spiritRoots:profile} = player;
    const ids = profile?.awakened ? profile.rootIds : [];
    const primary = profile?.primaryId ?? ids[0];
    const ordered = ids.includes(primary) ? [primary,...ids.filter(id=>id!==primary)] : ids;
    const modifiers = spiritRootModifiers(profile);
    rootList.replaceChildren(...ordered.map(id=>rootPassiveChip(profile,id,primary,modifiers)));
    passives.hidden = ordered.length === 0;
    assigning = false;
    setText(status, '');
    render();
  };
}
