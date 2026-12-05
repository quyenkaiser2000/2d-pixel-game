import { advanceFromPractice, canPracticeAdvance, qiAbsorptionRate, stoneMultiplier, selectCultivationElement, startCultivationStone } from './characters/intro-cultivation.js';
import { applyWolfReward } from './characters/wolf-reward.js';
import { bindAwakeningNotice, bindQuietSeat } from './ui/awakening.js';
import { unlockBodyAudio } from './effects/body-combat-sound.js';
import { bodyBook, bodySkills } from './skills/body-combat.js';
import { directions } from './characters/directions.js';
import { respawnPoint } from './net/pvp-rules.js';
import { createDeathScreen } from './ui/death-screen.js';
import { bindSettings } from './ui/settings.js';
import { loadAtlases } from './engine/assets.js';
import { createGame } from './engine/game.js?v=practice-path';
import { presence } from './net/presence.js';
import { createInput } from './engine/input.js';
import { renderScale, viewWidth, viewHeight } from './engine/pixels.js';
import { swordsmanFiles } from './characters/atlas.js';
import { advanceCultivation } from './characters/cultivation.js';
import { cultivationTiers, mortalTier, perfectedTier } from './characters/cultivation-tiers.js';
import { grantSpiritStones } from './characters/currency.js';
import { collectEquipmentStats, enhancementMetalId, enhancementProtectionId, equipmentMaterials, getEquipmentItem, refinementMaterialId } from './characters/equipment.js';
import { addCraftMaterials, buyBagSlots, craftEquipment as craftPlayerEquipment, craftEquipmentBatch, decomposeEquipment, forgeBoosters, sellForgedItem } from './characters/equipment-crafting.js';
import { enhanceEquipment as enhancePlayerEquipment } from './characters/equipment-enhancement.js';
import { applyEquipment, applyPlayerTier, clampPlayerResources, playerCharacter, startingCharacter } from './characters/player.js';
import { restorePlayer, snapshotPlayer } from './characters/player-save.js';
import { isCharacterSkin } from './characters/appearance.js';
import { createSpiritRootProfile, getSpiritRoot, rollSpiritRoots } from './characters/spirit-roots.js';
import { defaultMap, maps } from './maps/index.js';
import { retreatEntrance, retreatMapId } from './maps/cultivation-retreat.js';
import { trainingForgeRecipe } from './quests/initiation-lessons.js';
import { chapterOneKey, chapterOneView, recordInitiationLesson } from './quests/chapter-one.js';
import { calculateCombatPower } from './skills/combat-stats.js';
import { createSkillCasting } from './skills/skill-casting.js';
import { createTrainingPointer, visibleTrainingControl } from './ui/training-pointer.js';
import { bindFeatureDialog } from './ui/feature-dialog.js';
import { bindQuestDialogue } from './ui/quest-dialogue.js';
import { bindCharacterPortrait, bindCultivationHud, bindMeter, bindTargetHud, displayedStamina, formatNumber, setText } from './ui/hud.js';
import { createMinimap } from './ui/minimap.js';
import { bindMapTransition } from './ui/map-transition.js';
import { bindPowerNotice } from './ui/power-notice.js';
import { bindProgressionDebug } from './ui/progression-debug.js';
import { groundPoint } from './skills/ground-aim.js';
import { returnTalisman, talismanBook, talismanSkills } from './skills/talisman.js';
import { bindSkillHotbar } from './ui/skill-hotbar.js';
import { bindRewardToasts } from './ui/reward-toasts.js';
import { bindAccounts } from './ui/accounts.js';
import { bindCharacterCreation } from './ui/character-creation.js';

const view = document.querySelector('#world');
const ctx = view.getContext('2d', {alpha: false});
const standardWidth = view.width;
const maximumDetailWidth = 2560;
const portrait = matchMedia('(orientation: portrait)');
const reducedEffects = matchMedia('(prefers-reduced-motion: reduce)');
const mapTransition = bindMapTransition(document.querySelector('#map-transition'), reducedEffects);
const switcher = document.querySelector('#map-list');
const loadError = document.querySelector('#load-error');
const encounterPanel = document.querySelector('#encounter');
const targetButton = document.querySelector('#target-button');
const retryEncounter = document.querySelector('#retry-encounter');
const showTarget = bindTargetHud(encounterPanel, targetButton, document.querySelector('#encounter-notice'));
const playerPanel = document.querySelector('#player-panel');
const showCharacterPortrait = bindCharacterPortrait(playerPanel);
const rewards = bindRewardToasts(document.querySelector('#reward-toasts'), view.closest('.game-shell'));
const mapName = document.querySelector('#hud-map-name');
const status = document.querySelector('#combat-status');
const mapHud = document.querySelector('#hud-navigator');
const minimapButton = document.querySelector('#minimap-button');
const minimapTitle = document.querySelector('#minimap-title');
const mapDialog = document.querySelector('#map-dialog');
const mapZone = document.querySelector('#map-zone-title');
const mapOverview = document.querySelector('#map-overview');
const mapRouteHint = document.querySelector('#map-route-hint');
const featureDialog = document.querySelector('#feature-dialog');
const questDialogue = document.querySelector('#npc-quest-dialog');
const showQuestDialogue = bindQuestDialogue(questDialogue, openDialog);
const quietSeatDialog = document.querySelector('#quiet-seat-dialog');
const awakeningNotice = document.querySelector('#awakening-notice');
let readingAwakening = false;
let showingCultivationResult = false;
const riteNotice = document.querySelector('#cultivation-rite-notice');
featureDialog.addEventListener('close', () => {
  if (!showingCultivationResult) return;
  showingCultivationResult = false;
  if (liveHero) refreshQuestTracker();
});
const showAwakening = bindAwakeningNotice(awakeningNotice, () => {
  if (!liveHero || pendingMap || isDialogOpen()) return false;
  readingAwakening = true;
  showFeature('spirit-roots', liveHero, liveCombatPower);
  openDialog(featureDialog);
  return true;
}, () => {
  readingAwakening = false;
  hud.onChapterProgress();
});
featureDialog.addEventListener('close', () => {
  if (readingAwakening) {
    awakeningNotice.hidden = false;
    awakeningNotice.querySelector('[data-awakening-view]').focus();
  }
});
let practiceLesson, onlinePractice, wasEligible=false, resumingPractice=false, playBlocked=false, checkingFull=false;

function projectOnlinePractice() {
  if (!player || !onlinePractice?.view.active) return;
  const {view,at}=onlinePractice, capacity=player.tier.cultivationQi;
  if (!capacity) return;
  const elapsed=Math.max(0,(performance.now()-at)/1000);
  const boosted=Math.min(elapsed,view.stoneTime,(1-view.progress)*capacity/(qiAbsorptionRate*stoneMultiplier));
  player.cultivation.progress=Math.min(1,view.progress+qiAbsorptionRate*(elapsed+boosted*(stoneMultiplier-1))/capacity);
  player.cultivation.initiation.stoneTime=Math.max(0,view.stoneTime-boosted);
  if (player.cultivation.progress===1 && !checkingFull) {
    checkingFull=true;
    void accounts.play('sync').finally(()=>{ checkingFull=false; });
  }
}

function applyOnlinePractice(view) {
  if (!view) return;
  onlinePractice={view,at:performance.now()};
  if (!player) return;
  const {cultivation}=player;
  cultivation.progress=view.progress;
  Object.assign(cultivation.initiation,{stoneTime:view.stoneTime,practiced:view.practiced});
  if (view.balance!==undefined) player.currency.linhThach=view.balance;
  if (view.reason) showStatus(view.reason);
}

function syncOnlinePractice() {
  if (!onlineAccount || !game || pendingMap || resumingPractice) return;
  const eligible=Boolean(game.world.isCultivating?.());
  if (eligible!==wasEligible) {
    wasEligible=eligible;
    if (eligible && !onlinePractice?.view.active) void accounts.play('start');
    else if (!eligible) void accounts.play('stop');
  }
  projectOnlinePractice();
}

const guidedPracticeStep = () => ['first-practice','lesson-retreat-practice'].includes(activeTraining?.step) ? activeTraining.step : undefined;
const learnedTrainingPractice = () => Boolean(practiceLesson && (
  player.cultivation.progress >= 1 || (player.cultivation.progress - practiceLesson.start) * player.tier.cultivationQi >= qiAbsorptionRate - 1e-8
));
const seat = bindQuietSeat(quietSeatDialog, openDialog, {
  getHero:()=>liveHero,
  isCultivating:()=>game?.world.isCultivating?.(),
  practiceGuide() {
    if (!guidedPracticeStep()) return '';
    if (!liveHero.meditating) return 'Bấm Vận công rồi quan sát tu vi tăng.';
    if (learnedTrainingPractice()) return 'Đã hoàn thành lượt dẫn khí. Bấm Dừng vận công khi muốn kết thúc bài.';
    return 'Cứ ngồi vận công và quan sát thanh tu vi tăng.';
  },
  selectElement(element) {
    if (atCultivationSeat() && !liveHero.meditating && selectCultivationElement(player, element)) persistProgress();
  },
  async toggle() {
    if (!atCultivationSeat() || !player.cultivation.initiation.learned) return;
    const step = guidedPracticeStep();
    if (liveHero.meditating && !liveHero.cultivationIntent) game.stopMeditation();
    if (!game.toggleMeditation()) return;
    liveHero.cultivationIntent = Boolean(liveHero.meditating);
    if (liveHero.meditating) {
      practiceLesson = step ? {step, start:player.cultivation.progress} : undefined;
      return;
    }
    if (onlineAccount) {
      wasEligible=false;
      await accounts.play('stop');
    }
    const completed = practiceLesson?.step === step && learnedTrainingPractice();
    practiceLesson = undefined;
    if (completed && onTrainingAction(step)) {
      if (step === 'first-practice') quietSeatDialog.close();
    } else {
      persistProgress();
    }
  },
  boost() {
    if (!game?.world.isCultivating?.() || accounts.forging()) return;
    if (onlineAccount) void accounts.play('boost');
    else if (startCultivationStone(player)) persistProgress();
  },
  async advance() {
    if (advancingCultivation || !atCultivationSeat() || !canPracticeAdvance(player)) return;
    const hero = liveHero;
    const breakthrough = hero.player.tier === perfectedTier;
    advancingCultivation = true;
    quietSeatDialog.close();
    game.cancelRun?.();
    input.clear();
    hero.cultivationRite = {phase:'gather', start:performance.now(), breakthrough};
    const wait = ms => new Promise(resolve => setTimeout(resolve, reducedEffects.matches ? Math.min(ms, 100) : ms));
    let advanced = false, reason;
    try {
      const [result] = await Promise.all([onlineAccount ? accounts.play('advance') : null, wait(breakthrough ? 1500 : 950)]);
      if (liveHero !== hero) return;
      if (onlineAccount) {
        reason = result?.reason;
        const tier = cultivationTiers.find(candidate => candidate.id === result?.tier);
        if (result?.changed && tier) {
          player.cultivation.breakthroughCount = result.breakthroughCount;
          player.cultivation.breakthroughPills = result.pills;
          applyPlayerTier(hero, tier);
          advanced = true;
        }
      } else advanced = advanceFromPractice(hero);
      if (advanced) {
        game.stopMeditation();
        hero.cultivationRite = {phase:'release', start:performance.now(), breakthrough};
        setText(riteNotice, `${breakthrough ? 'Đột phá' : 'Tiến tầng'} thành công · ${player.tier.label}`);
        hud.onChapterProgress();
        await wait(950);
      }
    } finally {
      setText(riteNotice, '');
      delete hero.cultivationRite;
      advancingCultivation = false;
      if (liveHero === hero && !isDialogOpen() && !pendingMap) {
        showingCultivationResult = true;
        openCultivationSheet();
        const message = advanced
          ? `${breakthrough ? 'Đột phá' : 'Tiến tầng'} thành công · ${player.tier.label}`
          : reason ?? 'Chưa thể tiến tầng. Kiểm tra điều kiện tu luyện và kết nối rồi thử lại.';
        setText(document.querySelector('#cultivation-result'), message);
      }
    }
  }
});
let advancingCultivation = false;
const hudMeditateButton = document.querySelector('#hud-meditate');
const accountDialog = document.querySelector('#account-dialog');
const characterCreationDialog = document.querySelector('#character-creation-dialog');
const shortcuts = document.querySelector('#hud-shortcuts');
const skillBar = document.querySelector('.hud-hotbar');
const skillCasting = createSkillCasting();
const renderSkillHotbar = bindSkillHotbar(skillBar, skillCasting.remaining);
const aimHint = document.querySelector('#skill-aim-hint');
const bodySealReadout = document.querySelector('#body-seals');
let practicePath = 'sword';
const practiceBooks = {talisman:talismanBook,body:bodyBook};
let aimedSkill;
let mousePoint;

function supportsPracticePath(scene, path) {
  if (path === 'sword') return true;
  if (typeof scene.setPracticePath !== 'function' || typeof scene.clearPracticeSkills !== 'function' ||
      typeof scene.setSkillAim !== 'function') return false;
  return path === 'body'
    ? typeof scene.castBody === 'function' && typeof scene.bodySeals === 'function'
    : path === 'talisman' && typeof scene.castTalisman === 'function' && typeof scene.hasTalismanAnchor === 'function';
}

function showPracticePath(path) {
  practicePath = path;
  const shell = view.closest('.game-shell');
  shell.toggleAttribute('data-talisman-mode', path === 'talisman');
  shell.toggleAttribute('data-body-mode', path === 'body');
}

function showSkillHotbar(hero) {
  const seals=practicePath==='body' ? game?.bodySeals?.() ?? 0 : 0;
  bodySealReadout.hidden=practicePath!=='body';
  if (!bodySealReadout.hidden) setText(bodySealReadout,`Long Ấn ${seals}/5`);
  renderSkillHotbar(hero, practiceBooks[practicePath] ?? hero.player.skillBook, {
    seals,
    returnSkill:game?.hasTalismanAnchor?.() ? talismanSkills[3] : undefined,
    aimedSkill, powered:practicePath==='body' && game?.bodyEmpowered?.() ? [bodySkills[0],bodySkills[3]] : []
  });
}

function clearSkillAim() {
  if (!aimedSkill) return false;
  aimedSkill = undefined;
  game?.setSkillAim?.();
  aimHint.hidden = true;
  view.removeAttribute('data-aiming');
  if (liveHero) showSkillHotbar(liveHero);
  return true;
}

function beginSkillAim(skill) {
  aimedSkill = skill;
  setText(aimHint.querySelector('strong'), skill.name);
  aimHint.hidden = false;
  view.setAttribute('data-aiming', '');
  const axis=directions[liveHero.direction] ?? directions[2];
  const offset=skill.aim==='direction' ? 32 : 0;
  const fallback = {x:liveHero.x+axis.x*offset, y:liveHero.y+axis.y*offset};
  game.setSkillAim(renderCtx => {
    if (!aimedSkill || liveHero.hp <= 0) return undefined;
    const point = mousePoint && renderCtx.getTransform().inverse().transformPoint(mousePoint);
    return {skill:aimedSkill, center:point ? groundPoint(game.world, point) : fallback};
  });
  showSkillHotbar(liveHero);
}

function castPracticeSkill(skill,point) {
  if (practicePath!=='body') return game.castTalisman(skill,point);
  const accepted=game.castBody(skill,point);
  if (accepted) unlockBodyAudio();
  return accepted;
}

function castPracticeSlot(slot) {
  const skill = practiceBooks[practicePath].skillAt(slot);
  if (!skill) return;
  if (aimedSkill === skill) {
    clearSkillAim();
    return;
  }
  clearSkillAim();
  const active = practicePath==='talisman' && slot === 4 && game.hasTalismanAnchor() ? returnTalisman : skill;
  if (!skillCasting.canCast(liveHero, active)) return;
  if (practicePath==='body' && (active.minimumSeals ?? 0)>game.bodySeals()) {
    showStatus(`Cần ${active.minimumSeals} Long Ấn`);
    return;
  }
  if (active.aim !== 'instant') beginSkillAim(active);
  else skillCasting.castSkill(liveHero, active, castPracticeSkill);
}

const minimap = createMinimap(document.querySelector('#minimap-view'), mapOverview);
const routeHint = 'Bấm vào bản đồ để tự chạy đến điểm chọn.';
let mapRouteRequest;
let forgeTestRoll = 'natural';

function playerDataKey(section, character) {
  return `luyen-kiem:${section}:v1:${character.id}`;
}

function readPlayerData(section, character) {
  try {
    return JSON.parse(localStorage.getItem(playerDataKey(section, character)));
  } catch {
    return null;
  }
}

function savePlayerData(section, character, data) {
  if (onlineAccount) return;
  try {
    localStorage.setItem(playerDataKey(section, character), JSON.stringify(data));
  } catch {
    // Keep the live profile usable if an embedded preview blocks storage.
  }
}

function getSpiritRootView(player) {
  const test = player.testSpiritRoots;
  return {profile:test ?? player.spiritRoots, testing:Boolean(test)};
}

function rollForge() {
  const mode = forgeTestRoll;
  forgeTestRoll = 'natural';
  if (mode === 'success') return 0;
  if (mode === 'failure') return .999;
  return Math.random();
}

function refreshForgedEquipment() {
  const {equipped, enhancements} = player.equipment;
  player.stats = collectEquipmentStats(player.tier, equipped, enhancements);
  if (liveHero) {
    clampPlayerResources(liveHero);
    refreshHeroHud();
  }
}

function syncCraftRewards(result) {
  const items = result?.items ?? (result?.item ? [result.item] : []);
  rewards.scan(player, items.map(item => item.id));
}

function applyForgeSave({equipment, currency, result}) {
  player.equipment = equipment;
  player.currency = currency;
  syncCraftRewards(result);
  refreshForgedEquipment();
}

const showFeature = bindFeatureDialog(featureDialog, {
  practicePath:() => practicePath,
  setPracticePath(path) {
    if (!game || pendingMap || !liveHero || (path==='body' && liveHero.player.appearance!=='male')) return;
    if (!supportsPracticePath(game, path)) {
      featureDialog.close();
      showStatus('Tải lại trang để dùng bộ kỹ năng này.');
      return;
    }
    clearSkillAim();
    game.clearPracticeSkills?.();
    game.setPracticePath?.(path);
    showPracticePath(path);
    showSkillHotbar(liveHero);
    featureDialog.close();
  },
  getCurrentMap: () => activeMap,
  goToChapterObjective,
  onTrainingAction,
  trainingInstruction(page) {
    const chapter=chapterOneView(player);
    return chapter.page===page ? chapter.objective : '';
  },
  async setAppearance(skin) {
    if (!liveHero || pendingMap || !isCharacterSkin(player.appearance, skin)) return false;
    const character = await accounts.setCharacterSkin(skin);
    player.skin = character.skin;
    refreshHeroHud();
    return true;
  },
  changeEquipment(slot, itemId) {
    if (!game || pendingMap || !liveHero || accounts.forging() || !applyEquipment(liveHero, slot, itemId)) return false;
    refreshHeroHud();
    if (itemId === 'hoang-ha-weapon') onTrainingAction('lesson-equip');
    if (itemId && itemId === chapterOneView(player).forgeItem) onTrainingAction('lesson-wear-forged');
    return true;
  },
  craftEquipment(recipeId, options) {
    if (!game || pendingMap || !liveHero) return null;
    const lesson = chapterOneView(player);
    const trainingRecipe = recipeId === trainingForgeRecipe;
    const training = trainingRecipe && lesson.step === 'lesson-craft';
    if (trainingRecipe && lesson.step === 'lesson-wear-forged') {
      const item = getEquipmentItem(lesson.forgeItem);
      return item ? {status:'success', item, consumed:{}} : null;
    }
    const craftOptions = training ? {mode:'forge', useBooster:true} : options;
    if (onlineAccount) return accounts.forge('forge', {recipeId, ...craftOptions}, response => {
      applyForgeSave(response);
      if (response.chapter) {
        player.journeys[chapterOneKey] = response.chapter;
        refreshQuestTracker();
      } else if (response.result?.status === 'success') {
        onTrainingAction('lesson-craft', response.result.item?.id);
      }
    });
    const craft = craftOptions?.count > 1 ? craftEquipmentBatch : craftPlayerEquipment;
    const result = craft(player, recipeId, {...craftOptions, roll:rollForge});
    syncCraftRewards(result);
    if (result?.status === 'success') onTrainingAction('lesson-craft', result.item?.id);
    if (result?.replacedEquipped) refreshForgedEquipment();
    return result;
  },
  collectCraftedItems: rewards.collect,
  decomposeItem(itemId) {
    if (!game || pendingMap || !liveHero || accounts.forging()) return null;
    const result = decomposeEquipment(player, itemId);
    if (result) {
      rewards.scan(player);
      if (result.wasEquipped) {
        clampPlayerResources(liveHero);
        refreshHeroHud();
      }
      void saveProgressNow();
    }
    return result;
  },
  buyBagSlots() {
    if (!game || pendingMap || !liveHero || accounts.forging()) return null;
    const result = buyBagSlots(player);
    if (result) {
      void saveProgressNow();
    }
    return result;
  },
  sellCraftedItem(itemId) {
    if (onlineAccount) return accounts.forge('forge/sell', {itemId}, response => {
      applyForgeSave(response);
    });
    const result = sellForgedItem(player, itemId);
    if (result) {
      rewards.scan(player);
      refreshForgedEquipment();
    }
    return result;
  },
  async travelToMaterial() {
    const mapId = 'rung-tuyet';
    if (activeMap !== mapId) await showMap(mapId);
    if (activeMap !== mapId || pendingMap || !game) {
      showStatus('Chưa thể đến Rừng Tuyết.');
      return;
    }
    rememberMapInUrl(mapId);
    const activeGame = game;
    if (!await activeGame.goTo(150, activeGame.world.bridgeY)) {
      if (game === activeGame) showStatus('Không tìm thấy lối đến chỗ Tuyết Lang.');
      return;
    }
    if (game !== activeGame) return;
    input.clear();
    if (featureDialog.open) featureDialog.close();
  },
  enhanceEquipment(itemId, options) {
    if (!game || pendingMap || !liveHero || accounts.forging()) return null;
    const result = enhancePlayerEquipment(player, itemId, {...options, roll:rollForge});
    if (result && player.equipment.equipped[result.item.slot] === itemId) {
      if (result.equippedChanged) clampPlayerResources(liveHero);
      refreshHeroHud({announceUnchanged:true});
    }
    return result;
  },
  assignSkill(slot, skillId) {
    if (!player.skillBook.assign(slot, skillId)) return false;
    if (!player.testSpiritRoots) savePlayerData('skills', player, player.skillProgress);
    showSkillHotbar(liveHero);
    return true;
  },
  learnSkill(skillId) {
    if (!player.skillBook.learn(skillId, player.tier)) return false;
    if (!player.testSpiritRoots) {
      savePlayerData('skills', player, player.skillProgress);
    }
    showSkillHotbar(liveHero);
    return true;
  },
  getSpiritRootView
});
let progressionDebugDialog;
const settingsDialog = document.querySelector('#settings-dialog');
const isDialogOpen = () => mapDialog.open || featureDialog.open || accountDialog.open || characterCreationDialog.open
  || questDialogue.open || quietSeatDialog.open || settingsDialog.open || progressionDebugDialog?.open;
let player, initialPosition, onlineAccount;
createDeathScreen(document.querySelector('#world'), document.querySelector('#death-screen'));
const forgeNews = document.querySelector('#forge-news');
const forgeNewsQueue = [];
let forgeNewsTimer;
function showNextForgeNews() {
  if (forgeNewsTimer || !forgeNewsQueue.length) return;
  const {username, item} = forgeNewsQueue.shift();
  setText(forgeNews.firstElementChild, `${username} vừa chế tạo ${item} · Thượng phẩm`);
  forgeNews.showPopover();
  forgeNewsTimer = setTimeout(() => {
    forgeNews.hidePopover();
    forgeNewsTimer = undefined;
    showNextForgeNews();
  }, 6000);
}
presence.onForge(news => {
  if (forgeNewsQueue.length >= 8) forgeNewsQueue.shift();
  forgeNewsQueue.push(news);
  showNextForgeNews();
});
// Gục ở bất kỳ đâu (người chơi khác hoặc quái): truyền tống về quảng trường Tông Môn.
presence.onRespawn(() => {
  const {map, x, y} = respawnPoint;
  if (activeMap === map && !pendingMap) game?.restorePosition(x, y);
  else { initialPosition = {map, x, y}; showMap(map); }
  // Địa chỉ #bản-đồ quyết định nơi vào lại khi F5: phải đổi theo, nếu không sẽ quay về nơi vừa gục.
  rememberMapInUrl(map, true);
  showStatus('Đã được truyền tống về Tông Môn');
});

const locationBox = mapName.closest('.hud-location');
let quietTimer;
function wakeLocation() {
  locationBox?.classList.remove('is-quiet');
  clearTimeout(quietTimer);
  quietTimer = setTimeout(() => {
    if (status.hidden) locationBox?.classList.add('is-quiet');
  }, 4000);
}

function showStatus(message) {
  if (status.textContent !== message) status.textContent = message;
  const hidden = message === mapName.textContent;
  if (status.hidden !== hidden) {
    status.hidden = hidden;
    wakeLocation();
  }
}

function bindHeroMeter(id, display) {
  return bindMeter(document.querySelector('#' + id), document.querySelector('#' + id + '-value'), display);
}

const heroName = document.querySelector('#hero-name');
const heroPath = document.querySelector('#hero-path');
const heroRealm = document.querySelector('#hero-realm');
const heroPower = document.querySelector('#hero-power');
const showHeroHealth = bindHeroMeter('hero-health',Math.ceil);
const showHeroQi = bindHeroMeter('hero-qi',Math.floor);
const showHeroStamina = bindHeroMeter('hero-stamina');
const cultivationPanel = document.querySelector('#hud-cultivation');
const showCultivation = bindCultivationHud(cultivationPanel, reducedEffects);
const showPowerNotice = bindPowerNotice(cultivationPanel, reducedEffects);
let liveHero;
let liveCombatPower;
let saveProgressNow = () => {};

function showHero(hero, combatPower, noticeOptions) {
  const {name, cultivationPath, tier, stats, cultivation} = hero.player;
  if (liveHero && liveHero !== hero && liveHero.player === hero.player) {
    hero.qi = Math.min(liveHero.qi, stats.maxQi);
  }
  liveHero = hero;
  // Chiến lực đổi (thay đồ, cường hoá, đột phá): lưu ngay để chỉ số PK trên server cập nhật luôn.
  if (liveCombatPower !== undefined && combatPower !== liveCombatPower) void saveProgressNow();
  liveCombatPower = combatPower;
  setText(heroName, name);
  showCharacterPortrait(hero.player);
  setText(heroPath, tier===mortalTier ? 'Đệ tử tập sự' : ({talisman:'Phù tu',body:'Thể tu'})[practicePath] ?? cultivationPath);
  setText(heroRealm, tier.label);
  setText(heroPower, formatNumber(combatPower));
  showHeroHealth(hero.hp, stats.maxHp);
  showHeroQi(hero.qi, stats.maxQi);
  showHeroStamina(displayedStamina(hero.stamina, stats.maxStamina), stats.maxStamina);
  const practiceButton = document.querySelector('#open-cultivation-seat');
  setText(practiceButton, atCultivationSeat()
    ? canPracticeAdvance(player) ? hero.player.tier === perfectedTier ? 'Đột phá Trúc Cơ' : 'Tiến tầng' : hero.meditating && hero.cultivationIntent ? 'Dừng vận công' : 'Vận công'
    : 'Đến chỗ tĩnh tu');
  const meditating = String(Boolean(hero.meditating));
  if (hudMeditateButton.getAttribute('aria-pressed') !== meditating) {
    hudMeditateButton.setAttribute('aria-pressed',meditating);
  }
  showSkillHotbar(hero);
  showCultivation(cultivation);
  if (quietSeatDialog.open) seat.render();
  showPowerNotice(combatPower, noticeOptions);
  minimap.draw(hero, false);
}

const mainQuestButton = document.querySelector('#journey-objective');
const mainQuestTitle = document.querySelector('#journey-main-title');
const mainQuestProgress = document.querySelector('#journey-main-progress');
const sideQuestButton = document.querySelector('#journey-side-objective');
const sideQuestTitle = document.querySelector('#journey-side-title');
const sideQuestDetail = document.querySelector('#journey-side-detail');
const sideQuestCard = sideQuestButton.closest('.hud-quest-side');
const sideQuestCount = document.querySelector('#journey-side-count');
let sideQuest, trackedQuestId, lastMainRouteKey, nextMainRoute;
const trainingPrompt=document.querySelector('#training-prompt');
let activeTraining;
const yardMarker = document.querySelector('#training-yard-marker');
let yardDestination;

function selectTrainingTarget() {
  if (readingAwakening || !awakeningNotice.hidden || advancingCultivation || showingCultivationResult || !activeTraining || pendingMap || liveHero?.hp <= 0 || !loadError.hidden) return;
  const {step,page,hint} = activeTraining;
  const open = [...document.querySelectorAll('dialog[open]')].at(-1);
  const find = selector => selector && visibleTrainingControl(selector, open ?? document);
  if (open === questDialogue) return find('[data-quest-dialogue-confirm]');
  if (open === quietSeatDialog) return find('[data-practice-advance]') ?? find('[data-practice-toggle]');
  if (open === mapDialog) return step === 'lesson-map' ? find('#training-yard-marker') : find('.hud-dialog-close');
  if (open === featureDialog) {
    const panel = featureDialog.querySelector('[data-hud-panel]:not([hidden])');
    if (panel?.dataset.hudPanel === 'cultivation') return;
    const close = () => find('.hud-dialog-close');
    if (step === 'lesson-appearance' && panel.dataset.hudPanel === 'character') return find('[data-open-appearance]');
    if (panel.dataset.hudPanel !== page) return close();
    switch (step) {
      case 'lesson-appearance': return find('[data-skin]');
      case 'lesson-journal': return find('[data-chapter-filter="main"]');
      case 'lesson-view-equipment':
        return find('[data-equipment-item="hoang-ha-weapon"]') ?? find('[data-equipment-slot-all]');
      case 'lesson-equip':
        return find('[data-equipment-item="hoang-ha-weapon"]:not([aria-pressed="true"])') ??
          find('[data-equipment-action="equip"]') ?? find('[data-equipment-slot-all]');
      case 'lesson-craft': {
        const choice = find(`[data-forge-select="${trainingForgeRecipe}"]`);
        if (choice && choice.getAttribute('aria-pressed') !== 'true') return choice;
        return find('[data-forge-booster]:not(:checked)') ?? find('[data-equipment-recipe]') ?? choice;
      }
      case 'lesson-wear-forged': {
        const item = activeTraining.forgeItem;
        const choice = item && find(`[data-equipment-item="${CSS.escape(item)}"]`);
        if (choice && (choice.getAttribute('aria-pressed') !== 'true' || player.equipment.equipped.armor === item)) return choice;
        return choice ? find('[data-equipment-action="equip"]') : find('[data-equipment-slot-all]');
      }
      default: return close();
    }
  }
  if (open) return find('[data-forge-collect]') ?? find('[data-forge-close]');
  if (step === 'lesson-retreat-practice' && activeMap === retreatMapId) return chapterRoute ? undefined : find('#interact');
  if (activeMap !== activeTraining.targetMap) return find('#journey-objective');
  if (page === 'map') return find('#minimap-button');
  if (page === 'quests') return find('[data-open-chapter-journal]');
  if (page) return find('#hud-shortcuts [data-hud-page="' + (page === 'appearance' ? 'character' : page) + '"]');
  if (activeTraining.atYard && !atCombatTrainingYard()) return chapterRoute ? undefined : find('#journey-objective');
  if (hint) return find(hint);
  const action = document.querySelector('#interact-label').textContent;
  const nearbyAction = {
    'learn-qi':'Học khẩu quyết dẫn khí', 'lesson-receive-sword':'Nhận kiếm tập',
    'lesson-smith-supplies':'Nhận nguyên liệu rèn', 'lesson-retreat-entrance':retreatEntrance.label
  }[step];
  if ((nearbyAction && action === nearbyAction) ||
      (step === 'awakening' && player.journeys['tong-mon']?.shownStone && action === 'Đá Thử Linh') ||
      (step === 'first-practice' && atCultivationSeat())) {
    return find('#interact') ?? find('#journey-objective');
  }
  if (!chapterRoute) return find('#journey-objective');
}

function atCombatTrainingYard() {
  return activeMap === 'tong-mon' && liveHero && liveHero.x >= 600 && liveHero.x <= 995 && liveHero.y >= 770 && liveHero.y <= 1035;
}

const updateTrainingPointer = createTrainingPointer(selectTrainingTarget, event =>
  event.target.closest('#open-cultivation-hud') ||
  (quietSeatDialog.open && guidedPracticeStep() && event.target.closest('[data-practice-element], [data-practice-stone]')) ||
  (activeTraining?.step === 'awakening' && event.target === view && event.button === 0 &&
    document.querySelector('#interact-label').textContent === 'Đá Thử Linh'));

function onTrainingAction(event, itemId) {
  if (!liveHero || !player || pendingMap) return;
  const lesson=chapterOneView(player);
  if (lesson.atYard && !atCombatTrainingYard()) return;
  if (!recordInitiationLesson(player,event,itemId)) return;
  if (event === 'lesson-view-equipment' && player.equipment.equipped.weapon === 'hoang-ha-weapon') {
    recordInitiationLesson(player,'lesson-equip');
  }
  hud.onChapterProgress();
  return true;
}

function showTrainingPrompt(chapter) {
  const guided=player?.journeys?.['tong-mon']?.guided;
  const hasLesson=chapter?.tutorial?.step===chapter?.step || chapter?.step==='lesson-target';
  const show=Boolean(chapter && ((!guided && chapter.step==='awakening') || hasLesson));
  trainingPrompt.hidden=!show || readingAwakening || !awakeningNotice.hidden || advancingCultivation;
  if (show) setText(trainingPrompt, !guided && chapter.step==='awakening' ? 'Bắt đầu nhập môn bằng cách bấm Nhiệm vụ chính ở bên trái.' : chapter.objective);
  activeTraining = show && chapter.step !== 'intro' ? chapter : undefined;
  const tip = featureDialog.querySelector('[data-hud-panel]:not([hidden]) [data-feature-training]');
  if (tip && featureDialog.open) {
    const matches = activeTraining?.page === tip.closest('[data-hud-panel]').dataset.hudPanel;
    tip.hidden = !matches;
    if (matches) setText(tip, activeTraining.objective);
  }
}

function queueMainRoute(chapter) {
  if (!chapter) return;
  const state=player.journeys?.['tong-mon'];
  const previous=lastMainRouteKey;
  const extra=chapter.step==='awakening' ? state?.shownStone :
    chapter.step==='intro' ? [state?.drilled,state?.elder,state?.library,state?.trialReady,state?.warden,
      state?.herbs?.size ?? state?.herbs?.length,state?.trainingHits?.size,state?.runeHits?.size].join('/') : '';
  lastMainRouteKey=`${chapter.step}:${extra}`;
  if (!previous || previous===lastMainRouteKey || !state?.guided) return;
  const sameSeat = previous.startsWith('first-practice:') && chapter.step==='cultivate-tier';
  nextMainRoute = chapter.page || chapter.step==='complete' || sameSeat || activeMap===retreatMapId ? undefined :
    {id:chapter.step,map:chapter.targetMap,title:chapter.title};
}

function followMainRoute() {
  if (!nextMainRoute || pendingMap || !liveHero || advancingCultivation || readingAwakening || isDialogOpen() || !awakeningNotice.hidden) return;
  const next=nextMainRoute;
  nextMainRoute=undefined;
  if (hasChapterObjective(next.id,next.map)) routeFromQuestTracker(mainQuestButton,next);
}


const hud = {
  receiveRewards: rewards.show,
  onTrainingAction,
  serverCultivation:()=>Boolean(onlineAccount),
  canTrain:()=>!pendingMap && liveHero?.cultivationIntent && (onlineAccount || (!document.hidden && (quietSeatDialog.open || !isDialogOpen()))),
  onCultivationReady() {
    showStatus(canPracticeAdvance(player) ? 'Tu vi đã đầy · Mở bảng tĩnh tu để tiến tầng' : 'Tu vi tầng này đã đầy');
    persistProgress();
  },
  onChapterProgress() {
    if (pendingMap || !liveHero) return;
    if (!chapterRoute) setChapterRouteNotice('');
    refreshQuestTracker();
    refreshHeroHud();
    persistProgress();
  },
  showStatus,
  showHero,
  showTarget,
  dashButton: document.querySelector('#dash'),
  jumpButton: document.querySelector('#jump'),
  meditateButton: hudMeditateButton,
  dashCountdown: document.querySelector('#dash-countdown'),
  meditateCountdown: document.querySelector('#meditate-countdown'),
  skillBar,
  comboCount: document.querySelector('#combo-count'),
  journey: document.querySelector('#journey'),
  journeyZone: document.querySelector('#journey-zone'),
  journeyObjective: document.querySelector('#journey-main-detail'),
  journeyRouteStatus: document.querySelector('#journey-route-status'),
  journeySpeech: document.querySelector('#journey-speech'),
  interactButton: document.querySelector('#interact'),
  interactLabel: document.querySelector('#interact-label'),
  pad: document.querySelectorAll('[data-key]')
};
let game;
let activeMap;
let pendingMap;
let chapterRoute;
let request = 0;
let detailLimit = maximumDetailWidth;
let detailFloor = standardWidth;
let slowFrames = 0;

function setResolution(id) {
  const {clientWidth, clientHeight} = view;
  if (!clientWidth || !clientHeight) return;
  const aspect = portrait.matches && id !== retreatMapId ? viewWidth / viewHeight : clientWidth / clientHeight;
  // Keep the logical view within the width of Võ Quán Khê Trúc, the smallest map.
  const worldWidth = Math.min(1280, viewHeight * aspect);
  let scale = renderScale;
  if (maps.get(id)?.highRes) {
    const cssWidth = Math.min(clientWidth, clientHeight * aspect);
    const preferredWidth = Math.round(cssWidth * window.devicePixelRatio / 16) * 16;
    const normalWidth = Math.min(standardWidth, Math.round(worldWidth * renderScale));
    detailFloor = id === 'tong-mon'
      ? Math.min(normalWidth, Math.max(Math.round(cssWidth), Math.round(worldWidth * 2)))
      : standardWidth;
    scale = Math.min(Math.max(normalWidth, preferredWidth), Math.max(detailFloor, detailLimit)) / worldWidth;
  }
  const width = Math.round(worldWidth * scale);
  const height = Math.max(1, Math.round(worldWidth / aspect * scale));
  if (view.width !== width || view.height !== height) {
    view.width = width;
    view.height = height;
  }
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'low';
}

function resizeMap() {
  setResolution(activeMap);
}

const input = createInput(hud, {
  isBlocked: () => playBlocked || advancingCultivation || Boolean(pendingMap) || isDialogOpen(),
  allowTab: () => !awakeningNotice.hidden || isDialogOpen(),
  canMoveWithKeys: () => settings.controlMode() !== 'mouse',
  useSkill(slot) {
    if (!game || pendingMap || !liveHero || isDialogOpen()) return;
    if (practiceBooks[practicePath]) return castPracticeSlot(slot);
    skillCasting.cast(liveHero, slot, skill => {
      if (skill.action === 'guardian-sword') return game.castGuardianSword();
      if (skill.action === 'heaven-sword') return game.castHeavenSword();
      if (skill.action === 'moon-sword') return game.castMoonSword();
      if (skill.action === 'sword-lunge') return game.castSwordLunge();
      if (skill.action === 'basic-attack') return game.attack();
      if (skill.action === 'spirit-root') return game.castSpiritSkill(skill);
      if (skill.action === 'flying-sword') return game.castFlyingSword?.() ?? false;
      if (skill.action === 'sword-domain') return game.castSwordDomain?.() ?? false;
      if (skill.action === 'sword-guard') return game.castSwordGuard?.() ?? false;
      if (skill.action === 'heaven-blade') return game.castHeavenBlade?.() ?? false;
      return false;
    });
  },
  dash: () => { if (!pendingMap) game?.dash(); },
  jump: () => { if (!pendingMap) game?.jump(); },
  meditate: () => {
    if (pendingMap || !liveHero) return;
    liveHero.cultivationIntent = false;
    game?.toggleMeditation();
  },
  target: () => { if (!pendingMap) game?.target?.(); },
  interact: () => { if (!pendingMap) game?.interact?.(); },
  cancelMovement: () => {
    if (clearSkillAim()) return;
    game?.cancelRun?.();
    game?.stopMeditation();
    if (chapterRoute) clearChapterRoute('Đã dừng dẫn đường.');
  },
  blur: () => { clearSkillAim(); mousePoint = undefined; game?.blur(); }
});
function openDialog(dialog) {
  clearSkillAim();
  input.clear();
  game?.blur();
  dialog.showModal();
}

hud.openQuestDialogue = details => {
  if (!game || !liveHero || liveHero.hp <= 0 || pendingMap || isDialogOpen()) return false;
  game.cancelRun?.();
  if (chapterRoute) clearChapterRoute('Đã dừng dẫn đường.');
  return showQuestDialogue(details);
};

function persistProgress() {
  if (onlineAccount) void saveProgressNow();
  else saveGuestJourney();
}

function atCultivationSeat() {
  return !pendingMap && liveHero?.hp > 0 && game?.world.atCultivationSeat?.();
}

hud.onAwakeningStart = () => {
  game?.cancelRun();
  if (chapterRoute) clearChapterRoute();
};
hud.onAwakeningResult = (profile, earned) => {
  showAwakening(profile, earned);
  refreshQuestTracker();
};

hud.openCultivation = () => {
  if (!atCultivationSeat() || isDialogOpen()) return false;
  game.cancelRun?.();
  setText(quietSeatDialog.querySelector('[data-practice-location]'),
    activeMap === retreatMapId ? maps.get(retreatMapId).name : 'Đài Minh Tâm');
  seat.open();
  return true;
};

async function enterRetreatWater(onArrival) {
  if (activeMap !== retreatMapId || !game || pendingMap || !liveHero || liveHero.hp <= 0 || isDialogOpen()) return;
  if (atCultivationSeat()) {
    if (chapterRoute?.onArrival) {
      game.cancelRun();
      clearChapterRoute();
    }
    return onArrival();
  }
  const position = game.world.waterDestination(liveHero.x, liveHero.y);
  const point = {...position, radius:3};
  const route = {map:retreatMapId, title:maps.get(retreatMapId).name, point, onArrival};
  chapterRoute = route;
  input.clear();
  const found = await game.goTo(point.x, point.y).catch(error => {
    console.error(error);
    return false;
  });
  if (chapterRoute !== route) return;
  if (!found) return clearChapterRoute();
  Object.assign(route, {walking:true, end:liveHero.destination});
  checkChapterArrival();
}

hud.openRetreatPractice = () => enterRetreatWater(hud.openCultivation);

const cultivationDestination = {id:'cultivation-seat',map:'tong-mon',title:'Chỗ tĩnh tu ở Đài Minh Tâm'};
document.querySelector('#open-cultivation-seat').addEventListener('click', async () => {
  if (atCultivationSeat()) {
    featureDialog.close();
    if (canPracticeAdvance(player)) void seat.advance();
    else if (hud.openCultivation()) void seat.toggle();
    return;
  }
  if (activeMap === retreatMapId) {
    featureDialog.close();
    return hud.openRetreatPractice();
  }
  const result = await goToChapterObjective(cultivationDestination);
  if (typeof result === 'string') {
    featureDialog.close();
    setChapterRouteNotice(result);
  }
});

function openCultivationSheet() {
  if (!liveHero || pendingMap || isDialogOpen() || advancingCultivation) return;
  setText(document.querySelector('#cultivation-result'), '');
  showFeature('cultivation', liveHero, liveCombatPower);
  openDialog(featureDialog);
}

document.querySelector('#open-cultivation-hud').addEventListener('click', openCultivationSheet);

const advanceMessages = {
  'max-tier': 'Đã đến mốc Trúc Cơ tầng 1 của bản thử.',
  'need-progress': 'Cần đạt 100% tu vi để tiến cảnh.',
  'need-stability': 'Cần hoàn thành bài ổn định căn cơ.',
  'need-story': 'Cần hoàn thành mốc chính tuyến trước khi đột phá.',
  'need-pill': 'Cần một Trúc Cơ Đan để đột phá.',
  'need-result': 'Cần chọn kết quả đột phá để thử.',
  'breakthrough-failed': 'Đột phá thất bại. Đã dùng 1 Trúc Cơ Đan và giữ nguyên tu vi.',
  advanced: 'Đã tiến cảnh.',
  breakthrough: 'Đã đột phá lên Trúc Cơ tầng 1.'
};

function refreshHeroHud(noticeOptions) {
  showHero(liveHero, calculateCombatPower(player.stats), noticeOptions);
}

const progressionAdminButton = document.querySelector('#open-progression-admin');
progressionAdminButton.hidden = new URLSearchParams(location.search).get('debug') !== '1';
progressionDebugDialog = bindProgressionDebug({
  adminButton: progressionAdminButton,
  tiers: [mortalTier,...cultivationTiers],
  openDialog: dialog => {
    if (featureDialog.open) featureDialog.close();
    openDialog(dialog);
  },
  getHero: () => game && !pendingMap ? liveHero : undefined,
  getCombatPower: calculateCombatPower,
  getSpiritRootView,
  changeSpiritRoots(action, id) {
    const activePlayer = game && !pendingMap && liveHero?.player;
    if (!activePlayer) return false;
    if (action === 'reset') {
      if (!activePlayer.testSpiritRoots) return false;
      activePlayer.setTestSpiritRoots();
      return true;
    }
    if (action === 'roll') {
      activePlayer.setTestSpiritRoots(rollSpiritRoots());
      return true;
    }
    if (!getSpiritRoot(id)) return false;
    const {rootIds} = getSpiritRootView(activePlayer).profile;
    let updated;
    if (action === 'add' && !rootIds.includes(id)) updated = [...rootIds, id];
    if (action === 'remove' && rootIds.includes(id)) updated = rootIds.filter(rootId => rootId !== id);
    if (!updated) return false;
    activePlayer.setTestSpiritRoots(createSpiritRootProfile({awakened:true, rootIds:updated}));
    return true;
  },
  selectTier(id) {
    const tier = id === mortalTier.id ? mortalTier : cultivationTiers.find(tier => tier.id === id);
    if (!tier || !applyPlayerTier(liveHero, tier)) return false;
    player.cultivation.progress = 0;
    refreshQuestTracker();
    refreshHeroHud();
    return true;
  },
  setProgress(progress) {
    player.cultivation.progress = Math.min(1, Math.max(0, progress));
    refreshHeroHud();
  },
  attemptAdvance(breakthroughSucceeded) {
    const result = advanceCultivation(liveHero, {stabilized:true, storyReady:true, breakthroughSucceeded});
    refreshQuestTracker();
    refreshHeroHud();
    return advanceMessages[result];
  },
  grantPill() {
    player.cultivation.breakthroughPills++;
  },
  grantMaterials() {
    const materials = equipmentMaterials.filter(({id}) => ![refinementMaterialId, enhancementMetalId, enhancementProtectionId].includes(id));
    addCraftMaterials(player.equipment, Object.fromEntries(materials.map(({id}) => [id, 30])));
  },
  grantEnhancementMaterials() {
    addCraftMaterials(player.equipment, {frost:30, [enhancementMetalId]:30, [enhancementProtectionId]:5});
    grantSpiritStones(player, 500);
  },
  grantRefinementMaterial() {
    addCraftMaterials(player.equipment, {[refinementMaterialId]:1});
  },
  forgeBoosters,
  grantForgeBooster(id) {
    if (forgeBoosters.some(booster => booster.id === id)) addCraftMaterials(player.equipment, {[id]:1});
  },
  getForgeTestRoll: () => forgeTestRoll,
  setForgeTestRoll(mode) {
    if (['natural', 'success', 'failure'].includes(mode)) forgeTestRoll = mode;
  },
  grantEquipment(itemIds) {
    const {inventory} = player.equipment;
    const newItems = itemIds.filter(id => getEquipmentItem(id) && !inventory.includes(id));
    inventory.push(...newItems);
    return newItems.length;
  },
  refill() {
    if (liveHero.hp === 0 && game.retry) {
      game.retry();
      return;
    }
    const {maxHp, maxQi, maxStamina} = player.stats;
    Object.assign(liveHero, {hp:maxHp, qi:maxQi, stamina:maxStamina});
    refreshHeroHud();
  }
});

minimapButton.addEventListener('click', () => {
  setText(mapZone, maps.get(activeMap)?.name ?? 'Chọn khu vực chơi');
  yardDestination = activeTraining?.step === 'lesson-map' && activeMap === 'tong-mon'
    ? chapterDestinationFor(game)?.('lesson-map') : undefined;
  yardMarker.hidden = !yardDestination;
  setText(mapRouteHint, yardMarker.hidden ? routeHint : 'Bấm dấu Sân Kiếm để nhân vật tự chạy tới gặp Kiếm sư Hứa An.');
  openDialog(mapDialog);
  if (liveHero) minimap.draw(liveHero, true);
});
yardMarker.addEventListener('click', () => {
  if (activeTraining?.step !== 'lesson-map' || activeMap !== 'tong-mon') return;
  mapDialog.close();
  onTrainingAction('lesson-map');
  followMainRoute();
});
mapOverview.addEventListener('click',async event=>{
  if(!mapDialog.open || pendingMap || !game?.goTo) return;
  const point=minimap.pointOnOverview(event.clientX,event.clientY);
  if(!point) return;
  const activeGame=game, token=Symbol();
  mapRouteRequest=token;
  setText(mapRouteHint,'Đang tìm đường…');
  const found=await activeGame.goTo(point.x,point.y);
  if(mapRouteRequest!==token || game!==activeGame || !mapDialog.open) return;
  mapRouteRequest=undefined;
  if(!found){
    setText(mapRouteHint,'Không tìm thấy lối tới điểm này.');
    return;
  }
  input.clear();
  mapDialog.close();
});
mapDialog.addEventListener('close',()=>{
  if(!mapDialog.open && mapRouteRequest){
    mapRouteRequest=undefined;
    game?.cancelRun?.();
  }
});
for (const button of shortcuts.querySelectorAll('[data-hud-page]')) {
  button.addEventListener('click', () => {
    if (!liveHero) return;
    showFeature(button.dataset.hudPage, liveHero, liveCombatPower);
    openDialog(featureDialog);
  });
}
for (const button of document.querySelectorAll('[data-open-chapter-journal]')) {
  button.addEventListener('click', () => {
    if (!liveHero || pendingMap) return;
    showFeature('quests', liveHero, liveCombatPower);
    if (!featureDialog.open) openDialog(featureDialog);
  });
}
mainQuestButton.addEventListener('click', () => {
  if (!player || pendingMap) return;
  const state=(player.journeys ??= {})['tong-mon'] ??= {};
  if (!state.guided) {
    state.guided=true;
    hud.onChapterProgress();
  }
  const {step:id,targetMap:map,title} = chapterOneView(player);
  nextMainRoute=undefined;
  routeFromQuestTracker(mainQuestButton, {id,map,title});
});
sideQuestButton.addEventListener('click', () => {
  if (sideQuest && !pendingMap) routeFromQuestTracker(sideQuestButton, sideQuest);
});

function routeFromQuestTracker(button, quest) {
  void goToChapterObjective(quest).then(result => {
    if (typeof result === 'string' && !chapterRoute) setChapterRouteNotice(result);
  });
  button.blur();
}
featureDialog.addEventListener('close', () => {
  if (featureDialog.open || !chapterRoute || chapterRoute.walking || chapterRoute.loadingMap || !chapterRoute.fromJournal) return;
  game?.cancelRun?.();
  clearChapterRoute('Đã dừng dẫn đường.');
});
const settings = bindSettings(document.querySelector('#settings-button'), settingsDialog, openDialog,
  document.querySelector('.controls'));

/* Điều khiển chuột (chọn trong Cài đặt): chuột phải chạy tới chỗ bấm, chuột trái khoá người chơi / quái
   được bấm trúng. Kỹ năng và lướt dùng phím, theo hướng nhân vật đang đi. */
function canvasPixels(event) {
  const rect = view.getBoundingClientRect();
  let scaleX = view.width / rect.width, scaleY = view.height / rect.height, left = rect.left, top = rect.top;
  if (getComputedStyle(view).objectFit === 'contain') {           // khung hình có viền đen hai bên
    const scale = Math.max(scaleX, scaleY);
    left += (rect.width - view.width / scale) / 2;
    top += (rect.height - view.height / scale) / 2;
    scaleX = scaleY = scale;
  }
  const x = (event.clientX - left) * scaleX, y = (event.clientY - top) * scaleY;
  if (x >= 0 && x < view.width && y >= 0 && y < view.height) return {x, y};
}
view.closest('.game-shell').addEventListener('contextmenu', event => {
  if (!event.target.matches('#account-dialog input, #character-creation-dialog input')) event.preventDefault();
});
view.addEventListener('pointermove', event => {
  if (event.pointerType !== 'touch') mousePoint = canvasPixels(event);
});
view.addEventListener('pointerleave', () => { mousePoint = undefined; });
view.addEventListener('pointerdown', async event => {
  if (!game || pendingMap || advancingCultivation || isDialogOpen() || !liveHero) return;
  const pixels = canvasPixels(event);
  const point = pixels && game.pointAt(pixels.x, pixels.y);
  if (aimedSkill && event.button === 0) {
    event.preventDefault();
    const center = point && groundPoint(game.world, point);
    if (!center) return;
    const accepted = skillCasting.castSkill(liveHero, aimedSkill, skill => castPracticeSkill(skill, center));
    if (accepted) clearSkillAim();
    return;
  }
  if (event.button === 0 && point && game.world.touchSpiritStone?.(point.x, point.y)) {
    event.preventDefault();
    return;
  }
  if (settings.controlMode() !== 'mouse' || event.pointerType === 'touch' || !point) return;
  event.preventDefault();
  if (event.button === 2) {
    const activeGame = game;
    if (!await activeGame.goTo?.(point.x, point.y) && game === activeGame) showStatus('Không có lối tới chỗ này');
  } else if (event.button === 0) game.pick?.(point.x, point.y);    // chuột trái chỉ để khoá; đánh bằng phím kỹ năng
});

// Đóng hộp thoại trả focus về nút đã mở nó (minimap, nút HUD); bỏ focus đó để Space/Enter/Q tiếp tục điều khiển nhân vật.
document.addEventListener('close', () => {
  const active = document.activeElement;
  if (active instanceof HTMLButtonElement && !active.closest('dialog[open]')) active.blur();
}, true);

for (const dialog of [mapDialog, featureDialog]) {
  dialog.querySelector('.hud-dialog-close').addEventListener('click', () => dialog.close());
}
targetButton.addEventListener('click', () => {
  if (!pendingMap) game?.target?.();
  targetButton.blur();
});
retryEncounter.addEventListener('click', () => {
  if (!pendingMap) game?.retry?.();
  retryEncounter.blur();
});
hud.interactButton.addEventListener('click', () => {
  if (!pendingMap) game?.interact?.();
  hud.interactButton.blur();
});

function rememberMapInUrl(id, replace = false) {
  if (location.hash === '#' + id) return;
  try {
    if (replace) history.replaceState(null, '', '#' + id);
    else history.pushState(null, '', '#' + id);
  } catch (error) {
    // An embedded preview can restrict history updates while the game is still playable.
    if (error.name !== 'SecurityError') throw error;
  }
}

function setChapterRouteNotice(message) {
  const field = hud.journeyRouteStatus;
  setText(field, message);
  field.hidden = !message;
}

function showMapLoadError(id, route, phase, error) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'Thử lại';
  button.addEventListener('click', async () => {
    if (pendingMap) return;
    if (route && hasChapterObjective(route.id, id)) {
      const result = await goToChapterObjective(route);
      if (typeof result === 'string' && !chapterRoute) setChapterRouteNotice(result);
    } else if (await showMap(id)) {
      rememberMapInUrl(id);
    }
  });
  const reload = document.createElement('button');
  reload.type = 'button';
  reload.textContent = 'Tải lại trang';
  reload.addEventListener('click', () => location.reload());
  const details = document.createElement('small');
  details.textContent = `${phase} · ${error?.message ?? String(error)}`;
  loadError.replaceChildren(`Chưa thể tải ${maps.get(id).name}. `, button, reload, details);
  loadError.hidden = false;
}

function clearChapterRoute(message = '') {
  chapterRoute = undefined;
  setChapterRouteNotice(message);
}

const chapterDestinationFor = scene => scene?.world.chapterDestination ?? scene?.chapterDestination;
const trackedChapterWorkFor = scene => scene?.world.trackedChapterWork?.() ?? scene?.trackedChapterWork?.();

function refreshQuestTracker() {
  const chapter = chapterDestinationFor(game) || activeMap === retreatMapId ? chapterOneView(player) : undefined;
  queueMainRoute(chapter);
  showTrainingPrompt(chapter);
  mainQuestButton.disabled = !chapter || chapter.step === 'complete';
  setText(mainQuestTitle, chapter?.title ?? '');
  if (activeMap === retreatMapId) setText(hud.journeyObjective, chapter?.objective ?? '');
  const tutorial = chapter && chapter.step === chapter.tutorial?.step;
  mainQuestProgress.hidden = !tutorial;
  if (tutorial) setText(mainQuestProgress, 'Nhập môn');

  const work = chapter?.work ?? [];
  trackedQuestId = trackedChapterWorkFor(game);
  sideQuest = work.find(job => job.id === trackedQuestId) ?? work.find(job => job.accepted && job.map === activeMap) ??
    work.find(job => job.accepted) ?? work.find(job => job.map === activeMap) ?? work[0];
  sideQuestCard.hidden = !sideQuest;
  if (!sideQuest) return;
  setText(sideQuestTitle, sideQuest.title);
  sideQuestButton.title = sideQuest.objective;
  sideQuestCount.hidden = work.length <= 1;
  if (work.length > 1) {
    setText(sideQuestCount, `+${work.length - 1}`);
    sideQuestCount.title = `Còn ${work.length - 1} nhiệm vụ phụ trong nhật ký`;
  }
  refreshSideQuestDetail();
}

function refreshSideQuestDetail() {
  if (!sideQuest) return;
  const progress = game?.world.chapterWorkProgress?.(sideQuest.id);
  const status = sideQuest.accepted ? 'Đang thực hiện' : sideQuest.map === 'tong-mon' ? 'Có thể nhận' : 'Có thể làm';
  setText(sideQuestDetail, progress ?? `${status} · ${sideQuest.contact}`);
}

function checkChapterArrival() {
  if (!chapterRoute?.walking || pendingMap || !liveHero) return;
  const {id,map,point,title,end,onArrival} = chapterRoute;
  if (liveHero.destination === end && end) return;
  const reachedEnd = !end || (liveHero.x === end.x && liveHero.y === end.y);
  const arrived = activeMap === map && liveHero.hp > 0 && !liveHero.destination && reachedEnd &&
    Math.hypot(liveHero.x - point.x, liveHero.y - point.y) < point.radius;
  if (!arrived) return clearChapterRoute('Đã dừng dẫn đường.');
  if ((point.npcId || onArrival) && (document.hidden || isDialogOpen())) return;
  clearChapterRoute(`Đã đến · ${title}`);
  if (onArrival) onArrival();
  else if (point.npcId && hasChapterObjective(id, map) && !['lesson-receive-sword','lesson-smith-supplies'].includes(id)) game.world.openChapterDialogue?.(id);
}

function hasChapterObjective(id, map) {
  const current = chapterOneView(player);
  return (id === cultivationDestination.id && map === cultivationDestination.map) ||
    (current.tutorial?.step === id && current.tutorial.map === map) || (current.step === id && current.targetMap === map && id !== 'complete') ||
    current.work.some(job => job.id === id && job.map === map);
}

async function goToChapterObjective({id,map,title}) {
  if (!liveHero || pendingMap || !maps.has(map)) return 'Đang tải bản đồ. Hãy thử lại sau.';
  if (!hasChapterObjective(id, map)) return 'Nhiệm vụ này hiện chưa thể dẫn đường.';
  if (liveHero.hp <= 0) return 'Hồi sinh để tiếp tục dẫn đường.';
  const current=chapterOneView(player);
  if (id === 'lesson-retreat-practice' && current.step === id) {
    if (featureDialog.open) featureDialog.close();
    if (activeMap === retreatMapId) return hud.openRetreatPractice();
    if (!await showMap(retreatMapId)) return 'Chưa thể vào Linh Trì.';
    rememberMapInUrl(retreatMapId);
    return true;
  }
  if (activeMap === retreatMapId && id === 'cultivate-tier' && current.step === id) {
    if (featureDialog.open) featureDialog.close();
    return hud.openRetreatPractice();
  }
  if (current.step===id && current.page) {
    if (current.page==='map') {
      if (featureDialog.open) featureDialog.close();
      minimapButton.click();
    } else {
      showFeature(current.page,liveHero,liveCombatPower);
      if (!featureDialog.open) openDialog(featureDialog);
    }
    return true;
  }
  clearSkillAim();
  const route = {id,map,title,fromJournal:featureDialog.open,
    loadingMap:activeMap !== map || !chapterDestinationFor(game) || !loadError.hidden};
  chapterRoute = route;
  game?.cancelRun?.();
  setChapterRouteNotice(`Đang tìm đường · ${title}`);
  const fail = message => {
    if (chapterRoute === route) clearChapterRoute(message);
    return message;
  };
  if (route.loadingMap) {
    if (!await showMap(map, route)) return fail(`Chưa thể đến ${maps.get(map).name}.`);
    if (chapterRoute !== route) return false;
    rememberMapInUrl(map);
    if (!hasChapterObjective(id, map)) return fail('Nhiệm vụ đã chuyển bước. Bấm mục tiêu mới để dẫn đường.');
  }
  const getDestination = chapterDestinationFor(game);
  if (!getDestination) return fail('Bản đồ chưa tải dữ liệu dẫn đường. Tải lại game để cập nhật.');
  const point = getDestination(id);
  if (!point) return fail(`Chưa có điểm dẫn đường cho ${title}.`);
  const found = await game.goTo(point.x, point.y, {arrivalRadius:point.radius}).catch(error => {
    console.error(error);
    return false;
  });
  if (chapterRoute !== route) return false;
  if (!found) return fail('Không tìm thấy lối tới điểm nhiệm vụ.');
  Object.assign(route, {point,walking:true,end:liveHero.destination});
  refreshQuestTracker();
  input.clear();
  if (featureDialog.open) featureDialog.close();
  setChapterRouteNotice(`Đang dẫn đường · ${title}`);
  checkChapterArrival();
  return true;
}

for (const [id, info] of maps) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.map = id;
  button.textContent = info.name;
  button.setAttribute('aria-pressed', 'false');
  button.addEventListener('click', async () => {
    mapDialog.close();
    // Return keyboard shortcuts to the game after making a selection.
    if (document.activeElement === button) button.blur();
    if (await showMap(id)) rememberMapInUrl(id);
  });
  switcher.append(button);
}

hud.travelToMap = async id => {
  if (!game || !liveHero || liveHero.hp <= 0 || pendingMap || isDialogOpen()) return;
  if (await showMap(id)) {
    rememberMapInUrl(id);
    if (id === retreatMapId) onTrainingAction('lesson-retreat-entrance');
  }
};

async function showMap(id, route) {
  if (playBlocked) return;
  if (onlineAccount && game && id!==activeMap && (wasEligible || onlinePractice?.view.active)) {
    wasEligible=false;
    void accounts.play('stop');
  }
  const map = maps.get(id);
  if (!player || !map) return;
  if (map.canEnter && !map.canEnter(player)) {
    showStatus(map.lockedMessage);
    setChapterRouteNotice(map.lockedMessage);
    return false;
  }
  if (id === pendingMap) return;
  if (id === activeMap && game && !pendingMap && loadError.hidden && (!route || chapterDestinationFor(game))) return true;
  if (!onlineAccount && !pendingMap) saveGuestJourney();
  mapRouteRequest=undefined;
  clearSkillAim();
  if (route !== chapterRoute || !route) clearChapterRoute();
  game?.cancelRun?.();
  game?.stopMeditation();
  game?.blur();
  input.clear();
  if (mapDialog.open) mapDialog.close();
  if (progressionDebugDialog?.open) progressionDebugDialog.close();
  if (featureDialog.open) featureDialog.close();
  if (questDialogue.open) questDialogue.close();
  const token = ++request;
  const loadModule = () => map.load().catch(error => {
    if (token !== request) throw error;
    return map.load();
  });
  const files = {...swordsmanFiles, ...map.assets};
  const total = Object.keys(files).length + 1;
  let loaded = 0;
  const markLoaded = () => {
    if (token === request && pendingMap === id) mapTransition.setProgress(80 * ++loaded / total);
  };
  pendingMap = id;
  loadError.hidden = true;
  view.setAttribute('aria-busy', 'true');
  if (!game) showStatus('Đang tải bản đồ…');
  const covered = mapTransition.start(map.name, Boolean(game));
  let phase = 'Tải dữ liệu';

  try {
    const [module, atlases] = await Promise.all([
      loadModule().then(module => { markLoaded(); return module; }),
      loadAtlases(files, markLoaded),
      covered
    ]);
    if (token !== request) return;
    phase = 'Khởi tạo bản đồ';
    mapTransition.prepare();
    if (!document.hidden) {
      // Yield before synchronous world creation so the preparation stage can paint.
      await new Promise(resolve => setTimeout(resolve, 0));
      if (token !== request) return;
    }
    input.clear();
    if (map.highRes && activeMap !== id) {
      detailLimit = maximumDetailWidth;
    }
    setResolution(id);
    const nextGame = module.createSession
      ? module.createSession(ctx, atlases, input, hud, reducedEffects, player)
      : createGame(ctx, module.createMap(ctx, atlases, player), atlases, input, hud, reducedEffects, player);
    const nextPath = supportsPracticePath(nextGame, practicePath) ? practicePath : 'sword';
    try {
      showTarget(null);
      if (initialPosition?.map === id) nextGame.restorePosition(initialPosition.x, initialPosition.y);
      else if (id === defaultMap && activeMap === retreatMapId) {
        nextGame.restorePosition(retreatEntrance.x, retreatEntrance.y + 22);
      }
      nextGame.setPracticePath?.(nextPath);
      nextGame.start();
      phase = 'Vẽ bản đồ nhỏ';
      minimap.setWorld(nextGame.world);
      if (liveHero) minimap.draw(liveHero, false);
    } catch (error) {
      nextGame.dispose?.();
      throw error;
    }
    phase = 'Vào bản đồ';
    game?.dispose?.();
    game = nextGame;
    if (practicePath !== nextPath) {
      showPracticePath(nextPath);
      if (liveHero) showSkillHotbar(liveHero);
    }
    if (activeMap === retreatMapId && id !== retreatMapId) {
      lastMainRouteKey = undefined;
      nextMainRoute = undefined;
    }
    activeMap = id;
    refreshQuestTracker();
    initialPosition = undefined;
    presence.setMap(id);
    resetFrameSampling();
    view.classList.toggle('pixelated-map', Boolean(map.highRes));
    mapName.textContent = map.name;
    wakeLocation();
    setText(minimapTitle, map.name);
    showStatus(status.textContent);
    playerPanel.hidden = false;
    mapHud.hidden = false;
    shortcuts.hidden = false;
    targetButton.hidden = !nextGame.target;
    hud.journey.hidden = !nextGame.interact;
    if (!nextGame.interact) hud.interactButton.hidden = true;
    view.setAttribute('aria-label', map.name + '. Dùng WASD hoặc phím mũi tên để di chuyển.');
    for (const button of switcher.children) {
      button.setAttribute('aria-pressed', String(button.dataset.map === id));
    }
    mapTransition.finish(true);
    return true;
  } catch (error) {
    if (token !== request) return;
    await covered;
    if (token !== request) return;
    console.error(`Không thể mở bản đồ ${id} · ${phase}`, error);
    if (game) setResolution(activeMap);
    mapHud.hidden = false;
    if (!activeMap) setText(minimapTitle, 'Bản đồ');
    showMapLoadError(id, route, phase, error);
    if (!game) showStatus('Lỗi tải bản đồ');
    mapTransition.finish(false);
  } finally {
    if (token === request) {
      pendingMap = undefined;
      view.removeAttribute('aria-busy');
    }
  }
}

async function showMapFromHash() {
  if (!player) return;
  const hash = location.hash.slice(1);
  // Tài khoản online: lần vào đầu tiên theo vị trí máy chủ đã lưu, không tin địa chỉ #bản-đồ (có thể cũ hoặc bị sửa tay).
  const fromServer = onlineAccount && !activeMap;
  const id = !fromServer && maps.has(hash) ? hash : initialPosition?.map ?? defaultMap;
  const map = maps.get(id);
  if (map.canEnter && !map.canEnter(player)) {
    if (!activeMap && !await showMap(defaultMap)) return;
    rememberMapInUrl(activeMap, true);
    showStatus(map.lockedMessage);
    setChapterRouteNotice(map.lockedMessage);
    return;
  }
  if (await showMap(id) && fromServer) rememberMapInUrl(id, true);
}

function saveGuestJourney() {
  if (onlineAccount || !player?.journeys?.['tong-mon'] || !liveHero || !activeMap) return;
  const {tier,cultivation,journeys,currency,equipment} = snapshotPlayer(player);
  savePlayerData('journey', player, {tier,cultivation,journeys,currency,equipment});
}

let lastAnimationFrame = performance.now();
let skipFrameSample = true;
let lastHiddenTick;
let lastPracticeSave = 0;

function resetFrameSampling() {
  lastAnimationFrame = performance.now();
  skipFrameSample = true;
  slowFrames = 0;
}

function tick(now) {
  if (playBlocked) return;
  const hidden = document.hidden;
  const previousHiddenTick = lastHiddenTick;
  lastHiddenTick = hidden ? now : undefined;
  try {
    if (previousHiddenTick !== undefined && game) {
      // Background timers can be delayed. Process elapsed time with the usual collision steps.
      let cursor = previousHiddenTick;
      while (cursor < now && liveHero?.destination) {
        const step = Math.min(50, now - cursor);
        game.advance(step / 1000);
        cursor += step;
      }
      // Movement steps already include ambient effects and restoration.
      game.advanceAmbient(Math.max(0,now-cursor)/1000);
    }
    // Game online: mở bảng chức năng không dừng thế giới, cảnh phía sau vẫn chạy và được vẽ liên tục.
    if (!hidden) {
      if (onlineAccount && player && applyWolfReward(player, presence.wolfReward())) hud.onChapterProgress();
      syncOnlinePractice();
      game?.frame(now, previousHiddenTick !== undefined);
      if (!onlineAccount && atCultivationSeat() && liveHero.meditating && now-lastPracticeSave >= 5000) {
        lastPracticeSave = now;
        saveGuestJourney();
      }
      if (trackedQuestId !== trackedChapterWorkFor(game)) refreshQuestTracker();
      else refreshSideQuestDetail();
    }
    if (aimedSkill && liveHero?.hp <= 0) clearSkillAim();
    checkChapterArrival();
    if (!hidden) followMainRoute();
  } catch (error) {
    console.error(error);
    game?.cancelRun?.();
    game?.dispose?.();
    game = undefined;
    clearChapterRoute();
    loadError.textContent = 'Trò chơi gặp lỗi. Mở Bản đồ để tải lại.';
    loadError.hidden = false;
  }
}

function frame(now) {
  const elapsed = now-lastAnimationFrame;
  if (!skipFrameSample && !document.hidden && game && maps.get(activeMap)?.highRes &&
      !pendingMap && !isDialogOpen() && view.width>detailFloor) {
    // Sustained stalls count even when the visible game falls below 11 FPS.
    if (elapsed>26) slowFrames += elapsed>=90 ? 3 : 1;
    else slowFrames = Math.max(0,slowFrames-1);
    if (slowFrames>=9) {
      detailLimit = Math.max(detailFloor,view.width-320);
      slowFrames = 0;
      setResolution(activeMap);
    }
  } else {
    slowFrames = 0;
  }
  skipFrameSample = false;
  lastAnimationFrame = now;
  tick(now);
  if (mapDialog.open && !yardMarker.hidden) {
    const position = minimap.overviewPosition(yardDestination);
    if (position) {
      const space = yardMarker.parentElement.getBoundingClientRect();
      yardMarker.style.left = `${position.x-space.left}px`;
      yardMarker.style.top = `${position.y-space.top}px`;
    }
  }
  updateTrainingPointer();
  requestAnimationFrame(frame);
}

document.addEventListener('visibilitychange', () => {
  resetFrameSampling();
  if (document.hidden) {
    if (!pendingMap) saveGuestJourney();
    input.clear();
    game?.blur();
    lastHiddenTick = lastAnimationFrame;
  } else {
    tick(lastAnimationFrame);
  }
});
window.addEventListener('pagehide', () => {
  if (activeMap === retreatMapId) saveGuestJourney();
});
window.addEventListener('hashchange', showMapFromHash);
window.addEventListener('popstate', showMapFromHash);
resizeMap();
if (typeof ResizeObserver !== 'undefined') new ResizeObserver(resizeMap).observe(view);
window.addEventListener('resize', resizeMap);
const accounts = bindAccounts(accountDialog, document.querySelector('#account-button'), () => {
  if (game && liveHero && !pendingMap) {
    const {x,y} = liveHero;
    const snapshot=snapshotPlayer(player,{map:activeMap,x,y});
    const {initiation,breakthroughPills}=snapshot.cultivation;
    snapshot.cultivation={breakthroughPills,initiation:{learned:initiation.learned,element:initiation.element}};
    return snapshot;
  }
},openDialog,{
  onPlay:applyOnlinePractice,
  onBlocked() {
    playBlocked=true;
    input.clear();
    presence.suspend();
    for (const dialog of document.querySelectorAll('dialog[open]')) if (dialog!==accountDialog) dialog.close();
  }
});
saveProgressNow = accounts.saveNow;
const chooseCharacter = bindCharacterCreation(characterCreationDialog, openDialog);
accounts.init().then(async ({account, offline}) => {
  if (offline) {
    const guest = readPlayerData('journey', startingCharacter);
    ({player} = restorePlayer({
      ...guest,
      skills:readPlayerData('skills', startingCharacter),
      spiritRoots:readPlayerData('spirit-roots', startingCharacter)
    }, undefined, {
      onSpiritRootsAwakened:profile => {
        savePlayerData('spirit-roots', startingCharacter, profile);
        refreshQuestTracker();
      }
    }));
  } else if (account) {
    onlineAccount = account;
    playBlocked=false;
    presence.configurePlay({session:account.session,tab:accounts.tab}, accounts.acceptPlay, accounts.loseControl);
    const appearance = account.character ?? await chooseCharacter(accounts.createCharacter, accounts.signOut);
    const restored = restorePlayer(account.progress, undefined, {
      character:playerCharacter(appearance),
      onSpiritRootsAwakened:() => {
        refreshQuestTracker();
        void saveProgressNow();
      }
    });
    player = restored.player;
    applyOnlinePractice(onlinePractice?.view);
    initialPosition = restored.location;
  }
  if (!player) return;
  if (onlinePractice?.view.active && onlineAccount) {
    resumingPractice=true;
    try {
      await showMapFromHash();
      if (atCultivationSeat() && game.toggleMeditation()) {
        liveHero.cultivationIntent = true;
        wasEligible = false;
      } else await accounts.play('stop');
    } finally { resumingPractice=false; }
  } else await showMapFromHash();
  rewards.scan(player);
}).catch(error => {
  console.error(error);
  showStatus('Lỗi tải nhân vật');
  loadError.textContent = 'Chưa thể tải nhân vật. Hãy tải lại trang để thử lại.';
  loadError.hidden = false;
});
setInterval(() => rewards.scan(player), 120);
requestAnimationFrame(frame);
setInterval(() => {
  const now = performance.now();
  if (now-lastAnimationFrame >= 100) tick(now);
}, 33);
