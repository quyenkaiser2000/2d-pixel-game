import { calculateDamageReduction, calculateSwordComboDamage } from '../skills/combat-stats.js';
import { bindEquipmentPanel } from './equipment-panel.js';
import { bindEnhancementPanel } from './enhancement-panel.js';
import { bindForgePanel } from './forge-panel.js';
import { displayedStamina, formatMeterValue, formatNumber, setText } from './hud.js';
import { bindSkillsPanel } from './skills-panel.js';
import { bindSpiritRootsPanel } from './spirit-roots-panel.js';
import { bindAppearancePanel } from './appearance-panel.js';
import { bindChapterJournal } from './chapter-journal.js';
import { bindAchievementPanel } from './achievement-panel.js';
import { bindMountPanel } from './mount-panel.js';

const pageNames = {
  character: 'Nhân vật', equipment: 'Trang bị', craft: 'Chế tạo', enhancement: 'Rèn đồ',
  skills: 'Kỹ năng', cultivation: 'Tu vi', 'spirit-roots': 'Linh căn', appearance: 'Ngoại trang',
  quests: 'Nhiệm vụ', achievements: 'Thành tựu', mounts: 'Thú cưỡi'
};
const percent = new Intl.NumberFormat('vi-VN', {style:'percent', maximumFractionDigits:3});

export function bindFeatureDialog(dialog, actions) {
  const title = dialog.querySelector('#feature-heading');
  const icon = dialog.querySelector('#feature-icon');
  const views = Array.from(dialog.querySelectorAll('[data-hud-panel]'));
  const meter = dialog.querySelector('#sheet-cultivation-progress');
  const showEquipment = bindEquipmentPanel(dialog.querySelector('[data-hud-panel="equipment"]'), actions);
  const showCraft = bindForgePanel(dialog.querySelector('[data-hud-panel="craft"]'), actions);
  const showEnhancement = bindEnhancementPanel(dialog.querySelector('[data-hud-panel="enhancement"]'), actions);
  const showSkills = bindSkillsPanel(dialog.querySelector('[data-hud-panel="skills"]'), actions);
  const showSpiritRoots = bindSpiritRootsPanel(dialog.querySelector('[data-spirit-roots-panel]'), element => {
    if (actions.selectTrainingRoot(element)) showFeature('spirit-roots', viewedHero, viewedCombatPower);
  });
  const defenseLesson = dialog.querySelector('[data-defense-lesson]');
  const defenseComparison = defenseLesson.querySelector('[data-defense-comparison]');
  const confirmDefense = defenseLesson.querySelector('[data-confirm-defense]');
  const appearanceLink = dialog.querySelector('[data-open-appearance]');
  const backToCharacter = dialog.querySelector('[data-back-character]');
  const showAppearance = bindAppearancePanel(dialog.querySelector('[data-hud-panel="appearance"]'), actions);
  const showAchievements = bindAchievementPanel(dialog.querySelector('[data-hud-panel="achievements"]'), actions);
  const showMounts = bindMountPanel(dialog.querySelector('[data-hud-panel="mounts"]'), actions.toggleMount);
  const showChapterJournal = bindChapterJournal(dialog.querySelector('[data-hud-panel="quests"]'), actions);
  let viewedHero, viewedCombatPower;

  confirmDefense.addEventListener('click', () => {
    if (actions.inspectTrainingArmor()) showFeature('character', viewedHero, viewedCombatPower);
  });
  appearanceLink.addEventListener('click', () => {
    showFeature('appearance', viewedHero, viewedCombatPower);
    dialog.querySelector('[data-skin][aria-pressed="true"]').focus();
  });
  backToCharacter.addEventListener('click', () => {
    showFeature('character', viewedHero, viewedCombatPower);
    appearanceLink.focus();
  });
  return showFeature;

  function showFeature(page, hero, combatPower) {
    viewedHero = hero;
    viewedCombatPower = combatPower;
    const {hp, qi, stamina, player} = hero;
    const {name, tier, stats, cultivation} = player;
    const instruction=actions.trainingInstruction?.(page);
    const {maxHp, maxQi, maxStamina, attack, defense} = stats;
    const values = {
      name, realm:tier.label, path:player.cultivationPath, power:formatNumber(combatPower),
      health:formatMeterValue(hp, maxHp), qi:formatMeterValue(qi, maxQi),
      stamina:formatMeterValue(displayedStamina(stamina, maxStamina), maxStamina),
      attack:formatNumber(attack), defense:formatNumber(defense), comboDamage:formatNumber(calculateSwordComboDamage(stats)),
      damageReduction:`Giảm ${percent.format(calculateDamageReduction(defense))}`,
      cultivation:percent.format(cultivation.progress), breakthroughs:String(cultivation.breakthroughCount)
    };

    setText(title, pageNames[page]);
    icon.dataset.hudPage = page;
    dialog.dataset.appearance = String(page === 'appearance' || page === 'achievements' || page === 'mounts');
    for (const view of views) {
      view.hidden = view.dataset.hudPanel !== page;
      if (view.hidden) continue;
      let tip=view.querySelector('p[data-feature-training]');
      if (instruction && !tip) {
        tip=document.createElement('p');
        tip.dataset.featureTraining='';
        view.prepend(tip);
      }
      if (tip) {
        tip.hidden=!instruction;
        if (instruction) setText(tip,instruction);
      }
      for (const field of view.querySelectorAll('[data-value]')) {
        setText(field, values[field.dataset.value]);
      }
    }
    if (page === 'character') {
      defenseLesson.hidden = actions.trainingLesson(player) !== 'lesson-armor-defense';
      if (!defenseLesson.hidden) {
        const comparison = actions.trainingArmorDefense(player);
        confirmDefense.disabled = !comparison;
        setText(defenseComparison, comparison
          ? `Phòng ngự khi tháo áo ${formatNumber(comparison.without)} → khi mặc áo ${formatNumber(comparison.wearing)}.`
          : 'Hãy mặc chiếc áo giáp vừa rèn để xem mức tăng Phòng ngự.');
      }
    }
    if (page === 'equipment') showEquipment(hero);
    if (page === 'craft') showCraft(hero);
    if (page === 'enhancement') showEnhancement(hero);
    if (page === 'skills') showSkills(hero);
    if (page === 'appearance') showAppearance(hero);
    if (page === 'achievements') void showAchievements(hero);
    if (page === 'mounts') showMounts(hero);
    if (page === 'quests') showChapterJournal(player);
    if (page === 'spirit-roots') {
      const {profile, testing} = actions.getSpiritRootView(player);
      showSpiritRoots(profile, {testing, trainingLesson:actions.trainingLesson(player) === 'lesson-channel-root'});
    }
    meter.value = cultivation.progress;
    meter.setAttribute('aria-valuetext', values.cultivation);
  }
}
