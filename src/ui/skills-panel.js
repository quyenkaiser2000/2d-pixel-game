import { calculateHitDamage } from '../skills/combat-stats.js';
import { getSpiritRoot } from '../characters/spirit-roots.js';
import { spiritRootModifiers, spiritRootWeight } from '../characters/spirit-root-passives.js';
import { getGuardianSwordProfileForTier } from '../skills/guardian-sword.js';
import { swordDomainTiming } from '../skills/sword-domain.js';
import { skillSlotCount } from '../skills/skill-book.js';
import { swordForms, swordForm, swordFormThreshold, swordArtMultiplier, swordUltimate } from '../skills/sword-forms.js';
import { swordIntent, swordIntentMax } from '../skills/sword-intent.js';
import { dailyTrainingLimit } from '../skills/sword-archive.js';
import { swordMastery, swordPassives, swordStudy, swordStudyOrder } from '../skills/sword-study.js';
import { formatNumber, setText } from './hud.js';
import { keyBindings } from '../engine/key-bindings.js';
import { bindKeyEditor } from './key-editor.js';
import { bindTalismanPanel } from './talisman-panel.js';
import { bindSkillDrag } from './skill-drag.js';
import { formatRootPercent, spiritRootEffectText } from './spirit-root-text.js';
import { bindSkillTree } from './skill-tree-panel.js';
import { bindSwordDao, daoCastRequirement, renderDaoTip } from './sword-dao-panel.js';
import { foundationPathId, isFoundationSkill } from '../skills/foundation-skills.js';
import { cultivationPoints, pointsLabel } from '../skills/skill-grades.js';
import { backlashLeft, comprehensionInsight, comprehensionRules, comprehensionWit, witText } from '../skills/comprehension.js';
import { domainGrades, domainRank, domainSkillId } from '../skills/tuyet-hoc.js';
import { swordDomainEffect } from '../skills/sword-domain.js';
import { getSpiritStones } from '../characters/currency.js';

const slots = Array.from({length:skillSlotCount}, (_, index) => index + 1);
// Ô thứ 4 chỉ dùng được từ Trúc Cơ, trước đó hiện khóa để người chơi biết là sẽ có.
const passiveSlots = [1, 2, 3, 4];

function icon() {
  const element = document.createElement('span');
  element.className = 'skills-art';
  element.setAttribute('aria-hidden', 'true');
  return element;
}

// kind: active = võ kỹ Kiếm Tu, foundation = Căn Cơ, book = mọi mục trong sổ (dùng khi kéo thả), passive = tâm pháp.
function studyEntries(player, kind) {
  const book = player.skillBook;
  const inBook = entry => kind === 'book' || (entry.skill.path === foundationPathId) === (kind === 'foundation');
  const entries = kind !== 'passive' ? book.entries(player.tier).filter(inBook) : swordPassives.map(skill => ({
    skill,
    slot:passiveSlots.find(slot => book.sword.passiveAt(slot) === skill.id)
  }));
  entries.sort((a,b) => swordStudyOrder.indexOf(a.skill.id) - swordStudyOrder.indexOf(b.skill.id));
  return entries.map(({skill, slot}) => ({skill, slot, ...swordStudy(player, skill.id)}));
}

function skillState(entry) {
  if (!entry.learned) return entry.canLearn ? 'Có thể học' : entry.canComprehend ? `Tham ngộ ${entry.chance}%` : 'Chưa mở';
  if (entry.skill.kind === 'foundation') return 'Luôn bật';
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

export function bindSkillsPanel(panel, {
  assignSkill, learnSkill, assignPassive, openTrial, goToTrial, switchSwordPreset, selectSwordForm, selectSwordDao, canEditSword, practicePath, setPracticePath
}) {
  panel.classList.add('skills-panel');
  panel.innerHTML = `
    <div class="skills-layout" data-skills-view="tree">
      <nav class="skills-pages" aria-label="Quản lý kỹ năng">
        <button type="button" data-skills-page="tree">Cây kỹ năng</button>
        <button type="button" data-skills-page="book">Kiếm phổ</button>
        <button type="button" data-skills-page="build">Bộ chiêu</button>
      </nav>
      <section class="skills-tree skills-frame" data-skills-tree aria-label="Cây kỹ năng"></section>
      <div class="skills-workspace" hidden>
        <header class="skills-realm skills-frame" data-skills-realm>
          <p><span>Cảnh giới</span> <strong data-skills-realm-name></strong></p>
          <p><span>Ngộ tính</span> <strong data-skills-realm-wit></strong></p>
          <p><span>Linh thạch</span> <strong data-skills-realm-stones></strong></p>
          <p class="skills-backlash" data-skills-backlash hidden></p>
        </header>
        <section class="skills-library skills-frame" aria-labelledby="skills-library-heading" hidden>
          <div class="skills-bar-heading">
            <h3 id="skills-library-heading">Danh sách kỹ năng</h3>
            <div class="skills-tabs" role="group" aria-label="Loại kỹ năng">
              <button type="button" data-skill-kind="active">Võ kỹ</button>
              <button type="button" data-skill-kind="passive">Tâm pháp</button>
              <button type="button" data-skill-kind="foundation">Căn Cơ</button>
            </div>
          </div>
          <ul class="skills-list" aria-labelledby="skills-library-heading"></ul>
        </section>
        <div class="skills-column skills-side">
          <section class="skills-stage skills-frame" aria-labelledby="skills-name">
            <div class="skills-stage-caption">
              <div class="skills-seal" aria-hidden="true"><span class="skills-art" data-skills-seal></span></div>
              <div>
                <h3 id="skills-name" data-skills-name></h3>
                <p data-skills-kind></p>
                <p class="skills-grade" data-skills-grade></p>
              </div>
            </div>
            <p class="skills-source"><strong>Nguồn học</strong> <span data-skills-source></span></p>
            <p class="dao-tip" data-dao-tip hidden></p>
            <p class="skills-note" data-skills-note hidden></p>
            <p class="skills-note skills-power" data-skills-outgrown hidden></p>
            <ul class="skills-requirements" data-skills-requirements aria-label="Điều kiện học"></ul>
            <section class="skills-comprehend" data-skills-comprehend hidden aria-label="Tham Ngộ">
              <p class="skills-chance"><span>Tỷ lệ ngộ</span> <strong data-skills-chance></strong></p>
              <ul class="skills-chance-parts" data-skills-chance-parts></ul>
              <p class="skills-cost" data-skills-cost></p>
              <p class="skills-risk" data-skills-risk hidden></p>
            </section>
            <section class="skills-trial" data-skills-trial hidden aria-label="Truyền thừa">
              <ol data-skills-grades></ol>
              <p data-skills-trial-note></p>
              <button type="button" class="skills-primary" data-skills-trial-go></button>
            </section>
            <div class="skills-mastery" data-skills-mastery hidden>
              <div class="skills-rank"><strong data-skills-rank></strong><span data-skills-xp></span></div>
              <progress data-skills-progress aria-label="Độ thuần thục"></progress>
              <p data-skills-benefits></p>
              <p data-skills-practice></p>
              <details class="skills-training">
                <summary data-skills-training></summary>
                <p>Cọc tập cho 1 điểm mỗi lần ra chiêu trúng đích. Khi chơi online, luyện cọc ở Tông Môn. Đánh trúng quái hoặc đối thủ được 3 điểm mỗi chiêu, không giới hạn ngày.</p>
              </details>
            </div>
            <div class="skills-edit" data-skills-edit hidden>
              <button type="button" class="skills-primary" data-skills-action="learn" hidden>Học kỹ năng</button>
              <button type="button" class="skills-primary" data-skills-action="assign" hidden>Gán vào bộ chiêu</button>
            </div>
          </section>
          <section class="skills-forms skills-frame" data-skills-forms hidden aria-labelledby="skills-forms-heading">
            <div class="skills-bar-heading">
              <h3 id="skills-forms-heading">Biến thức</h3>
              <span data-skills-form-note aria-live="polite"></span>
              <button type="button" data-skill-form="base">Gốc</button>
            </div>
            <div class="skills-form-options">
              <button type="button" data-skill-form="focus"><strong></strong><span></span></button>
              <button type="button" data-skill-form="flow"><strong></strong><span></span></button>
            </div>
          </section>
          <section class="skills-detail skills-frame" data-skills-detail aria-labelledby="skills-detail-heading">
            <h3 id="skills-detail-heading">Chi tiết kỹ năng</h3>
            <p class="skills-description" data-skills-description></p>
            <p class="skills-note" data-skills-tip hidden></p>
            <dl class="skills-meta">
              <div class="skills-keys" data-skills-keys-row>
                <dt>Thi triển</dt>
                <dd><span data-skills-keys></span><span class="skills-touch-keys"></span></dd>
              </div>
              <div data-skills-qi-cost-row><dt>Chân khí</dt><dd data-skills-qi-cost></dd></div>
              <div data-skills-cooldown-row><dt>Hồi chiêu</dt><dd data-skills-cooldown></dd></div>
            </dl>
            <section class="skills-ultimate" data-skills-ultimate hidden>
              <div>
                <strong>Tuyệt kỹ · ${swordIntentMax} Kiếm Ý</strong>
                <button type="button" data-skills-empowered aria-pressed="false">Xem sát thương tuyệt kỹ</button>
              </div>
              <p></p>
            </section>
            <div class="skills-damage" data-skills-damage hidden>
              <table class="skills-combo" aria-describedby="skills-damage-note">
                <thead><tr><th scope="col" data-skills-damage-heading>Thức kiếm</th><th scope="col">Hệ số</th><th scope="col">Sát thương</th></tr></thead>
                <tbody data-skill-stages></tbody>
                <tfoot data-skills-damage-total><tr><th scope="row" colspan="2">Tổng sát thương</th><td data-skills-combo-damage></td></tr></tfoot>
              </table>
              <p class="skills-note" id="skills-damage-note" data-skills-damage-note>Ước tính với mục tiêu có 0 phòng ngự.</p>
            </div>
            <details class="skills-training skills-intent" data-skills-intent>
              <summary>Kiếm Ý <strong data-skills-intent-value></strong> · Cách tích và sử dụng</summary>
              <p>Đánh trúng để tích Kiếm Ý. Đòn kết Kiếm Khí và đòn trúng vùng chính xác cho thêm điểm. Khi chơi online, chỉ đòn thực chiến được máy chủ xác nhận mới tích điểm.</p>
              <p>Khi đủ ${swordIntentMax} điểm, tự tay dùng Vạn Kiếm Quy Tông, Nhất Kiếm Cách Thế hoặc Kiếm Dẫn Tinh Hà sẽ tiêu hết Kiếm Ý để tung tuyệt kỹ. Khi chưa đủ điểm, chiêu vẫn dùng như thường. Auto giữ lại Kiếm Ý.</p>
            </details>
          </section>
          <section class="skills-root-passives skills-frame" data-skills-root-passives aria-labelledby="skills-root-passives-heading" hidden>
            <h3 id="skills-root-passives-heading">Nội tại Linh căn</h3>
            <ul class="skills-root-list"></ul>
          </section>
        </div>
        <section class="skills-bar skills-frame" aria-labelledby="skills-bar-heading">
          <div class="skills-bar-heading">
            <h3 id="skills-bar-heading">Võ kỹ</h3>
            <div class="skills-tabs" role="group" aria-label="Bộ chiêu đã lưu">
              ${[0,1,2].map(index => `
                <button type="button" data-skill-loadout="${index}" title="Lần đầu chọn sẽ sao chép bộ đang dùng. Mỗi bộ lưu riêng Kiếm Đạo, võ kỹ, tâm pháp và biến thức.">Bộ ${index + 1}</button>
              `).join('')}
            </div>
          </div>
          <div class="dao-loadout" data-dao-loadout></div>
          <ol class="skills-hotbar" aria-label="Thanh kỹ năng">
            ${slots.map(slot => `
              <li><button type="button" data-skill-slot="${slot}"><span class="skills-art" aria-hidden="true"></span><strong></strong><kbd data-key-for="slot${slot}">${slot}</kbd></button></li>
            `).join('')}
          </ol>
          <h3 class="skills-passive-title">Tâm pháp</h3>
          <ol class="skills-passivebar" aria-label="Tâm pháp đang dùng">
            ${passiveSlots.map(slot => `
              <li><button type="button" data-passive-slot="${slot}"><span class="skills-art" aria-hidden="true"></span><strong></strong></button></li>
            `).join('')}
          </ol>
          <div class="skills-edit skills-slot-actions">
            <button type="button" data-skills-action="remove" hidden>Gỡ khỏi thanh</button>
            <button type="button" data-skills-action="cancel" hidden>Hủy chọn ô</button>
          </div>
          <p class="skills-note" data-build-note></p>
        </section>
      </div>
      <p class="skills-combat-lock" data-skills-combat-lock hidden></p>
      <p data-skills-status role="status"></p>
    </div>
  `;

  const showTalisman = bindTalismanPanel(panel, {practicePath, setPracticePath});
  const find = selector => panel.querySelector(selector);
  const passives = find('[data-skills-root-passives]');
  const rootList = passives.querySelector('.skills-root-list');
  const list = find('.skills-list');
  const details = find('[data-skills-detail]');
  const seal = find('[data-skills-seal]');
  const name = find('[data-skills-name]');
  const kind = find('[data-skills-kind]');
  const description = find('[data-skills-description]');
  const forms = find('[data-skills-forms]');
  const formButtons = Array.from(forms.querySelectorAll('[data-skill-form]'));
  const formNote = find('[data-skills-form-note]');
  const intent = find('[data-skills-intent]');
  const intentValue = find('[data-skills-intent-value]');
  const ultimate = find('[data-skills-ultimate]');
  const empowered = find('[data-skills-empowered]');
  const damage = find('[data-skills-damage]');
  const damageHeading = find('[data-skills-damage-heading]');
  const damageNote = find('[data-skills-damage-note]');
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
  const passiveButtons = Array.from(panel.querySelectorAll('[data-passive-slot]'));
  const kindButtons = Array.from(panel.querySelectorAll('[data-skill-kind]'));
  const loadouts = Array.from(panel.querySelectorAll('[data-skill-loadout]'));
  const combatLock = find('[data-skills-combat-lock]');
  const requirements = find('[data-skills-requirements]');
  const masteryBox = find('[data-skills-mastery]');
  const progress = find('[data-skills-progress]');
  const tip = find('[data-skills-tip]');
  const status = find('[data-skills-status]');
  const note = find('[data-skills-note]');
  const edit = find('[data-skills-edit]');
  const learn = find('[data-skills-action="learn"]');
  const assign = find('[data-skills-action="assign"]');
  const cancel = find('[data-skills-action="cancel"]');
  const remove = find('[data-skills-action="remove"]');
  const pages = Array.from(panel.querySelectorAll('[data-skills-page]'));
  const workspace = find('.skills-workspace');
  const side = find('.skills-side');
  const bar = find('.skills-bar');
  const buildNote = find('[data-build-note]');
  const realm = find('[data-skills-realm]');
  const layout = find('.skills-layout');
  const library = find('.skills-library');
  const treeSection = find('[data-skills-tree]');
  const realmName = find('[data-skills-realm-name]');
  const realmWit = find('[data-skills-realm-wit]');
  const realmStones = find('[data-skills-realm-stones]');
  const backlash = find('[data-skills-backlash]');
  const comprehendBox = find('[data-skills-comprehend]');
  const chanceText = find('[data-skills-chance]');
  const chanceParts = find('[data-skills-chance-parts]');
  const costText = find('[data-skills-cost]');
  const riskText = find('[data-skills-risk]');
  let learning = false;
  const gradeBadge = find('[data-skills-grade]');
  const outgrown = find('[data-skills-outgrown]');
  const tree = bindSkillTree(treeSection, {
    onSelect(id) {
      const kind = isFoundationSkill(id) ? 'foundation' : swordPassives.some(skill => skill.id === id) ? 'passive' : 'active';
      select(id, false, kind);
    },
    onOpen() { showPage('book'); }
  });
  const keyEditor = bindKeyEditor(panel, {
    slotName:slot => player?.skillBook.skillAt(slot)?.name,
    onToggle() {
      assigning = false;
      targetSlot = null;
      if (player) render();
    }
  });
  const categoryOf = id => isFoundationSkill(id) ? 'foundation' : 'active';
  const dao = bindSwordDao(find('[data-dao-loadout]'), {
    selectSwordDao, canEditSword, practicePath,
    entries: kind => studyEntries(player, kind),
    onChange(message) {
      select(selectedId);
      setText(status, message);
    },
    onStudy(id, kind) {
      selectedId = id;
      category = kind;
      showPage('book');
      list.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
    },
    onTree(id) {
      page = 'tree';
      tree.showDao(id);
    }
  });

  let player;
  let selectedId = 'kiem-khi';
  let category = 'active';
  let page = 'tree';
  let assigning = false;
  let targetSlot = null;
  let selected;
  let activeEntries = [];

  function showPage(next, chooseSlot = false) {
    keyEditor.close();
    page = next;
    assigning = chooseSlot;
    targetSlot = null;
    setText(status, chooseSlot ? 'Chọn ô cho ' + selected.skill.name : '');
    workspace.scrollTop = side.scrollTop = list.scrollTop = 0;
    render();
    if (page === 'book') list.querySelector('[aria-pressed="true"]')?.scrollIntoView({block:'nearest'});
  }

  function renderPage() {
    layout.dataset.skillsView = page;
    for (const button of pages) {
      button.setAttribute('aria-pressed', String(button.dataset.skillsPage === page));
    }
    treeSection.hidden = page !== 'tree';
    workspace.hidden = page === 'tree';
    library.hidden = page === 'tree';
    realm.hidden = side.hidden = page !== 'book';
    bar.hidden = page !== 'build';
  }

  function renderForms(skill, mastery, canEdit) {
    forms.hidden = !mastery;
    if (forms.hidden) return;
    const choices = swordForms(skill.id);
    const current = swordForm(player.skillBook.sword, skill.id) ?? 'base';
    const locked = mastery.xp < swordFormThreshold;
    const preset = player.skillBook.sword.preset + 1;
    setText(formNote, locked ? `Mở ở ${swordFormThreshold} điểm · Còn ${swordFormThreshold - mastery.xp}`
      : `Bộ ${preset} · ${choices.find(choice => choice.id === current)?.name ?? 'Gốc'}`);
    for (const button of formButtons) {
      const id = button.dataset.skillForm;
      const choice = choices.find(item => item.id === id);
      if (choice) {
        setText(button.querySelector('strong'), choice.name);
        setText(button.querySelector('span'), choice.description);
      }
      button.setAttribute('aria-pressed', String(id === current));
      button.disabled = locked || !canEdit || assigning;
    }
  }

  function renderIntent() {
    if (!intent.hidden) setText(intentValue, `${swordIntent(player)}/${swordIntentMax}`);
  }

  function renderDamage(skill) {
    const effect = swordUltimate(skill.id);
    ultimate.hidden = !effect;
    if (effect) setText(ultimate.querySelector('p'), effect);
    damage.hidden = !skill.damageStages?.length;
    if (damage.hidden) return;
    const preview = Boolean(effect) && empowered.getAttribute('aria-pressed') === 'true';
    setText(empowered, preview ? 'Xem sát thương thường' : 'Xem sát thương tuyệt kỹ');
    const attack = player.stats?.attack ?? 0;
    const form = swordForm(player.skillBook.sword, skill.id);
    const {action} = skill;
    const byCharge = action === 'rift-slash';
    const byArea = action === 'heaven-sword' || action === 'heaven-blade';
    const rows = skill.damageStages.map((stage, index) => {
      if (!effect) return stage;
      const cast = {action, form, empowered:preview, charge:byCharge ? index : 0};
      const final = action !== 'myriad-swords' || index === skill.damageStages.length - 1;
      return {...stage, damageMultiplier:swordArtMultiplier(cast, stage.damageMultiplier, final)};
    });
    const hits = rows.map(hit => calculateHitDamage(hit.damageMultiplier, attack, 0));
    stages.replaceChildren(...rows.map((hit, index) => damageRow(hit, hits[index])));
    setText(damageHeading, byArea ? 'Vùng trúng' : byCharge ? 'Tụ lực' : 'Thức kiếm');
    const repeats = action === 'flying-sword' ? skill.effect.blades
      : action === 'sword-domain' ? swordDomainTiming.pulses : 1;
    const condition = byArea ? ' Mỗi mục tiêu chỉ trúng một vùng.'
      : byCharge ? ' Sát thương tăng theo thời gian giữ.'
      : repeats > 1 || rows[0].count > 1 ? ' Bảng ghi sát thương từng nhịp.' : '';
    setText(damageNote, (preview ? 'Tuyệt kỹ · ' : '') + 'Ước tính với mục tiêu có 0 phòng ngự.' + condition);
    damageTotal.hidden = (hits.length === 1 && !(rows[0].count > 1)) || byArea || byCharge;
    if (damageTotal.hidden) return;
    const total = hits.reduce((sum, hit, index) => sum + hit * (rows[index].count ?? (index === 0 ? repeats : 1)), 0);
    setText(damageTotalLabel, action === 'basic-attack' ? 'Tổng sát thương' : 'Tổng nếu trúng mọi nhịp');
    setText(comboDamage, formatNumber(total));
  }

  function comprehendBlock(entry) {
    if (!entry.canComprehend) return '';
    const wait = backlashLeft(player);
    if (wait) return `Tẩu hỏa nhập ma: tĩnh dưỡng thêm ${Math.ceil(wait / 60000)} phút.`;
    if (getSpiritStones(player) < entry.cost) return `Cần ${entry.cost} Linh thạch.`;
    return '';
  }

  // Bảng Tham Ngộ: tỷ lệ, từng phần cộng trừ, giá, Tâm Đắc và cảnh báo khi tỷ lệ quá thấp.
  function renderComprehension(entry) {
    const show = !entry.learned && !entry.profile?.entry && Boolean(entry.chanceParts);
    comprehendBox.hidden = !show;
    if (!show) return;
    comprehendBox.dataset.band = entry.chance > 60 ? 'high' : entry.chance >= 25 ? 'mid' : 'low';
    setText(chanceText, entry.requirements.some(r => r.kind === 'gate' && !r.met) ? `Chưa tới ngưỡng (${entry.chance}%)` : `${entry.chance}%`);
    chanceParts.replaceChildren(...entry.chanceParts.map(({label, value}) => {
      const item = document.createElement('li');
      item.dataset.sign = value > 0 ? 'up' : value < 0 ? 'down' : 'zero';
      item.textContent = `${label}: ${value > 0 ? '+' : ''}${value}`;
      return item;
    }));
    const qi = Math.ceil(player.stats.maxQi * comprehensionRules.qiShare);
    const insight = comprehensionInsight(player, entry.skill.id);
    setText(costText, `Mỗi lần: ${entry.cost} Linh thạch, ${qi} Chân khí.` + (insight ? ` Tâm Đắc ${insight} lần (+${insight * comprehensionRules.insight}%).` : ' Thất bại được Tâm Đắc, lần sau dễ hơn.'));
    riskText.hidden = !entry.risky;
    setText(riskText, entry.risky ? 'Tỷ lệ dưới 15%: thất bại có thể tẩu hỏa nhập ma, phải tĩnh dưỡng 5 phút mới thử lại được.' : '');
  }

  // Tuyệt học: ba bậc, và việc cần làm để lên bậc kế tiếp.
  const trialBox = find('[data-skills-trial]'), trialGo = find('[data-skills-trial-go]');
  let trialBusy = false;
  function renderTrial(entry) {
    trialBox.hidden = entry.skill.id !== domainSkillId;
    if (trialBox.hidden) return;
    const rank = domainRank(player), {trial} = entry;
    find('[data-skills-grades]').replaceChildren(...domainGrades.map((grade, index) => {
      const item = document.createElement('li'), title = document.createElement('strong'), text = document.createElement('span');
      item.dataset.state = index < rank ? 'done' : index === rank ? 'next' : 'later';
      title.textContent = 'Bậc '+grade.name+(index+1 === rank ? ' · Đang dùng' : '');
      const total = Math.round((swordDomainEffect.pulseMultiplier*10+swordDomainEffect.explosionMultiplier)*grade.damage*100);
      text.textContent = `Bán kính ${Math.round(swordDomainEffect.radius*grade.scale)} · ${total}% · chậm ${swordDomainEffect.slowSeconds} giây`+
        (grade.stunSeconds ? ` · choáng ${grade.stunSeconds} giây` : ' · không choáng');
      item.append(title, text);
      return item;
    }));
    trialGo.hidden = !trial;
    const note = !trial ? 'Đã đạt bậc cao nhất.'
      : !trial.opened ? `Cần ${trial.scrolls} Tàn Quyển Kiếm Vực để mở truyền thừa bậc ${trial.name}. Đang có ${trial.held}. Tàn quyển rơi cho top 30 khi thắng Thú Triều ở Ma Uyên.`
      : !trial.gate ? `Bí tịch đã ghép. Cần ${trial.gateLabel} để vào truyền thừa.`
      : 'Kiếm Ảnh mang đúng chỉ số, trang bị và bộ chiêu của bạn, thêm Kiếm Vực. Có 3 phút. Đến Tàng Vân Các, bấm Thủ các Kỷ Tàng để vào trận.';
    setText(find('[data-skills-trial-note]'), note);
    if (!trial) return;
    setText(trialGo, trialBusy ? 'Đang mở…' : trial.opened ? `Đến truyền thừa · Bậc ${trial.name}` : `Ghép bí tịch · ${trial.scrolls} mảnh`);
    trialGo.disabled = trialBusy || (trial.opened ? !trial.ready : trial.held < trial.scrolls);
  }
  trialGo.addEventListener('click', async () => {
    const trial = selected?.trial;
    if (trialBusy || !trial) return;
    trialBusy = true;
    render();
    let outcome;
    try {
      if (trial.opened) {
        panel.closest('dialog')?.close();
        goToTrial();
        outcome = {ok:true};
      } else outcome = await openTrial();
    } finally { trialBusy = false; }
    render();
    setText(status, outcome?.ok ? (trial.opened ? '' : 'Đã ghép bí tịch Kiếm Vực.') : outcome?.message ?? 'Chưa thể mở truyền thừa.');
  });

  // Số liệu trong sổ theo đúng bậc đang có, chưa học thì xem bậc Hạ.
  function gradedSkill(skill) {
    if (skill.id !== domainSkillId) return skill;
    const {damage} = domainGrades[Math.max(1, domainRank(player))-1];
    return {...skill, damageStages:skill.damageStages.map(stage => ({...stage, damageMultiplier:stage.damageMultiplier*damage}))};
  }

  function renderStudy(entry, mastery) {
    const {skill, learned, grade, rank:gradeRank, source, practice, canLearn, canComprehend} = entry;
    const kindLabel = skill.kind === 'passive' ? 'Bị động' : skill.kind === 'foundation' ? 'Căn Cơ · Luôn bật' :
      skill.path === foundationPathId ? 'Căn Cơ · Chủ động' : 'Chủ động';
    setText(kind, kindLabel);
    setText(gradeBadge, grade ? grade+' · '+studyPhase(entry) : '');
    gradeBadge.hidden = !grade;
    if (gradeRank) gradeBadge.style.setProperty('--grade-color', gradeRank.color);
    // Lực bất tòng tâm: ngộ được trước "mốc phát huy đủ" thì uy lực thấp hơn và tốn Chân khí hơn.
    const weak = (entry.power ?? 1) < 1;
    outgrown.hidden = !weak;
    setText(outgrown, weak ? `Lực bất tòng tâm: uy lực còn ${Math.round(entry.power * 100)}%, tốn Chân khí hơn. Phát huy đủ ở ${entry.fullAt}.` : '');
    renderComprehension(entry);
    renderTrial(entry);
    setText(find('[data-skills-source]'), source);
    renderDaoTip(find('[data-dao-tip]'), player, skill);
    tip.hidden = Boolean(mastery) || !practice;
    setText(tip, practice);
    note.hidden = learned || canLearn || canComprehend;
    setText(note, 'Chưa đủ điều kiện học');
    requirements.hidden = learned || !entry.requirements.length;
    requirements.replaceChildren(...entry.requirements.map(({text, met}) => {
      const item = document.createElement('li');
      item.dataset.met = String(met);
      item.textContent = `${met ? '✓' : '◇'} ${text}`;
      return item;
    }));
    masteryBox.hidden = !mastery;
    if (!mastery) return;
    const {rank, name, xp, floor, next, benefits} = mastery;
    const full = next === null;
    setText(find('[data-skills-rank]'), `Bậc ${rank} · ${name}`);
    setText(find('[data-skills-xp]'), full ? `${xp} điểm · Tối đa` : `${xp} / ${next} điểm`);
    progress.max = full ? 1 : next - floor;
    progress.value = full ? 1 : xp - floor;
    progress.title = full ? 'Đã đạt bậc tối đa' : `Cần thêm ${next - xp} điểm để lên bậc ${rank + 1}`;
    progress.setAttribute('aria-valuetext', progress.title);
    setText(find('[data-skills-benefits]'), benefits);
    setText(find('[data-skills-practice]'), full ? '' : practice);
    setText(find('[data-skills-training]'), `Luyện tập hôm nay còn ${player.skillBook.sword.trainingLeft()}/${dailyTrainingLimit} điểm.`);
  }

  function studyPhase(entry) {
    const gate=entry.profile?.gate??0;
    return gate>10?'Trúc Cơ':gate===10?'Viên Mãn':gate>=7?'Hậu kỳ':gate>=4?'Trung kỳ':gate>0?'Sơ kỳ':'Nhập môn';
  }

  function renderList(entries) {
    for (const button of kindButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.skillKind === category));
    }
    let previousPhase;
    const ordered=page==='build'?entries:[...entries].sort((a,b)=>(a.profile?.gate??0)-(b.profile?.gate??0));
    list.replaceChildren(...ordered.flatMap(entry => {
      const {skill: listed, learned} = entry;
      const item = document.createElement('li');
      const button = document.createElement('button');
      const art = icon();
      const label = document.createElement('strong');
      const state = document.createElement('span');
      const draggable = page === 'build' && !assigning && canMoveSkill(entry);
      button.type = 'button';
      button.dataset.skillEntry = listed.id;
      button.dataset.learned = String(learned);
      button.dataset.canLearn = String(entry.canLearn || entry.canComprehend);
      button.disabled = page === 'build' && ((category === 'passive' && !canEditSword()) || targetSlot === entry.slot && targetSlot !== null);
      button.dataset.skillDraggable = String(draggable);
      button.setAttribute('aria-pressed', String(listed.id === selectedId));
      art.dataset.skillIcon = listed.icon ?? '';
      label.textContent = listed.name;
      state.className = 'skills-entry-state';
      state.textContent = (learned && daoCastRequirement(player, listed)) || skillState(entry);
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
      const phase=studyPhase(entry);
      if (page==='build' || phase===previousPhase) return [item];
      previousPhase=phase;
      const heading=document.createElement('li');
      heading.className='study-phase';
      heading.textContent=phase;
      return [heading,item];
    }));
  }

  function render() {
    renderPage();
    // Picking a node does not need the damage table, forms or hotbar.
    if (page === 'tree') {
      tree.show({player}, selectedId);
      return;
    }
    const passive = category === 'passive';
    const entries = studyEntries(player, category);
    const previous = selected?.skill.id;
    selected = entries.find(entry => entry.skill.id === selectedId) ?? entries[0];
    if (previous !== selected?.skill.id) empowered.setAttribute('aria-pressed', 'false');
    selectedId = selected?.skill.id;
    const {skill, learned, slot, canLearn} = selected ?? {};
    const canEdit = canEditSword();
    const editable = passive ? learned && canEdit : canMoveSkill(selected);
    if (passive && !canEdit) targetSlot = null;
    if (!editable && assigning) {
      assigning = false;
      setText(status, '');
    }
    if (page === 'build') {
      dao.render(player);
      // Include active Căn Cơ skills in the same pool as other movable skills.
      activeEntries = studyEntries(player, 'book');
      const choices = passive ? entries.filter(entry => entry.learned) : activeEntries.filter(canMoveSkill);
      renderList(choices);
      for (const button of kindButtons) {
        button.hidden = button.dataset.skillKind === 'foundation';
        button.setAttribute('aria-pressed', String(button.dataset.skillKind === (passive ? 'passive' : 'active')));
      }
      setText(find('#skills-library-heading'), targetSlot ? 'Chọn chiêu cho ô ' + targetSlot : 'Đã học');
      setText(buildNote, assigning ? 'Chọn ô sáng để đặt ' + skill.name + '.' :
        targetSlot ? 'Chọn một ' + (passive ? 'tâm pháp' : 'võ kỹ') + ' đã học để đặt vào ô ' + targetSlot + '.' :
        'Chọn ô để thay chiêu hoặc kéo võ kỹ vào ô 2–8. Ô 1 cố định Kiếm Khí.');
      if (!choices.length) {
        const empty = document.createElement('li');
        empty.className = 'skills-empty';
        empty.textContent = passive ? 'Chưa học tâm pháp. Mở Kiếm phổ để học.' : 'Chưa có võ kỹ để xếp. Mở Kiếm phổ để học.';
        list.append(empty);
      }
    } else {
      setText(find('#skills-library-heading'), 'Danh sách kỹ năng');
      for (const button of kindButtons) button.hidden = false;
      renderList(entries);
    }
    seal.dataset.skillIcon = skill?.icon ?? '';
    seal.parentElement.hidden = !skill;
    setText(name, skill?.name ?? 'Chưa có kỹ năng');
    kind.hidden = !skill;
    details.hidden = !skill;
    if (skill) {
      const mastery = learned && !passive ? swordMastery(player, skill.id) : null;
      renderStudy(selected, mastery);
      renderForms(skill, mastery, canEdit);
      intent.hidden = passive || category === 'foundation';
      renderIntent();
      const summary = skill.action === 'guardian-sword'
        ? `Số linh kiếm ở cảnh giới hiện tại là ${getGuardianSwordProfileForTier(player.tier).bladeCount}. ${skill.description}`
        : skill.description ?? '';
      setText(description, summary);
      description.hidden = !skill.description;
      renderDamage(gradedSkill(skill));
      keysRow.hidden = !passive && !slot;
      if (passive) {
        const state = slot ? `Tự động · Ô ${slot}` : 'Khi trang bị';
        setText(keys, state);
        setText(touchKeys, state);
      } else if (slot) {
        const charge = skill.action === 'rift-slash';
        const toggle = skill.action === 'ban-thach-kiem-the';
        const key = keyBindings.slotLabel(slot);
        setText(keys, charge ? `Giữ phím ${key}` : toggle ? `${key} · Nhấn lại để hạ thế` : key);
        setText(touchKeys, charge ? `Giữ ô ${slot}` : toggle ? `Ô ${slot} · Chạm lại để hạ thế` : `Chạm ô ${slot}`);
      }
      qiCostRow.hidden = skill.kind !== 'active' || !Number.isFinite(skill.qiCost);
      cooldownRow.hidden = !Number.isFinite(skill.cooldown);
      metadata.hidden = keysRow.hidden && qiCostRow.hidden && cooldownRow.hidden;
      if (!qiCostRow.hidden) setText(qiCost, formatNumber(mastery?.qiCost ?? skill.qiCost));
      if (!cooldownRow.hidden) setText(cooldown, `${formatNumber(skill.cooldown)} giây`);
      const study = selected.canComprehend;
      learn.hidden = learned || !(canLearn || study);
      const blocked = study ? comprehendBlock(selected) : '';
      learn.disabled = learning || Boolean(blocked);
      learn.title = blocked;
      assign.hidden = !editable || assigning;
      cancel.hidden = !assigning && !targetSlot;
      remove.hidden = !editable || !slot || assigning || (targetSlot && slot !== targetSlot);
      edit.hidden = learn.hidden && assign.hidden;
      setText(learn, learning ? 'Đang tham ngộ…' : study ? `Tham Ngộ · ${selected.cost} Linh thạch` : passive ? 'Học tâm pháp' : 'Học kỹ năng');
      setText(assign, slot ? 'Đổi vị trí trong bộ' : passive ? 'Trang bị' : 'Gán vào bộ chiêu');
      setText(remove, 'Gỡ ' + skill.name);
    }

    setText(realmName, player.tier.label);
    const points = cultivationPoints(player.tier);
    realmName.title = `Điểm tu vi ${points} · ${pointsLabel(points)}`;
    setText(realmWit, witText(comprehensionWit(player)));
    setText(realmStones, formatNumber(getSpiritStones(player)));
    const wait = backlashLeft(player);
    backlash.hidden = !wait;
    setText(backlash, wait ? `Tẩu hỏa nhập ma · còn ${Math.ceil(wait / 60000)} phút` : '');
    combatLock.hidden = canEdit;
    setText(combatLock, practicePath() === 'sword' ? 'Khi giao chiến, không thể đổi bộ chiêu, Kiếm Đạo, tâm pháp hoặc biến thức.'
      : 'Quay về Kiếm Tu để đổi bộ chiêu, Kiếm Đạo, tâm pháp và biến thức.');
    for (const [index, button] of loadouts.entries()) {
      button.setAttribute('aria-pressed', String(player.skillBook.sword.preset === index));
      button.disabled = !canEdit;
    }
    for (const [index, button] of slotButtons.entries()) {
      const number = slots[index];
      const equipped = player.skillBook.skillAt(number);
      const isFixed = equipped?.fixedSlot === number;
      const available = assigning && !passive && player.skillBook.canAssignSlot(number) && number !== slot;
      const label = equipped ? equipped.name : 'Trống';
      const requirement = daoCastRequirement(player, equipped);
      button.toggleAttribute('data-dao-blocked', Boolean(requirement));
      button.dataset.slotState = isFixed ? 'fixed' : equipped ? 'filled' : 'empty';
      button.dataset.assignable = String(available);
      button.dataset.skillDraggable = String(!assigning && !keyEditor.active() && equipped?.kind === 'active' && !isFixed);
      button.querySelector('.skills-art').dataset.skillIcon = equipped?.icon ?? '';
      setText(button.querySelector('strong'), equipped?.name ?? 'Trống');
      button.disabled = assigning ? !available : isFixed && !keyEditor.active();
      button.setAttribute('aria-pressed', String(!passive && (targetSlot ? number === targetSlot : equipped?.id === selectedId)));
      button.setAttribute('aria-label', `Ô ${number}, ${label}${isFixed ? ', cố định' : ''}${requirement ? ', ' + requirement : ''}`);
      const action = slot ? 'Đổi chỗ với' : 'Thay';
      button.title = requirement || (available && equipped ? `${action} ${equipped.name} ở ô ${number}` : `Ô ${number} · ${label}`);
    }
    for (const [index, button] of passiveButtons.entries()) {
      const number = passiveSlots[index];
      const equipped = swordPassives.find(skill => skill.id === player.skillBook.sword.passiveAt(number));
      const sealed = number > player.skillBook.sword.passiveCount;
      const available = assigning && passive && number !== slot && !sealed;
      button.dataset.slotState = sealed ? 'sealed' : equipped ? 'filled' : 'empty';
      button.dataset.assignable = String(available);
      button.querySelector('.skills-art').dataset.skillIcon = equipped?.icon ?? '';
      setText(button.querySelector('strong'), sealed ? 'Trúc Cơ mở' : equipped?.name ?? `Tâm pháp ${number}`);
      button.disabled = sealed || (assigning ? !available : !canEdit);
      button.setAttribute('aria-pressed', String(passive && (targetSlot ? number === targetSlot : equipped?.id === selectedId)));
      const label = `Ô tâm pháp ${number} · ${sealed ? 'Đột phá Trúc Cơ để mở' : equipped?.name ?? 'Trống'}`;
      button.setAttribute('aria-label', label);
      button.title = available ? `Gán ${skill.name} vào ${label.toLowerCase()}` : label;
    }
  }

  function select(id, focusList = false, kind = category) {
    if (category !== kind) list.scrollTop = 0;
    category = kind;
    selectedId = id;
    assigning = false;
    targetSlot = null;
    setText(status, '');
    render();
    if (focusList) list.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
    if (page === 'book') side.scrollTop = 0;
  }

  function cancelAssignment() {
    targetSlot = null;
    assigning = false;
    setText(status, '');
    render();
    pages.find(button => button.dataset.skillsPage === page)?.focus();
  }

  function placeSkill(id, slot, passive = false) {
    const place = passive ? assignPassive : assignSkill;
    if (!place(slot, id)) {
      render();
      setText(status, `Không thể gán vào ô ${slot}`);
      return false;
    }
    select(id, false, passive ? 'passive' : categoryOf(id));
    setText(status, `Đã gán ${selected.skill.name} vào ô ${slot}`);
    (passive ? passiveButtons : slotButtons)[slot - 1].focus();
    return true;
  }

  function getSource(button) {
    const skillId = button.dataset.skillEntry ?? player.skillBook.skillAt(Number(button.dataset.skillSlot))?.id;
    const entry = activeEntries.find(({skill}) => skill.id === skillId);
    if (keyEditor.active() || !canMoveSkill(entry)) return null;
    const {id, icon, name} = entry.skill;
    return {id, icon, name};
  }

  function canDrop(source, slot) {
    const entry = activeEntries.find(({skill}) => skill.id === source.id);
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
    if (!entry) return;
    const id = entry.dataset.skillEntry;
    if (page !== 'build') return select(id, true);
    if (targetSlot) return placeSkill(id, targetSlot, category === 'passive');
    select(id, true, category === 'passive' ? 'passive' : categoryOf(id));
    if (!selected.learned || (category === 'passive' && !canEditSword())) return;
    assigning = true;
    render();
    find('[data-assignable="true"]')?.focus();
  });

  for (const button of pages) {
    button.addEventListener('click', () => showPage(button.dataset.skillsPage));
  }

  for (const button of kindButtons) {
    button.addEventListener('click', () => {
      if (button.dataset.skillKind !== category) select(null, false, button.dataset.skillKind);
    });
  }

  for (const [index, button] of loadouts.entries()) {
    button.addEventListener('click', () => {
      if (index === player.skillBook.sword.preset) return;
      const changed = switchSwordPreset(index);
      select(selectedId);
      if (!changed) setText(status, 'Không thể đổi bộ chiêu lúc này.');
    });
  }

  empowered.addEventListener('click', () => {
    empowered.setAttribute('aria-pressed', String(empowered.getAttribute('aria-pressed') !== 'true'));
    renderDamage(selected.skill);
  });

  for (const button of formButtons) {
    button.addEventListener('click', () => {
      if (!canEditSword() || assigning || button.getAttribute('aria-pressed') === 'true') return;
      const form = button.dataset.skillForm;
      const changed = selectSwordForm(selectedId, form === 'base' ? null : form);
      render();
      setText(status, changed ? '' : 'Chưa thể đổi biến thức.');
    });
  }

  assign.addEventListener('click', () => {
    showPage('build', true);
    const available = find('[data-assignable="true"]');
    (available ?? cancel).focus();
  });

  function chooseTarget(slot, id, kind) {
    if (slot === targetSlot && (kind === 'passive') === (category === 'passive')) return cancelAssignment();
    category = kind;
    selectedId = id;
    targetSlot = slot;
    setText(status, '');
    render();
    list.scrollTop = 0;
    list.querySelector('button:not(:disabled)')?.focus();
  }

  for (const [index, button] of slotButtons.entries()) {
    const slot = slots[index];
    button.addEventListener('click', () => {
      if (!assigning) {
        const equipped = player.skillBook.skillAt(slot);
        return chooseTarget(slot, equipped?.id, categoryOf(equipped?.id));
      }
      placeSkill(selectedId, slot);
    });
  }

  for (const [index, button] of passiveButtons.entries()) {
    const slot = passiveSlots[index];
    button.addEventListener('click', () => {
      if (assigning) return placeSkill(selectedId, slot, true);
      const id = player.skillBook.sword.passiveAt(slot);
      chooseTarget(slot, id, 'passive');
    });
  }

  cancel.addEventListener('click', cancelAssignment);
  panel.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || (!assigning && !targetSlot)) return;
    event.preventDefault();
    cancelAssignment();
  });

  remove.addEventListener('click', () => {
    const place = category === 'passive' ? assignPassive : assignSkill;
    if (!place(selected.slot, null)) {
      render();
      setText(status, 'Không thể gỡ lúc này.');
      return;
    }
    targetSlot = null;
    setText(status, `Đã gỡ ${selected.skill.name}`);
    const origin = (category === 'passive' ? passiveButtons : slotButtons)[selected.slot - 1];
    render();
    origin.focus();
  });

  learn.addEventListener('click', async () => {
    if (learning) return;
    const name = selected.skill.name;
    learning = true;
    render();
    let outcome;
    try {
      outcome = await learnSkill(selectedId);
    } finally {
      learning = false;
    }
    render();
    if (!outcome?.ok) {
      setText(status, outcome?.reason ?? 'Chưa thể học kỹ năng này.');
      return;
    }
    if (!outcome.success) {
      const tail = outcome.backlash ? ' Tẩu hỏa nhập ma, cần tĩnh dưỡng 5 phút.' : ' Được thêm Tâm Đắc, lần sau dễ hơn.';
      setText(status, `Tham ngộ ${name} thất bại (${outcome.chance}%).${tail}`);
      return;
    }
    setText(status, outcome.chance < 100 ? `Ngộ ra ${name}! (${outcome.chance}%)` : `Đã học ${name}`);
    if (page !== 'book' || selected?.skill.name !== name) return;
    const next = assign.hidden ? list.querySelector('[aria-pressed="true"]') : assign;
    next?.focus();
  });

  // The combat lock can expire while the book is open.
  const dialog = panel.closest('dialog');
  let checkLock;
  dialog.addEventListener('close', () => clearInterval(checkLock));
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
    targetSlot = null;
    assigning = false;
    setText(status, '');
    render();
    clearInterval(checkLock);
    checkLock = setInterval(() => {
      if (panel.hidden || page === 'tree') return;
      if (combatLock.hidden !== canEditSword()) render();
      else renderIntent();
    }, 500);
  };
}
