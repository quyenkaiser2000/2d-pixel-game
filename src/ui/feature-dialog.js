import {bindArtifactPanel} from './artifact-panel.js';
import {bindAlchemyPanel} from './alchemy-panel.js';
import {bindMountPanel} from './mount-panel.js';
import { bindCharacterSheet } from './character-sheet.js';
import { bindEquipmentPanel } from './equipment-panel.js';
import { bindEnhancementPanel } from './enhancement-panel.js';
import { bindForgePanel } from './forge-panel.js';
import { formatNumber, setText } from './hud.js';
import { bindSkillsPanel } from './skills-panel.js';
import { bindSpiritRootsPanel } from './spirit-roots-panel.js';
import { bindDaoCoPanel } from './dao-co-panel.js';
import { inFoundation } from '../characters/dao-co.js';
import { bindAppearancePanel } from './appearance-panel.js';
import { bindChapterJournal } from './chapter-journal.js';
import {bindSmithSupplies} from './smith-supplies-panel.js';
import {bindStudyPlans} from './item-workspace.js';
import { bindAchievementPanel } from './achievement-panel.js';
import { featureUnlocked } from '../quests/chapter-one.js';

const pageNames = {
  artifacts: 'Pháp Bảo',
  flightGear: 'Pháp Khí',
  character: 'Nhân vật', equipment: 'Trang bị', craft: 'Chế tạo', alchemy: 'Đan Phòng', enhancement: 'Rèn đồ',
  skills: 'Kỹ năng', cultivation: 'Tu vi', 'spirit-roots': 'Linh căn', 'dao-co': 'Đạo Cơ', appearance: 'Ngoại trang',
  quests: 'Nhiệm vụ', achievements: 'Thành tựu', mounts: 'Linh thú'
};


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
    async awakenFiveElements() {
      const changed = await actions.awakenFiveElements();
      if (changed && dialog.open && !rootPanel.hidden) showFeature('spirit-roots', viewedHero, viewedCombatPower);
      return changed;
    },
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
    },
    raiseRoot:actions.raiseRoot,
    openDaoCo(element) { showFeature('dao-co', viewedHero, viewedCombatPower, element); }
  });
  const daoCo = bindDaoCoPanel(dialog.querySelector('[data-hud-panel="dao-co"]'), {
    carve:actions.carvePattern,
    fuse:actions.fuseRoot,
    practice:actions.openCultivation,
    recipe(id) { showFeature('alchemy', viewedHero, viewedCombatPower, {id}); }
  });
  // Từ Trúc Cơ, Đạo Cơ và Linh căn đổi qua lại ngay trên đầu bảng.
  const rootPages = dialog.querySelector('[data-root-pages]');
  for (const button of rootPages.children) button.addEventListener('click', () => {
    showFeature(button.dataset.rootPage, viewedHero, viewedCombatPower);
  });
  const renderCharacter = bindCharacterSheet(dialog.querySelector('[data-hud-panel="character"]'));
  let refreshSheet;
  dialog.addEventListener('close', () => clearInterval(refreshSheet));
  const defenseLesson = dialog.querySelector('[data-defense-lesson]');
  const defenseComparison = defenseLesson.querySelector('[data-defense-comparison]');
  const confirmDefense = defenseLesson.querySelector('[data-confirm-defense]');
  const appearanceLink = dialog.querySelector('[data-open-appearance]');
  const backToCharacter = dialog.querySelector('[data-back-character]');
  const showAppearance = bindAppearancePanel(dialog.querySelector('[data-hud-panel="appearance"]'), actions);
  const showAchievements = bindAchievementPanel(dialog.querySelector('[data-hud-panel="achievements"]'), actions);
  const showMounts = bindMountPanel(dialog.querySelector('[data-hud-panel="mounts"]'), actions);
  const showChapterJournal = bindChapterJournal(dialog.querySelector('[data-hud-panel="quests"]'), actions);
  let viewedHero, viewedCombatPower;
  const artifactPanel=dialog.querySelector('[data-hud-panel="artifacts"]');
  const showFlightGear=bindArtifactPanel(dialog.querySelector('[data-hud-panel="flightGear"]'),actions.artifactAction,'flightGear');
  const showArtifacts=bindArtifactPanel(artifactPanel,actions.artifactAction);
  const artifactsLink=dialog.querySelector('[data-open-artifacts]');
  artifactsLink.addEventListener('click',()=>{
    artifactFromEquipment=true;
    showFeature('artifacts',viewedHero,viewedCombatPower);
    artifactPanel.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
  });
  // Pháp Bảo là một tính năng riêng. Nút quay lại chỉ hiện khi mở từ Trang bị.
  const artifactBack=artifactPanel.querySelector('[data-bao-back]');
  let artifactFromEquipment=false;
  artifactBack.addEventListener('click',()=>{
    showFeature('equipment',viewedHero,viewedCombatPower);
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
    const {player} = hero;
    const instruction=actions.trainingInstruction?.(page);
    clearInterval(refreshSheet);
    dialog.classList.toggle('ink-profile', page === 'character');
    setText(title, pageNames[page]);
    icon.dataset.hudPage = page;
    rootPages.hidden = !inFoundation(player) || !['spirit-roots', 'dao-co'].includes(page);
    for (const button of rootPages.children) button.setAttribute('aria-pressed', String(button.dataset.rootPage === page));
    dialog.dataset.appearance = String(page === 'appearance' || page === 'achievements' || page === 'mounts');
    for (const view of views) {
      const opening = view.hidden || !dialog.open;
      view.hidden = view.dataset.hudPanel !== page;
      if (view.hidden) continue;
      // Khung đứng yên, trang tự cuộn: vừa mở trang nào thì trang đó bắt đầu từ trên đầu.
      if (opening) view.scrollTop = 0;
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

    }
    if (page === 'character') {
      const update = () => renderCharacter(hero, actions.practicePath());
      update();
      refreshSheet = setInterval(() => {
        if (dialog.open) update();
        else clearInterval(refreshSheet);
      }, 250);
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
    if (page === 'flightGear') showFlightGear(hero,highlight?.id);
    if (page === 'artifacts') {
      artifactBack.hidden=!artifactFromEquipment;
      showArtifacts(hero,highlight?.id);
    }
    artifactFromEquipment=false;
    if (page === 'craft') { showCraft(hero,highlight); craftTools.showMain(); }
    if (page === 'alchemy') showAlchemy(player,highlight?.id);
    if (page === 'enhancement') { showEnhancement(hero,highlight); riftTools.showMain(); }

    if (page === 'skills') showSkills(hero);
    if (page === 'appearance') showAppearance(hero,highlight);
    if (page === 'achievements') void showAchievements(hero);
    if (page === 'quests') showChapterJournal(player);
    if (page === 'mounts') showMounts(hero,highlight);
    if (page === 'dao-co') {
      daoCo.show(player, highlight);
      refreshSheet = setInterval(() => {
        if (dialog.open) daoCo.tick();
        else clearInterval(refreshSheet);
      }, 1000);
    }
    if (page === 'spirit-roots') {
      const choosingRoot = actions.choosingRoot();
      const {profile, testing} = choosingRoot ? {profile:player.spiritRoots, testing:false} : actions.getSpiritRootView(player);
      showSpiritRoots(profile, {testing, canSelectPrimary:actions.canSelectPrimaryRoot(player),
        trainingLesson:actions.trainingLesson(player) === 'lesson-channel-root',
        choosingRoot, rootFragments:player.cultivation.initiation.rootFragments, player:testing ? undefined : player, focus:highlight?.id,
        unlockable:profile.awakened && player.tier.level > 0 && (player.tier.realmId === 'truc-co' || featureUnlocked(player, 'root-unlock'))});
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
