import {gradeMaterial} from './material-grade.js';
import {bindFiveElementsPanel,fiveElementsMarkup} from './five-elements-panel.js';
import { getSpiritRoot, spiritRoots, spiritRootUnlockCost } from '../characters/spirit-roots.js';
import { spiritRootModifiers, spiritRootWeight } from '../characters/spirit-root-passives.js';
import { formatNumber, setText } from './hud.js';
import { inspect } from './material-guide.js';
import { rootContributionText, rootContributionView, rootGradeGain } from './root-contribution.js';
import { spiritRootTalentFullLayer } from '../characters/spirit-root-passives.js';
import { fusionOf, fusionShare, inFoundation } from '../characters/dao-co.js';
import { foundationComparison } from '../characters/dao-preview.js';
import { formatRootPercent, spiritRootEffectText } from './spirit-root-text.js';
import { rootGradeName, rootGradeOf, rootGradeQuote, rootGrades, rootGradeSteps } from '../characters/root-grade.js';
import { alchemyMaterials, alchemyMaterialSources } from '../characters/alchemy.js';
import { foundationTiers } from '../characters/cultivation-tiers.js';

export function bindSpiritRootsPanel(section, {chooseFirst, unlockRoot, openDaoCo, selectTrainingRoot, selectPrimaryRoot, raiseRoot, awakenFiveElements}) {
  section.classList.add('spirit-roots-panel');
  section.setAttribute('aria-labelledby', 'spirit-roots-heading');
  section.innerHTML = `
    <div class="spirit-roots-stage">${fiveElementsMarkup}</div>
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
            <small data-spirit-root-rank></small>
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
        <div class="spirit-root-talent-card spirit-root-grade" data-root-grade-card hidden>
          <header class="spirit-root-talent-heading">
            <div>
              <p class="spirit-root-label">Bậc Linh căn</p>
              <h5 data-root-grade-title></h5>
            </div>
            <span data-root-grade-chance></span>
          </header>
          <ol class="root-grade-track" data-root-grade-track aria-label="Năm bậc Linh căn">${rootGrades.map((name, grade) => `
            <li data-root-grade="${grade}">${name}</li>`).join('')}</ol>
          <p data-root-grade-gain></p>
          <ul class="root-grade-costs" data-root-grade-costs></ul>
          <div class="spirit-root-actions"><button type="button" data-raise-root></button></div>
          <p class="root-grade-note" data-root-grade-note role="status"></p>
        </div>
        <div class="spirit-root-talent-card">
          <header class="spirit-root-talent-heading">
            <div>
              <p class="spirit-root-label">Thiên phú</p>
              <h5 data-spirit-root-talent></h5>
            </div>
            <span data-spirit-root-weight></span>
          </header>
          <p data-spirit-root-talent-description></p>
          <p data-spirit-root-talent-effect></p>
        </div>
        <div class="spirit-root-talent-card" data-spirit-root-growth hidden>
          <header class="spirit-root-talent-heading">
            <div>
              <p class="spirit-root-label">Tu luyện riêng</p>
              <h5 data-spirit-root-growth-title></h5>
            </div>
          </header>
          <p data-spirit-root-growth-stats></p>
        </div>
        <p class="spirit-root-preview" data-primary-root-hint hidden></p>
        <p class="spirit-root-preview" data-spirit-root-requirement hidden></p>
        <p class="spirit-root-preview" data-spirit-root-advice hidden></p>
        <div class="cultivation-footer spirit-root-actions">
          <button type="button" data-select-primary-root hidden>Chọn làm chủ căn</button>
          <button type="button" data-select-training-root hidden></button>
        </div>
      </div>
    </div>
  `;

  const find = attribute => section.querySelector(`[${attribute}]`);
  const count = find('data-spirit-roots-count');
  const test = find('data-spirit-roots-testing');
  const options = find('data-spirit-roots-options');
  const stage = section.querySelector('.spirit-roots-stage');
  const showConvergence=bindFiveElementsPanel(stage, awakenFiveElements);
  const info = section.querySelector('#spirit-root-info');
  const name = find('data-spirit-root-name');
  const role = find('data-spirit-root-role');
  const ownership = find('data-spirit-root-ownership');
  const talent = find('data-spirit-root-talent');
  const talentDescription = find('data-spirit-root-talent-description');
  const effect = find('data-spirit-root-talent-effect');
  const weight = find('data-spirit-root-weight');
  const growth = find('data-spirit-root-growth');
  const growthTitle = find('data-spirit-root-growth-title');
  const growthStats = find('data-spirit-root-growth-stats');
  const primary = find('data-select-primary-root');
  const primaryHint = find('data-primary-root-hint');
  const requirement = find('data-spirit-root-requirement');
  const advice = find('data-spirit-root-advice');
  const choose = find('data-select-training-root');
  const gradeCard = find('data-root-grade-card');
  const gradeTitle = find('data-root-grade-title');
  const gradeChance = find('data-root-grade-chance');
  const gradeTrack = find('data-root-grade-track');
  const gradeGain = find('data-root-grade-gain');
  const gradeCosts = find('data-root-grade-costs');
  const gradeNote = find('data-root-grade-note');
  const raise = find('data-raise-root');
  const buttons = Array.from(options.querySelectorAll('button'));
  let ownedIds = new Set();
  let trialActive = false;
  let training = false;
  let canChoosePrimary = false;
  let choosing = false, madeChoice = false, fragments = 0, canUnlock = false, busy = false;
  let previousProfile;
  let selectedId;
  let contributions = new Map(), foundation = false, viewed, lastRaise;

  function rootRank(id) {
    if (!ownedIds.has(id)) return 'locked';
    return id === (previousProfile?.primaryId ?? previousProfile?.rootIds?.[0]) ? 'primary' : 'secondary';
  }

  const rankLabel = {primary:'Chủ căn', secondary:'Phụ căn', locked:'Chưa thức tỉnh'};

  const stepRealm = level => foundationTiers.find(tier => tier.level === level).label;

  // Bậc của hành đang xem: chỉ có từ Trúc Cơ, tách riêng với phẩm Đạo Cơ.
  function showGrade(root) {
    const quote = !trialActive && viewed ? rootGradeQuote(viewed, root.id) : undefined;
    gradeCard.hidden = !quote;
    if (!quote) return;
    const {grade, step, failures} = quote, ready = quote.fused && quote.unlocked;
    gradeCard.dataset.rootGrade = grade;
    setText(gradeTitle, step ? `${rootGrades[grade]} → ${rootGrades[grade + 1]}` : `${rootGrades[grade]} Linh Căn`);
    gradeChance.hidden = !step;
    if (step) setText(gradeChance, `Thành công ${formatRootPercent(quote.chance)}`);
    for (const [index, item] of [...gradeTrack.children].entries()) {
      item.toggleAttribute('data-reached', index <= grade);
      if (index === grade) item.setAttribute('aria-current', 'step');
      else item.removeAttribute('aria-current');
      item.title = index ? `Mở từ ${stepRealm(rootGradeSteps[index - 1].level)}` : '';
    }
    gradeGain.hidden = gradeCosts.hidden = !step;
    raise.hidden = !step || !ready;
    if (step) {
      const gain = rootGradeGain(viewed, root.id);
      setText(gradeGain, `${gain.text} · +${formatNumber(Math.max(0, gain.power))} lực chiến · Thiên phú thành: ${gain.talent}`);
      gradeCosts.replaceChildren(...[
        [alchemyMaterials[quote.core], `alchemy:${quote.core}`, quote.cores, step.cores],
        ['Mảnh Linh Căn', 'root-fragment', quote.fragments, step.fragments]
      ].filter(([,,, need]) => need).map(([label, material, have, need]) => {
        const row = document.createElement('li'), text = document.createElement('span'), amount = document.createElement('strong');
        text.textContent = label;
        amount.textContent = `${formatNumber(have)}/${need}`;
        row.dataset.enough = String(have >= need);
        inspect(row, material);
        row.append(text, amount);
        return row;
      }));
      setText(raise, `Nâng lên bậc ${rootGrades[grade + 1]}`);
      raise.disabled = busy || !quote.ready;
    }
    const result = lastRaise?.id === root.id ? lastRaise.outcome : undefined;
    if (result) gradeNote.dataset.outcome = result;
    else delete gradeNote.dataset.outcome;
    setText(gradeNote, result === 'raised' ? `Thành công! ${root.name} đã lên bậc ${rootGrades[grade]}.${step && !quote.unlocked ? ` Bậc sau mở từ ${stepRealm(step.level)}.` : ''}`
      : result === 'failed' ? `Thất bại, mất nguyên liệu. Bậc giữ nguyên, tỷ lệ lần này đã được cộng ${formatRootPercent(quote.chance - step.chance)}.`
      : !step ? 'Đã ở bậc cao nhất.'
      : !quote.fused ? 'Dung hợp xong hành này mới nâng bậc được.'
      : !quote.unlocked ? `Mở từ ${stepRealm(step.level)}.`
      : quote.cores < step.cores ? `${alchemyMaterials[quote.core]}: ${alchemyMaterialSources[quote.core]}.`
      : quote.fragments < step.fragments ? 'Mảnh Linh Căn: săn thủ lĩnh vùng, vượt bí cảnh hoặc điểm danh.'
      : failures ? `Đã hỏng ${failures} lần, tỷ lệ được cộng ${formatRootPercent(quote.chance - step.chance)}.`
      : 'Hỏng thì mất nguyên liệu, bậc giữ nguyên và lần sau +10% tỷ lệ.');
  }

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
    setText(name, owned && foundation ? `${rootGradeName(viewed, id)} Linh Căn · ${root.name}` : root.name);
    showGrade(root);
    setText(role, root.role);
    const rank = rootRank(id);
    info.dataset.rootRank = rank;
    const fusing = foundation && fusionOf(viewed)?.id === id;
    setText(ownership, fusing ? `Dung hợp ${formatRootPercent(fusionShare(viewed, id))}` : rankLabel[rank]);
    const showUnlock = !owned && canUnlock && !choosing && !training && !trialActive;
    // Từ Trúc Cơ, hành còn thiếu được dung hợp ở trang Đạo Cơ.
    const toDao = showUnlock && foundation;
    choose.hidden = !choosing && !training && !showUnlock;
    choose.disabled = busy || trialActive || (choosing ? !madeChoice : training ? !owned : toDao ? false : fragments < spiritRootUnlockCost);
    setText(choose, choosing ? `Xác nhận chọn ${root.name}` : training ? `Dẫn khí hệ ${root.name}` : toDao ? `Dung hợp ${root.name} ở trang Đạo Cơ` : `Mở Linh căn ${root.name}`);
    setText(talent, root.talent.name);
    setText(talentDescription, root.talent.description);
    const layer = previousProfile?.rootLayers?.[id];
    setText(weight, owned ? `${formatRootPercent(spiritRootWeight(previousProfile,id))} hiệu lực${Number.isFinite(layer) && !foundation ? ` · tầng ${layer}/${spiritRootTalentFullLayer}` : ''}` : 'Xem trước · tầng 9');
    const contribution = owned ? contributions.get(id) : undefined;
    growth.hidden = !contribution;
    if (contribution) {
      setText(growthTitle, `Chỉ số riêng hệ ${root.name}`);
      setText(growthStats, rootContributionText(contribution, foundation));
    }
    const reference = owned ? previousProfile : {awakened:true,rootIds:[id],primaryId:id,rootLayers:{[id]:spiritRootTalentFullLayer}};
    setText(effect, spiritRootEffectText(id,spiritRootModifiers(reference)));
    primary.hidden = choosing || rank !== 'secondary';
    primary.disabled = busy || !canChoosePrimary;
    primaryHint.hidden = primary.hidden || canChoosePrimary;
    setText(primaryHint, 'Đến cạnh Đá Thử Linh ở Tông Môn để đổi chủ căn.');
    requirement.hidden = !showUnlock;
    if (toDao) delete requirement.dataset.rarity;
    else gradeMaterial(requirement,'root-fragment');
    if (toDao) setText(requirement, 'Đã lên Trúc Cơ: hành mới được dung hợp thẳng vào Đạo Cơ bằng Mảnh Linh Căn và đan của hành đó.');
    else setText(requirement, showUnlock ? `Mảnh Linh Căn · ${fragments}/${spiritRootUnlockCost} · Săn thủ lĩnh vùng, vượt bí cảnh hoặc điểm danh.` : '');
  }

  section.closest('dialog')?.addEventListener('close', () => { choosing = madeChoice = false; lastRaise = undefined; });

  options.addEventListener('click', event => {
    const button = event.target.closest('[data-spirit-root-option]');
    if (!button || busy) return;
    if (choosing) madeChoice = true;
    lastRaise = undefined;
    showSelectedRoot(button.dataset.spiritRootOption);
  });

  choose.addEventListener('click', async () => {
    if (choose.hidden || choose.disabled || busy) return;
    busy = true;
    showSelectedRoot(selectedId);
    try {
      if (choosing) await chooseFirst(selectedId);
      else if (training) selectTrainingRoot(selectedId);
      else if (foundation) openDaoCo(selectedId);
      else await unlockRoot(selectedId);
    } finally {
      busy = false;
      showSelectedRoot(selectedId);
    }
  });

  raise.addEventListener('click', async () => {
    if (raise.hidden || raise.disabled || busy) return;
    const id = selectedId;
    busy = true;
    showSelectedRoot(id);
    try {
      const outcome = await raiseRoot(id);
      lastRaise = outcome ? {id, outcome} : undefined;
    } finally {
      busy = false;
      refresh();
    }
  });

  primary.addEventListener('click', async () => {
    if (primary.hidden || !canChoosePrimary || busy || rootRank(selectedId) !== 'secondary') return;
    const id = selectedId;
    busy = true;
    showSelectedRoot(id);
    try {
      if (await selectPrimaryRoot(id) && id === selectedId && !section.hidden) {
        buttons.find(button => button.dataset.spiritRootOption === id)?.focus();
      }
    } finally {
      busy = false;
      showSelectedRoot(selectedId);
    }
  });

  // Nói rõ vì sao nên mở đủ Ngũ hành và mở lúc nào thì rẻ nhất.
  function showAdvice(player, profile) {
    advice.hidden = !player || foundation || !profile?.awakened || profile.rootIds.length > 4;
    if (advice.hidden) return;
    const {now, full} = foundationComparison(player);
    setText(advice, `Luyện Khí là lúc mở Ngũ hành dễ nhất. Khi lên Trúc Cơ, đủ năm hành đạt ${full.power} lực chiến, ${now.count} hành đạt ${now.power}. Nên tu chủ căn tới tầng 9 trước rồi mở các căn còn lại.`);
  }

  return function showSpiritRoots(profile, {
    testing = false, trainingLesson = false, canSelectPrimary = false,
    choosingRoot = false, rootFragments = 0, unlockable = false, player, focus
  } = {}) {
    foundation = inFoundation(player);
    viewed = player;
    showAdvice(player, profile);
    training = trainingLesson;
    if (choosingRoot && !choosing) madeChoice = false;
    choosing = choosingRoot;
    fragments = rootFragments;
    canUnlock = unlockable;
    ownedIds = new Set(profile?.awakened ? profile.rootIds : []);
    showConvergence(ownedIds, profile?.convergenceAwakened, testing);
    trialActive = testing;
    canChoosePrimary = canSelectPrimary;
    const profileChanged = previousProfile !== profile;
    previousProfile = profile;
    const awakened = ownedIds.size > 0;
    section.dataset.awakened = String(awakened);
    test.hidden = !testing;
    setText(count, awakened ? `${ownedIds.size} linh căn` : choosing ? 'Chọn một Linh căn để thức tỉnh' : 'Chưa thức tỉnh');
    if (getSpiritRoot(focus)) selectedId = focus;
    else if (!selectedId || (profileChanged && !ownedIds.has(selectedId))) {
      selectedId = profile?.primaryId ?? ownedIds.values().next().value ?? spiritRoots[0].id;
    }
    refresh();
  };

  // Vẽ lại năm ô hành và hành đang xem theo nhân vật hiện tại.
  function refresh() {
    // Vừa nâng bậc thì hồ sơ Linh căn đã đổi, nên lấy lại từ nhân vật.
    if (viewed) previousProfile = viewed.spiritRoots;
    contributions = rootContributionView(viewed);
    for (const button of buttons) {
      const root = getSpiritRoot(button.dataset.spiritRootOption);
      const rank = rootRank(root.id), graded = rank !== 'locked' && foundation;
      button.dataset.owned = String(rank !== 'locked');
      button.dataset.rootRank = rank;
      if (graded) button.dataset.rootGrade = rootGradeOf(viewed, root.id);
      else delete button.dataset.rootGrade;
      setText(button.querySelector('[data-spirit-root-rank]'), rank === 'locked' ? '—' : graded ? rootGradeName(viewed, root.id) : rankLabel[rank]);
      button.setAttribute('aria-label', `${root.name} · ${rankLabel[rank]}${graded ? ` · Bậc ${rootGradeName(viewed, root.id)}` : ''}`);
    }
    showSelectedRoot(selectedId);
  }
}
