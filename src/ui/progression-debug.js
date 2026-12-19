import { equipmentItems, refinementMaterialId } from '../characters/equipment.js';
import { spiritRoots } from '../characters/spirit-roots.js';
import { calculateSwordComboDamage } from '../skills/combat-stats.js';
import { displayedStamina, formatMeterValue, formatNumber } from './hud.js';

export function bindProgressionDebug({
  adminButton, tiers, openDialog, getHero, getCombatPower, selectTier, setProgress, grantPill, grantMaterials, grantEquipment,
  attemptAdvance, refill, forgeBoosters, grantForgeBooster, grantRefinementMaterial, grantEnhancementMaterials,
  setForgeTestRoll, getForgeTestRoll, getSpiritRootView, changeSpiritRoots
}) {
  const dialog = document.createElement('dialog');
  dialog.id = 'progression-debug-dialog';
  dialog.className = 'hud-dialog';
  dialog.setAttribute('aria-labelledby', 'debug-heading');
  dialog.innerHTML = `
    <header class="hud-dialog-heading">
      <h2 id="debug-heading">Bảng thử nghiệm</h2>
      <button id="debug-close" type="button" class="hud-dialog-close" autofocus>Xem HUD</button>
    </header>
    <dl class="debug-stats">
      <div><dt>Cảnh giới</dt><dd data-stat="tier"></dd></div>
      <div><dt>Chiến lực</dt><dd data-stat="power"></dd></div>
      <div><dt>Máu</dt><dd data-stat="hp"></dd></div>
      <div><dt>Chân khí</dt><dd data-stat="qi"></dd></div>
      <div><dt>Thể lực</dt><dd data-stat="stamina"></dd></div>
      <div><dt>Tấn công</dt><dd data-stat="attack"></dd></div>
      <div><dt>Phòng ngự</dt><dd data-stat="defense"></dd></div>
      <div><dt>Sát thương combo</dt><dd data-stat="comboDamage"></dd></div>
    </dl>
    <form class="debug-controls">
      <label for="debug-tier">Mốc thử</label>
      <select id="debug-tier"></select>
      <label for="debug-progress">Tu vi (%)</label>
      <div class="debug-actions">
        <input id="debug-progress" type="number" inputmode="decimal" min="0" max="100" step="0.1" required>
        <button type="button" data-debug-progress="99">99%</button>
        <button type="button" data-debug-progress="100">100%</button>
      </div>
      <button id="debug-apply" type="submit">Áp dụng và xem HUD</button>
    </form>
    <div class="debug-actions">
      <button id="debug-advance" type="button">Thử lên tầng</button>
      <button id="debug-fail" type="button" hidden>Thử đột phá thất bại</button>
      <button id="debug-refill" type="button">Hồi đầy tài nguyên</button>
    </div>
    <div class="debug-pill-row">
      <p>Trúc Cơ Đan thử nghiệm <output id="debug-pill-count"></output></p>
      <button id="debug-grant-pill" type="button">Thêm 1 viên</button>
    </div>
    <section class="debug-spirit-roots" aria-labelledby="debug-spirit-root-heading">
      <h3 id="debug-spirit-root-heading">Thử Linh căn</h3>
      <p id="debug-spirit-root-status"><strong></strong> <span></span></p>
      <label for="debug-spirit-root">Linh căn</label>
      <select id="debug-spirit-root" aria-describedby="debug-spirit-root-hint"></select>
      <div class="debug-actions">
        <button id="debug-add-spirit-root" type="button">Thêm linh căn</button>
        <button id="debug-remove-spirit-root" type="button">Gỡ linh căn</button>
        <button id="debug-roll-spirit-roots" type="button">Quay thử ngẫu nhiên</button>
        <button id="debug-reset-spirit-roots" type="button">Về linh căn thật</button>
      </div>
      <p id="debug-spirit-root-hint">Kết quả thử chỉ có hiệu lực trong phiên này.</p>
      <p id="debug-spirit-root-feedback" role="status"></p>
    </section>
    <div class="debug-pill-row">
      <p>Nguyên liệu chế tạo thử nghiệm</p>
      <button id="debug-grant-materials" type="button">Thêm nguyên liệu</button>
    </div>
    <section class="debug-forge" aria-labelledby="debug-forge-heading">
      <h3 id="debug-forge-heading">Thử Chế tạo và Rèn đồ</h3>
      <label for="debug-forge-booster">Vật phẩm trợ chế tạo</label>
      <select id="debug-forge-booster"></select>
      <div class="debug-actions debug-forge-stock">
        <span>Đang có <output id="debug-forge-booster-count" for="debug-forge-booster"></output></span>
        <button id="debug-grant-forge-booster" type="button">Thêm 1 vật phẩm</button>
      </div>
      <div class="debug-actions debug-forge-stock">
        <span>Cực Linh Tủy <output id="debug-refinement-count"></output></span>
        <button id="debug-grant-refinement-material" type="button">Thêm 1 Cực Linh Tủy</button>
      </div>
      <div class="debug-actions">
        <button id="debug-grant-enhancement-materials" type="button">Thêm nguyên liệu cường hóa</button>
      </div>
      <label for="debug-forge-roll">Kết quả thử tại lò</label>
      <select id="debug-forge-roll" aria-describedby="debug-forge-roll-hint">
        <option value="natural">Theo tỷ lệ hiển thị</option>
        <option value="success">Thành công một lần</option>
        <option value="failure">Thất bại một lần</option>
      </select>
      <p id="debug-forge-roll-hint">Áp dụng một lần khi chế tạo hoặc cường hóa có tỷ lệ dưới 100%.</p>
    </section>
    <div class="debug-grant-equipment">
      <label for="debug-equipment">Trang bị thử nghiệm</label>
      <select id="debug-equipment"></select>
      <div class="debug-actions">
        <button id="debug-grant-equipment" type="button">Cấp món đã chọn</button>
        <button id="debug-grant-equipment-set" type="button">Cấp cả bộ</button>
      </div>
    </div>
    <p id="debug-feedback" role="status"></p>
  `;
  const tierInput = dialog.querySelector('#debug-tier');
  const progressInput = dialog.querySelector('#debug-progress');
  const pillCount = dialog.querySelector('#debug-pill-count');
  const rootInput = dialog.querySelector('#debug-spirit-root');
  const rootStatus = dialog.querySelector('#debug-spirit-root-status');
  const rootFeedback = dialog.querySelector('#debug-spirit-root-feedback');
  const addRoot = dialog.querySelector('#debug-add-spirit-root');
  const removeRoot = dialog.querySelector('#debug-remove-spirit-root');
  const rollRoots = dialog.querySelector('#debug-roll-spirit-roots');
  const resetRoots = dialog.querySelector('#debug-reset-spirit-roots');
  const forgeBoosterInput = dialog.querySelector('#debug-forge-booster');
  const forgeBoosterCount = dialog.querySelector('#debug-forge-booster-count');
  const refinementCount = dialog.querySelector('#debug-refinement-count');
  const forgeRoll = dialog.querySelector('#debug-forge-roll');
  const equipmentInput = dialog.querySelector('#debug-equipment');
  const advance = dialog.querySelector('#debug-advance');
  const fail = dialog.querySelector('#debug-fail');
  const feedback = dialog.querySelector('#debug-feedback');
  const statElements = [...dialog.querySelectorAll('[data-stat]')];
  for (const tier of tiers) tierInput.add(new Option(tier.label, tier.id));
  for (const {id, name} of spiritRoots) rootInput.add(new Option(name, id));
  for (const item of equipmentItems) equipmentInput.add(new Option(`${item.name} · ${item.qualityLabel}`, item.id));
  for (const {id, label, bonus} of forgeBoosters) forgeBoosterInput.add(new Option(`${label} (+${bonus} điểm %)`, id));

  function renderForgeBooster(hero = getHero()) {
    if (!hero) return;
    forgeBoosterCount.value = formatNumber(hero.player.equipment.materials[forgeBoosterInput.value] ?? 0);
  }

  function renderSpiritRoots(hero = getHero()) {
    if (!hero) return;
    const {profile, testing} = getSpiritRootView(hero.player);
    const {rootIds} = profile;
    const names = spiritRoots.filter(({id}) => rootIds.includes(id)).map(({name}) => name);
    const selected = rootIds.includes(rootInput.value);
    rootStatus.querySelector('strong').textContent = testing ? 'Linh căn thử nghiệm' : 'Linh căn thật';
    rootStatus.querySelector('span').textContent = profile.awakened ? names.join(' · ') : 'Chưa thức tỉnh';
    addRoot.disabled = selected;
    removeRoot.disabled = !selected;
    resetRoots.disabled = !testing;
  }

  function render(hero) {
    const {tier, stats, cultivation} = hero.player;
    const tierIndex = tiers.findIndex(({id}) => id === tier.id);
    const next = tiers[tierIndex + 1];
    const isBreakthrough = Boolean(next && next.realmId !== tier.realmId);
    const values = {
      tier: tier.label,
      power: formatNumber(getCombatPower(hero.player)),
      hp: formatMeterValue(hero.hp, stats.maxHp),
      qi: formatMeterValue(hero.qi, stats.maxQi),
      stamina: formatMeterValue(displayedStamina(hero.stamina, stats.maxStamina), stats.maxStamina),
      attack: formatNumber(stats.attack),
      defense: formatNumber(stats.defense),
      comboDamage: formatNumber(calculateSwordComboDamage(stats))
    };
    for (const element of statElements) element.textContent = values[element.dataset.stat];
    tierInput.value = tier.id;
    progressInput.value = Math.round(cultivation.progress * 1000) / 10;
    pillCount.value = cultivation.breakthroughPills;
    renderSpiritRoots(hero);
    renderForgeBooster(hero);
    refinementCount.value = formatNumber(hero.player.equipment.materials[refinementMaterialId] ?? 0);
    forgeRoll.value = getForgeTestRoll();
    advance.disabled = !next;
    advance.textContent = isBreakthrough ? 'Thử đột phá thành công' : 'Thử lên tầng';
    fail.hidden = !isBreakthrough;
  }

  function attempt(success) {
    const previousTierId = getHero().player.tier.id;
    feedback.textContent = attemptAdvance(success);
    const hero = getHero();
    if (hero.player.tier.id !== previousTierId) dialog.close();
    else render(hero);
  }

  function openPanel() {
    const hero = getHero();
    if (!hero) return;
    render(hero);
    feedback.textContent = '';
    rootFeedback.textContent = '';
    openDialog(dialog);
  }

  adminButton.addEventListener('click', openPanel);
  dialog.querySelector('#debug-close').addEventListener('click', () => dialog.close());
  for (const button of dialog.querySelectorAll('[data-debug-progress]')) {
    button.addEventListener('click', () => {
      progressInput.value = button.dataset.debugProgress;
    });
  }
  dialog.querySelector('form').addEventListener('submit', event => {
    event.preventDefault();
    selectTier(tierInput.value);
    setProgress(progressInput.valueAsNumber / 100);
    dialog.close();
  });
  advance.addEventListener('click', () => attempt(true));
  fail.addEventListener('click', () => attempt(false));
  dialog.querySelector('#debug-refill').addEventListener('click', () => {
    refill();
    render(getHero());
    feedback.textContent = 'Đã hồi đầy Máu, Chân khí và Thể lực.';
  });
  dialog.querySelector('#debug-grant-pill').addEventListener('click', () => {
    grantPill();
    pillCount.value = getHero().player.cultivation.breakthroughPills;
    feedback.textContent = 'Đã thêm một Trúc Cơ Đan thử nghiệm.';
  });
  rootInput.addEventListener('change', () => renderSpiritRoots());
  function testSpiritRoots(action, message) {
    if (!changeSpiritRoots(action, rootInput.value)) return;
    renderSpiritRoots();
    rootFeedback.textContent = message;
  }
  addRoot.addEventListener('click', () => testSpiritRoots('add', `Đã thêm linh căn ${rootInput.selectedOptions[0].text}.`));
  removeRoot.addEventListener('click', () => testSpiritRoots('remove', `Đã gỡ linh căn ${rootInput.selectedOptions[0].text}.`));
  rollRoots.addEventListener('click', () => testSpiritRoots('roll', 'Đã quay linh căn thử nghiệm.'));
  resetRoots.addEventListener('click', () => testSpiritRoots('reset', 'Đã trở về linh căn thật.'));
  dialog.querySelector('#debug-grant-materials').addEventListener('click', () => {
    grantMaterials();
    feedback.textContent = 'Đã thêm 30 đơn vị mỗi loại nguyên liệu chế tạo thử nghiệm.';
  });
  dialog.querySelector('#debug-grant-enhancement-materials').addEventListener('click', () => {
    if (!getHero()) return;
    grantEnhancementMaterials();
    feedback.textContent = 'Đã thêm 500 Linh Thạch, 30 Hàn tinh, 30 Linh Thiết và 5 Phù Hộ Rèn.';
  });
  forgeBoosterInput.addEventListener('change', () => renderForgeBooster());
  dialog.querySelector('#debug-grant-forge-booster').addEventListener('click', () => {
    const hero = getHero();
    const booster = forgeBoosters[forgeBoosterInput.selectedIndex];
    if (!hero || !booster) return;
    grantForgeBooster(booster.id);
    renderForgeBooster(hero);
    feedback.textContent = `Đã thêm 1 ${booster.label} để thử chế tạo.`;
  });
  dialog.querySelector('#debug-grant-refinement-material').addEventListener('click', () => {
    const hero = getHero();
    if (!hero) return;
    grantRefinementMaterial();
    refinementCount.value = formatNumber(hero.player.equipment.materials[refinementMaterialId]);
    feedback.textContent = 'Đã thêm 1 Cực Linh Tủy để thử tinh luyện.';
  });
  forgeRoll.addEventListener('change', () => {
    setForgeTestRoll(forgeRoll.value);
    feedback.textContent = forgeRoll.value === 'natural'
      ? 'Dùng tỷ lệ hiển thị.'
      : 'Đã đặt kết quả cho lần thử tiếp theo có tỷ lệ dưới 100%.';
  });
  function grantSelectedEquipment(fullSet) {
    const selected = equipmentItems.find(item => item.id === equipmentInput.value);
    if (!selected) return;
    const ids = fullSet
      ? equipmentItems.filter(item => item.setId === selected.setId && item.gradeId === selected.gradeId).map(item => item.id)
      : [selected.id];
    const granted = grantEquipment(ids);
    feedback.textContent = granted ? `Đã thêm ${granted} món thử nghiệm vào túi.` : 'Các món đã có trong túi.';
  }
  dialog.querySelector('#debug-grant-equipment').addEventListener('click', () => grantSelectedEquipment(false));
  dialog.querySelector('#debug-grant-equipment-set').addEventListener('click', () => grantSelectedEquipment(true));

  if (new URLSearchParams(location.search).get('debug') === '1') {
    const trigger = document.createElement('button');
    trigger.id = 'progression-debug-button';
    trigger.type = 'button';
    trigger.textContent = 'Thử tu vi';
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-controls', dialog.id);
    trigger.addEventListener('click', openPanel);
    document.querySelector('#hud-navigator').append(trigger);
  }
  document.querySelector('.game-shell').append(dialog);
  return dialog;
}
