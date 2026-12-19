import {bindArtifactPanel} from './artifact-panel.js';
import {bindAlchemyPanel} from './alchemy-panel.js';
import {bindMountPanel,createCraneForgeView} from './mount-panel.js';
import { calculateDamageReduction, calculateSwordComboDamage } from '../skills/combat-stats.js';
import { bindEquipmentPanel } from './equipment-panel.js';
import { bindEnhancementPanel } from './enhancement-panel.js';
import { bindForgePanel } from './forge-panel.js';
import { displayedStamina, formatMeterValue, formatNumber, setText } from './hud.js';
import { bindSkillsPanel } from './skills-panel.js';
import { bindSpiritRootsPanel } from './spirit-roots-panel.js';
import { bindAppearancePanel } from './appearance-panel.js';
import { bindChapterJournal } from './chapter-journal.js';
import {bindSmithSupplies} from './smith-supplies-panel.js';
import {bindStudyPlans} from './item-workspace.js';
import { bindAchievementPanel } from './achievement-panel.js';
import { featureUnlocked } from '../quests/chapter-one.js';

const pageNames = {
  artifacts: 'Pháp Bảo',
  character: 'Nhân vật', equipment: 'Trang bị', craft: 'Chế tạo', alchemy: 'Đan Phòng', enhancement: 'Rèn đồ',
  skills: 'Kỹ năng', cultivation: 'Tu vi', 'spirit-roots': 'Linh căn', appearance: 'Ngoại trang',
  quests: 'Nhiệm vụ', achievements: 'Thành tựu', mounts: 'Thú cưỡi'
};
const percent = new Intl.NumberFormat('vi-VN', {style:'percent', maximumFractionDigits:3});

export function bindFeatureDialog(dialog, actions) {
  const title = dialog.querySelector('#feature-heading');
  const icon = dialog.querySelector('#feature-icon');
  const views = Array.from(dialog.querySelectorAll('[data-hud-panel]'));
  const showEquipment = bindEquipmentPanel(dialog.querySelector('[data-hud-panel="equipment"]'), actions);
  const showAlchemy = bindAlchemyPanel(dialog.querySelector('[data-hud-panel="alchemy"]'), actions);
  const showCraft = bindForgePanel(dialog.querySelector('[data-hud-panel="craft"]'), actions);
  const showEnhancement = bindEnhancementPanel(dialog.querySelector('[data-hud-panel="enhancement"]'), actions);
  const craftTools = addFeatureMode(dialog.querySelector('[data-hud-panel="craft"]'),'Công thức','Bản vẽ');
  const riftTools = addFeatureMode(dialog.querySelector('[data-hud-panel="enhancement"]'),'Cường hóa','Vật tư và chuyển rèn');
  const showPlans = bindStudyPlans(craftTools.host, actions);
  const showSmith = bindSmithSupplies(riftTools.host,{getPlayer:()=>viewedHero.player,submit:actions.submitLoot,online:actions.online});
  craftTools.onOpen = ()=>showPlans(viewedHero.player);
  riftTools.onOpen = ()=>showSmith();
  const showSkills = bindSkillsPanel(dialog.querySelector('[data-hud-panel="skills"]'), actions);
  const rootPanel = dialog.querySelector('[data-spirit-roots-panel]');
  const showSpiritRoots = bindSpiritRootsPanel(rootPanel, {
    chooseFirst:actions.chooseFirstRoot,
    awakenFiveElements:actions.awakenFiveElements,
    selectTrainingRoot(element) {
      if (actions.selectTrainingRoot(element)) showFeature('spirit-roots', viewedHero, viewedCombatPower);
    },
    async selectPrimaryRoot(element) {
      const changed = await actions.selectPrimaryRoot(element);
      if (changed && dialog.open && !rootPanel.hidden) showFeature('spirit-roots', viewedHero, viewedCombatPower);
      return changed;
    },
    async unlockRoot(element) {
      const changed = await actions.unlockRoot(element);
      if (changed && dialog.open && !rootPanel.hidden) showFeature('spirit-roots', viewedHero, viewedCombatPower);
      return changed;
    }
  });
  const defenseLesson = dialog.querySelector('[data-defense-lesson]');
  const defenseComparison = defenseLesson.querySelector('[data-defense-comparison]');
  const confirmDefense = defenseLesson.querySelector('[data-confirm-defense]');
  const appearanceLink = dialog.querySelector('[data-open-appearance]');
  const backToCharacter = dialog.querySelector('[data-back-character]');
  const showAppearance = bindAppearancePanel(dialog.querySelector('[data-hud-panel="appearance"]'), actions);
  const showAchievements = bindAchievementPanel(dialog.querySelector('[data-hud-panel="achievements"]'), actions);
  const craneCraft=createCraneForgeView(dialog.querySelector('[data-hud-panel="craft"]'),'forge',actions.craneAction);
  const craneEnhance=createCraneForgeView(dialog.querySelector('[data-hud-panel="enhancement"]'),'refine',actions.craneAction);
  const showMounts = bindMountPanel(dialog.querySelector('[data-hud-panel="mounts"]'), actions);
  const showChapterJournal = bindChapterJournal(dialog.querySelector('[data-hud-panel="quests"]'), actions);
  let viewedHero, viewedCombatPower;
  const artifactPanel=dialog.querySelector('[data-hud-panel="artifacts"]');
  const showArtifacts=bindArtifactPanel(artifactPanel,actions.artifactAction);
  const artifactsLink=dialog.querySelector('[data-open-artifacts]');
  artifactsLink.addEventListener('click',()=>{
    artifactFromEquipment=true;
    showFeature('artifacts',viewedHero,viewedCombatPower);
    dialog.scrollTop=0;
    artifactPanel.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
  });
  // Pháp Bảo là một tính năng riêng. Nút quay lại chỉ hiện khi mở từ Trang bị.
  const artifactBack=artifactPanel.querySelector('[data-bao-back]');
  let artifactFromEquipment=false;
  artifactBack.addEventListener('click',()=>{
    showFeature('equipment',viewedHero,viewedCombatPower);
    dialog.scrollTop=0;
    artifactsLink.focus({preventScroll:true});
  });

  confirmDefense.addEventListener('click', () => {
    if (actions.inspectTrainingArmor()) showFeature('character', viewedHero, viewedCombatPower);
  });
  appearanceLink.addEventListener('click', () => {
    showFeature('appearance', viewedHero, viewedCombatPower);
    dialog.querySelector('[data-skin][aria-pressed="true"]')?.focus();
  });
  backToCharacter.addEventListener('click', () => {
    showFeature('character', viewedHero, viewedCombatPower);
    appearanceLink.focus();
  });
  return showFeature;

  function showFeature(page, hero, combatPower, highlight) {
    viewedHero = hero;
    viewedCombatPower = combatPower;
    const {hp, qi, stamina, player} = hero;
    const {name, tier, stats} = player;
    const instruction=actions.trainingInstruction?.(page);
    const {maxHp, maxQi, maxStamina, attack, defense} = stats;
    const values = {
      name, realm:tier.label, path:player.cultivationPath, power:formatNumber(combatPower),
      health:formatMeterValue(hp, maxHp), qi:formatMeterValue(qi, maxQi),
      stamina:formatMeterValue(displayedStamina(stamina, maxStamina), maxStamina),
      attack:formatNumber(attack), defense:formatNumber(defense), comboDamage:formatNumber(calculateSwordComboDamage(stats)),
      damageReduction:`Giảm ${percent.format(calculateDamageReduction(defense))}`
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
    if (page === 'artifacts') {
      artifactBack.hidden=!artifactFromEquipment;
      showArtifacts(hero);
    }
    artifactFromEquipment=false;
    if (page === 'craft') { showCraft(hero); craftTools.showMain(); }
    if (page === 'alchemy') showAlchemy(player);
    if (page === 'enhancement') { showEnhancement(hero); riftTools.showMain(); }
    craneCraft(hero);
    craneEnhance(hero);
    if (page === 'skills') showSkills(hero);
    if (page === 'appearance') showAppearance(hero,highlight);
    if (page === 'achievements') void showAchievements(hero);
    if (page === 'quests') showChapterJournal(player);
    if (page === 'mounts') showMounts(hero);
    if (page === 'spirit-roots') {
      const choosingRoot = actions.choosingRoot();
      const {profile, testing} = choosingRoot ? {profile:player.spiritRoots, testing:false} : actions.getSpiritRootView(player);
      showSpiritRoots(profile, {testing, canSelectPrimary:actions.canSelectPrimaryRoot(player),
        trainingLesson:actions.trainingLesson(player) === 'lesson-channel-root',
        choosingRoot, rootFragments:player.cultivation.initiation.rootFragments, player:testing ? undefined : player,
        unlockable:profile.awakened && player.tier.level > 0 && player.tier.realmId !== 'truc-co' && featureUnlocked(player, 'root-unlock')});
    }
  }
}


function addFeatureMode(panel, mainLabel, extraLabel) {
  const contents = [...panel.children];
  const controls = document.createElement('nav');
  controls.className = 'item-workspace-tabs';
  controls.setAttribute('aria-label','Chọn thao tác');
  const [main,extra] = [mainLabel,extraLabel].map(label=>{
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    return button;
  });
  controls.append(main,extra);
  const host = document.createElement('div');
  host.className = 'item-feature-mode';
  const mode = {host,showMain:()=>select(false)};
  function select(isExtra) {
    // Existing workshops contain their own transient hidden elements. Hide only their top-level layout.
    contents.forEach(content=>{ content.classList.toggle('item-mode-hidden',isExtra); });
    main.setAttribute('aria-pressed',String(!isExtra));
    extra.setAttribute('aria-pressed',String(isExtra));
    host.hidden = !isExtra;
    if (isExtra) mode.onOpen();
  }
  main.addEventListener('click', mode.showMain);
  extra.addEventListener('click',()=>select(true));
  panel.prepend(controls);
  panel.append(host);
  mode.showMain();
  return mode;
}
