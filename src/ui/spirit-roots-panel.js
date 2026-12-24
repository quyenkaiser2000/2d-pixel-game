import {gradeMaterial} from './material-grade.js';
import {bindFiveElementsPanel,fiveElementsMarkup} from './five-elements-panel.js';
import { getSpiritRoot, spiritRoots, spiritRootUnlockCost } from '../characters/spirit-roots.js';
import { spiritRootModifiers, spiritRootWeight } from '../characters/spirit-root-passives.js';
import { setText } from './hud.js';
import { calculateCombatPower } from '../skills/combat-stats.js';
import { rootStatContributions, rootStatKeys } from '../characters/spirit-root-stats.js';
import { spiritRootTalentFullLayer } from '../characters/spirit-root-passives.js';
import { fusionOf, fusionShare, fusionStages, inFoundation } from '../characters/dao-co.js';
import { fusionQuote } from '../characters/dao-fusion.js';
import { foundationComparison } from '../characters/dao-preview.js';
import { bindDaoCoPanel } from './dao-co-panel.js';

const statNames = {maxHp:'Máu', maxQi:'Chân khí', maxStamina:'Thể lực', attack:'Tấn công', defense:'Phòng ngự'};

// Phần chỉ số và lực chiến mà từng Linh căn đang góp cho nhân vật.
export function rootContributionView(player) {
  if (!player?.spiritRoots?.awakened || !player.stats) return new Map();
  const total = calculateCombatPower(player.stats);
  return new Map(rootStatContributions(player).map(entry => {
    const without = Object.fromEntries(Object.entries(player.stats).map(([key, value]) => [key, value - (entry.stats[key] ?? 0)]));
    return [entry.id, {...entry, power:total - calculateCombatPower(without)}];
  }));
}

export function rootContributionText(entry, foundation = false) {
  const gains = rootStatKeys.filter(key => entry.stats[key] > 0).map(key => `+${entry.stats[key]} ${statNames[key]}`);
  const where = foundation ? 'Đạo Cơ' : `Tầng ${entry.layer}`;
  if (!gains.length) return `${where} · Chưa góp chỉ số. ${foundation ? 'Vận công đầy dần thanh dung hợp thì chỉ số tăng theo.' : 'Tu lên tầng 2 để bắt đầu tăng chỉ số riêng.'}`;
  return `${where} · ${gains.join(' · ')} · +${Math.max(0, entry.power)} lực chiến`;
}
import { formatRootPercent, spiritRootEffectText } from './spirit-root-text.js';

export function bindSpiritRootsPanel(section, {chooseFirst, unlockRoot, fuseRoot, carvePattern, selectTrainingRoot, selectPrimaryRoot, awakenFiveElements}) {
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
    <section data-dao-co hidden></section>
  `;

  const showDaoCo = bindDaoCoPanel(section.querySelector('[data-dao-co]'), carvePattern);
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
  const buttons = Array.from(options.querySelectorAll('button'));
  let ownedIds = new Set();
  let trialActive = false;
  let training = false;
  let canChoosePrimary = false;
  let choosing = false, madeChoice = false, fragments = 0, canUnlock = false, busy = false;
  let previousProfile;
  let selectedId;
  let contributions = new Map(), foundation = false, viewed;

  function rootRank(id) {
    if (!ownedIds.has(id)) return 'locked';
    return id === (previousProfile?.primaryId ?? previousProfile?.rootIds?.[0]) ? 'primary' : 'secondary';
  }

  const rankLabel = {primary:'Chủ căn', secondary:'Phụ căn', locked:'Chưa thức tỉnh'};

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
    const rank = rootRank(id);
    info.dataset.rootRank = rank;
    const fusing = foundation && fusionOf(viewed)?.id === id;
    setText(ownership, fusing ? `Dung hợp ${formatRootPercent(fusionShare(viewed, id))}` : rankLabel[rank]);
    const showUnlock = !owned && canUnlock && !choosing && !training && !trialActive;
    const quote = showUnlock && foundation ? fusionQuote(viewed, id) : undefined;
    choose.hidden = !choosing && !training && !showUnlock;
    choose.disabled = busy || trialActive || (choosing ? !madeChoice : training ? !owned : quote ? !quote.ready : fragments < spiritRootUnlockCost);
    setText(choose, choosing ? `Xác nhận chọn ${root.name}` : training ? `Dẫn khí hệ ${root.name}` : quote ? `Dung hợp ${root.name} vào Đạo Cơ` : `Mở Linh căn ${root.name}`);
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
    gradeMaterial(requirement,'root-fragment');
    if (quote) setText(requirement, quote.busy
      ? `Đang dung hợp hành ${getSpiritRoot(fusionOf(viewed).id).name}. Xong hành này mới mở được hành tiếp theo.`
      : `Mảnh Linh Căn ${quote.fragments}/${quote.cost.fragments} · ${quote.pill.name} ${quote.pills}/${quote.cost.pills} · Vận công ${quote.cost.hours} giờ trong Linh Trì.`);
    else setText(requirement, showUnlock ? `Mảnh Linh Căn · ${fragments}/${spiritRootUnlockCost} · Săn thủ lĩnh vùng, vượt bí cảnh hoặc điểm danh.` : '');
  }

  section.closest('dialog')?.addEventListener('close', () => { choosing = madeChoice = false; });

  options.addEventListener('click', event => {
    const button = event.target.closest('[data-spirit-root-option]');
    if (!button || busy) return;
    if (choosing) madeChoice = true;
    showSelectedRoot(button.dataset.spiritRootOption);
  });

  choose.addEventListener('click', async () => {
    if (choose.hidden || choose.disabled || busy) return;
    busy = true;
    showSelectedRoot(selectedId);
    try {
      if (choosing) await chooseFirst(selectedId);
      else if (training) selectTrainingRoot(selectedId);
      else if (foundation) await fuseRoot(selectedId);
      else await unlockRoot(selectedId);
    } finally {
      busy = false;
      showSelectedRoot(selectedId);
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
    advice.hidden = !player || !profile?.awakened || profile.rootIds.length > 4;
    if (advice.hidden) return;
    if (foundation) {
      const {label} = fusionStages[fusionQuote(player, profile.rootIds[0]).stage];
      setText(advice, `Hành dung hợp ở Trúc Cơ mạnh ngang hành mở từ Luyện Khí, chỉ tốn công hơn và đắt dần theo kỳ. Hiện tính giá ${label}.`);
      return;
    }
    const {now, full} = foundationComparison(player);
    setText(advice, `Luyện Khí là lúc mở Ngũ hành dễ nhất. Khi lên Trúc Cơ, đủ năm hành đạt ${full.power} lực chiến, ${now.count} hành đạt ${now.power}. Nên tu chủ căn tới tầng 9 trước rồi mở các căn còn lại.`);
  }

  return function showSpiritRoots(profile, {
    testing = false, trainingLesson = false, canSelectPrimary = false,
    choosingRoot = false, rootFragments = 0, unlockable = false, player
  } = {}) {
    contributions = rootContributionView(player);
    foundation = inFoundation(player);
    viewed = player;
    showAdvice(player, profile);
    if (player) showDaoCo(player);
    else section.querySelector('[data-dao-co]').hidden = true;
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
    for (const button of buttons) {
      const root = getSpiritRoot(button.dataset.spiritRootOption);
      const rank = rootRank(root.id);
      button.dataset.owned = String(rank !== 'locked');
      button.dataset.rootRank = rank;
      setText(button.querySelector('[data-spirit-root-rank]'), rank === 'locked' ? '—' : rankLabel[rank]);
      button.setAttribute('aria-label', `${root.name} · ${rankLabel[rank]}`);
    }
    if (!selectedId || (profileChanged && !ownedIds.has(selectedId))) {
      selectedId = profile?.primaryId ?? ownedIds.values().next().value ?? spiritRoots[0].id;
    }
    showSelectedRoot(selectedId);
  };
}
