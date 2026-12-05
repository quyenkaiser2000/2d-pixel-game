import { getSpiritRoot, spiritRoots } from '../characters/spirit-roots.js';
import { formatNumber, setText } from './hud.js';

export function bindSpiritRootsPanel(section, selectTrainingRoot) {
  section.classList.add('spirit-roots-panel');
  section.setAttribute('aria-labelledby', 'spirit-roots-heading');
  section.innerHTML = `
    <div class="spirit-roots-stage" aria-hidden="true">
      <div class="spirit-roots-stage-copy">
        <span class="spirit-root-glyph"></span>
      </div>
    </div>
    <div class="spirit-roots-library">
      <header class="spirit-roots-heading">
        <h3 id="spirit-roots-heading">Ngũ hành</h3>
        <span class="spirit-roots-count" data-spirit-roots-count></span>
        <span class="spirit-roots-testing" data-spirit-roots-testing hidden>Đang thử nghiệm</span>
      </header>
      <div class="spirit-root-options" data-spirit-roots-options role="group" aria-label="Xem linh căn Ngũ hành">
        ${spiritRoots.map(({id, name}) => `
          <button type="button" class="spirit-root-option" data-root-element="${id}"
              data-spirit-root-option="${id}" aria-pressed="false" aria-controls="spirit-root-info">
            <span class="spirit-root-glyph" aria-hidden="true"></span>
            <span>${name}</span>
          </button>
        `).join('')}
      </div>
      <div class="spirit-root-info" id="spirit-root-info">
        <div class="spirit-root-identity">
          <span class="spirit-root-emblem" aria-hidden="true"><i class="spirit-root-glyph"></i></span>
          <div>
            <h4 data-spirit-root-name></h4>
            <p data-spirit-root-role></p>
          </div>
          <span data-spirit-root-ownership></span>
        </div>
        <div class="spirit-root-abilities">
          <div class="spirit-root-skill-card">
            <header class="spirit-root-skill-heading">
              <span class="spirit-root-skill-art" data-spirit-root-skill-art aria-hidden="true"></span>
              <div>
                <p class="spirit-root-label">Kỹ năng linh căn</p>
                <h5 data-spirit-root-skill></h5>
              </div>
            </header>
            <p data-spirit-root-skill-description></p>
            <dl class="spirit-root-skill-costs">
              <div><dt>Chân khí</dt><dd data-spirit-root-skill-qi></dd></div>
              <div><dt>Hồi chiêu</dt><dd data-spirit-root-skill-cooldown></dd></div>
            </dl>
            <p class="spirit-root-skill-state" data-spirit-root-skill-state></p>
          </div>
          <div>
            <p class="spirit-root-label">Thiên phú · Dự kiến</p>
            <h5 data-spirit-root-talent></h5>
            <p data-spirit-root-talent-description></p>
          </div>
        </div>
        <p class="spirit-root-preview" data-spirit-root-skill-mode></p>
        <div class="cultivation-footer"><button type="button" data-select-training-root hidden></button></div>
      </div>
    </div>
  `;

  const find = attribute => section.querySelector(`[${attribute}]`);
  const count = find('data-spirit-roots-count');
  const test = find('data-spirit-roots-testing');
  const options = find('data-spirit-roots-options');
  const stage = section.querySelector('.spirit-roots-stage');
  const info = section.querySelector('#spirit-root-info');
  const name = find('data-spirit-root-name');
  const role = find('data-spirit-root-role');
  const ownership = find('data-spirit-root-ownership');
  const talent = find('data-spirit-root-talent');
  const talentDescription = find('data-spirit-root-talent-description');
  const skill = find('data-spirit-root-skill');
  const skillArt = find('data-spirit-root-skill-art');
  const skillDescription = find('data-spirit-root-skill-description');
  const skillQi = find('data-spirit-root-skill-qi');
  const skillCooldown = find('data-spirit-root-skill-cooldown');
  const skillState = find('data-spirit-root-skill-state');
  const skillMode = find('data-spirit-root-skill-mode');
  const choose = find('data-select-training-root');
  const buttons = Array.from(options.querySelectorAll('button'));
  let ownedIds = new Set();
  let trialActive = false;
  let training = false;
  let previousProfile;
  let selectedId;

  function showSelectedRoot(id) {
    const root = getSpiritRoot(id);
    if (!root) return;
    selectedId = id;
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.spiritRootOption === id));
    const owned = ownedIds.has(id);
    stage.dataset.rootElement = root.id;
    stage.dataset.owned = String(owned);
    info.dataset.rootElement = root.id;
    info.dataset.owned = String(owned);
    setText(name, root.name);
    setText(role, root.role);
    setText(ownership, owned ? 'Đã thức tỉnh' : 'Chưa thức tỉnh');
    choose.hidden = !training;
    choose.disabled = !owned || trialActive;
    setText(choose, `Dẫn khí hệ ${root.name}`);
    setText(talent, root.talent.name);
    setText(talentDescription, root.talent.description);
    skillArt.dataset.skillIcon = root.skill.icon;
    setText(skill, root.skill.name);
    setText(skillDescription, root.skill.description);
    setText(skillQi, formatNumber(root.skill.qiCost));
    setText(skillCooldown, `${formatNumber(root.skill.cooldown)} giây`);
    setText(skillState, owned ? 'Gán vào ô 2–8 trong bảng Kỹ năng.' : `Tự mở khi thức tỉnh linh căn hệ ${root.name}.`);
    let mode = 'Kỹ năng dùng trong PvE.';
    if (root.id === 'moc') {
      mode = 'Chơi online cần linh căn Mộc đã thức tỉnh và 8 giây ngoài giao tranh PvP.';
      if (owned && trialActive) mode += ' Linh căn Mộc thử nghiệm dùng khi chơi cục bộ.';
    }
    setText(skillMode, mode);
  }

  options.addEventListener('click', event => {
    const button = event.target.closest('[data-spirit-root-option]');
    if (!button) return;
    showSelectedRoot(button.dataset.spiritRootOption);
  });

  choose.addEventListener('click', () => {
    if (training && ownedIds.has(selectedId) && !trialActive) selectTrainingRoot?.(selectedId);
  });

  return function showSpiritRoots(profile, {testing = false, trainingLesson = false} = {}) {
    training = trainingLesson;
    ownedIds = new Set(profile?.awakened ? profile.rootIds : []);
    trialActive = testing;
    const awakened = ownedIds.size > 0;
    section.dataset.awakened = String(awakened);
    test.hidden = !testing;
    setText(count, awakened ? `${ownedIds.size} linh căn` : 'Chưa thức tỉnh');
    for (const button of buttons) {
      const root = getSpiritRoot(button.dataset.spiritRootOption);
      const owned = ownedIds.has(root.id);
      button.dataset.owned = String(owned);
      button.setAttribute('aria-label', `${root.name} · ${owned ? 'Đã thức tỉnh' : 'Chưa thức tỉnh'}`);
    }
    if (!selectedId || (previousProfile !== profile && !ownedIds.has(selectedId))) {
      selectedId = ownedIds.values().next().value ?? spiritRoots[0].id;
    }
    previousProfile = profile;
    showSelectedRoot(selectedId);
  };
}
