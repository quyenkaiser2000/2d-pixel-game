import {bindGuide} from './ui/material-guide.js';
import {marketItem} from './characters/market.js';
import {itemName,openItemDetail,closeItemDetail} from './ui/item-detail.js';
import {itemPoints} from './maps/harvest-sites.js';
import {tideId,tideProtectionMs} from './maps/tran-uyen/event.js';
import {bindTide} from './ui/tran-uyen.js';
import {bindPetHud} from './ui/pet-hud.js';
import {canChooseDao} from './skills/sword-dao.js';
import {bindDaoMeter} from './ui/dao-meter.js';
import {bindMarket} from './ui/market.js';
import {bindRankings} from './ui/ranking.js';
import {bindSocial} from './ui/social.js';
import { cultivationBaseStats } from './characters/spirit-root-stats.js';
import {bindArtifactSlot} from './ui/artifact-badge.js';
import {activeArtifact,canUseArtifact,getFlightGear} from './characters/artifact-catalog.js';
import {artifactSkill} from './skills/artifact-combat.js';
import {applyArtifact} from './characters/artifacts.js';
import {kunBranch,kunMountIds} from './characters/kun.js';
import {travelPoint,atTravelPoint} from './maps/travel.js';
import {catchUpHiddenWalk} from './engine/hidden-catch-up.js';
import {bindHuntSettings, poolClosedText, showPoolReport, showRetreatReport} from './ui/phase-two.js';
import {isStaleCodeError, staleCodeMessage} from './ui/stale-code.js';
import {canAutoReload, newerBuildAvailable, reloadInto, takeResume} from './net/build-check.js';
import {bindDungeonFollow} from './ui/dungeon-follow.js';
import {createAutoCombat} from './engine/auto-combat.js';
import {createPracticeKeeper} from './engine/practice-keeper.js';
import {bindAlchemist} from './ui/alchemist.js';
import {handleOrder} from './characters/alchemy-service.js';
import {nearDanElder} from './maps/tong-mon/layout.js';
import {learnAlchemy, manageFurnace, alchemistTrial, promoteAlchemist, brewMessage, brewPill, gatherAlchemyHerb, herbHarvestCooldown} from './characters/alchemy.js';
import {supplyEffectBase,supplyRestoreShare} from './characters/field-supplies.js';
import {herbs, interactionRadius, spiritStone, trainingLocations} from './maps/tong-mon/layout.js';
import {kunFiles,tigerFiles,conMount,craneMounts,isCrane,isMounted,mountArtFiles} from './characters/mounts.js';
import {loadMountArt,mountArtKeys} from './characters/mount-art.js';
import {loadCostumeArt,ownCostumeFiles,riderFiles} from './characters/costume-art.js';
import {kunReady} from './characters/kun-art.js';
import {tigerReady} from './characters/tiger-loader.js';
import {isTiger} from './characters/mounts.js';
import {craneFood,craneFlockBounds,craneFlockGuide,craneMap,craneCaptureRange,craneCaptureMs,craneFlightMs,craneFlightPosition,craneProfile,craneSites,craneJourney} from './characters/crane.js';
import {preloadConPair} from './characters/con-pair-art.js';
import {claimRetreat, leavePool, poolLeft, poolQuota, practiceSpan, remaining, sameDay} from './characters/offline-retreat.js';
import {featureLevels, maxRealmLevel, milestoneLevels, milestones, realmLevel} from './characters/realm.js';
import {carvePattern, daoBarId, daoGrade, fusionOf, fusionShare, heartTrial, inFoundation, pendingPatterns} from './characters/dao-co.js';
import {settleFusion, startFusion} from './characters/dao-fusion.js';
import {raiseRootGrade} from './characters/root-grade.js';
import {choosePills,showRiteResult} from './ui/advance.js';
import { advancePreview,advanceFromPractice, allCultivationRootsFull, canPracticeAdvance, cultivationTick, formatCultivationPercent, practiceAdvancePlan, qiRefiningRealm, selectCultivationElement, startCultivationStone } from './characters/intro-cultivation.js';
import { applyWolfReward } from './characters/wolf-reward.js';
import { createTrainingPointer, visibleTrainingControl } from './ui/training-pointer.js';
import { bindAwakeningNotice, bindQuietSeat } from './ui/awakening.js';
import {failureTime,gatherTime,prepareRite,releaseTime} from './effects/breakthrough.js';
import { heardHit, loadBank, playCombatCue, setEar, unlockCombatAudio } from './effects/combat-sound.js';
import {createWorldSound} from './effects/world-sound.js';
import {music} from './engine/music.js';
import {bindSoundSettings} from './ui/sound-settings.js';
import { bodyBook, bodySkills } from './skills/body-combat.js';
import { directionFromVector, directions } from './characters/directions.js';
import {defaultAnimal,mountStableSlots,groundBranches,groundByMount,groundByKind,groundBySite} from './characters/mount-stable.js';
import { nearestInArea, safeMaps } from './net/pvp-rules.js';
import {sharedPveMaps} from './maps/shared-pve.js';
import { createDeathScreen } from './ui/death-screen.js';
import { bindSettings } from './ui/settings.js';
import { graphics, createPaintGate, renderSize } from './engine/graphics.js';
import { loadAtlases, releaseImages } from './engine/assets.js';
import { loadGameFont } from './engine/game-font.js';
import { createGame } from './engine/game.js?v=practice-path';
import { presence } from './net/presence.js';
import { createInput } from './engine/input.js';
import {keyBindings, showKeyLabels} from './engine/key-bindings.js';
import { createCameraZoom } from './engine/camera-zoom.js';
import { renderScale, viewWidth, viewHeight } from './engine/pixels.js';
import { swordsmanFiles } from './characters/atlas.js';
import { advanceCultivation } from './characters/cultivation.js';
import { cultivationTiers, mortalTier, perfectedTier } from './characters/cultivation-tiers.js';
import { grantSpiritStones } from './characters/currency.js';
import { collectEquipmentStats, enhancementMetalId, enhancementProtectionId, equipmentMaterials, getEquipmentItem, refinementMaterialId } from './characters/equipment.js';
import { addCraftMaterials, buyBagSlots, craftEquipment as craftPlayerEquipment, craftEquipmentBatch, decomposeEquipment, forgeBoosters, sellForgedItem } from './characters/equipment-crafting.js';
import { enhanceEquipment as enhancePlayerEquipment } from './characters/equipment-enhancement.js';
import { applyEquipment, applyPlayerTier, clampPlayerResources, playerCharacter, playerStats, refreshPlayerStats, startingCharacter } from './characters/player.js';
import { restorePlayer, snapshotPlayer } from './characters/player-save.js';
import { isCharacterSkin } from './characters/appearance.js';
import { awakenConvergence, createSpiritRootProfile, getSpiritRoot, rollSpiritRoots, unlockSpiritRoot, withPrimarySpiritRoot } from './characters/spirit-roots.js';
import {createTowerClient} from './tower/client.js';
import {domainTrial} from './skills/tuyet-hoc.js';
import {towerKeeper,towerSiteAt} from './tower/site.js';
import { defaultMap, maps } from './maps/index.js';
import {geography} from './maps/trials.js';
import {bindTrialProgress} from './ui/trial-progress.js';
import {bindLocationNotice} from './ui/location-notice.js';
import {cultivationPoints} from './skills/skill-grades.js';
import { dungeons } from './maps/dungeons.js';
import {iceVeinMapId} from './maps/dong-bang-mach/layout.js';
import { canEnterRetreat, retreatEntrance, retreatMapId } from './maps/cultivation-retreat.js';
import { retreatInteraction } from './maps/tieu-vu/interactions.js';
import { trainingForgeRecipe } from './quests/initiation-lessons.js';
import { canCultivateTier, canStartAlchemyTraining, chapterOneKey, chapterOneView, featureUnlocked, recordFeatureControl, recordInitiationLesson, trainingArmorDefense } from './quests/chapter-one.js';
import {totalCombatPower} from './characters/character-power.js';
import { acceptComprehendedSkill, availableSwordStudies, comprehendSwordSkill, learnSwordSkill, swordQiCost, swordStudy } from './skills/sword-study.js';
import { comprehensionJourney, comprehensionRules } from './skills/comprehension.js';
import { foundationValues, isFoundationAction } from './skills/foundation-skills.js';
import { applySwordImpact, attachSwordProofs, takeSwordUpdate } from './skills/sword-practice.js';
import { createSkillCasting } from './skills/skill-casting.js';
import { swordInputWindow } from './skills/sword-motion.js';
import { daoAim, isDaoSkill } from './skills/dao-combat.js';
import { swordArts } from './skills/sword-arts.js';
import { castWithSwordIntent, swordIntent, swordIntentMax, syncSwordIntent, useOnlineSwordIntent } from './skills/sword-intent.js';
import { bindFeatureDialog } from './ui/feature-dialog.js';
import { bindQuestDialogue } from './ui/quest-dialogue.js';
import { bindCharacterPortrait, bindCultivationHud, bindMeter, bindTargetHud, displayedStamina, formatNumber, setText } from './ui/hud.js';
import { createMinimap } from './ui/minimap.js';
import { createBackgroundClock } from './engine/background-clock.js';
import { bindMapTransition } from './ui/map-transition.js';
import { bindMobileFeatureMenu, mobileLandscapeQuery } from './ui/mobile-feature-menu.js';
import { bindMobileFullscreen } from './ui/mobile-fullscreen.js';
import { bindMobileViewport } from './ui/mobile-viewport.js';
import { bindPowerNotice } from './ui/power-notice.js';
import { bindProgressionDebug } from './ui/progression-debug.js';
import { groundPoint } from './skills/ground-aim.js';
import { returnTalisman, talismanBook, talismanSkills } from './skills/talisman.js';
import { bindHotbarPassives, bindSkillHotbar, bindSwordIntent } from './ui/skill-hotbar.js';
import { bindSwordAim } from './ui/sword-aim-input.js';
import {bindMountSupportStatus} from './ui/crane-support-hud.js';
import { bindRewardToasts } from './ui/reward-toasts.js';
import { createOmenNotice } from './ui/omen-notice.js';
import { bindAccounts } from './ui/accounts.js';
import { bindCharacterCreation } from './ui/character-creation.js';
import {bindLootPanel} from './ui/loot-panel.js';
import {bindItemWorkspace} from './ui/item-workspace.js';
import {kheDrillHarvest,nearbyItemPoints,nearTideExchange,tideExchange,relicCounter,isNearItemPoint,relicCounterRange} from './maps/harvest-sites.js';
import {huntCamps,huntLeash,huntSpecies} from './maps/regional-hunts.js';
import {materialIconUrl} from './ui/loot-icons.js';
import {entryRefusal, sceneAt, storyScenes} from './story/scenes.js';
import {lootSources} from './characters/loot-catalog.js';
import { bindDungeons } from './ui/dungeons.js';
import { bindDungeonResult } from './ui/dungeon-result.js';
import { bindWorldBoss } from './ui/world-boss.js';
import { bindDailyPanel } from './ui/daily-panel.js';
import { dailyMapName, dailyUnlocked } from './quests/daily-quests.js';
import { drawEncounters, encounterJourney } from './quests/encounters.js';
import { harvestSites } from './maps/harvest-sites.js';
import { worldBossSchedule } from './maps/bac-minh/boss-schedule.js';
import { kunBoss } from './maps/bac-minh/boss-rules.js';
import { seaMapId } from './maps/bac-minh/layout.js';

const view = document.querySelector('#world');
const ctx = view.getContext('2d', {alpha: false});
const standardWidth = view.width;
const maximumDetailWidth = 2560;
const portrait = matchMedia('(orientation: portrait)');
const reducedEffects = matchMedia('(prefers-reduced-motion: reduce)');
const cameraZoom = createCameraZoom();
const mapTransition = bindMapTransition(document.querySelector('#map-transition'), reducedEffects);
const switcher = document.querySelector('#map-list');
const loadError = document.querySelector('#load-error');
const encounterPanel = document.querySelector('#encounter');
const targetButton = document.querySelector('#target-button');
const retryEncounter = document.querySelector('#retry-encounter');
const showTarget = bindTargetHud(encounterPanel, targetButton, document.querySelector('#encounter-notice'));
const playerPanel = document.querySelector('#player-panel');
const showCharacterPortrait = bindCharacterPortrait(playerPanel);
const artifactSkillButton=document.querySelector('#artifact-skill');
const showArtifactSlot=bindArtifactSlot(artifactSkillButton);
const rewards = bindRewardToasts(document.querySelector('#reward-toasts'), view.closest('.game-shell'));
const mapName = document.querySelector('#hud-map-name');
const placeName = id => maps.get(id)?.name ?? 'Tông Môn';
const status = document.querySelector('#combat-status');
const mapHud = document.querySelector('#hud-navigator');
const minimapButton = document.querySelector('#minimap-button');
const minimapTitle = document.querySelector('#minimap-title');
const mapDialog = document.querySelector('#map-dialog');
const dungeonDialog = document.querySelector('#dungeons-dialog');
const worldBossDialog = document.querySelector('#world-boss-dialog');
const partyInviteDialog = document.querySelector('#party-invite-dialog');
const mapZone = document.querySelector('#map-zone-title');
const mapOverview = document.querySelector('#map-overview');
const mapRouteHint = document.querySelector('#map-route-hint');
const mapTrainingYard = document.querySelector('#training-yard-marker');
const featureDialog = document.querySelector('#feature-dialog');
const mountPanel = featureDialog.querySelector('[data-hud-panel="mounts"]');
const mountButton = document.querySelector('#mount-button');
const featureControls = {
  flightGear:'#hud-shortcuts [data-hud-page="flightGear"]',
  artifacts:'[data-open-artifacts], #hud-shortcuts [data-hud-page="artifacts"]', decompose:'[data-equipment-action="decompose"]', refine:'[data-forge-mode="refine"]',
  skills:'#hud-shortcuts [data-hud-page="skills"]', enhancement:'#hud-shortcuts [data-hud-page="enhancement"]',
  mounts:'#mount-button', achievements:'#achievements-button', appearance:'[data-open-appearance]',
  hunts:'[data-item-open="hunts"]', rewards:'[data-item-open="rewards"]', exchange:'[data-item-open="exchange"]',
  tower:'#tower-button', dungeons:'#dungeons-button, #settings-ice-vein', 'world-boss':'#world-boss-button', daily:'#daily-button, #checkin-button'
};
const questDialogue = document.querySelector('#npc-quest-dialog');
const showQuestDialogue = bindQuestDialogue(questDialogue, openDialog);
const quietSeatDialog = document.querySelector('#quiet-seat-dialog');
const awakeningNotice = document.querySelector('#awakening-notice');
let readingAwakening = false;
let firstRootRite;
const riteNotice = document.querySelector('#cultivation-rite-notice');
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
  if (!featureDialog.open) firstRootRite = undefined;
  if (readingAwakening) {
    awakeningNotice.hidden = false;
    awakeningNotice.querySelector('[data-awakening-view]').focus();
  }
});
const practiceKeeper=createPracticeKeeper(action=>void accounts.play(action));
let guestPracticeFrom=0;
let onlineRootLayers, onlinePractice, resumingPractice=false, playBlocked=false, checkingFull=false;

function projectOnlinePractice() {
  if (!player || !onlinePractice?.view.active) return;
  const {view,at}=onlinePractice;
  // Hết 3 giờ trong ngày thì thanh đứng lại và hỏi máy chủ để chốt.
  const passed=Math.max(0,(performance.now()-at)/1000), limit=view.inPool ? (view.poolRemaining ?? Infinity)/1000 : Infinity;
  const elapsed=Math.min(passed,limit);
  const {progress,stoneTime}=cultivationTick(view.progress,view.stoneTime,elapsed,view.inPool,view.barSeconds);
  player.cultivation.progress=progress;
  player.cultivation.initiation.rootProgress[view.element]=progress;
  growFusion();
  player.cultivation.initiation.stoneTime=stoneTime;
  if ((player.cultivation.progress===1 || passed>=limit) && !checkingFull) {
    checkingFull=true;
    void accounts.play('sync').finally(()=>{ checkingFull=false; });
  }
}

// Hành đang dung hợp mạnh dần theo thanh của nó: cứ thêm một phần trăm thì tính lại chỉ số.
let shownFusion;
function growFusion() {
  const fusing=fusionOf(player)?.id;
  const shown=fusing && fusing+fusionShare(player,fusing);
  if (shown===shownFusion) return;
  shownFusion=shown;
  if (liveHero?.player!==player) return;
  refreshPlayerStats(liveHero);
  refreshHeroHud();
}

// Còn bao nhiêu mili giây tu online trong Linh Trì hôm nay. Tab mở qua 0 giờ thì có quỹ mới.
function poolTimeLeft() {
  if (!onlineAccount) return poolLeft(player,Date.now());
  const {view,at}=onlinePractice ?? {};
  if (view?.poolRemaining===undefined) return poolQuota;
  const passed=performance.now()-at;
  if (!sameDay(view.at,view.at+passed)) return poolQuota;
  return Math.max(0,view.poolRemaining-(view.active && view.inPool ? passed : 0));
}

function stopPractice() {
  if (!liveHero?.cultivationIntent) return;
  liveHero.cultivationIntent=false;
  practiceKeeper.forget();
  game?.stopMeditation();
}

let lastRetreat, poolReport, retreatWaiting=false, retreatTimer;
// Bảng tu offline và bảng hết giờ chờ bảng khác đóng rồi mới hiện, không chen ngang. Bảng Tu Vi thì được mở đè lên.
function reportRetreat() {
  clearTimeout(retreatTimer);
  if (!retreatWaiting && !poolReport) return;
  if (!liveHero || !game || pendingMap || document.hidden || isDialogOpen() && !(poolReport && quietSeatDialog.open && !document.querySelector('#retreat-report'))) {
    retreatTimer=setTimeout(reportRetreat,800);
    return;
  }
  if (poolReport) {
    showPoolReport(player,poolReport,onlineAccount ? onlinePractice.view.offlineRemaining : remaining(player,Date.now()),openDialog);
    poolReport=undefined;
    if (retreatWaiting) retreatTimer=setTimeout(reportRetreat,800);
    return;
  }
  retreatWaiting=false;
  showRetreatReport(player,lastRetreat,onlineAccount ? onlinePractice.view.offlineRemaining : remaining(player,Date.now()),openDialog);
}

function applyOnlinePractice(view) {
  if (!view) return;
  const wasPracticing = onlinePractice?.view.active;
  onlinePractice={view,at:performance.now()};
  // Lúc vào game luôn báo. Đang chơi mà mạng chớp vài giây thì thôi, vắng từ một phút mới báo.
  if (view.offline && (!game || view.offline.away>=60_000)) {
    lastRetreat=view.offline;
    if (game) { retreatWaiting=true; reportRetreat(); }
  }
  if (!player) return;
  const {cultivation}=player;
  if (view.spiritRoots && (view.spiritRoots.primaryId !== player.spiritRoots.primaryId ||
      view.spiritRoots.convergenceAwakened !== player.spiritRoots.convergenceAwakened ||
      view.spiritRoots.rootIds.join() !== player.spiritRoots.rootIds.join())) {
    player.setSpiritRootProfile(view.spiritRoots);
  }
  cultivation.progress=view.progress;
  Object.assign(cultivation.initiation,{
    stoneTime:view.stoneTime, practiced:view.practiced, element:view.element,
    rootProgress:{...view.roots}, rootTiers:{...view.rootTiers}, rootFragments:view.rootFragments ?? 0, alchemy:view.alchemy
  });
  cultivation.breakthroughPills=view.pills;
  if (view.encounters) player.journeys[encounterJourney]=view.encounters;
  cultivation.initiation.rootFailures=view.rootFailures??{};
  if (view.daoCo) cultivation.initiation.daoCo=view.daoCo;
  else delete cultivation.initiation.daoCo;
  if (view.rootGrades) cultivation.initiation.rootGrades=view.rootGrades;
  else delete cultivation.initiation.rootGrades;
  if (view.foundationFailures > 0) cultivation.initiation.foundationFailures=view.foundationFailures;
  else delete cultivation.initiation.foundationFailures;
  // Tầng từng Linh căn và Ngũ Hành Hội Tụ quyết định chỉ số, nên tính lại khi máy chủ báo có thay đổi.
  const tier=cultivationTiers.find(candidate=>candidate.id===view.tierId) ?? (view.tierId===mortalTier.id ? mortalTier : undefined);
  const fusing=view.daoCo?.fusion?.id;
  const layers=JSON.stringify([view.rootTiers ?? {},view.daoCo,view.rootGrades,view.spiritRoots?.rootIds,view.spiritRoots?.convergenceAwakened,fusing && Math.floor((view.roots[fusing] ?? 0)*100)]);
  if ((tier && tier!==player.tier) || layers!==onlineRootLayers) {
    if (tier) player.tier=tier;
    if (liveHero?.player===player) {
      refreshPlayerStats(liveHero);
      if (onlineRootLayers!==undefined) refreshHeroHud();
    } else player.stats=playerStats(player);
  }
  onlineRootLayers=layers;
  if (view.balance!==undefined) player.currency.linhThach=view.balance;
  if (view.reason) showStatus(view.reason);
  if (view.poolDone) {
    poolReport=view.poolDone;
    if (game) reportRetreat();
  }
  if (view.poolDone || view.poolClosed) stopPractice();
  if (view.fused) announceFusion(view.fused);
  if (wasPracticing && !view.active && view.progress === 1 && liveHero?.cultivationIntent) {
    liveHero.cultivationIntent = false;
    game?.stopMeditation();
    hud.onCultivationReady();
  }
}

function syncOnlinePractice() {
  if (!onlineAccount || !game || pendingMap || resumingPractice) return;
  practiceKeeper.tick(performance.now(),isCultivating() && player.cultivation.progress < 1,Boolean(onlinePractice?.view.active));
  projectOnlinePractice();
}

function isCultivating() {
  return Boolean(!pendingMap && liveHero?.hp > 0 && liveHero.cultivationIntent &&
    game?.meditationReady() && canCultivateTier(liveHero.player));
}

// Cơ duyên của ngày: có tài khoản thì máy chủ rút, chơi một mình thì trình duyệt tự rút.
function renewEncounters() {
  if (onlineAccount) void accounts.play('sync');
  else if (drawEncounters(player,Math.random())) saveGuestJourney();
}

function announceFusion(id) {
  const name=getSpiritRoot(id).name;
  showStatus(`Hành ${name} đã nhập trọn vào Đạo Cơ · Đạo Cơ ${daoGrade(player)}.`);
  hud.onChapterProgress();
}

function canAdvanceHere() {
  // Lên Luyện Khí tầng 1, đột phá Trúc Cơ và ngưng Giả Đan phải ở trong Linh Trì.
  const plan = practiceAdvancePlan(liveHero.player);
  return canPracticeAdvance(liveHero.player) && (plan.kind === 'root' || (plan.kind === 'layer' && !plan.falseCore) || atCultivationSeat());
}

const seat = bindQuietSeat(quietSeatDialog, openDialog, {
  getHero:()=>liveHero,
  isCultivating,
  inPool:atCultivationSeat,
  poolLeft:poolTimeLeft,
  inRetreat:()=>activeMap===retreatMapId,
  canAdvanceHere,
  async selectElement(element) {
    if (liveHero.cultivationIntent) return;
    if (onlineAccount) await accounts.play('select-root',{element});
    else if (selectCultivationElement(player, element)) persistProgress();
  },
  async toggle() {
    if (!game || pendingMap || liveHero.hp <= 0) return;
    if (liveHero.meditating && liveHero.cultivationIntent) {
      game.stopMeditation();
      liveHero.cultivationIntent = false;
      if (onlineAccount) {
        practiceKeeper.forget();
        await accounts.play('stop');
      } else persistProgress();
      return;
    }
    if (!player.cultivation.initiation.learned) {
      const {step:id,targetMap:map,title}=chapterOneView(player);
      quietSeatDialog.close();
      await goToChapterObjective({id,map,title});
      return;
    }
    if (!canCultivateTier(player) || player.cultivation.progress >= 1) return;
    if (atCultivationSeat() && poolTimeLeft()<=0) {
      showStatus(poolClosedText);
      return;
    }
    if (liveHero.meditating) game.stopMeditation();
    if (game.toggleMeditation()) {
      liveHero.cultivationIntent = true;
      guestPracticeFrom = player.cultivation.progress;
    }
  },
  // Tâm Ma: trận với bóng của chính mình trước cửa ải Trúc Cơ, vào từ bảng Tu Vi khi ở Linh Trì.
  async faceHeart() {
    const trial=heartTrial(player);
    if (!trial || !tower || tower.active || pendingMap || !liveHero?.hp) return;
    if (activeMap!==retreatMapId) {
      showStatus('Hãy đến Linh Trì để đối diện Tâm Ma.');
      return;
    }
    quietSeatDialog.close();
    autoCombat.interrupt();
    game.cancelRun();
    game.stopMeditation();
    const result=await tower.startTrial(trial.level,true);
    if (!result.ok) hud.showStatus(result.message);
  },
  async boost(count) {
    if (!isCultivating() || !atCultivationSeat() || accounts.forging()) return;
    if (onlineAccount) await accounts.play('boost',{count});
    else if (startCultivationStone(player,count)) persistProgress();
  },
  async advance(protect = false) {
    if (advancingCultivation || !liveHero || !canAdvanceHere()) return;
    const hero = liveHero;
    const plan = practiceAdvancePlan(hero.player);
    const layer = plan.kind === 'layer';
    const breakthrough = plan.kind === 'foundation' || Boolean(plan.falseCore);
    const choice=plan.kind==='first'?undefined:await choosePills(hero.player,plan,protect);
    if (plan.kind!=='first' && (!choice || liveHero!==hero || !quietSeatDialog.open || !canAdvanceHere())) return;
    protect=!!choice?.guardQuality;
    let preview=advancePreview(hero.player,plan,choice,protect);
    if (!preview) return;
    const rootName = getSpiritRoot(plan.element)?.name;
    const beforeStats={...hero.player.stats};
    const promotion = plan.falseCore ? 'Ngưng Giả Đan' : breakthrough ? 'Đột phá Trúc Cơ' : layer ? `Lên ${plan.next.label}` : plan.kind === 'root' ? `Linh căn ${rootName} lên tầng ${plan.next.level}` : 'Tiến tầng';
    advancingCultivation = true;
    quietSeatDialog.close();
    game.cancelRun?.();
    input.clear();
    const target=realmLevel(plan.next);
    const stage=target>realmLevel(player.tier) ? target : 0;
    prepareRite(stage);
    hero.cultivationRite = {phase:'gather', start:performance.now(), stage};
    if (!reducedEffects.matches) {
      if (milestoneLevels.includes(stage) && stage!==10 && activeMap===retreatMapId) riteNotice.dataset.rite='gather';
      playCombatCue(breakthrough?'rite-storm':'rite-gather');
    }
    const wait = ms => new Promise(resolve => setTimeout(resolve, reducedEffects.matches ? Math.min(ms, 100) : ms));
    let advanced = false, failed = false, reason;
    try {
      const [result] = await Promise.all([onlineAccount ? accounts.play('advance',{protect,choice}) : null, wait(gatherTime(stage))]);
      if (liveHero !== hero) return;
      if (onlineAccount) {
        reason = result?.reason;
        const tier = cultivationTiers.find(candidate => candidate.id === result?.tier);
        if ((result?.changed || result?.outcome) && tier) {
          player.cultivation.breakthroughCount = result.breakthroughCount;
          player.cultivation.breakthroughPills = result.pills;
          player.tier = tier;
          refreshPlayerStats(hero);
          preview=result.preview??preview;
          failed = failedOutcomes.has(result.outcome);
          advanced = !failed;
        }
      } else {
        const outcome = advanceFromPractice(hero, atCultivationSeat(), {protect,choice});
        advanced = outcome === 'advanced' || outcome === 'breakthrough';
        failed = failedOutcomes.has(outcome);
        if (outcome==='layer-failed') reason=`${promotion} thất bại · Tu vi còn ${formatCultivationPercent(player.cultivation.initiation.rootProgress[daoBarId])} · Lần sau +5% tỷ lệ thành công.`;
        if (outcome==='root-failed') reason='Tiến tầng thất bại · Còn 90% tu vi · Lần sau +5% tỷ lệ thành công.';
        if (outcome==='breakthrough-failed') reason = protect && plan.protection?.owned > 0
          ? 'Đột phá Trúc Cơ thất bại. Hộ Mạch Đan đã giữ nguyên Tu vi.'
          : `Đột phá Trúc Cơ thất bại. Mọi Linh căn còn ${formatCultivationPercent(player.cultivation.progress)} Tu vi tầng 9.`;
        if (outcome) persistProgress();
      }
      if (advanced || failed) refreshHeroHud();
      if (advanced) {
        hero.cultivationIntent = false;
        game.stopMeditation();
        hero.cultivationRite = {phase:'release', start:performance.now(), stage};
        if (!reducedEffects.matches) {
          if (breakthrough) {
            riteNotice.dataset.rite='foundation';
            playCombatCue('ascend');
          }
          if (!breakthrough && riteNotice.dataset.rite) riteNotice.dataset.rite='minor';
          playCombatCue(breakthrough?'rite-bell':'bao-thanh-lien');
        }
        setText(riteNotice, plan.falseCore ? 'Ngưng Kết · Giả Đan' : breakthrough ? 'Đột Phá · Trúc Cơ' : layer ? plan.next.label : stage===4 ? 'Luyện Khí · Trung kỳ' : stage===7 ? 'Luyện Khí · Hậu kỳ' : `${promotion} thành công`);
        hud.onChapterProgress();
        await wait(releaseTime(stage));
      } else if (failed) {
        hero.cultivationIntent=false;
        game.stopMeditation();
        hero.cultivationRite={phase:'failure',stage,start:performance.now()};
        riteNotice.dataset.rite='failure';
        setText(riteNotice,plan.falseCore?'Giả Đan · Ngưng kết thất bại':breakthrough?'Trúc Cơ · Đột phá thất bại':'Tiến tầng thất bại · Tu vi còn 90%');
        if (!reducedEffects.matches) playCombatCue('rite-storm');
        await wait(failureTime);
      }
    } finally {
      delete riteNotice.dataset.rite;
      setText(riteNotice, '');
      delete hero.cultivationRite;
      advancingCultivation = false;
      if (liveHero === hero && !isDialogOpen() && !pendingMap) {
        openCultivationSheet();
        const message = advanced
          ? `${promotion} thành công · Máu ${beforeStats.maxHp} → ${player.stats.maxHp} · Công ${beforeStats.attack} → ${player.stats.attack} · Thủ ${beforeStats.defense} → ${player.stats.defense}`
          : reason ?? 'Chưa thể tiến tầng. Kiểm tra điều kiện tu luyện và kết nối rồi thử lại.';
        setText(document.querySelector('#cultivation-result'), message);
        if ((advanced || failed) && quietSeatDialog.open && plan.kind!=='first') {
          showRiteResult(plan,preview,advanced,layer ? player.cultivation.initiation.rootProgress[daoBarId] : player.cultivation.progress,beforeStats,player.stats);
        }
      }
    }
  }
});
let advancingCultivation = false;
const failedOutcomes = new Set(['breakthrough-failed','root-failed','layer-failed']);
const hudMeditateButton = document.querySelector('#hud-meditate');
const accountDialog = document.querySelector('#account-dialog');
const characterCreationDialog = document.querySelector('#character-creation-dialog');
const shortcuts = document.querySelector('#hud-shortcuts');
const mobileLandscape = matchMedia(mobileLandscapeQuery);
bindMobileViewport(view.closest('.game-shell'), mobileLandscape);
const mobileFeatureToggle = document.querySelector('#mobile-feature-toggle');
const mobileFullscreenButton = document.querySelector('#mobile-fullscreen-button');
const mobileFullscreenDialog = document.querySelector('#mobile-fullscreen-dialog');
const mobileFeatureMenu = bindMobileFeatureMenu(mobileFeatureToggle, shortcuts, mobileLandscape);
const skillBar = document.querySelector('.hud-hotbar');
const hideEmpty=document.querySelector('#hide-empty-skills');
try { hideEmpty.checked=localStorage.getItem('luyen-kiem:hide-empty')==='true'; } catch {}
skillBar.classList.toggle('compact-slots',hideEmpty.checked);
hideEmpty.addEventListener('change',()=>{
  skillBar.classList.toggle('compact-slots',hideEmpty.checked);
  try { localStorage.setItem('luyen-kiem:hide-empty',String(hideEmpty.checked)); } catch {}
});
const wideSkillBarLabel = skillBar.getAttribute('aria-label');
const primarySkillButton = document.querySelector('#mobile-primary-skill');
const craneSupportButton=document.querySelector('#crane-support-button');
const craneSupportLabel=craneSupportButton.querySelector('#crane-support-label');
const renderMountSupportStatus=bindMountSupportStatus(document.querySelector('#hud-crane-status'));
const touchControls=matchMedia('(pointer: coarse)');
const comboCount = document.querySelector('#combo-count');
const strikeButton = comboCount.parentElement;
const strikeKeyLabel = comboCount.nextElementSibling;
const skillCasting = createSkillCasting();
const renderDaoMeter = bindDaoMeter(document.querySelector('#dao-meter'));
const renderSwordIntent = bindSwordIntent(playerPanel, skillBar);
const intentMeter = playerPanel.querySelector('.hud-intent');
const heroVitals = intentMeter.parentElement;
const desktopHotbar = matchMedia('(orientation: landscape) and (min-width: 861px) and (min-height: 541px)');
function positionSwordIntent() {
  const host = desktopHotbar.matches ? skillBar.parentElement : heroVitals;
  host.append(intentMeter);
}
desktopHotbar.addEventListener('change', positionSwordIntent);
positionSwordIntent();
const renderSkillHotbar = bindSkillHotbar(skillBar, skillCasting.remaining, primarySkillButton);
const renderHotbarPassives = bindHotbarPassives(document.querySelector('.hud-root-passives'));
const aimHint = document.querySelector('#skill-aim-hint');
const bodySealReadout = document.querySelector('#body-seals');
let practicePath = 'sword';
const practiceBooks = {talisman:talismanBook,body:bodyBook};
let aimedSkill;
let mousePoint;

function syncMobileSkillLayout() {
  if (mobileLandscape.matches) primarySkillButton.append(comboCount);
  else strikeButton.insertBefore(comboCount, strikeKeyLabel);
  skillBar.setAttribute('aria-label', mobileLandscape.matches ? 'Ô kỹ năng 2 đến 8' : wideSkillBarLabel);
}

if (mobileLandscape.matches) syncMobileSkillLayout();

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
  shell.toggleAttribute('data-sword-mode', path === 'sword');
  shell.toggleAttribute('data-talisman-mode', path === 'talisman');
  shell.toggleAttribute('data-body-mode', path === 'body');
}

function showSkillHotbar(hero) {
  if (hero.hp <= 0) syncSwordIntent(hero.player, 0);
  renderSwordIntent(hero, practicePath === 'sword');
  const daoStatus=practicePath==='sword' && hero.hp>0 ? game?.daoStatus?.() : null;
  renderDaoMeter(practicePath === 'sword' && canChooseDao(hero.player) && hero.player.skillBook.sword.dao,daoStatus);
  renderHotbarPassives(hero);
  const seals=practicePath==='body' ? game?.bodySeals?.() ?? 0 : 0;
  bodySealReadout.hidden=practicePath!=='body';
  if (!bodySealReadout.hidden) setText(bodySealReadout,`Long Ấn ${seals}/5`);
  renderSkillHotbar(hero, practiceBooks[practicePath] ?? hero.player.skillBook, {
    seals, defense:daoStatus?.defense, queued:practicePath==='sword' ? game?.queuedAction?.() : undefined,
    returnSkill:game?.hasTalismanAnchor?.() ? talismanSkills[3] : undefined,
    aimedSkill:swordAim.skill ?? aimedSkill, powered:practicePath==='body' && game?.bodyEmpowered?.() ? [bodySkills[0],bodySkills[3]] : []
  });
}

function clearSkillAim() {
  if (swordAim.clear()) return true;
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
  if (accepted) unlockCombatAudio();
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

// Boss thế giới hiện trên bản đồ nhỏ và bản đồ lớn ngay tại vị trí của nó khi còn sống.
// Thần Thức Tảo Quét hiện quái săn còn sống quanh nhân vật trong lúc hiệu lực.
function foundationScanMarkers() {
  if (!liveHero || !(liveHero.foundationScanUntil > performance.now())) return [];
  const {x, y} = liveHero;
  return presence.hunts().filter(mob => mob.hp > 0 && Math.hypot(mob.x - x, mob.y - y) <= foundationValues.scanRadius)
    .map(mob => ({x:mob.x, y:mob.y, kind:'scan'}));
}
const minimap = createMinimap(document.querySelector('#minimap-view'), mapOverview, () => {
  const scanned = foundationScanMarkers();
  if(activeMap===tideId)for(const m of presence.tide()?.markers??[])scanned.push({x:m.x,y:m.y,kind:m.kind==='ma-quan'?'trialBoss':'trial'});
  const trial=presence.trial();
  if(trial && trial.id===activeMap)for(const [x,y,rank] of trial.dots)
    scanned.push({x,y,rank,kind:rank===3?'trialBoss':trial.dots.length<5?'last':'trial'});
  if (socialUI) scanned.push(...socialUI.markers(activeMap));
  if (activeMap !== seaMapId) return scanned;
  const boss = presence.worldBoss();
  return boss && boss.hp > 0 && Number.isFinite(boss.x) && Number.isFinite(boss.y) ? [...scanned, {x:boss.x, y:boss.y}] : scanned;
});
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

function canEditSword() {
  return Boolean(game && liveHero?.hp > 0 && !pendingMap && !playBlocked &&
    practicePath === 'sword' && !liveHero.stunned && game.combatRecovery() === 0);
}

function updateSwordBook(changed) {
  if (!changed) return false;
  clearSkillAim();
  game?.swordActions?.clear();
  if (!player.testSpiritRoots) {
    if (onlineAccount) void saveProgressNow();
    else savePlayerData('skills', player, player.skillProgress);
  }
  showSkillHotbar(liveHero);
  return true;
}

const swordNotice = document.querySelector('#sword-notice');
let noticeTimeout;
let studyBook, studyTier, availableStudies, chapterChanged = false;
function flushSwordPractice() {
  if (!player) return;
  const update = takeSwordUpdate(player);
  if (!update && !chapterChanged && studyTier === player.tier && studyBook === player.skillBook) return;
  if (update?.changed && !onlineAccount && !player.testSpiritRoots) savePlayerData('skills', player, player.skillProgress);
  const notices = update?.notices ?? [];
  if (update?.changed || chapterChanged || studyTier !== player.tier || studyBook !== player.skillBook) {
    const ready = availableSwordStudies(player);
    if (studyBook === player.skillBook) {
      const unlocked = ready.filter(name => !availableStudies.includes(name));
      if (unlocked.length) notices.push('Có thể học ' + unlocked.join(', '));
    }
    availableStudies = ready;
    studyTier = player.tier;
    studyBook = player.skillBook;
    chapterChanged = false;
  }
  if (!notices.length) return;
  setText(swordNotice, notices.join(' · '));
  swordNotice.hidden = false;
  locationNotice.refresh();
  clearTimeout(noticeTimeout);
  noticeTimeout = setTimeout(() => { swordNotice.hidden = true; locationNotice.refresh(); }, 3000);
}

presence.onSwordIntent(value => {
  if (onlineAccount && player && !player.testSpiritRoots) syncSwordIntent(player, value);
});

presence.onSwordPractice(event => {
  if (liveHero && onlineAccount && practicePath === 'sword' && !player.testSpiritRoots) applySwordImpact(liveHero, event);
});

function getSpiritRootView(player) {
  const test = player.testSpiritRoots;
  return {profile:test ?? player.spiritRoots, testing:Boolean(test)};
}

function canSelectPrimaryRoot(actor) {
  if (!liveHero || !game || pendingMap || actor !== liveHero.player || liveHero.hp <= 0) return false;
  return Boolean(actor.testSpiritRoots || (activeMap === defaultMap && !liveHero.cultivationIntent && game.combatRecovery() === 0 &&
    Math.hypot(liveHero.x-spiritStone.x,liveHero.y-spiritStone.y) < interactionRadius));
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
  player.stats = collectEquipmentStats(player.tier, equipped, enhancements, player.equipment.artifacts, cultivationBaseStats(player), player.equipment.flightGear);
  if (liveHero) {
    clampPlayerResources(liveHero);
    refreshHeroHud();
  }
}

function syncCraftRewards(result) {
  const items = result?.items ?? (result?.item ? [result.item] : []);
  rewards.scan(player, items.map(item => item.id));
}

function applyForgeSave({equipment, currency, medicine, result}) {
  player.equipment = equipment;
  if (medicine) Object.assign(player.cultivation.initiation.alchemy.materials, medicine);
  player.currency = currency;
  syncCraftRewards(result);
  refreshForgedEquipment();
}

async function gatherNearbyAlchemyHerb() {
  if (pendingMap || !liveHero || liveHero.hp <= 0 || activeMap !== defaultMap ||
      !herbs.some(({x,y}) => Math.hypot(liveHero.x-x,liveHero.y-y) <= 35)) {
    return 'Hãy đứng cạnh luống linh thảo tại Linh Dược Các, Tông Môn.';
  }
  if (!canStartAlchemyTraining(player)) return 'Hoàn tất bài rèn và kiểm tra Phòng ngự trước.';
  const wait = Math.ceil((player.cultivation.initiation.alchemy?.lastHarvest + herbHarvestCooldown - Date.now()) / 1000);
  if (!onlineAccount && wait > 0) return `Linh thảo đang mọc lại, chờ ${wait} giây.`;
  if (onlineAccount) {
    // Máy chủ kiểm khoảng cách theo vị trí đã lưu: đẩy vị trí hiện tại lên trước khi hái.
    await saveProgressNow();
    const result = await accounts.play('gather');
    if (result?.changed) refreshQuestTracker();
    return result?.reason;
  }
  const herbsBefore=player.cultivation.initiation.alchemy.materials.herb;
  if (!gatherAlchemyHerb(player,Date.now())) return 'Linh thảo đang mọc lại.';
  hud.onChapterProgress();
  return `Đã hái ${player.cultivation.initiation.alchemy.materials.herb-herbsBefore} Linh thảo.`;
}

async function decomposeItem(itemId) {
  if (!game || pendingMap || !liveHero || accounts.forging()) return null;
  if (onlineAccount) {
    const item=getEquipmentItem(itemId);
    const result=await submitLoot({action:'salvage',id:itemId});
    return result ? {item,refunds:Object.fromEntries(result.gifts.map(({id,count})=>[id,count]))} : null;
  }
  const result = decomposeEquipment(player, itemId);
  if (result) {
    rewards.scan(player);
    void saveProgressNow();
  }
  return result;
}

const showFeature = bindFeatureDialog(featureDialog, {
  practicePath: () => practicePath,
  submitLoot,
  openLootExchange(exchange) {
    featureDialog.close();
    itemWorkspace.open('exchange',exchange.counter==='tide'?'tide':exchange.cost.id==='bang-mach-tinh-hach'?'ice':'other',exchange.id);
  },
  online:()=>Boolean(onlineAccount),
  openCultivation() {
    featureDialog.close();
    openCultivationSheet();
  },
  choosingRoot:()=>Boolean(firstRootRite),
  async chooseFirstRoot(element) {
    const start = firstRootRite;
    if (!start || !liveHero || !getSpiritRoot(element)) return;
    if (onlineAccount) {
      if (!(await accounts.play('awaken-root',{element}))?.changed) return;
    } else player.awakenSpiritRoots(element);
    firstRootRite = undefined;
    featureDialog.close();
    start();
  },
  async awakenFiveElements() {
    if (!liveHero || pendingMap || isCultivating() || liveHero.hp <= 0) return false;
    if (onlineAccount) {
      const view=await accounts.play('awaken-convergence');
      if (!view?.changed && view?.reason) showStatus(view.reason);
      return Boolean(view?.changed);
    }
    if (!awakenConvergence(player)) return false;
    savePlayerData('spirit-roots',player,player.spiritRoots);
    refreshPlayerStats(liveHero);
    refreshHeroHud();
    return true;
  },
  // Dung hợp hành mới vào Đạo Cơ khi đã Trúc Cơ.
  async fuseRoot(element) {
    if (!liveHero || pendingMap || liveHero.hp <= 0) return false;
    if (isCultivating()) {
      showStatus('Dừng vận công rồi mới dung hợp được.');
      return false;
    }
    if (onlineAccount) {
      if (!(await accounts.play('fuse-root',{element}))?.changed) return false;
    } else {
      if (!startFusion(player,element)) return false;
      savePlayerData('spirit-roots',player,player.spiritRoots);
      refreshPlayerStats(liveHero);
      refreshHeroHud();
      persistProgress();
    }
    hud.onChapterProgress();
    return true;
  },
  async carvePattern(pattern,index) {
    if (!liveHero || pendingMap || liveHero.hp <= 0) return false;
    if (onlineAccount) return Boolean((await accounts.play('carve-pattern',{pattern,index}))?.changed);
    if (!carvePattern(player,pattern,index)) return false;
    refreshPlayerStats(liveHero);
    refreshHeroHud();
    persistProgress();
    return true;
  },
  // Nâng bậc một Linh căn từ Trúc Cơ. Trả về 'raised', 'failed' hoặc false.
  async raiseRoot(element) {
    if (!liveHero || pendingMap || liveHero.hp <= 0) return false;
    if (onlineAccount) return (await accounts.play('raise-root',{element}))?.raised ?? false;
    const outcome=raiseRootGrade(player,element);
    if (!outcome) return false;
    refreshPlayerStats(liveHero);
    refreshHeroHud();
    persistProgress();
    return outcome;
  },
  async unlockRoot(element) {
    if (!liveHero || pendingMap || isCultivating() || liveHero.hp <= 0) return false;
    if (onlineAccount) {
      const result = await accounts.play('unlock-root',{element});
      if (!result?.changed) return false;
    } else {
      if (!unlockSpiritRoot(player,element)) return false;
      savePlayerData('spirit-roots',player,player.spiritRoots);
      refreshPlayerStats(liveHero);
      refreshHeroHud();
      persistProgress();
    }
    hud.onChapterProgress();
    return true;
  },
  async brew(recipe) {
    if (!canStartAlchemyTraining(player)) return 'Hoàn tất bài rèn và kiểm tra Phòng ngự trước.';
    if (onlineAccount) {
      const result = await accounts.play('brew',{recipe});
      if (result?.changed) refreshQuestTracker();
      return {message:result?.reason,batch:result?.brew};
    }
    const result = brewPill(player,recipe);
    if (!result) return 'Chưa đủ nguyên liệu luyện đan.';
    hud.onChapterProgress();
    return {message:brewMessage(result),batch:result};
  },
  gather:gatherNearbyAlchemyHerb,

  practicePath:() => practicePath,
  async setPracticePath(path) {
    if (!game || pendingMap || !liveHero || (path==='body' && liveHero.player.appearance!=='male')) return;
    if (path!=='sword' && currentAtlases) {
      // The talisman and body sheets load on demand; switch once they are here.
      const scene=game;
      await loadCostumeArt(currentAtlases,ownCostumeFiles(undefined,path)).catch(()=>{});
      if (game!==scene || pendingMap || !liveHero) return;
    }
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
  selectTrainingRoot(element) {
    if (!liveHero || pendingMap || isCultivating() || chapterOneView(player).step !== 'lesson-channel-root') return false;
    return selectCultivationElement(player,element) && onTrainingAction('lesson-channel-root',element);
  },
  canSelectPrimaryRoot,
  async selectPrimaryRoot(id) {
    const actor = liveHero?.player;
    if (!canSelectPrimaryRoot(actor)) return false;
    const {profile, testing} = getSpiritRootView(actor);
    const selected = withPrimarySpiritRoot(profile,id);
    if (selected === profile) return false;
    if (testing) actor.setTestSpiritRoots(selected);
    else if (onlineAccount) {
      const result = await accounts.play('select-primary-root', {element:id});
      if (!result?.changed) return false;
      actor.selectPrimarySpiritRoot(result.primaryId);
    } else {
      if (!actor.selectPrimarySpiritRoot(id)) return false;
      savePlayerData('spirit-roots', actor, actor.spiritRoots);
    }
    showStatus(`${getSpiritRoot(id).name} đã trở thành chủ căn${testing ? ' thử nghiệm' : ''}.`);
    return true;
  },
  inspectTrainingArmor() {
    return onTrainingAction('lesson-armor-defense');
  },
  trainingArmorDefense,

  craneGuide:async id=>{
    featureDialog.close();
    await guideToItemPoint(id===craneFlockGuide.id?craneFlockGuide:craneSites.find(site=>site.id===id));
  },
  groundGuide:async (branch,id)=>{
    featureDialog.close();
    await guideToItemPoint(id===branch.flockGuide.id?branch.flockGuide:branch.sites.find(site=>site.id===id));
  },
  craneAction:command=>submitLoot(command),
  craneOnline:()=>Boolean(onlineAccount),
  craneLive:()=>presence.me(),
  loadAchievements:() => onlineAccount ? accounts.loadAchievements() : null,
  equipAchievement:id => accounts.equipAchievement(id),
  trainingLesson: player => chapterOneView(player).step,
  trainingInstruction(page) {
    const chapter=chapterOneView(player);
    return chapter.page===page ? chapter.objective : '';
  },
  async setAppearance(skin) {
    if (!liveHero || pendingMap || !isCharacterSkin(player.appearance, skin)) return false;
    const selectedPlayer = player;
    const mountedArt = [conMount.id,kunMountIds[4]].includes(liveHero.mounted) && !Object.keys(riderFiles({...player,skin})).length ? preloadConPair({...player,skin}) : undefined;
    const costumeArt = currentAtlases ? loadCostumeArt(currentAtlases,ownCostumeFiles({...player,skin})).catch(()=>{}) : undefined;
    const character = await accounts.setCharacterSkin(skin);
    await mountedArt;
    await costumeArt;
    if (player !== selectedPlayer) return false;
    player.skin = character.skin;
    refreshHeroHud();
    return true;
  },
  artifactAction(command) {
    if (!game || pendingMap || !liveHero || accounts.forging()) return null;
    if (command.action==='unequip' && getFlightGear(command.id) && game.world.canLand &&
        !game.world.canLand(liveHero.x,liveHero.y)) {
      throw new Error('Hãy bay đến nơi có thể đứng trước khi tháo Pháp Khí.');
    }
    if (onlineAccount) return accounts.forge('artifact',command,applyForgeSave);
    const result=applyArtifact(player,command);
    if (result) {
      clampPlayerResources(liveHero);
      refreshHeroHud();
    }
    return result;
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
    if (featureDialog.open) featureDialog.close();
    await guideToItemPoint(snowWolfDen,snowWolfDen);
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
    return updateSwordBook(player.skillBook.assign(slot, skillId));
  },
  // Bí kíp nhập môn học thẳng. Bí kíp khác phải Tham Ngộ: tốn Linh thạch và Chân khí, có tỷ lệ.
  // Online, máy chủ gieo kết quả (/api/loot comprehend); chơi một mình thì trình duyệt tự gieo.
  async learnSkill(skillId) {
    const study = swordStudy(player, skillId);
    if (study?.canLearn) return {ok:updateSwordBook(learnSwordSkill(player, skillId)), success:true, chance:100};
    if (!study?.canComprehend) return {ok:false, reason:'Chưa đủ điều kiện tham ngộ.'};
    if (!canEditSword()) return {ok:false, reason:'Không thể tham ngộ khi đang giao chiến.'};
    const qiNeed = Math.ceil(player.stats.maxQi * comprehensionRules.qiShare);
    if ((liveHero?.qi ?? 0) < qiNeed) return {ok:false, reason:`Cần ${qiNeed} Chân khí để tĩnh tâm tham ngộ.`};
    let outcome;
    if (onlineAccount) {
      try {
        outcome = (await submitLoot({action:'comprehend', id:skillId}))?.comprehension;
      } catch (error) {
        return {ok:false, reason:error?.message || 'Chưa thể tham ngộ lúc này.'};
      }
      if (!outcome) return {ok:false, reason:'Chưa thể tham ngộ lúc này.'};
      if (outcome.state) (player.journeys ??= {})[comprehensionJourney] = outcome.state;
      if (outcome.success) acceptComprehendedSkill(player, skillId);
    } else {
      outcome = comprehendSwordSkill(player, skillId);
      if (!outcome.ok) return outcome;
      saveGuestJourney();
    }
    if (liveHero) liveHero.qi = Math.max(0, liveHero.qi - qiNeed);
    if (outcome.success) updateSwordBook(true);
    return outcome;
  },
  canEditSword,
  openTrial:()=>tower?.openTrial() ?? {ok:false,message:'Hãy vào game trước.'},
  goToTrial:()=>void guideToItemPoint(relicCounter),
  assignPassive(slot, id) {
    return canEditSword() && updateSwordBook(player.skillBook.sword.assignPassive(slot, id));
  },
  selectSwordDao(id) {
    return canEditSword() && (id === null || canChooseDao(player)) &&
      updateSwordBook(player.skillBook.sword.setDao(id));
  },
  selectSwordForm(id, form) {
    return canEditSword() && updateSwordBook(player.skillBook.sword.selectForm(id, form));
  },
  switchSwordPreset(index) {
    return canEditSword() && updateSwordBook(player.skillBook.sword.switchPreset(index));
  },
  getSpiritRootView
});
let progressionDebugDialog;
const settingsDialog = document.querySelector('#settings-dialog');
const itemDialog = document.querySelector('#item-workspace');
let tower, towerReturn, currentAtlases, towerApproach;
const alchemistDialog=document.querySelector('#alchemist-dialog');
const marketDialog=document.querySelector('#market-dialog');
const rankingDialog=document.querySelector('#ranking-dialog');
let socialUI;
const isDialogOpen = () => !!document.querySelector('dialog.item-detail[open]') || document.querySelector("#ty-result").open || document.querySelector("#tide-dialog").open || document.querySelector("#dungeon-result").open || alchemistDialog.open || marketDialog.open || rankingDialog.open || socialUI?.open() || document.querySelector("#retreat-report")?.open || tower?.isOpen() || itemDialog.open || mapDialog.open || document.querySelector("#dungeon-check").open || dungeonDialog.open || partyInviteDialog.open || featureDialog.open || accountDialog.open || characterCreationDialog.open
  || questDialogue.open || quietSeatDialog.open || settingsDialog.open || mobileFullscreenDialog.open || progressionDebugDialog?.open;
let player, initialPosition, onlineAccount, dungeonAdmission, dungeonReturnMap, worldBossEntry=false;
// Trang vừa tự tải lại vì game cập nhật: đi tiếp vào bản đồ người chơi đang mở dở.
let resumeAfterUpdate=takeResume();
let localDungeonEntry=false;
createDeathScreen(document.querySelector('#world'), document.querySelector('#death-screen'));
const forgeNews = document.querySelector('#forge-news');
const forgeNewsQueue = [];
let forgeNewsTimer;
function showNextForgeNews() {
  if (forgeNewsTimer || !forgeNewsQueue.length) return;
  const {username, item, towerText} = forgeNewsQueue.shift();
  setText(forgeNews.firstElementChild, towerText ?? `${username} vừa chế tạo ${item} · Thượng phẩm`);
  forgeNews.showPopover();
  forgeNewsTimer = setTimeout(() => {
    forgeNews.hidePopover();
    forgeNewsTimer = undefined;
    showNextForgeNews();
  }, 6000);
}
presence.onReconnect(practiceKeeper.reconnected);
presence.onForge(news => {
  if (forgeNewsQueue.length >= 8) forgeNewsQueue.shift();
  forgeNewsQueue.push(news);
  showNextForgeNews();
});
presence.onRespawn(({m:map,x,y}) => {
  if(map===tideId){
    presence.resetPvePrediction();
    game?.cancelRun?.();
    game?.clearInputs?.();
    game?.restorePosition(x,y);
    showStatus('Hồi sinh tại Tập kết · Bảo hộ '+tideProtectionMs/1000+' giây');
    return;
  }
  const fromDungeon=dungeons.has(activeMap);
  if (activeMap === map && !pendingMap) game?.restorePosition(x, y);
  else { initialPosition = {map, x, y}; showMap(map); }
  // Địa chỉ #bản-đồ quyết định nơi vào lại khi F5: phải đổi theo, nếu không sẽ quay về nơi vừa gục.
  rememberMapInUrl(map, true);
  showStatus(fromDungeon && dungeonResult.pending ? 'Đã rời bí cảnh, về '+placeName(map)+'.'
    : fromDungeon?'Đã về Tông Môn · Mở Bí Cảnh để kiểm tra lượt hồi sinh của đội.':'Đã được truyền tống về Tông Môn');
  dungeonResult.outside();
});

const locationNotice=bindLocationNotice(mapName,status,swordNotice);
function showStatus(message) { locationNotice.showStatus(message); }
function announceMap(name){
  const areaAt=game.world.zoneAt ?? game.world.snowLocation;
  locationNotice.arrive(name,liveHero && areaAt?.(liveHero.x,liveHero.y));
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

// Nút Đạo Cơ chỉ có từ Trúc Cơ, kèm số đường Đạo Văn chưa khắc.
const daoCoButton = document.querySelector('#dao-co-button'), daoCoPending = daoCoButton.querySelector('[data-dao-pending]');
function showDaoCoShortcut() {
  daoCoButton.hidden = !inFoundation(player);
  const pending = daoCoButton.hidden ? 0 : pendingPatterns(player);
  daoCoPending.hidden = !pending;
  setText(daoCoPending, pending);
}

function showHero(hero, combatPower, noticeOptions) {
  const {name, cultivationPath, tier, stats, cultivation} = hero.player;
  if (liveHero && liveHero !== hero && liveHero.player === hero.player) {
    hero.qi = Math.min(liveHero.qi, stats.maxQi);
  }
  if (liveHero===hero && hero.previousRealm!==undefined && realmLevel(hero.player.tier)>hero.previousRealm &&
      milestoneLevels.includes(realmLevel(hero.player.tier))) {
    showStatus(milestones[realmLevel(hero.player.tier)]);
  }
  hero.previousRealm=realmLevel(hero.player.tier);
  liveHero = hero;
  const mounted = String(isMounted(hero.mounted));
  if (mountButton.dataset.riding !== mounted) {
    mountButton.dataset.riding = mounted;
    mountButton.title = 'Linh thú';
    if (featureDialog.open && !mountPanel.hidden) showFeature('mounts', hero, combatPower);
  }
  // Chiến lực đổi (thay đồ, cường hoá, đột phá): lưu ngay để chỉ số PK trên server cập nhật luôn.
  if (liveCombatPower !== undefined && combatPower !== liveCombatPower) void saveProgressNow();
  liveCombatPower = combatPower;
  setText(heroName, name);
  showCharacterPortrait(hero.player);
  showArtifactSlot(hero);
  setText(heroPath, tier===mortalTier ? 'Đệ tử tập sự' : ({talisman:'Phù tu',body:'Thể tu'})[practicePath] ?? cultivationPath);
  setText(heroRealm, view.clientWidth<=950 && tier.realmId==='luyen-khi'
    ? tier.level===10 ? 'Viên Mãn' : 'Luyện Khí '+tier.level : tier.label);
  setText(heroPower, formatNumber(combatPower));
  showHeroHealth(hero.hp, stats.maxHp);
  showHeroQi(hero.qi, stats.maxQi);
  showHeroStamina(displayedStamina(hero.stamina, stats.maxStamina), stats.maxStamina);
  const meditating = String(Boolean(hero.meditating));
  if (hudMeditateButton.getAttribute('aria-pressed') !== meditating) {
    hudMeditateButton.setAttribute('aria-pressed',meditating);
  }
  showSkillHotbar(hero);
  showCultivation(cultivation);
  showDaoCoShortcut();
  if (quietSeatDialog.open) {
    seat.render();
    const level=realmLevel(player.tier);
    const left=onlineAccount ? onlinePractice?.view.offlineRemaining ?? 3600000 : remaining(player,Date.now());
    const seconds=Math.ceil(left/1000);
    const clock=Math.floor(seconds/60)+' phút '+seconds%60+' giây';
    setText(document.querySelector('#realm-now'),milestones[level]);
    setText(document.querySelector('#realm-next'),level===maxRealmLevel ? 'Đã đạt giới hạn phiên bản' :
      (level<9 ? 'LK'+(level+1)+' · ' : level===9 ? 'Viên Mãn · ' : '')+milestones[level+1]);
    setText(document.querySelector('#realm-offline'),level>0 && canCultivateTier(player) ?
      (lastRetreat?.ms ? 'Đã nhập định offline '+Math.round(lastRetreat.ms/1000)+' giây. ' : '')+
      'Offline còn '+clock+' · 60 phút/ngày, đặt lại 0h Việt Nam. Thoát khi đang vận công ở Linh Trì để tu ở tốc độ cơ bản. Dừng khi đầy, không dùng đá.' : '');
  }
  showPowerNotice(combatPower, noticeOptions);
  if (!tower?.active) minimap.draw(hero, mapDialog.open);
}

const partyTab = document.querySelector('#party-tab');
const questTab = document.querySelector('#journey .hud-journey-journal');
function setPartyTab(active) {
  partyTab.setAttribute('aria-pressed', String(active));
  document.querySelector('#party-summary').hidden = !active;
}
partyTab.addEventListener('click', () => {
  if (foldQuest.getAttribute('aria-expanded') === 'false' && !foldQuest.hidden) foldQuest.click();
  setPartyTab(partyTab.getAttribute('aria-pressed') !== 'true');
});
questTab.addEventListener('click', event => {
  if (partyTab.getAttribute('aria-pressed') !== 'true') return;
  event.stopImmediatePropagation();
  setPartyTab(false);
}, true);
const foldQuest=document.querySelector('#fold-quest');
function setQuestFolded(folded) {
  hud.journey.classList.toggle('quest-folded',folded);
  foldQuest.textContent=folded?'':'−';
  foldQuest.title=folded?'Mở nhiệm vụ và tổ đội':'Thu gọn nhiệm vụ';
  foldQuest.setAttribute('aria-label',foldQuest.title);
  foldQuest.setAttribute('aria-expanded',String(!folded));
}
foldQuest.addEventListener('click',()=>{
  const folded=!hud.journey.classList.contains('quest-folded');
  setQuestFolded(folded);
  try { localStorage.setItem(playerDataKey('fold-quest',player),JSON.stringify(folded)); } catch {}
});
// Ẩn/hiện cụm nút hoạt động (Nhật Vụ, Boss, Tháp...) và lối tắt ở góc dưới.
// Lưu theo trình duyệt để lần sau vào game vẫn giữ lựa chọn.
const hudShell=view.closest('.game-shell');
{
  const attribute='data-hide-activities';
  const toggle=document.querySelector('#toggle-activities');
  const storageKey='hud:'+attribute;
  const apply=hidden=>{
    hudShell.toggleAttribute(attribute,hidden);
    toggle.setAttribute('aria-pressed',String(!hidden));
  };
  let saved=false;
  try {
    const value=localStorage.getItem(storageKey);
    saved=value===null || value==='1';
  } catch {}
  apply(saved);
  toggle.addEventListener('click',()=>{
    const hidden=!hudShell.hasAttribute(attribute);
    apply(hidden);
    try { localStorage.setItem(storageKey,hidden?'1':'0'); } catch {}
  });
}
const mainQuestButton = document.querySelector('#journey-objective');
const mainQuestTitle = document.querySelector('#journey-main-title');
const mainQuestProgress = document.querySelector('#journey-main-progress');
const sideQuestButton = document.querySelector('#journey-side-objective');
const sideQuestTitle = document.querySelector('#journey-side-title');
const sideQuestDetail = document.querySelector('#journey-side-detail');
const sideQuestCard = sideQuestButton.closest('.hud-quest-side');
const sideQuestCount = document.querySelector('#journey-side-count');
let sideQuest, trackedQuestId;
const trainingPrompt = document.querySelector('#training-prompt');

function requiresIntroductionStart() {
  return activeMap === defaultMap && player?.tier === mortalTier && !player.spiritRoots.awakened &&
    !player.journeys[defaultMap]?.guided && !player.journeys[defaultMap]?.shownStone;
}

const lessonDialogueActions = {
  awakening:'Đã hiểu',
  'learn-qi':'Học pháp quyết',
  'lesson-receive-sword':'Nhận kiếm tập',
  'lesson-smith-supplies':'Nhận nguyên liệu rèn'
};

function trainingTarget() {
  if (!player || !liveHero || pendingMap || playBlocked || liveHero.hp <= 0 ||
      !loadError.hidden || !awakeningNotice.hidden || readingAwakening || advancingCultivation ||
      game?.world.awakeningInProgress?.()) return;
  const chapter = chapterOneView(player);
  const lesson = chapter.tutorial;
  if (!lesson || lesson.step === 'intro') return;
  const {step,page,hint} = lesson;
  const find = visibleTrainingControl;
  if (questDialogue.open) {
    const confirm = find('[data-quest-dialogue-confirm]',questDialogue);
    return confirm?.textContent === lessonDialogueActions[step] ? confirm : undefined;
  }
  if (featureDialog.open) {
    const panel = featureDialog.querySelector(`[data-hud-panel="${page}"]:not([hidden])`);
    if (!panel) return;
    if (step === 'lesson-channel-root') return find('[data-select-training-root]',panel) ??
      find('[data-spirit-root-option][data-owned="true"]',panel);
    if (step === 'lesson-armor-defense') return find('[data-confirm-defense]',panel);
    if (step === 'lesson-brew-pill') return find('[data-alchemy-brew]',panel);
    if (step === 'lesson-equip' || step === 'lesson-wear-forged') {
      const item = step === 'lesson-equip' ? 'hoang-ha-weapon' : chapter.forgeItem;
      const choice = item && find(`[data-equipment-item="${CSS.escape(item)}"]`,panel);
      return choice?.getAttribute('aria-pressed') === 'true' ? find('[data-equipment-action="equip"]',panel) :
        choice || find('[data-equipment-slot-all]',panel);
    }
    if (step === 'lesson-craft') {
      const collect = find('[data-forge-collect]',panel);
      if (collect) return collect;
      const recipe = find(`[data-forge-select="${trainingForgeRecipe}"]`,panel);
      if (recipe && recipe.getAttribute('aria-pressed') !== 'true') return recipe;
      // The browser toggles :checked before the click reaches the tutorial's capture listener.
      return find('[data-forge-booster][data-applied="false"]',panel) ?? find('[data-equipment-recipe]',panel) ?? recipe;
    }
    return;
  }
  if (mapDialog.open) return step === 'lesson-map-yard' ? find('#training-yard-marker') : undefined;
  if (quietSeatDialog.open) return step === 'lesson-retreat-practice'
    ? (atCultivationSeat() ? find('[data-practice-advance]') : find('#go-to-spirit-pool'))
    : undefined;
  if (isDialogOpen() || chapterRoute) return;
  // Bài ba thức chỉ chỉ vào ô chiêu khi đã đứng đúng trước cọc, nếu không thì chỉ vào nhiệm vụ để tự dẫn tới cọc.
  if (step === 'lesson-sword' && !atSwordPost()) return find('#journey.quest-folded #fold-quest') ?? find('#journey-objective');
  if (hint && lesson.atYard && atCombatTrainingYard()) {
    const control = find(hint);
    return control?.dataset.castSlot === '1' ? find('#mobile-primary-skill') ?? control : control;
  }
  const interaction = document.querySelector('#interact-label').textContent;
  if ((step === 'awakening' && player.journeys[defaultMap]?.shownStone && interaction === 'Đá Thử Linh') ||
      interaction === lessonDialogueActions[step] ||
      (step === 'lesson-gather-herb' && interaction === 'Hái Linh thảo') ||
      (step === 'lesson-retreat-entrance' && interaction === retreatEntrance.label) ||
      (step === 'lesson-retreat-practice' && activeMap === retreatMapId)) return find('#interact');
  if (activeMap === lesson.map) {
    if (page === 'map') return find('#minimap-button');
    if (page) return mobileFeatureMenu.collapsed
      ? mobileFeatureToggle
      : find(`#hud-shortcuts [data-hud-page="${page}"]`);
  }
  return find('#journey.quest-folded #fold-quest') ?? find('#journey-objective');
}

function allowTrainingInteraction(event, target) {
  if (event.target instanceof Element && mobileFullscreenButton.contains(event.target) &&
      (event.type !== 'keydown' || ['Enter','Space'].includes(event.code))) return true;
  // Nút ẩn/hiện khung giao diện luôn bấm được, kể cả trong phần hướng dẫn.
  if (event.type !== 'keydown' && event.target instanceof Element &&
      !event.target.closest('dialog') && event.target.closest('#toggle-activities, #fold-quest')) return true;
  if (requiresIntroductionStart()) return false;
  const lesson = chapterOneView(player).tutorial;
  const dialog = target.closest('dialog');
  if (event.type === 'keydown') {
    if (event.code === 'Escape') return true;
    if (dialog) return dialog === quietSeatDialog && event.target instanceof Element && event.target.matches('[data-practice-stone-count]');
    if (keyBindings.actionFor(event.code) === 'interact') return target.id === 'interact';
    if (lesson?.step === 'lesson-sword' && target.matches(lesson.hint)) return keyBindings.actionFor(event.code) === 'slot1';
    if (lesson?.step === 'lesson-dash' && target.id === 'dash') return event.code.startsWith('Shift');
    if (lesson?.step === 'lesson-jump' && target.id === 'jump') return event.code === 'Space';
    return false;
  }
  if (!(event.target instanceof Element)) return false;
  if (target === primarySkillButton && event.target.closest('.hud-hotbar [data-cast-slot="1"]')) return true;
  if (event.target.closest('label')?.contains(target)) return true;
  if (event.target.closest('#journey-objective') && !dialog) return true;
  if (event.target.closest('.hud-dialog-close, [data-quest-dialogue-close], .cultivation-close')) return true;
  if (!dialog && player.cultivation.initiation.learned && event.target.closest('#open-cultivation-hud')) return true;
  if (lesson?.step === 'lesson-craft' && event.target.closest('[data-forge-jump]')) return true;
  if (lesson?.step === 'lesson-channel-root' && event.target.closest('[data-spirit-root-option][data-owned="true"]')) return true;
  if (lesson?.step === 'lesson-retreat-practice' && event.target.closest('[data-practice-element], [data-practice-stone-controls], #open-cultivation-hud')) return true;
  return false;
}

const updateTrainingPointer = createTrainingPointer(trainingTarget, allowTrainingInteraction, () => {
  input.clear();
  game?.cancelRun?.();
  game?.blur();
});

function followingRequiredTrainingRoute() {
  if (!chapterRoute || !player) return false;
  return chapterOneView(player).tutorial?.step === chapterRoute.id;
}

// Đứng ngay dưới một cọc và quay mặt lên: ba thức Kiếm Khí chắc chắn chạm cọc.
function atSwordPost() {
  if (activeMap !== 'tong-mon' || !liveHero || liveHero.direction !== directionFromVector(0,-1)) return false;
  return trainingLocations.some(([x,y]) => Math.abs(liveHero.x-x) <= 20 && liveHero.y-y >= 30 && liveHero.y-y <= 75);
}

function atCombatTrainingYard() {
  return activeMap === 'tong-mon' && liveHero && liveHero.x >= 600 && liveHero.x <= 995 && liveHero.y >= 770 && liveHero.y <= 1035;
}

function onTrainingAction(event, itemId) {
  if (!liveHero || !player || pendingMap) return;
  const lesson=chapterOneView(player);
  if (lesson.atYard && !atCombatTrainingYard()) return;
  if (!recordInitiationLesson(player,event,itemId)) return;
  hud.onChapterProgress();
  return true;
}

const mobileTrainingPrompts = {
  'lesson-sword': 'Chạm vào nhiệm vụ để tự đi tới trước cọc gỗ. Tới nơi, chạm Chém liên tiếp ba lần để nối Kiếm Khí. Nhát thứ ba phải chạm cọc.',
  'lesson-dash': 'Chạm Lướt để lướt ngang sân và né đòn.',
  'lesson-jump': 'Chạm Nhảy để vượt qua bậc đá.'
};

function showTrainingPrompt(chapter) {
  const lesson = chapter?.tutorial || chapter?.step === 'lesson-target';
  trainingPrompt.hidden = !lesson || readingAwakening || !awakeningNotice.hidden || advancingCultivation;
  if (lesson) setText(trainingPrompt, requiresIntroductionStart()
    ? 'Bấm nhiệm vụ bên dưới để gặp Đệ tử dẫn đường và bắt đầu đo Linh Căn.'
    : (mobileLandscape.matches && mobileTrainingPrompts[chapter.step]) || chapter.objective);
}

const hud = {
  receiveRewards: rewards.show,
  onTrainingAction,
  reduceSwordDash:(player,ms)=>skillCasting.reduce(player,'tang-phong-bo',ms/1000),
  gatherAlchemyHerb:gatherNearbyAlchemyHerb,
  isCultivating,
  onCultivationReady() {
    showStatus(canPracticeAdvance(player) ? 'Tu vi đã đầy · Mở bảng Tu Vi để tiến tầng' :
      allCultivationRootsFull(player) ? 'Tất cả Linh căn đã đầy Tu vi · Kiểm tra điều kiện tiến tầng' :
        player.tier.realmId==='truc-co' ? 'Tu vi đã đầy · Mở bảng Tu Vi để xem điều kiện tiến tầng' :
        'Linh căn đang luyện đã đầy · Mở Tu Vi để chọn căn khác');
    persistProgress();
    // Viên Mãn comes from the final tick, without an advance button.
    if (allCultivationRootsFull(player) && !advancingCultivation && liveHero &&
        activeMap===retreatMapId && !reducedEffects.matches && (!isDialogOpen() || quietSeatDialog.open)) {
      const hero=liveHero, reopen=quietSeatDialog.open;
      if (reopen) quietSeatDialog.close();
      advancingCultivation=true;
      prepareRite(10);
      hero.cultivationRite={stage:10,phase:'release',start:performance.now()};
      riteNotice.dataset.rite='minor';
      setText(riteNotice,'Luyện Khí · Viên Mãn');
      playCombatCue('rite-bell');
      setTimeout(()=>{
        delete hero.cultivationRite;
        delete riteNotice.dataset.rite;
        setText(riteNotice,'');
        advancingCultivation=false;
        if (reopen && hero===liveHero) openCultivationSheet();
      },releaseTime(10));
    }
  },
  onChapterProgress() {
    if (pendingMap || !liveHero) return;
    chapterChanged = true;
    if (!chapterRoute) setChapterRouteNotice('');
    refreshQuestTracker();
    refreshHeroHud();
    persistProgress();
  },
  showStatus,
  showZone:locationNotice.showZone,
  showHero,
  showTarget,
  dashButton: document.querySelector('#dash'),
  jumpButton: document.querySelector('#jump'),
  meditateButton: hudMeditateButton,
  dashCountdown: document.querySelector('#dash-countdown'),
  meditateCountdown: document.querySelector('#meditate-countdown'),
  skillBar,
  comboCount,
  primarySkillButton,
  journey: document.querySelector('#journey'),
  journeyZone: document.querySelector('#journey-zone'),
  journeyObjective: document.querySelector('#journey-main-detail'),
  journeyRouteStatus: document.querySelector('#journey-route-status'),
  journeySpeech: document.querySelector('#journey-speech'),
  interactButton: document.querySelector('#interact'),
  interactLabel: document.querySelector('#interact-label'),
  pad: document.querySelectorAll('[data-key]'),
  joystick: document.querySelector('#mobile-joystick')
};
let game;
let activeMap;
let pendingMap;
let chapterRoute;
let request = 0;
let detailLimit = maximumDetailWidth;
let detailFloor = standardWidth;
let slowFrames = 0;
let stableFrames = 0, dynamicWidth = Infinity, dynamicMax = 0;

function setResolution(id) {
  const {clientWidth, clientHeight} = view;
  if (!clientWidth || !clientHeight) return;
  const map=maps.get(id);
  const aspect = portrait.matches && !map?.portraitView ? viewWidth / viewHeight : clientWidth / clientHeight;
  // Keep the logical view within the width of Võ Quán Khê Trúc, the smallest map.
  const worldWidth = Math.min(1280, viewHeight * aspect);
  let scale = renderScale;
  if (map?.highRes) {
    const cssWidth = Math.min(clientWidth, clientHeight * aspect);
    const resolution = map.renderResolution;
    const normalWidth = Math.min(standardWidth, Math.round(worldWidth * renderScale));
    const nativeWidth = cssWidth * window.devicePixelRatio;
    // Draw no more pixels than the screen shows. The browser fits a larger
    // canvas to the screen with image-rendering: pixelated, which drops the
    // extra pixels, so they cost a frame without adding detail.
    // Match the screen exactly so pixelated scaling never doubles a column.
    const preferredWidth = Math.max(16, Math.round(nativeWidth));
    let maximumWidth = maximumDetailWidth;
    if (resolution) {
      maximumWidth = Math.min(resolution.maxWidth, resolution.maxHeight * aspect,
        Math.sqrt(resolution.maxPixels * aspect));
      maximumWidth = Math.max(1, Math.floor(maximumWidth / 16) * 16);
      if (maximumWidth * Math.round(maximumWidth / aspect) > resolution.maxPixels) maximumWidth -= 16;
      const normalFloor = resolution.maxNativeFloor
        ? Math.round(Math.min(nativeWidth,resolution.maxNativeFloor))
        : normalWidth;
      detailFloor = Math.min(maximumWidth, preferredWidth, Math.max(normalFloor, Math.round(cssWidth)));
    } else {
      // Slow machines can step down to the screen's own size, not below it.
      detailFloor = Math.min(standardWidth, preferredWidth);
    }
    const limit = graphics.resolution === 'auto' ? detailLimit : Infinity;
    const width = Math.min(maximumWidth, preferredWidth, Math.max(detailFloor, limit));
    scale = width / worldWidth;
  }
  const nativeWidth = Math.max(1, Math.round(worldWidth * scale));
  const nativeHeight = Math.max(1, Math.round(worldWidth / aspect * scale));
  const {width,height,min,max} = renderSize(nativeWidth,nativeHeight,graphics,dynamicWidth);
  if (graphics.resolution === 'dynamic') {
    detailFloor = min;
    dynamicMax = max;
  }
  scale *= width / nativeWidth;
  if (view.width !== width || view.height !== height) {
    view.width = width;
    view.height = height;
  }
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'low';
}

function resizeMap() {
  dynamicWidth = Infinity;
  stableFrames = 0;
  setResolution(activeMap);
}

window.addEventListener('keydown', unlockCombatAudio);
window.addEventListener('pointerdown', unlockCombatAudio);
bindSoundSettings(document.querySelector('#sound-panel'),document.querySelector('#sound-toggle'));
const worldSound=createWorldSound({play:playCombatCue,heard:heardHit,music});
presence.onWorld(()=>{
  setEar(liveHero);
  worldSound.observe({map:activeMap,hero:liveHero,hunts:presence.hunts(),worldBoss:presence.worldBoss(),
    wolf:activeMap==='rung-tuyet' ? presence.wolf() : undefined,bats:presence.iceBats()});
});
setInterval(()=>{
  setEar(liveHero);
  music.refresh();
},66);
let flyingCrane;

// Preload the deployed companion first.
function preferredMount(avatar) {
  const legacy=!onlineAccount || avatar.journeys.kun?.legacy;
  const animal=mountStableSlots(avatar).find(a=>a?.deployed)??defaultAnimal(avatar,legacy);
  const branch=animal && groundBranches.find(b=>avatar.journeys[b.journey]?.slots?.includes(animal));
  return {legacy,mount:animal ? (branch?branch.mountIds[animal.tier-1]:craneMounts[animal.tier-1].id) : conMount.id};
}

// Defer sheet decoding until the map is ready.
function preloadOwnMount(atlases,avatar) {
  if (!avatar) return;
  const {legacy,mount}=preferredMount(avatar);
  // Guests start with the Côn. Its 4 MB sheet can wait until they ride it.
  if (mount===conMount.id && (!legacy || !onlineAccount)) return;
  const later=globalThis.requestIdleCallback ?? (run=>setTimeout(run,1500));
  later(()=>{
    if (currentAtlases!==atlases) return;
    void loadMountArt(atlases,mount).catch(()=>{});
    // Kun and tiger sheets already load on demand; start theirs too.
    kunReady(atlases,mount);
    if (isTiger(mount)) tigerReady(atlases,mount,false);
  },{timeout:3000});
}

const huntSettings=bindHuntSettings(()=>huntCamps.get(activeMap)??[],()=>stopAutoForManualMove());
const autoButton=document.querySelector('#auto-combat-button');
// Auto chỉ bật/tắt bằng nút Auto. Đang bật thì nút luôn bấm được (để tắt), kể cả ở bản đồ không cho auto.
let autoAllowedHere=true;
function syncAutoButton() {
  autoButton.disabled=!autoAllowedHere && !autoCombat.active;
}
const autoCombat=createAutoCombat(active=>{
  autoButton.setAttribute('aria-pressed',String(active));
  syncAutoButton();
},session=>session && session===game && !tower?.active && liveHero &&
  (onlineAccount || activeMap==='rung-tuyet') ? huntSettings.policy(liveHero) : undefined);

// Người chơi tự bấm đi tới một chỗ: tắt hẳn Auto (bật lại bằng nút Auto).
function stopAutoForManualMove() {
  if (!autoCombat.active) return;
  autoCombat.toggle();
  showStatus('Đã tắt Auto');
}

autoButton.addEventListener('click',()=>{
  if (autoCombat.active) {
    autoCombat.toggle();
    showStatus('Đã tắt Auto');
    autoButton.blur();
    return;
  }
  if (pendingMap || isDialogOpen() || playBlocked || !liveHero || liveHero.hp<=0) return;
  if (autoCombat.toggle(game)) {
    clearSkillAim();
    game.swordActions?.clear();
    game.stopMeditation();
    game.cancelRun?.();
    showStatus('Đã bật Auto');
  }
  autoButton.blur();
});

const swordAutoRanges={
  'sword-lunge':112,'guardian-sword':100,'heaven-sword':155,'moon-sword':82,
  'flying-sword':145,'sword-domain':230,'heaven-blade':145,'sword-sweep':115
};

function castAutoSkill(target,distance) {
  const hero=liveHero, session=game;
  // Player combat uses the sword skill set validated by the server.
  if (target.playerTarget && practiceBooks[practicePath]) {
    session.clearPracticeSkills?.();
    session.setPracticePath?.('sword');
    showPracticePath('sword');
  }
  const practice=practiceBooks[practicePath];
  const book=practice || hero.player.skillBook;
  const aimPoint=nearestInArea(hero,target,target.radius??0);
  const aimDistance=Math.hypot(aimPoint.x-hero.x,aimPoint.y-hero.y);
  const facing=directionFromVector(target.x-hero.x,target.y-hero.y);
  for (let slot=1;slot<=8;slot++) {
    const skill=book.skillAt(slot);
    if (!skillCasting.canCast(hero,skill)) continue;
    if (practice) {
      if (['kim-cuong-the','long-hoa','hoan-vi-phu'].includes(skill.id)) continue;
      if ((skill.minimumSeals??0)>(session.bodySeals?.()??0)) continue;
      const range=skill.range ?? (skill.id==='ban-long-vuc'?82:42);
      const aimed=skill.aim!=='instant';
      if ((aimed?aimDistance:distance)>range) continue;
      if (facing) hero.direction=facing;
      const aim=aimed?aimPoint:undefined;
      if (skillCasting.castSkill(hero,skill,selected=>castPracticeSkill(selected,aim))) return true;
    } else {
      const art=swordArts[skill.action]?.effect;
      // Reserve a charged art for the player's next manual command, including its cooldown.
      if (art && swordIntent(hero.player) === swordIntentMax) continue;
      // Auto presses once. The longer Rift dash requires a manual hold.
      const dao=daoAim(skill.action);
      const range=dao ? dao.range || 100 : art?.minRange ?? art?.range ?? swordAutoRanges[skill.action];
      const usesLockedPoint=Boolean(art) || dao?.type==='target' || ['flying-sword','heaven-sword','sword-sweep','heaven-blade'].includes(skill.action);
      if (!range || (usesLockedPoint?aimDistance:distance)>range || target.playerTarget && skill.action==='guardian-sword') continue;
      const previous=hero.direction;
      if (facing) hero.direction=facing;
      if (skillCasting.castSkill(hero,skill,selected=>performSwordSkill(session,selected))) return true;
      hero.direction=previous;
    }
  }
  return false;
}

function performSwordSkill(session,skill,aim,manual=false) {
  if (isDaoSkill(skill.action)) return session.castDao?.(skill.action,aim) ?? false;
  if (Object.hasOwn(swordArts,skill.action)) {
    return castWithSwordIntent(liveHero.player, skill, manual, empowered => session.castSwordArt(skill.action,aim,empowered));
  }
  if (skill.action === 'sword-lunge') return session.castSwordLunge(aim);
  if (skill.action === 'guardian-sword') return session.castGuardianSword();
  if (skill.action === 'heaven-sword') return session.castHeavenSword(aim);
  if (skill.action === 'moon-sword') return session.castMoonSword();
  if (skill.action === 'basic-attack') return session.attack();
  if (skill.action === 'flying-sword') return session.castFlyingSword?.(aim) ?? false;
  if (skill.action === 'sword-domain') return session.castSwordDomain?.() ?? false;
  if (skill.action === 'sword-guard') return session.castSwordGuard?.() ?? false;
  if (skill.action === 'heaven-blade') return session.castHeavenBlade?.(aim) ?? false;
  if (skill.action === 'sword-sweep') return session.castSwordSweep?.(aim) ?? false;
  if (isFoundationAction(skill.action)) return session.castFoundationArt?.(skill) ?? false;
  return false;
}

function swordPressAllowed({session,hero,slot,skill}) {
  return game===session && liveHero===hero && practicePath==='sword' && !input.isBlocked() &&
    !hero.stunned && hero.hp>0 && hero.player.skillBook.skillAt(slot)===skill && hero.qi>=swordQiCost(hero.player,skill);
}

function castSwordSlot(state,aim) {
  const {session,hero,skill}=state;
  const cooldown=skillCasting.remaining(hero.player,skill.id);
  const cast=()=>swordPressAllowed(state) &&
    skillCasting.castSkill(hero,skill,selected=>performSwordSkill(session,selected,aim,true));
  if (!cooldown && cast()) {
    if (skill.action!=='sword-guard' && skill.action!=='guardian-sword') session.swordActions?.clear();
    return true;
  }
  return session.swordActions?.queue(skill.action,cast,cooldown,aim);
}

// Đổi phím hoặc đổi kiểu điều khiển thì mọi nhãn phím trên màn hình đổi theo.
keyBindings.onChange(()=>showKeyLabels(document));
showKeyLabels(document);

const swordAim=bindSwordAim({
  view,hint:aimHint,canvasPixels,mousePixels:()=>mousePoint,
  allowed:swordPressAllowed,
  cooling:({hero,skill})=>skillCasting.remaining(hero.player,skill.id)>swordInputWindow,
  renderHotbar:()=>{ if (liveHero) showSkillHotbar(liveHero); },cast:castSwordSlot,
  outOfReach:skill=>game?.showOutOfReach?.(skill.name)
});

// Ô 9: kỹ năng chủ động của pháp bảo, tách khỏi tám ô kỹ năng chung.
// Máy chủ (online) hoặc trận tháp tự quyết định; máy khách chỉ gửi yêu cầu.
function artifactArmedNotice(skill) {
  return skill.name+' đã vận. Đòn đánh trúng kế tiếp trong 5 giây sẽ phát động.';
}
function castArtifactSkill() {
  if (!game || pendingMap || !liveHero || isDialogOpen() || input.isBlocked()) return;
  const relic=activeArtifact(liveHero.player.equipment);
  if (!relic) return showStatus('Chưa mang pháp bảo. Mở Pháp Bảo để luyện và mang.');
  const skill=artifactSkill(relic.id,relic.level);
  if (!canUseArtifact(liveHero.player.tier,relic)) return showStatus(relic.name+' cần đạt '+relic.minimumTier.label+'.');
  if (liveHero.hp<=0) return;
  const [cooling=0,,armed=0]=liveHero.artifactStatus??[];
  if (cooling>0) return showStatus(skill.name+' hồi sau '+Math.ceil(cooling/1000)+' giây.');
  if (armed>0) return showStatus(artifactArmedNotice(skill));
  if (game.castArtifact) {
    const result=game.castArtifact();
    const state=typeof result==='object' ? result.status : result ? 'sent' : 'none';
    if (state==='armed') showStatus(artifactArmedNotice(skill));
    else if (state==='cooldown') showStatus(skill.name+' hồi sau '+Math.ceil(result.remaining/1000)+' giây.');
    else if (state==='none') showStatus('Pháp bảo chưa dùng được lúc này.');
    return;
  }
  if (onlineAccount && presence.castArtifact()) return;
  showStatus('Pháp bảo chỉ phát động khi đang đấu với quái hoặc người chơi.');
}
presence.onArtifactCast(({status:state,remaining})=>{
  const relic=liveHero && activeArtifact(liveHero.player.equipment);
  const skill=relic && artifactSkill(relic.id,relic.level);
  if (!skill) return;
  if (state==='armed') showStatus(artifactArmedNotice(skill));
  else if (state==='cooldown') showStatus(skill.name+' hồi sau '+Math.ceil(remaining/1000)+' giây.');
});
artifactSkillButton.addEventListener('pointerdown',event=>{
  if (event.button!==0) return;
  event.preventDefault();
  castArtifactSkill();
});
artifactSkillButton.addEventListener('click',event=>{ if (event.detail===0) castArtifactSkill(); });

const input = createInput(hud, {
  isBlocked: () => Boolean(flyingCrane) || playBlocked || advancingCultivation || Boolean(pendingMap) || isDialogOpen() || followingRequiredTrainingRoute(),
  allowTab: () => true,
  canMoveWithKeys: () => settings.controlMode() !== 'mouse',
  cancelSkillPress:swordAim.clear,
  useSkill(slot,event,button) {
    if (!game || pendingMap || !liveHero || isDialogOpen()) return;
    autoCombat.interrupt();
    if (practiceBooks[practicePath]) return castPracticeSlot(slot);
    const skill=liveHero.player.skillBook.skillAt(slot);
    if (!skill || liveHero.hp<=0) return;
    if (skill.action==='ban-thach-kiem-the' && game.releaseDao?.()) return;
    if (liveHero.qi<swordQiCost(liveHero.player,skill)) return;
    const state={session:game,hero:liveHero,skill,slot};
    if (!swordAim.start(state,event,button)) castSwordSlot(state);
  },
  castArtifact: () => castArtifactSkill(),
  dash: () => { autoCombat.interrupt(); if (!pendingMap) game?.dash(); },
  jump: () => { autoCombat.interrupt(); if (!pendingMap) game?.jump(); },

  meditate: () => {
    autoCombat.interrupt();
    if (pendingMap || !liveHero) return;
    liveHero.cultivationIntent = false;
    game?.toggleMeditation();
  },
  target: () => { autoCombat.interrupt({retarget:true}); if (!pendingMap && !craneCaptureTarget) game?.target?.(); },
  interact: interactHere,
  cancelMovement: () => {
    if (practicePath==='sword') game?.clearInputs?.();
    autoCombat.interrupt();
    if (clearSkillAim()) return;
    game?.cancelRun?.();
    game?.stopMeditation();
    if (chapterRoute) clearChapterRoute('Đã dừng dẫn đường.');
  },
  blur: () => { clearSkillAim(); mousePoint = undefined; game?.blur(); }
});
bindMobileFullscreen(mobileFullscreenButton, mobileFullscreenDialog, mobileLandscape, openDialog, input.clear);
mobileLandscape.addEventListener('change', () => {
  syncMobileSkillLayout();
  input.clear();
  if (!trainingPrompt.hidden) showTrainingPrompt(chapterOneView(player));
});
function openDialog(dialog) {
  mobileFeatureMenu.close();
  clearSkillAim();
  input.clear();
  game?.blur();
  dialog.showModal();
}

// Trong trận riêng chỉ có việc của trận đó, còn ở bản đồ chung thì ưu tiên nhặt đồ gần chân.
function interactHere() {
  if (tower?.active) game?.interact?.();
  else if (!pendingMap && !tryLootInteract()) game?.interact?.();
}

// Vào nơi có quái hoặc được PK thì tải sẵn tiếng boss và nhạc trận, lúc đánh khỏi chờ.
function prepareBattleSound(id) {
  setTimeout(()=>{
    if (activeMap!==id) return;
    if (sharedPveMaps.has(id) || huntCamps.has(id) || dungeons.has(id)) loadBank('quai');
    if (dungeons.has(id) || id===seaMapId) music.prepare('chien-boss');
    else if (!safeMaps.has(id)) music.prepare('giao-dau');
  },4000);
}

hud.openQuestDialogue = details => {
  if (!game || !liveHero || liveHero.hp <= 0 || pendingMap || isDialogOpen()) return false;
  game.cancelRun?.();
  if (chapterRoute) clearChapterRoute('Đã dừng dẫn đường.');
  return showQuestDialogue(details);
};

// Trận riêng của một cơ duyên: tách khỏi bản đồ chung, xong thì trở lại đúng chỗ đang đứng.
hud.chooseTopic = (topics, name) => itemWorkspace.chooseInteraction(topics, name);
hud.enterStory = async scene => {
  if (!tower || tower.active || pendingMap || isDialogOpen() || !liveHero?.hp) return;
  autoCombat.interrupt();
  game.cancelRun();
  game.stopMeditation();
  const result = await tower.startStory(scene);
  if (!result.ok) showStatus(result.message);
};

function persistProgress() {
  if (onlineAccount) void saveProgressNow();
  else saveGuestJourney();
}

function atCultivationSeat() {
  return !pendingMap && liveHero?.hp > 0 && game?.world.atCultivationSeat?.();
}

hud.chooseFirstSpiritRoot = startRite => {
  if (!liveHero || pendingMap || isDialogOpen()) return false;
  firstRootRite = startRite;
  showFeature('spirit-roots',liveHero,liveCombatPower);
  openDialog(featureDialog);
  return true;
};

hud.onAwakeningStart = () => {
  game?.cancelRun();
  if (chapterRoute) clearChapterRoute();
};
hud.onAwakeningResult = (profile, earned) => {
  showAwakening(profile, earned);
  refreshQuestTracker();
};

hud.openCultivation = () => {
  if (!liveHero || pendingMap || liveHero.hp <= 0 || isDialogOpen()) return false;
  game.cancelRun?.();
  setText(document.querySelector('#cultivation-result'), '');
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

const cultivationDestination = {id:'lesson-retreat-entrance',map:'tong-mon',title:'Cổng Linh Trì'};
document.querySelector('#go-to-spirit-pool').addEventListener('click', async () => {
  if (!canEnterRetreat(player)) return;
  quietSeatDialog.close();
  if (activeMap === retreatMapId) {
    await hud.openRetreatPractice();
  } else {
    const result = await goToChapterObjective(cultivationDestination);
    if (typeof result === 'string') setChapterRouteNotice(result);
  }
});

function openCultivationSheet() {
  if (!liveHero || pendingMap || isDialogOpen() || advancingCultivation) return;
  return hud.openCultivation();
}

document.querySelector('#open-cultivation-hud').addEventListener('click', openCultivationSheet);

const advanceMessages = {
  'max-tier': 'Đã tới Giả Đan, cảnh giới cao nhất hiện tại.',
  'layer-failed': 'Tiến tầng thất bại. Tu vi còn 90%, lần sau +5% tỷ lệ thành công.',
  'need-progress': 'Cần đạt 100% tu vi để tiến cảnh.',
  'need-stability': 'Cần hoàn thành bài ổn định căn cơ.',
  'need-story': 'Cần hoàn thành mốc chính tuyến trước khi đột phá.',
  'need-pill': 'Cần một Trúc Cơ Đan để đột phá.',
  'need-result': 'Cần chọn kết quả đột phá để thử.',
  'breakthrough-failed': 'Đột phá thất bại. Đã dùng 1 Trúc Cơ Đan, mọi Linh căn còn 50% Tu vi tầng 9.',
  advanced: 'Đã tiến cảnh.',
  breakthrough: 'Đã đột phá lên Trúc Cơ tầng 1.'
};

function refreshHeroHud(noticeOptions) {
  showHero(liveHero, totalCombatPower(player), noticeOptions);
}

const progressionAdminButton = document.querySelector('#open-progression-admin');
progressionAdminButton.hidden = new URLSearchParams(location.search).get('debug') !== '1';
progressionDebugDialog = bindProgressionDebug({
  adminButton: progressionAdminButton,
  tiers: [mortalTier,...cultivationTiers],
  openDialog: dialog => {
    if (quietSeatDialog.open) quietSeatDialog.close();
    if (featureDialog.open) featureDialog.close();
    openDialog(dialog);
  },
  getHero: () => game && !pendingMap ? liveHero : undefined,
  getCombatPower: totalCombatPower,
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
    const {rootIds, primaryId} = getSpiritRootView(activePlayer).profile;
    let updated;
    if (action === 'add' && !rootIds.includes(id)) updated = [...rootIds, id];
    if (action === 'remove' && rootIds.includes(id)) updated = rootIds.filter(rootId => rootId !== id);
    if (!updated) return false;
    activePlayer.setTestSpiritRoots(createSpiritRootProfile({awakened:true, rootIds:updated, primaryId}));
    return true;
  },
  selectTier(id) {
    const tier = id === mortalTier.id ? mortalTier : cultivationTiers.find(tier => tier.id === id);
    if (!tier || !applyPlayerTier(liveHero, tier)) return false;
    player.cultivation.progress = 0;
    const level = tier === mortalTier ? 0 : Math.min(9, tier.level);
    player.cultivation.initiation.rootProgress = {...Object.fromEntries(player.spiritRoots.rootIds.map(id => [id, tier === perfectedTier ? 1 : 0])),...(tier.realmId === 'truc-co' && {[daoBarId]:0})};
    if (tier.realmId === 'truc-co') player.cultivation.initiation.element = daoBarId;
    else {
      delete player.cultivation.initiation.daoCo;
      if (!player.spiritRoots.rootIds.includes(player.cultivation.initiation.element)) player.cultivation.initiation.element = player.spiritRoots.primaryId;
    }
    player.cultivation.initiation.rootTiers = Object.fromEntries(player.spiritRoots.rootIds.map(id => [id, level]));
    if (tier === perfectedTier) player.cultivation.progress = 1;
    refreshPlayerStats(liveHero);
    refreshQuestTracker();
    refreshHeroHud();
    return true;
  },
  setProgress(progress) {
    player.cultivation.progress = Math.min(1, Math.max(0, progress));
    if (player.tier.realmId === 'truc-co') {
      // Chỉ đặt thanh đang chọn: Đạo Cơ hoặc hành đang dung hợp.
      player.cultivation.initiation.rootProgress[player.cultivation.initiation.element] = player.cultivation.progress;
      const fused = settleFusion(player);
      if (fused) announceFusion(fused);
      refreshPlayerStats(liveHero);
    } else player.cultivation.initiation.rootProgress = Object.fromEntries(player.spiritRoots.rootIds.map(id => [id,player.cultivation.progress]));
    if (player.tier.realmId === 'luyen-khi') {
      player.tier = qiRefiningRealm(player);
      refreshPlayerStats(liveHero);
    }
    refreshHeroHud();
  },
  attemptAdvance(breakthroughSucceeded) {
    // Bảng admin: Viên Mãn thử Trúc Cơ với kết quả đã chọn, các tầng khác lên thẳng.
    const plan = practiceAdvancePlan(player);
    let result;
    if (player.tier === perfectedTier && plan?.kind === 'foundation') {
      if (!(player.cultivation.breakthroughPills >= 1)) result = 'need-pill';
      else if (typeof breakthroughSucceeded !== 'boolean') result = 'need-result';
      else result = advanceFromPractice(liveHero, true, {roll:() => breakthroughSucceeded ? 0 : .999999}) || 'need-progress';
    } else {
      result = advanceCultivation(liveHero, {stabilized:true, storyReady:true, breakthroughSucceeded});
      if (result === 'advanced' || result === 'breakthrough') {
        const level = player.tier.realmId === 'truc-co' ? 9 : Math.min(9, player.tier.level);
        const full = player.tier === perfectedTier ? 1 : 0;
        player.cultivation.progress = full;
        player.cultivation.initiation.rootProgress = {...Object.fromEntries(player.spiritRoots.rootIds.map(id => [id, full])),...(player.tier.realmId === 'truc-co' && {[daoBarId]:0})};
        if (player.tier.realmId === 'truc-co') player.cultivation.initiation.element = daoBarId;
        player.cultivation.initiation.rootTiers = Object.fromEntries(player.spiritRoots.rootIds.map(id => [id, level]));
        refreshPlayerStats(liveHero);
      }
    }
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
  const yardLesson = player && activeMap === defaultMap && chapterOneView(player).step === 'lesson-map-yard';
  mapTrainingYard.hidden = !yardLesson;
  const snow=activeMap==='rung-tuyet';
  document.querySelector('#map-hunt-key').hidden=!snow || !game?.world?.snowHunts?.regular;
  document.querySelector('#map-elite-key').hidden=!snow;
  setText(mapRouteHint, yardLesson ? 'Chọn Sân Kiếm trên bản đồ để dẫn đường tới Hứa An.' :
    snow ? 'Chọn tên quái để đi tới bãi săn. Dòng dưới là tên khu vực.' : routeHint);
  openDialog(mapDialog);
  if (liveHero) minimap.draw(liveHero, true);
});
mapTrainingYard.addEventListener('click', () => {
  const lesson = chapterOneView(player);
  if (lesson.step !== 'lesson-map-yard' || activeMap !== defaultMap) return;
  mapDialog.close();
  void goToChapterObjective({id:lesson.step,map:lesson.targetMap,title:lesson.title,followMap:true}).then(result => {
    if (typeof result === 'string') setChapterRouteNotice(result);
  });
});
mapOverview.addEventListener('click',async event=>{
  if(!mapDialog.open || pendingMap || !game?.goTo) return;
  const point=minimap.pointOnOverview(event.clientX,event.clientY);
  if(!point) return;
  if(!minimap.isExplored(point)) {
    setText(mapRouteHint,'Đi bộ đến vùng này để mở đường trên bản đồ.');
    return;
  }
  stopAutoForManualMove();
  const activeGame=game, token=Symbol();
  mapRouteRequest=token;
  setText(mapRouteHint,'Đang tìm đường…');
  // Điểm bị chặn hoặc nằm ở vùng không nối tới: đi đến chỗ gần nhất có thể tới.
  const found=await activeGame.goTo(point.x,point.y,{nearest:true});
  if(mapRouteRequest!==token || game!==activeGame || !mapDialog.open) return;
  mapRouteRequest=undefined;
  if(!found){
    setText(mapRouteHint,'Không tìm thấy lối tới điểm này.');
    return;
  }
  input.clear();
  mapDialog.close();
  if(activeGame.routeNearest?.()) showStatus('Đang đi đến vị trí gần nhất có thể tới.');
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
    if (button.dataset.hudPage === 'cultivation') return openCultivationSheet();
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
  const {step:id,targetMap:map,title} = chapterOneView(player);
  if (id === 'complete') {
    showFeature('quests',liveHero,liveCombatPower);
    openDialog(featureDialog);
    return;
  }
  const starting = requiresIntroductionStart();
  if (starting) {
    player.journeys[defaultMap].guided = true;
    hud.onChapterProgress();
  }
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
  document.querySelector('.controls'), () => {
    detailLimit = maps.get(activeMap)?.renderResolution?.maxWidth ?? maximumDetailWidth;
    resizeMap();
    resetFrameSampling();
  });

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
view.addEventListener('wheel', event => {
  // Ctrl-wheel includes browser pinch gestures and should keep its browser behavior.
  if (!game || pendingMap || playBlocked || isDialogOpen() || event.ctrlKey || event.metaKey || !event.deltaY) return;
  event.preventDefault();
  cameraZoom.zoomBy(event.deltaY,event.deltaMode);
}, {passive:false});
view.addEventListener('pointerdown', async event => {
  if (!game || pendingMap || advancingCultivation || isDialogOpen() || !liveHero) return;
  if (followingRequiredTrainingRoute()) return;
  const pixels = canvasPixels(event);
  const point = pixels && game.pointAt(pixels.x, pixels.y);
  if (swordAim.skill && event.button===0) {
    event.preventDefault();
    swordAim.place(point && groundPoint(game.world,point));
    return;
  }
  if (aimedSkill && event.button === 0) {
    event.preventDefault();
    const center = point && groundPoint(game.world, point);
    if (!center) return;
    const accepted = skillCasting.castSkill(liveHero, aimedSkill, skill => castPracticeSkill(skill, center));
    if (accepted) clearSkillAim();
    return;
  }
  if (event.button===0 && pixels && socialUI?.select(pixels)) return;
  if (event.button===0 && point && activeMap==='tong-mon' && !tower?.active) {
    const site=towerSiteAt(point.x,point.y);
    if(site){event.preventDefault();void approachTower(site);return;}
    if(!pendingMap && !isDialogOpen() && clickLibrarian(point)){event.preventDefault();return;}
  }
  if (event.button === 0 && point && game.world.touchSpiritStone?.(point.x, point.y)) {
    event.preventDefault();
    return;
  }
  if (!point || event.button===0 && craneCaptureTarget) return;
  if (settings.controlMode() !== 'mouse' || event.pointerType === 'touch') {
    const follow=()=>autoCombat.interrupt({retarget:true});
    if (event.button===0 && (game.pickWildCrane?.(point.x,point.y,follow) ||
        game.pickTrainingTarget?.(point.x,point.y,follow))) event.preventDefault();
    return;
  }
  event.preventDefault();
  // Chuột trái khoá mục tiêu để Auto đánh tiếp; chuột phải là bấm di chuyển: tắt Auto.
  if (event.button === 2) stopAutoForManualMove();
  else autoCombat.interrupt({retarget:event.button===0});
  if (event.button === 2) {
    const activeGame = game;
    const destination=groundPoint(activeGame.world,point);
    if (!await activeGame.goTo?.(destination.x, destination.y, {manual:true}) && game === activeGame) showStatus('Không có lối tới chỗ này');
  } else if (event.button === 0) game.pick?.(point.x, point.y);    // chuột trái chỉ để khoá; đánh bằng phím kỹ năng
});

// Đóng hộp thoại trả focus về nút đã mở nó (minimap, nút HUD); bỏ focus đó để Space/Enter/Q tiếp tục điều khiển nhân vật.
document.addEventListener('close', () => {
  const active = document.activeElement;
  if (active instanceof HTMLButtonElement && !active.closest('dialog[open]')) active.blur();
}, true);

function lockedControl(target) {
  return Object.entries(featureControls).find(([feature,selector])=>target.closest(selector) && !featureUnlocked(player,feature))?.[0];
}
document.addEventListener('click',event=>{
  if (!player || !(event.target instanceof Element)) return;
  const feature=lockedControl(event.target);
  if (!feature) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  const message='Mở ở Luyện Khí tầng '+featureLevels[feature];
  const dialog=event.target.closest('dialog');
  if (!dialog) return showStatus(message);
  const tip=document.createElement('output');
  tip.className='realm-tip';
  tip.textContent=message;
  dialog.querySelector('.realm-tip')?.remove();
  dialog.append(tip);
  setTimeout(()=>tip.remove(),2000);
},true);
function refreshFeatureLocks() {
  if (!player) return;
  document.querySelector('#alchemist-button').toggleAttribute('data-exam-ready',!!alchemistTrial(player)?.ready);
  for (const [feature, selector] of Object.entries(featureControls)) {
    const locked = !featureUnlocked(player, feature);
    for (const element of document.querySelectorAll(selector)) {
      if (locked && !element.hasAttribute('data-feature-locked')) element.dataset.featureLocked='LK'+featureLevels[feature];
      else if (!locked) element.removeAttribute('data-feature-locked');
    }
  }
  const view = chapterOneView(player);
  const control = view.tutorial && view.control ? document.querySelector(view.control) : null;
  const target = control && shortcuts.contains(control) && mobileFeatureMenu.collapsed ? mobileFeatureToggle : control;
  for (const element of document.querySelectorAll('[data-guide-target]')) if (element !== target) element.removeAttribute('data-guide-target');
  if (target && !target.hasAttribute('data-guide-target')) target.setAttribute('data-guide-target', '');
}
setInterval(refreshFeatureLocks, 1000);
// Bước "mở bảng" của chính tuyến hoàn thành khi bấm đúng nút được dạy.
document.addEventListener('click', event => {
  if (!player || !liveHero || pendingMap || !(event.target instanceof Element)) return;
  const {changed, message} = recordFeatureControl(player, event.target);
  if (!changed) return;
  if (message) showStatus(message);
  hud.onChapterProgress();
}, true);

const openAlchemist=bindAlchemist(alchemistDialog,{
  openDialog, getPlayer:()=>player,
  orderTime:()=>onlineAccount && onlinePractice?.view?.at ? onlinePractice.view.at+performance.now()-onlinePractice.at : Date.now(),
  nearElder:()=>nearDanElder(activeMap,liveHero),
  async order(command) {
    if (onlineAccount) {
      const result=await accounts.play('alchemy-order',{order:command});
      return result?.reason ?? 'Chưa kết nối được máy chủ.';
    }
    const result=handleOrder(player,command,Date.now(),nearDanElder(activeMap,liveHero));
    if (result) hud.onChapterProgress();
    return result || 'Kiểm tra lại điều kiện và dược vụ hôm nay.';
  },
  async study(command) {
    if (onlineAccount) {
      const result=await accounts.play('alchemy-study',{study:command});
      return result?.reason ?? 'Chưa kết nối được máy chủ.';
    }
    const result=canStartAlchemyTraining(player) && learnAlchemy(player,command);
    if (result) hud.onChapterProgress();
    return result || 'Chưa đủ điều kiện.';
  },
  async furnace(command) {
    if (onlineAccount) {
      const result=await accounts.play('furnace',{furnace:command});
      return result?.reason ?? 'Chưa kết nối được máy chủ.';
    }
    const result=canStartAlchemyTraining(player) && manageFurnace(player,command);
    if (result) hud.onChapterProgress();
    return result || 'Kiểm tra lại đan lô và nguyên liệu.';
  },
  async promote(target) {
    if (onlineAccount) {
      const result=await accounts.play('alchemist-exam',{count:target});
      return result?.reason ?? 'Chưa kết nối được máy chủ. Hãy thử lại.';
    }
    const rank=canStartAlchemyTraining(player) && promoteAlchemist(player,target);
    if (rank) hud.onChapterProgress();
    return rank ? 'Thăng phẩm thành công · '+rank : 'Chưa đủ điều kiện thăng phẩm.';
  }
});
hud.onDanElder=()=>{
  if (liveHero && !pendingMap && !isDialogOpen() && !playBlocked) openAlchemist('orders');
};
document.querySelector('#alchemist-button').addEventListener('click',()=>{
  if (!liveHero || pendingMap || isDialogOpen() || playBlocked) return;
  openAlchemist();
});

document.querySelector('#achievements-button').addEventListener('click', () => {
  if (!liveHero || pendingMap || isDialogOpen()) return;
  showFeature('achievements', liveHero, liveCombatPower);
  openDialog(featureDialog);
});

for (const dialog of [mapDialog, featureDialog]) {
  dialog.querySelector('.hud-dialog-close').addEventListener('click', () => dialog.close());
}
targetButton.addEventListener('click', () => {
  autoCombat.interrupt({retarget:true});
  if (!pendingMap) game?.target?.();
  targetButton.blur();
});
retryEncounter.addEventListener('click', () => {
  if (!pendingMap) game?.retry?.();
  retryEncounter.blur();
});
hud.interactButton.addEventListener('click', () => {
  interactHere();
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
  const reload = document.createElement('button');
  reload.type = 'button';
  reload.textContent = 'Tải lại trang';
  reload.addEventListener('click', () => location.reload());
  const details = document.createElement('small');
  details.textContent = `${phase} · ${error?.message ?? String(error)}`;
  if (isStaleCodeError(error)) {
    // Thử lại vẫn dùng module cũ đang nằm trong trang, nên chỉ mời tải lại.
    loadError.replaceChildren(staleCodeMessage(maps.get(id).name) + ' ', reload, details);
    loadError.hidden = false;
    return;
  }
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
  refreshFeatureLocks();
  // Bản đồ không có điểm nhiệm vụ vẫn bật nút: bấm sẽ dẫn về đúng bản đồ của nhiệm vụ.
  const chapter = player && game ? chapterOneView(player) : undefined;
  showTrainingPrompt(chapter);
  if (chapter?.tutorial && activeMap === chapter.tutorial.map && partyTab.getAttribute('aria-pressed') === 'true') setPartyTab(false);
  if (chapter && foldQuest.hidden) {
    foldQuest.hidden=false;
    setQuestFolded(readPlayerData('fold-quest',player)!==false);
  }
  mainQuestButton.disabled = !chapter;
  setText(document.querySelector('#journey-main-kind'),chapter?.step === 'complete' ? 'Hoạt động' : chapter?.tutorial ? 'Nhiệm vụ chính' : 'Tùy chọn');
  setText(mainQuestTitle, chapter?.step === 'complete' ? 'Mở nhật ký hoạt động' : chapter?.title ?? '');
  if (activeMap === retreatMapId) setText(hud.journeyObjective, chapter?.objective ?? '');
  const tutorial = chapter && chapter.step === chapter.tutorial?.step;
  mainQuestProgress.hidden = !tutorial;
  if (tutorial) setText(mainQuestProgress, player.tier === mortalTier ? 'Bắt buộc' : 'Nhập môn');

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
  if ((onArrival || point.npcId) && (document.hidden || isDialogOpen())) return;
  if (point.facing) liveHero.direction = point.facing;
  clearChapterRoute(`Đã đến · ${title}`);
  if (id === 'lesson-map-yard') onTrainingAction(id);
  if (onArrival) onArrival();
  else if (point.npcId && hasChapterObjective(id,map)) game.world.openChapterDialogue?.(id);
}

function hasChapterObjective(id, map) {
  const current = chapterOneView(player);
  return (id === cultivationDestination.id && map === cultivationDestination.map && canEnterRetreat(player)) ||
    (current.tutorial?.step === id && current.tutorial.map === map) || (current.step === id && current.targetMap === map && id !== 'complete') ||
    current.work.some(job => job.id === id && job.map === map);
}

async function goToChapterObjective({id,map,title,followMap = false}) {
  if (!liveHero || pendingMap || !maps.has(map)) return 'Đang tải bản đồ. Hãy thử lại sau.';
  if (!hasChapterObjective(id, map)) return 'Nhiệm vụ này hiện chưa thể dẫn đường.';
  if (liveHero.hp <= 0) return 'Hồi sinh để tiếp tục dẫn đường.';
  const current=chapterOneView(player);
  if (id === 'lesson-retreat-practice' && current.step === id) {
    if (featureDialog.open) featureDialog.close();
    if (activeMap === retreatMapId) return hud.openRetreatPractice();
    if (!await travelToMap(retreatMapId)) return 'Chưa thể vào Linh Trì.';
    return true;
  }
  if (current.step===id && current.main && current.control && !followMap) {
    if (featureDialog.open) featureDialog.close();
    document.querySelector(current.control)?.click();
    return true;
  }
  if (current.step===id && current.page && !followMap) {
    if (current.page==='map') {
      if (featureDialog.open) featureDialog.close();
      if (activeMap !== map && !await travelToMap(map)) return 'Chưa thể về Tông Môn.';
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
    const arrived = activeMap === map ? await showMap(map, route) : await travelToMap(map, route);
    if (!arrived) return chapterRoute === route ? fail(`Chưa thể đến ${maps.get(map).name}.`) : false;
    if (chapterRoute !== route) return false;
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

// Máy chủ chỉ cho đổi bản đồ khi đứng ở điểm chuyển của bản đồ hiện tại.
// Đang ở xa thì tự chạy tới đó; tới nơi là đổi bản đồ luôn, không phải chọn lại.
let departureToken=0;
// Đang chuẩn bị chuyển bản đồ (đi tới điểm chuyển, chờ hết giao tranh): Auto tạm dừng, không kéo người chơi vào trận.
let preparingTravel=false;
async function walkToDeparture(id) {
  preparingTravel=true;
  try { return await prepareDeparture(id); }
  finally { preparingTravel=false; }
}

// Đi tới bản đồ đích, kể cả khi phải qua Tông Môn (Linh Trì chỉ nối với Tông Môn).
// Mỗi chặng đều chạy tới điểm chuyển trước, vì máy chủ chỉ cho đổi bản đồ tại đó.
async function travelToMap(id, route) {
  if (activeMap===id) return true;
  if (sharedPveMaps.has(activeMap)) {
    const message='Hãy rời hoạt động hiện tại trước khi đi nơi khác.';
    showStatus(message);
    return false;
  }
  const viaSect=activeMap!==defaultMap && id!==defaultMap && (activeMap===retreatMapId || id===retreatMapId);
  for (const hop of viaSect ? [defaultMap,id] : [id]) {
    if (route && chapterRoute!==route) return false;
    if (!await walkToDeparture(hop) || !await showMap(hop, route)) return false;
    rememberMapInUrl(hop);
  }
  return true;
}

// Máy chủ từ chối chuyển bản đồ khi mới giao tranh dưới 5 giây: chờ hết thời gian đó trước khi mở màn hình chờ.
async function waitForPeace(token,session,from,hero) {
  for (;;) {
    const wait=session.combatRecovery?.() ?? 0;
    if (wait<=0) return true;
    showStatus(`Đang rời giao tranh, chuyển bản đồ sau ${Math.ceil(wait)} giây…`);
    await nextTick();
    if (token!==departureToken || game!==session || activeMap!==from || liveHero!==hero || pendingMap) return false;
    if (liveHero.hp<=0) return false;
  }
}

async function prepareDeparture(id) {
  const point=travelPoint(activeMap,id);
  if (!onlineAccount || !game) return true;
  const token=++departureToken, session=game, from=activeMap, hero=liveHero;
  autoCombat.interrupt();
  game.cancelRun?.();
  if (!point || atTravelPoint(activeMap,id,liveHero)) return waitForPeace(token,session,from,hero);
  // Dừng sâu trong vòng 64 px máy chủ cho phép, để vị trí phía máy chủ lệch vài px vẫn được đổi bản đồ.
  if (!await game.goTo(...point,{arrivalRadius:24})) {
    showStatus('Chưa tìm được lối đến điểm chuyển bản đồ.');
    return false;
  }
  showStatus(`Đang đi tới điểm chuyển bản đồ để sang ${maps.get(id)?.name ?? id}…`);
  for (;;) {
    // Chờ theo nhịp game (cả khi tab ẩn), không dùng setTimeout vốn bị trình duyệt làm chậm ở tab nền.
    await nextTick();
    // Chọn đích khác, đổi bản đồ hoặc phiên chơi mới: bỏ chuyến này.
    if (token!==departureToken || game!==session || activeMap!==from || liveHero!==hero || pendingMap) return false;
    if (atTravelPoint(activeMap,id,liveHero)) return waitForPeace(token,session,from,hero);
    // Hết đường mà chưa tới (người chơi tự di chuyển hoặc nhân vật bị hạ): dừng, không đổi bản đồ.
    if (!liveHero.destination || liveHero.hp<=0) {
      showStatus('Đã dừng đi tới điểm chuyển bản đồ.');
      return false;
    }
  }
}

for (const [id, info] of maps) {
  if (sharedPveMaps.has(id)) continue;
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.map = id;
  button.textContent = info.name;
  button.setAttribute('aria-pressed', 'false');
  button.addEventListener('click', async () => {
    mapDialog.close();
    // Return keyboard shortcuts to the game after making a selection.
    if (document.activeElement === button) button.blur();
    await travelToMap(id);
  });
  switcher.append(button);
}

hud.travelToMap = async id => {
  if (!game || !liveHero || liveHero.hp <= 0 || pendingMap || isDialogOpen()) return;
  await travelToMap(id);
};

function mapEntryIssue(id) {
  if(id===tideId){
    if(!onlineAccount)return 'Đăng nhập để tham chiến.';
    if(!featureUnlocked(player,'dungeons'))return 'Trấn uyên mở từ Luyện Khí 5.';
    if(activeMap!==id&&sharedPveMaps.has(activeMap))return 'Hãy rời hoạt động hiện tại trước.';
  }
  const map = maps.get(id);
  if (id===seaMapId && !featureUnlocked(player,'world-boss')) return 'Boss thế giới mở từ Luyện Khí 7.';
  if (dungeons.has(id) && localDungeonEntry!=='boss' && !featureUnlocked(player,'dungeons')) return 'Bí cảnh mở từ Luyện Khí 5.';
  if (id===seaMapId && (!onlineAccount || !worldBossEntry)) return 'Mở Boss thế giới cạnh Bí cảnh để vào Biển Bắc Minh.';
  if (dungeons.has(id) && (!onlineAccount || dungeonAdmission!==id)) return 'Mở Bí cảnh cạnh Thành tựu để vào phòng đội.';
  if (map?.canEnter && !map.canEnter(player)) return map.lockedMessage;
}

async function showMap(id, route) {
  if(tower?.active) return false;
  towerApproach=undefined;
  autoCombat.interrupt();
  if (playBlocked) return;
  const map = maps.get(id);
  if (!player || !map) return;
  const issue = mapEntryIssue(id);
  if (issue) {
    showStatus(issue);
    setChapterRouteNotice(issue);
    return false;
  }
  if (onlineAccount && game && id!==activeMap && (practiceKeeper.practicing || onlinePractice?.view.active)) {
    practiceKeeper.forget();
    void accounts.play('stop');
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
  if (partyInviteDialog.open) partyInviteDialog.close();
  if (dungeonDialog.open) dungeonDialog.close();
  // Bảng nào còn mở sẽ che màn hình chuyển bản đồ.
  if (worldBossDialog.open) worldBossDialog.close();
  if (progressionDebugDialog?.open) progressionDebugDialog.close();
  if (featureDialog.open) featureDialog.close();
  if (questDialogue.open) questDialogue.close();
  const token = ++request;
  const loadModule = () => map.load().catch(error => {
    if (token !== request) throw error;
    return map.load();
  });
  // Costume sheets load on demand; bring the player's own look with the map.
  const files = {...swordsmanFiles, ...map.assets, ...ownCostumeFiles(player, practicePath)};
  if (id===kunBranch.map) files['linh-ngu']=kunFiles['linh-ngu'];
  if (id==='khe-truc') files.sonTiger=tigerFiles.sonTiger;
  // Mount sheets load on demand; bring the one the hero is riding with the map.
  if (liveHero?.mounted) {
    const {required,optional}=mountArtKeys(liveHero.mounted);
    for (const key of [...required,...optional]) files[key]=mountArtFiles[key];
  }
  const total = Object.keys(files).length + 1;
  let loaded = 0;
  const markLoaded = () => {
    if (token === request && pendingMap === id) mapTransition.setProgress(80 * ++loaded / total);
  };
  pendingMap = id;
  loadError.hidden = true;
  view.setAttribute('aria-busy', 'true');
  if (!game) showStatus('Đang tải bản đồ…');
  const departing = !document.hidden && !reducedEffects.matches && activeMap !== id &&
    game?.world?.startTransit?.(liveHero, 'out');
  // Load assets during the lift. Only cover the scene after the runes flare.
  const covered = departing
    ? new Promise(resolve => setTimeout(resolve, 620)).then(() => {
        if (token === request) return mapTransition.start(map.name, true);
      })
    : mapTransition.start(map.name, Boolean(game));
  let phase = 'Tải dữ liệu';
  // Hỏi song song với lúc tải: nếu máy chủ đã chạy bản mới thì code trong trang đã cũ.
  const updated = newerBuildAvailable();
  const reloadForUpdate = () => {
    const returnMap = dungeons.has(id) ? dungeonReturnMap ?? activeMap : undefined;
    return canAutoReload(id) && reloadInto(id, returnMap);
  };

  try {
    const [module, atlases] = await Promise.all([
      loadModule().then(module => { markLoaded(); return module; }),
      loadAtlases(files, markLoaded),
      covered,
      loadGameFont()
    ]);
    if (token !== request) return;
    if (await updated && token === request && reloadForUpdate()) return false;
    phase = 'Khởi tạo bản đồ';
    mapTransition.prepare();
    if (!document.hidden) {
      // Yield before synchronous world creation so the preparation stage can paint.
      await new Promise(resolve => setTimeout(resolve, 0));
      if (token !== request) return;
    }
    input.clear();
    dynamicWidth = Infinity;
    stableFrames = 0;
    if (map.highRes && activeMap !== id) {
      detailLimit = map.renderResolution?.maxWidth ?? maximumDetailWidth;
    }
    setResolution(id);
    const nextGame = module.createSession
      ? module.createSession(ctx, atlases, input, hud, reducedEffects, player, cameraZoom.target)
      : createGame(ctx, module.createMap(ctx, atlases, player), atlases, input, hud, reducedEffects, player, cameraZoom.target, id);
    let authorizedPosition;
    if (onlineAccount && id!==activeMap) {
      try {
        // Máy chủ còn tính giao tranh (vd. vừa bị quái đánh): chờ thêm rồi xin lại, không bỏ chuyến đi giữa màn hình chờ.
        for (let attempt=0;;attempt++) {
          try {
            authorizedPosition=await presence.requestMap(id,{preview:dungeonAdmission===id && localDungeonEntry});
            break;
          } catch (error) {
            if (attempt>=6 || !/giao tranh/.test(error.message) || token!==request) throw error;
            await new Promise(resolve=>setTimeout(resolve,1000));
            if (token!==request) throw error;
          }
        }
      } catch (error) {
        nextGame.dispose?.();
        if (activeMap) setResolution(activeMap);
        showStatus(error.message);
        setChapterRouteNotice(error.message);
        mapTransition.finish(false);
        return false;
      }
    }
    const nextPath = supportsPracticePath(nextGame, practicePath) ? practicePath : 'sword';
    try {
      showTarget(null);
      if (authorizedPosition) nextGame.restorePosition(authorizedPosition.x,authorizedPosition.y);
      else if (initialPosition?.map === id) nextGame.restorePosition(initialPosition.x, initialPosition.y);
      else if (id === defaultMap && activeMap === retreatMapId) {
        nextGame.restorePosition(retreatEntrance.x, retreatEntrance.y + 22);
      }
      nextGame.setPracticePath?.(nextPath);
      nextGame.start();
      phase = 'Vẽ bản đồ nhỏ';
      minimap.setWorld(nextGame.world,id);
      if (liveHero) minimap.draw(liveHero, false);
    } catch (error) {
      nextGame.dispose?.();
      throw error;
    }
    phase = 'Vào bản đồ';
    game?.dispose?.();
    game = nextGame;
    currentAtlases=atlases;
    // The last map's own sheets are 100-200 MB decoded; let them go.
    if (activeMap && activeMap!==id) {
      const needed=new Set(Object.values(files));
      releaseImages(Object.values(maps.get(activeMap)?.assets ?? {}).filter(url=>!needed.has(url)));
    }
    preloadOwnMount(atlases,player);
    view.closest('.game-shell').toggleAttribute('data-tower-available',id==='tong-mon');
    if (practicePath !== nextPath) {
      showPracticePath(nextPath);
      if (liveHero) showSkillHotbar(liveHero);
    }
    if (dungeons.has(activeMap) && activeMap!==id) {
      dungeonAdmission=undefined;
      localDungeonEntry=false;
    }
    if (activeMap===seaMapId && activeMap!==id) worldBossEntry=false;
    flyingCrane=undefined;
    activeMap = id;
    if (id === retreatMapId && recordInitiationLesson(player,'lesson-retreat-entrance')) persistProgress();
    refreshQuestTracker();
    initialPosition = undefined;
    presence.setMap(id,{preview:dungeonAdmission===id && localDungeonEntry});
    resetFrameSampling();
    view.classList.toggle('pixelated-map', Boolean(map.highRes && (!map.renderResolution || map.renderResolution.pixelated)));
    announceMap(map.name);
    music.setMap(id);
    prepareBattleSound(id);
    syncDungeonLeave();
    setText(minimapTitle, map.name);
    playerPanel.hidden = false;
    mapHud.hidden = false;
    shortcuts.hidden = false;
    document.querySelector('#jade-dock').hidden = false;
    mobileFeatureMenu.close(false);
    setPartyTab(false);
    targetButton.hidden = !nextGame.target;
    huntSettings.refresh();
    autoAllowedHere=!(safeMaps.has(id) && !sharedPveMaps.has(id) && !huntCamps.has(id));
    syncAutoButton();
    hud.journey.hidden = !nextGame.interact || dungeons.has(id);
    // Keep pinned materials in the scrollable goals pane while in a dungeon.
    const materials=document.getElementById('material-track');
    if(materials){
      if(dungeons.has(id))document.getElementById('trial-goals').append(materials);
      else if(materials.parentElement!==hud.journey.parentElement)hud.journey.after(materials);
    }
    if (!nextGame.interact) hud.interactButton.hidden = true;
    hud.journeySpeech.hidden = true;
    view.setAttribute('aria-label', map.name + '. Dùng WASD hoặc phím mũi tên để di chuyển.');
    for (const button of switcher.children) {
      button.setAttribute('aria-pressed', String(button.dataset.map === id));
    }
    nextGame.world.startTransit?.(liveHero, 'in');
    mapTransition.finish(true);
    return true;
  } catch (error) {
    if (token !== request) return;
    if ((await updated || isStaleCodeError(error)) && token === request && reloadForUpdate()) return false;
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
  const resumed = !activeMap && maps.has(resumeAfterUpdate?.map) && !mapEntryIssue(resumeAfterUpdate.map) ? resumeAfterUpdate.map : undefined;
  resumeAfterUpdate = undefined;
  // Bản đồ đang mở dở trước khi trang tự tải lại; máy chủ vẫn duyệt lại khi vào (requestMap).
  // Không vào được thì về chỗ như mọi lần tải trang.
  if (resumed && await showMap(resumed)) return rememberMapInUrl(resumed, true);
  const id = !fromServer && maps.has(hash) ? hash : initialPosition?.map ?? defaultMap;
  const issue = mapEntryIssue(id);
  if (issue) {
    if (!activeMap && !await showMap(defaultMap)) return;
    rememberMapInUrl(activeMap, true);
    showStatus(issue);
    setChapterRouteNotice(issue);
    return;
  }
  if (await showMap(id) && fromServer) rememberMapInUrl(id, true);
}

function saveGuestJourney() {
  if (onlineAccount || !player?.journeys?.['tong-mon'] || !liveHero || !activeMap) return;
  const {tier,cultivation,journeys,currency,equipment,tower} = snapshotPlayer(player);
  savePlayerData('journey', player, {tier,cultivation,journeys,currency,equipment,tower});
}

let lastAnimationFrame = performance.now();
let skipFrameSample = true;
// Adaptive paint sampling only applies to the Auto setting.
let refreshInterval = 1000/60;
let paintCost = 0, paintEvery = 1;
function paintInterval() {
  if (graphics.fps !== 0) return 0;
  return paintEvery === 1 ? 0 : refreshInterval * (paintEvery - .5);
}
function samplePaintCost(ms) {
  paintCost += (ms - paintCost) * .1;
  if (paintEvery === 1 && refreshInterval < 12 && paintCost > refreshInterval * .85) paintEvery = 2;
  else if (paintEvery === 2 && paintCost < refreshInterval * .5) paintEvery = 1;
}
let lastHiddenTick;
// Promises waiting for the next game tick (animation frame, or the background clock while hidden).
const tickWaiters=[];
const nextTick=()=>new Promise(resolve=>tickWaiters.push(resolve));
// Frames stop or stall (hidden tab, slow frame): advance the game without drawing.
function tickWithoutFrames() {
  const now = performance.now();
  if (now-lastAnimationFrame >= 100) tick(now, true);
}
// Timers are throttled in a hidden tab (once a second, later once a minute): a worker keeps the beat there.
const backgroundClock=createBackgroundClock(tickWithoutFrames);
let lastPracticeSave = 0;
let lastPracticeTick = performance.now();

function resetFrameSampling() {
  lastAnimationFrame = performance.now();
  skipFrameSample = true;
  slowFrames = 0;
}

// Count completed paints, not the faster simulation ticks.
function createFpsMeter() {
  const badge = document.createElement('span');
  badge.hidden = true;
  badge.style.cssText = 'position:fixed;top:4px;left:50%;transform:translateX(-50%);z-index:9999;pointer-events:none;background:#091d21e8;color:#a6ffdb;padding:3px 8px;border-radius:4px;font: bold 13px monospace';
  view.parentElement.append(badge);
  let start, count = 0;
  document.addEventListener('visibilitychange', () => { start = undefined; });
  return (now, painted) => {
    badge.hidden = !graphics.meter || !game;
    if (!graphics.meter && !settingsDialog.open) { start = undefined; return; }
    if (start === undefined) { start = now; count = 0; return; }
    if (painted) count++;
    if (now-start < 1000) return;
    badge.textContent = game ? Math.round(count*1000/(now-start))+' FPS · '+view.width+'×'+view.height : 'Vào bản đồ để đo FPS';
    settings.updateMeter(badge.textContent);
    start = now;
    count = 0;
  };
}
const updateFps = createFpsMeter();
const paintDue = createPaintGate();

function tick(now, simulationOnly = false) {
  for (const resolve of tickWaiters.splice(0)) resolve();
  if (playBlocked) return;
  const hidden = document.hidden;
  const previousHiddenTick = lastHiddenTick;
  const practiceSeconds = previousHiddenTick === undefined ? Math.min(.1,Math.max(0,now-lastPracticeTick)/1000) : 0;
  lastPracticeTick = now;
  lastHiddenTick = hidden ? now : undefined;
  try {
    if (previousHiddenTick !== undefined && game && !tower?.active) {
      // Background timers can be delayed. Walk with the usual collision steps, but no further
      // than the server accepts in one go, and report each short step (see hidden-catch-up.js).
      const moving = Boolean(liveHero?.destination);
      const walked = catchUpHiddenWalk({from:previousHiddenTick, to:now,
        walking:() => Boolean(liveHero?.destination),
        advance:dt => game.advance(dt),
        report:game.reportMovement ? at => game.reportMovement(at) : undefined});
      // Movement steps already include ambient effects and restoration.
      game.advanceAmbient(Math.max(0,now-previousHiddenTick-walked)/1000);
      // Apply server corrections and keep the shared state current while the tab is hidden.
      if (moving && hidden) game.network?.(now, (now-previousHiddenTick)/1000);
    }
    // Tab ẩn vẫn giữ phiên vận công với máy chủ.
    if (hidden) syncOnlinePractice();
    // Game online: mở bảng chức năng không dừng thế giới, cảnh phía sau vẫn chạy và được vẽ liên tục.
    if (!hidden) {
      if (onlineAccount && player && applyWolfReward(player, presence.wolfReward())) {
        showStatus('Đã nhận thưởng săn Tuyết Lang.');
        if (liveHero) liveHero.wolfPickupUntil=performance.now()+1300;
        hud.onChapterProgress();
        void accounts.play('sync');
      }
      syncOnlinePractice();
      const axes=input.axes();
      // Tự di chuyển bằng phím AWSD / cần điều khiển: tắt Auto.
      if (axes.x || axes.y) stopAutoForManualMove();

      autoCombat.tick(now,game,liveHero,Boolean(pendingMap || preparingTravel || isDialogOpen() || chapterRoute || craneCaptureTarget ||
        followingRequiredTrainingRoute() || (liveHero?.meditating && !autoCombat.resting) || axes.x || axes.y),castAutoSkill);
      const resumed = previousHiddenTick !== undefined;
      // A slow visible frame can also wake the background timer. Do not
      // queue another paint, or consume the next frame's FPS allowance.
      const skipPaint = simulationOnly || !paintDue(now,graphics.fps,resumed);
      if(tower?.active){
        updateFps(now, game.frame(now,resumed,0,skipPaint) !== false);
        swordAim.current();
        return;
      }
      if (activeMap==='tong-mon' && !pendingMap && liveHero) {
        tower?.update();
        if (trialApproach && !liveHero.destination && !isDialogOpen()) {
          trialApproach=false;
          if (isNearItemPoint(relicCounter,activeMap,liveHero,relicCounterRange)) talkToLibrarian();
        }
        if(towerApproach && !liveHero.destination && !isDialogOpen()){
          const item=towerApproach;
          towerApproach=undefined;
          if(Math.hypot(liveHero.x-item.x,liveHero.y-item.y)<56) hud.onTower(item);
        }
      }
      if (flyingCrane && liveHero) {
        const flight=flyingCrane;
        const progress=Math.max(0,Math.min(1,(now-flight.at)/flight.ms));
        Object.assign(liveHero,craneFlightPosition(flight,progress),{direction:flight.direction,craneFlight:progress});
        if (progress===1 || liveHero.hp<=0 || !isCrane(liveHero.mounted)) {
          liveHero.craneFlight=undefined;
          flyingCrane=undefined;
        }
      }
      // Keep simulation and networking live, but budget fewer paints for
      // the dimmed map behind the animated tower guardian.
      const behindPreview=activeMap==='tong-mon' && tower?.previewingGuardian();
      const paintStart = graphics.fps === 0 ? performance.now() : 0;
      const painted = game?.frame(now, resumed, behindPreview ? 200 : paintInterval(), skipPaint);
      updateFps(now, Boolean(game) && painted !== false);
      if (graphics.fps === 0 && painted !== false && !behindPreview && previousHiddenTick === undefined) samplePaintCost(performance.now() - paintStart);
      showItemInteraction();
      syncCraneCapture();
      syncMountSupportButton();
      const guestSeat=!onlineAccount && isCultivating() && atCultivationSeat(), guestNow=Date.now();
      if (!onlineAccount && isCultivating() && practiceSpan(player,guestNow-practiceSeconds*1000,guestNow,guestSeat).gained) {
        const fused=settleFusion(player);
        growFusion();
        if (fused) {
          announceFusion(fused);
          saveGuestJourney();
        }
        if (player.cultivation.progress === 1) {
          game.stopMeditation();
          liveHero.cultivationIntent = false;
          hud.onCultivationReady();
        } else if (guestSeat && !fused && poolLeft(player,guestNow)===0) {
          poolReport={element:player.cultivation.initiation.element,from:guestPracticeFrom,to:player.cultivation.progress};
          stopPractice();
          saveGuestJourney();
          reportRetreat();
        } else if (now-lastPracticeSave >= 5000) {
          lastPracticeSave = now;
          saveGuestJourney();
        }
      }
      if (trackedQuestId !== trackedChapterWorkFor(game)) refreshQuestTracker();
      else refreshSideQuestDetail();
    }
    if (aimedSkill && liveHero?.hp <= 0) clearSkillAim();
    swordAim.current();
    flushSwordPractice();
    checkChapterArrival();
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
  const sampling = !skipFrameSample && !document.hidden && game && !pendingMap && !isDialogOpen();
  const dynamic = graphics.resolution === 'dynamic';
  if (sampling && (dynamic || (graphics.resolution === 'auto' && maps.get(activeMap)?.highRes)) &&
      view.width>detailFloor) {
    // Sustained stalls count even when the visible game falls below 11 FPS.
    if (elapsed>26) slowFrames += elapsed>=90 ? 3 : 1;
    else slowFrames = Math.max(0,slowFrames-1);
    if (slowFrames>=9) {
      if (dynamic) dynamicWidth = Math.max(detailFloor,view.width-Math.round(dynamicMax*.1));
      else detailLimit = Math.max(detailFloor,view.width-320);
      slowFrames = 0;
      setResolution(activeMap);
    }
  } else {
    slowFrames = 0;
  }
  if (dynamic && sampling && view.width<dynamicMax && elapsed<21) {
    stableFrames += elapsed;
    if (stableFrames>5000) {
      dynamicWidth = Math.min(dynamicMax,view.width+Math.ceil(dynamicMax*.05));
      stableFrames = 0;
      setResolution(activeMap);
    }
  } else stableFrames = 0;
  if (!skipFrameSample && elapsed>0 && elapsed<50) refreshInterval += (elapsed-refreshInterval)*.1;
  skipFrameSample = false;
  lastAnimationFrame = now;
  tick(now);
  if (mapDialog.open && !mapTrainingYard.hidden) {
    const point = chapterDestinationFor(game)?.('lesson-map-yard');
    const position = point && minimap.overviewPosition(point);
    if (position) {
      const bounds = mapTrainingYard.parentElement.getBoundingClientRect();
      mapTrainingYard.style.left = `${position.x-bounds.left}px`;
      mapTrainingYard.style.top = `${position.y-bounds.top}px`;
    }
  }
  updateTrainingPointer();
  updateTrial(activeMap,presence.trial(),onlineAccount?.localAdmin);
  worldBossPanel.updateHud(!pendingMap && game ? sharedPveMaps.get(activeMap)?.boss : undefined);
  requestAnimationFrame(frame);
}

document.addEventListener('visibilitychange', () => {
  resetFrameSampling();
  if (document.hidden) {
    // Không tắt Auto khi chuyển tab: tạm dừng và đánh tiếp khi quay lại.
    autoCombat.interrupt();
    if (!pendingMap) saveGuestJourney();
    input.clear();
    game?.blur();
    lastHiddenTick = lastAnimationFrame;
    backgroundClock.start();
  } else {
    backgroundClock.stop();
    // Catch up to the present; the next animation frame then resumes drawing.
    tick(performance.now());
  }
});
window.addEventListener('pagehide', () => {
  if (!onlineAccount && atCultivationSeat() && (isCultivating() || poolLeft(player,Date.now())===0)) leavePool(player,Date.now());
  saveGuestJourney();
});
window.addEventListener('hashchange', showMapFromHash);
window.addEventListener('popstate', showMapFromHash);
resizeMap();
if (typeof ResizeObserver !== 'undefined') new ResizeObserver(resizeMap).observe(view);
window.addEventListener('resize', resizeMap);
const accounts = bindAccounts(accountDialog, document.querySelector('#account-button'), () => {
  if (game && liveHero && !pendingMap && !tower?.active) {
    const {x,y} = liveHero;
    const snapshot=snapshotPlayer(player,{map:activeMap,x,y});
    snapshot.skills.formsVersion = 1;
    snapshot.skills.daoVersion = 1;
    attachSwordProofs(player, snapshot);
    const {initiation,breakthroughPills}=snapshot.cultivation;
    snapshot.cultivation={breakthroughPills,initiation:{learned:initiation.learned,element:initiation.element}};
    return snapshot;
  }
},openDialog,{
  onPlay:applyOnlinePractice,
  // Máy chủ đã cắt phần không hợp lệ khỏi bản lưu: số Linh thạch hiển thị không được cao hơn số thật.
  onCorrected({currency, skills}) {
    if (skills && player?.skillBook.sword.restoreLayout(skills)) {
      clearSkillAim();
      game?.swordActions?.clear();
      if (liveHero) showSkillHotbar(liveHero);
    }
    if (player && Number.isSafeInteger(currency?.linhThach) && player.currency.linhThach > currency.linhThach) {
      player.currency.linhThach = currency.linhThach;
    }
  },
  onReclaimed() {
    playBlocked=false;
    presence.resume();
  },
  onBlocked() {
    playBlocked=true;
    input.clear();
    presence.suspend();
    for (const dialog of document.querySelectorAll('dialog[open]')) if (dialog!==accountDialog) dialog.close();
  }
});
saveProgressNow = accounts.saveNow;
async function leaveIceDungeon() {
  if (pendingMap || !dungeons.has(activeMap)) return false;
  const destination=presence.me()?.returnMap ?? dungeonReturnMap ?? defaultMap;
  if (!await showMap(destination)) return false;
  dungeonReturnMap=undefined;
  rememberMapInUrl(destination);
  dungeonResult.hide();
  return true;
}
hud.leaveIceDungeon=leaveIceDungeon;
const dungeonResult=bindDungeonResult({dialog:document.querySelector('#dungeon-result'),openDialog,
  busy:()=>Boolean(pendingMap) || isDialogOpen(),leave:leaveIceDungeon,mapName:placeName});
presence.onDungeonResult(dungeonResult.receive);
async function submitLoot(command) {
  const result=await accounts.forge('loot',command,response=>{
    if (command.action==='crane' || groundByKind(command.action)) {
      const isHac=isCrane(liveHero?.mounted);
      const branch=groundByMount(liveHero?.mounted);
      const profile=branch?.profile??craneProfile;
      const previous=profile(player)?.id;
      if (response.result.crane) player.journeys[craneJourney]=response.result.crane;
      for (const {kind,journey} of groundBranches) {
        if (response.result[kind]) player.journeys[journey]=response.result[kind];
      }
      if (isHac || branch) {
        const current=profile(player);
        liveHero.mounted=current && current.id===previous?
          (isHac?craneMounts[current.tier-1].id:branch.mountIds[current.tier-1]):undefined;
      }
    }
    applyForgeSave(response);
    if (response.cultivation && ['brew','use','claim'].includes(command.action)) {
      Object.assign(player.cultivation,response.cultivation);
    }
  });
  if (!result?.effect || !liveHero) return result;
  const effect=supplyEffectBase(result.effect), share=supplyRestoreShare(result.effect);
  if (effect==='qi') liveHero.qi=result.qi??liveHero.qi+player.stats.maxQi*share;
  else if (effect==='stamina') liveHero.stamina=result.stamina??liveHero.stamina+player.stats.maxStamina*share;
  else if (effect==='light') liveHero.lootLightUntil=performance.now()+60_000;
  else if (effect==='home' || effect==='entrance') {
    for (const dialog of document.querySelectorAll('dialog[open]')) dialog.close();
    if (effect==='entrance') {
      const landing=result.relocation;
      if (landing?.map===activeMap) {
        input.clear();
        game?.cancelRun?.();
        game?.blur?.();
        presence.resetPvePrediction();
        game?.restorePosition(landing.x,landing.y);
      }
    } else if (await showMap(defaultMap)) rememberMapInUrl(defaultMap);
  }
  clampPlayerResources(liveHero);
  refreshHeroHud();
  return result;
}
let harvesting=false;
let craneCaptureTarget;
const captureHud=document.querySelector('#crane-capture');
const captureProgress=captureHud.querySelector('progress');
const captureLabel=document.querySelector('#crane-capture-label');
captureProgress.max=craneCaptureMs;

function syncCraneCapture() {
  const capture=presence.me()?.craneCapture;
  const target=craneCaptureTarget;
  captureHud.hidden=!target || target.map!==activeMap || pendingMap || liveHero?.hp<=0 || playBlocked;
  if (captureHud.hidden) return;
  if (capture?.id===target.id) {
    captureProgress.value=capture.elapsed;
    setText(captureLabel,capture.elapsed>=craneCaptureMs?'Đang lưu kết quả…':`Đang bắt ${target.name}`);
  } else if (captureProgress.value===0) {
    setText(captureLabel,'Đang bắt đầu thuần hóa…');
  }
}

const craneInteractionLabels={
  'hac-bai-lau':'Gom thức ăn và lông Hạc',
  'hac-linh-vu':'Chăm sóc Hạc bị thương',
  'hac-tran-gio':'Nhận kết quả Trấn Gió',
  'hac-ho-tong':'Bắt đầu hộ tống đàn Hạc',
  'hac-bao-ve-bai-dap':'Nhận kết quả bảo vệ bãi đáp'
};

function craneMissionIssue(site) {
  const bird=craneProfile(player);
  const stock=player.equipment.materials;
  switch (site.id) {
    case 'hac-linh-vu':
      if (bird.level<5) return 'Chăm Hạc bị thương cần Dã Hạc cấp 5.';
      if (!stock[craneFood]) return 'Cần 1 Thức Ăn Linh Thú để chăm Hạc bị thương.';
      break;
    case 'hac-tran-gio':
      if (!presence.me()?.craneElite) return 'Triệu Hạc và hạ Trúc Nha Trấn Gió, rồi quay lại nhận kết quả.';
      break;
    case 'hac-ho-tong':
      if (bird.level<35) return 'Hộ tống đàn Hạc cần Vân Hạc cấp 35.';
      break;
    case 'hac-bao-ve-bai-dap':
      if (!presence.me()?.craneEscort) return 'Triệu Hạc và hạ Trúc Nha Phá Gió tại bãi đáp.';
      break;
  }
}

// Truyền thừa Kiếm Vực: đã ghép bí tịch và đủ tu vi thì bấm Thủ các ở Tàng Vân Các là vào trận.
const trialReady=()=>activeMap===relicCounter.map && player && domainTrial(player)?.ready ? domainTrial(player) : undefined;
let trialApproach=false;
async function enterTrial() {
  const trial=trialReady();
  if (!trial || !tower || tower.active || pendingMap || isDialogOpen() || !liveHero?.hp) return;
  trialApproach=false;
  autoCombat.interrupt();
  game.cancelRun();
  game.stopMeditation();
  const result=await tower.startTrial(trial.rank);
  if (!result.ok) hud.showStatus(result.message);
}
// Thủ các giữ nhiều việc: nhiệm vụ đang tới lượt, mực cảnh trong sổ trực, truyền thừa và bộ sưu tầm di vật.
function librarianChoices() {
  const trial=trialReady();
  return [...(game?.world.npcTopics?.('librarian') ?? []),
    ...(trial ? [{label:'Vào truyền thừa Kiếm Vực · Bậc '+trial.name, run:()=>void enterTrial()}] : []),
    {label:'Sưu tầm di vật', run:()=>itemWorkspace.open('relics')}];
}
function talkToLibrarian() {
  const choices=librarianChoices();
  if (choices.length===1) choices[0].run();
  else itemWorkspace.chooseInteraction(choices,'Thủ các Kỷ Tàng');
}
// Bấm vào Thủ các: đang ở xa thì đi tới rồi mới mở bảng chọn.
function clickLibrarian(point) {
  if (!trialReady() || Math.abs(point.x-relicCounter.x)>26 || point.y<relicCounter.y-72 || point.y>relicCounter.y+10) return false;
  if (isNearItemPoint(relicCounter,activeMap,liveHero,relicCounterRange)) talkToLibrarian();
  else {
    autoCombat.interrupt();
    const current=game;
    void game.goTo(relicCounter.x,relicCounter.y+20,{arrivalRadius:12}).then(found=>{ trialApproach=Boolean(found) && game===current; });
  }
  return true;
}

function itemPointLabel(site) {
  if (site===tideExchange) return 'Đổi thưởng Bắc Minh';
  if (site===relicCounter) return librarianChoices().length>1 ? 'Nói chuyện với Kỷ Tàng' : 'Sưu tầm di vật';
  return craneInteractionLabels[site.id]??site.name;
}

function lockedWildCrane() {
  if (activeMap!==craneMap && activeMap!==kunBranch.map) return;
  const id=game?.lockedWildCrane?.();
  return id && presence.me()?.wildCranes?.birds?.find(bird=>bird.id===id);
}

const wildMountName=animal=>groundByKind(animal.kind)?.names[0]??'Dã Hạc';

function captureIssue(animal) {
  const name=wildMountName(animal);
  if (!mountStableSlots(player).includes(null)) return 'Cần một ô linh thú trống.';
  if (presence.me()?.wildCranes?.busy?.includes(animal.id)) return `${name} này đang được thuần hóa.`;
  if (Math.hypot(animal.x-liveHero.x,animal.y-liveHero.y)>craneCaptureRange) return `Đến gần ${name} đang khóa.`;
}

function nearbyWildMountName() {
  if (activeMap!==craneMap && activeMap!==kunBranch.map) return;
  const inBounds=({left,right,top,bottom})=>liveHero.x>=left-48 && liveHero.x<=right+35 &&
    liveHero.y>=top-28 && liveHero.y<=bottom+29;
  const kind=presence.me()?.wildCranes?.birds;
  for (const branch of groundBranches) {
    if (inBounds(branch.flockBounds) && kind?.some(animal=>animal.kind===branch.kind)) return branch.names[0];
  }
  if (inBounds(craneFlockBounds) && kind?.some(animal=>!animal.kind)) return 'Dã Hạc';
}

const mountSite=site=>craneSites.includes(site)||Boolean(groundBySite(site));

function captureWildCrane(bird) {
  if (harvesting) return;
  harvesting=true;
  autoCombat.interrupt();
  clearSkillAim();
  game?.cancelRun?.();
  input.clear();
  const facing=directionFromVector(bird.x-liveHero.x,bird.y-liveHero.y);
  if (facing) liveHero.direction=facing;
  const branch=groundByKind(bird.kind);
  craneCaptureTarget={id:bird.id,map:activeMap,name:wildMountName(bird)};
  captureProgress.value=0;
  syncCraneCapture();
  void submitLoot({action:branch?.kind??'crane',id:bird.id,birdId:(branch?.profile??craneProfile)(player)?.id}).then(result=>{
    if (result) hud.showStatus(result.message);
  }).catch(error=>hud.showStatus(error.message)).finally(()=>{
    harvesting=false;
    craneCaptureTarget=undefined;
    syncCraneCapture();
  });
}

function tryLootInteract() {
  if (!onlineAccount || !liveHero || flyingCrane || liveHero.hp<=0 || isDialogOpen()) return false;
  if (craneCaptureTarget) return true;
  const bird=lockedWildCrane();
  const captureHint=bird?captureIssue(bird):undefined;
  if (bird && !captureHint) {
    captureWildCrane(bird);
    return true;
  }
  const points=availableItemPoints();
  const seat=retreatSeatChoice(points);
  if (seat) itemWorkspace.chooseInteraction([{label:seat.label,run:()=>game?.interact?.()},...points.map(site=>({
    label:itemPointLabel(site), run:()=>interactWithItemPoint(site)
  }))]);
  else if (points.length>1 && !mountSite(points[0])) itemWorkspace.chooseInteraction(points.map(site=>({
    label:itemPointLabel(site), run:()=>interactWithItemPoint(site)
  })));
  else if (points.length) interactWithItemPoint(points[0]);
  else if (captureHint) hud.showStatus(captureHint);
  else {
    const nearby=nearbyWildMountName();
    if (!nearby) return false;
    hud.showStatus(`Nhấn ${keyBindings.label('target')} hoặc chạm vào ${nearby} để khóa mục tiêu, rồi đến gần và nhấn ${keyBindings.label('interact')}.`);
  }
  return true;
}

// Ở Linh Trì, phím E vẫn phải mở được Tu Vi dù đứng cạnh Giọt sương.
function retreatSeatChoice(points) {
  if (activeMap!==retreatMapId || !points.length || !game?.world.atCultivationSeat) return;
  return retreatInteraction({points,inWater:atCultivationSeat(),lessonStep:chapterOneView(player).step}).seat;
}

hud.itemPointPrompt=found=>{
  if (activeMap!==retreatMapId) return;
  const points=retreatInteraction({points:found,lessonStep:chapterOneView(player).step}).points;
  return {points,choice:points.length>1 || Boolean(retreatSeatChoice(points))};
};

function availableItemPoints() {
  const profile=craneProfile(player);
  const nearby=nearbyItemPoints(activeMap,liveHero);
  const points=activeMap===retreatMapId
    ? retreatInteraction({points:nearby,lessonStep:chapterOneView(player).step}).points : nearby;
  return points.filter(site=>{
    const branch=groundBySite(site);
    if (branch) return branch.visibleSite(site,branch.activeRecord(player),liveHero.mounted??null);
    if (!craneSites.includes(site)) return true;
    if (site.route) return isCrane(liveHero.mounted) && profile?.tier>=site.route.tier &&
      (!site.route.escort || site.route.escort===profile.escort);
    if (site.id==='hac-linh-vu') return profile?.tier===1 && !profile.healed;
    if (site.id==='hac-tran-gio') return profile?.tier>=3 && !profile.elite;
    if (site.id==='hac-ho-tong') return false;
    if (site.id==='hac-bao-ve-bai-dap') return profile?.escort===3;
    return Boolean(profile);
  });
}

presence.onCraneFlight(({from,to,ms,direction,landed,birdId,message})=>{
  if (message) { hud.showStatus(message); return; }
  if (!liveHero || !isCrane(liveHero.mounted) || pendingMap) return;
  if (landed) {
    const bird=craneProfile(player);
    const site=craneSites.find(site=>site.id===landed);
    if (!site || !bird || birdId!==bird.id || (site.route.escort ? bird.escort!==site.route.escort : bird.routes.includes(landed))) return;
    void submitLoot({action:'crane',id:'land-'+landed,birdId}).then(result=>{
      hud.showStatus(result?.message??'Ghi nhận tuyến gió trong bảng Linh thú.');
    }).catch(()=>hud.showStatus('Ghi nhận tuyến gió trong bảng Linh thú.'));
    return;
  }
  if (!from || !to) return;
  input.clear();
  game.cancelRun?.();
  flyingCrane={from,to,ms:ms??craneFlightMs,direction:direction??1,at:performance.now()};
  hud.showStatus('Đạp Gió');
});
const updatePetHud=bindPetHud(document.querySelector('#player-panel'),id=>{
  mountPanel.dataset.focusPet=id;
  mountButton.click();
},submitLoot,message=>hud.showStatus(message));
function syncMountSupportButton() {
  const view=onlineAccount && liveHero?.hp>0 && !pendingMap && !playBlocked ? presence.me() : undefined;
  updatePetHud(view&&featureUnlocked(player,'mounts')?player:null,view?.spiritPet);
  if(featureDialog.open&&!mountPanel.hidden&&(view?.spiritPet?.wait||mountPanel.dataset.resting==='true')){
    mountPanel.dispatchEvent(new Event('pet-recovery'));
  }
  renderMountSupportStatus(view);
  const skill=view?.secondSupport?.returning?view.secondSupport:view?.craneSupport;
  const visible=Boolean(skill?.returning && touchControls.matches);
  if (craneSupportButton.hidden===visible) craneSupportButton.hidden=!visible;
  if (!visible) return;
  setText(craneSupportLabel,'Về');
  const blocked=String(Boolean(skill.blocked));
  if (craneSupportButton.getAttribute('aria-disabled')!==blocked) {
    craneSupportButton.setAttribute('aria-label','Trở về điểm Dẫn Phong');
    craneSupportButton.setAttribute('aria-disabled',blocked);
  }
}

function useMountSupport() {
  if (!liveHero || liveHero.hp<=0 || pendingMap || playBlocked || isDialogOpen()) return;
  const view=presence.me();
  if (view?.craneSupport?.returning || view?.secondSupport?.returning) presence.useCraneSupport();
}

craneSupportButton.addEventListener('click',()=>{
  if (craneSupportButton.getAttribute('aria-disabled')!=='true') useMountSupport();
});
window.addEventListener('keydown',event=>{
  if (keyBindings.actionFor(event.code)!=='support' || event.repeat || event.ctrlKey || event.altKey || event.metaKey ||
      event.target?.matches?.('input,textarea,[contenteditable]')) return;
  useMountSupport();
});

function interactWithItemPoint(site) {
  if (!availableItemPoints().includes(site) || liveHero.hp<=0) return;
  if (site.route) { presence.startCraneFlight(site.id); return; }
  const branch=groundBySite(site);
  if (branch) {
    if (harvesting) return;
    harvesting=true;
    void submitLoot({action:branch.kind,id:site.id,birdId:branch.activeRecord(player)?.id}).then(result=>{
      if (result) hud.showStatus(result.message);
    }).catch(error=>hud.showStatus(error.message)).finally(()=>{harvesting=false;});
    return;
  }
  if (craneSites.includes(site)) {
    if (harvesting) return;
    const issue=craneMissionIssue(site);
    if (issue) { hud.showStatus(issue); return; }
    harvesting=true;
    void submitLoot({action:'crane',id:site.id,birdId:craneProfile(player)?.id}).then(result=>{
      if (result) hud.showStatus(result.message);
    }).catch(error=>hud.showStatus(error.message)).finally(()=>{ harvesting=false; });
    return;
  }
  if (site===tideExchange) { itemWorkspace.open('exchange','tide'); return; }
  if (site===relicCounter) { talkToLibrarian(); return; }
  if (site===kheDrillHarvest && presence.me()?.kheDrill?.phase!=='complete') {
    presence.startKheDrill();
    return;
  }
  if (harvesting) return;
  harvesting=true;
  void submitLoot({action:'harvest',id:site.id}).then(result=>{
    if (result) hud.showStatus('Đã thu thập '+site.name+'.');
  }).catch(error=>hud.showStatus(error.message)).finally(()=>{harvesting=false;});
}
// Tuyết Lang tuần tra trên hồ băng ở Rừng Tuyết.
const snowWolfDen={map:'rung-tuyet',name:'Tuyết Lang',points:[[885,172]]};
async function guideToItemPoint(point, hunt) {
  if (!point) return;
  itemWorkspace.close();
  if (point.map!==activeMap && !await travelToMap(point.map)) return;
  if (!game) return;
  if (hunt) {
    const radius=(hunt.aggro??huntLeash)+26;
    const candidates=hunt.points.flatMap(([x,y])=>Array.from({length:12},(_,index)=>({
      x:Math.round(x+radius*Math.cos(index*Math.PI/6)),y:Math.round(y+radius*Math.sin(index*Math.PI/6))
    }))).filter(({x,y})=>game.world.canWalk(x,y) &&
      (huntCamps.get(point.map)??[]).every(camp=>camp.points.every(([a,b])=>Math.hypot(x-a,y-b)>huntLeash+12)))
      .sort((a,b)=>Math.hypot(a.x-liveHero.x,a.y-liveHero.y)-Math.hypot(b.x-liveHero.x,b.y-liveHero.y));
    for (const candidate of candidates.slice(0,6)) {
      if (await game.goTo(candidate.x,candidate.y,{arrivalRadius:9})) {
        hud.showStatus('Đang dẫn đến lối tiếp cận '+point.name+'.');
        return;
      }
    }
    hud.showStatus('Chưa tìm được lối tiếp cận an toàn cho '+point.name+'.');
    return;
  }
  const arrivalRadius=point.range?Math.min(18,point.range-8):24;
  if (!await game.goTo(point.x,point.y,{arrivalRadius})) hud.showStatus('Chưa tìm được đường đến '+point.name+'.');
  else hud.showStatus('Đang dẫn đường đến '+point.name+'.');
}
let itemInteractionLabel;
function showItemInteraction() {
  let label,craneHint=false;
  if (onlineAccount && liveHero && !pendingMap && !flyingCrane && !craneCaptureTarget && liveHero.hp>0) {
    const bird=lockedWildCrane();
    const hint=bird?captureIssue(bird):undefined;
    if (bird && !hint) label=`Bắt ${wildMountName(bird)} đang khóa`;
    else {
      const points=availableItemPoints();
      const nearby=nearbyWildMountName();
      if (points.length) label=(points.length===1 && !retreatSeatChoice(points)) || mountSite(points[0])
        ? itemPointLabel(points[0]):'Chọn điểm tương tác';
      else if (hint || nearby) {
        craneHint=true;
        label=hint??`Q hoặc chạm ${nearby} để khóa`;
      }
    }
  }
  hud.interactButton.toggleAttribute('data-crane-hint',craneHint);
  if (!label) {
    if (itemInteractionLabel && hud.interactLabel.textContent===itemInteractionLabel) hud.interactButton.hidden=true;
    itemInteractionLabel=undefined;
    return;
  }
  itemInteractionLabel=label;
  hud.interactButton.hidden=false;
  setText(hud.interactLabel,label);
}
async function goToMaterial({page,id,shop,...options}){
  if(!liveHero||pendingMap||!liveHero.hp||playBlocked||tower?.active)return;
  const destination=page==='smith'?'enhancement':page==='refine'?'craft':page;
  if(!['enhancement','craft','alchemy','artifacts','flightGear','mounts','furnace','spirit-roots','tower','market','site','hunt','story','dungeon','boss','daily','checkin','exchange'].includes(destination))return;
  closeItemDetail();
  for(const dialog of [featureDialog,quietSeatDialog,alchemistDialog,itemDialog])if(dialog.open)dialog.close();
  itemWorkspace.close();
  if(isDialogOpen())return;
  if(featureLevels[destination]&&!featureUnlocked(player,destination))return showStatus('Cần Luyện Khí '+featureLevels[destination]+'.');
  switch(page){
    case 'site':return guideToItemPoint(id==='herb'?{...herbs[0],map:defaultMap,name:'Linh Dược Các'}:itemPoints.find(site=>site.id===id));
    case 'hunt':{
      const camp=id==='tuyet-lang'?snowWolfDen:huntSpecies.get(id);
      if(camp)return guideToItemPoint({map:camp.area??camp.map,name:camp.name},camp);
      return;
    }
    case 'story':{
      const scene=sceneAt(player,id),refusal=entryRefusal(player,scene);
      if(refusal)return showStatus(refusal);
      return guideToItemPoint({...storyScenes[scene].place,name:storyScenes[scene].title});
    }
    case 'tower':
      if(activeMap!==defaultMap&&!await travelToMap(defaultMap))return;
      return approachTower({...towerKeeper,shop});
    case 'dungeon':return dungeonPanel.open(id);
    case 'boss':return worldBossPanel.open();
    case 'market':return marketDialog.dispatchEvent(new CustomEvent('find-market-item',{detail:marketItem(id)?.name??''}));
    case 'exchange':return itemWorkspace.open('exchange');
    case 'daily':return dailyButton.click();
    case 'checkin':return checkinButton.click();
    case 'furnace':return openAlchemist('furnace',false,id);
  }
  showFeature(destination,liveHero,liveCombatPower,{...options,id,mode:page==='refine'?'refine':options.mode});
  openDialog(featureDialog);
  const panel=featureDialog.querySelector('[data-hud-panel="'+destination+'"]');
  if(page==='smith')panel.querySelector('.item-workspace-tabs button:last-child')?.click();
  if(page==='mounts'&&options.tab)panel.querySelector('[data-mount-tab="'+CSS.escape(options.tab)+'"]')?.click();
  const target=page==='smith'?'[data-smith]':page==='alchemy'?'[data-alchemy-recipe]':'[data-forge-select]';
  const node=[...panel.querySelectorAll(target)].find(n=>(n.dataset.smith??n.dataset.alchemyRecipe??n.dataset.forgeSelect)===id);
  if(node){
    node.scrollIntoView({block:'nearest',inline:'nearest'});
    node.animate([{outline:'2px solid #ffd887'},{outline:'2px solid transparent'}],{duration:1600});
  }
}

function openItemFeature(page) {
  if (!liveHero || pendingMap) return;
  itemWorkspace.close();
  if (page==='orders') return openAlchemist(page,true);
  if (page==='cultivation') {
    openCultivationSheet();
    return;
  }
  showFeature(page,liveHero,liveCombatPower);
  openDialog(featureDialog);
}
const itemWorkspace=bindItemWorkspace(itemDialog,{
  player:()=>player, account:()=>onlineAccount, map:()=>activeMap, openDialog,
  submit:submitLoot, decompose:decomposeItem, load:accounts.loadLoot, openFeature:openItemFeature,
  nearExchange:()=>nearTideExchange(activeMap,liveHero),
  nearRelics:()=>isNearItemPoint(relicCounter,activeMap,liveHero,relicCounterRange),
  nearHarvest:()=>nearbyItemPoints(activeMap,liveHero).some(site=>site.gifts),
  harvest:tryLootInteract,
  goToExchange:()=>guideToItemPoint(tideExchange),
  goToRelics:()=>guideToItemPoint(relicCounter),
  goToHunt:(map,camp)=>guideToItemPoint({map,name:lootSources[camp.id].name},camp),
  openAppearance(id) {
    itemWorkspace.close();
    showFeature('appearance',liveHero,liveCombatPower,id);
    openDialog(featureDialog);
  }
});
for (const button of document.querySelectorAll('[data-item-open]')) {
  button.addEventListener('click',()=>{
    if (!liveHero || pendingMap) return;
    if (featureDialog.open) featureDialog.close();
    itemWorkspace.open(button.dataset.itemOpen);
  });
}
const activityLoot={
  player:()=>player, load:accounts.loadLoot, online:()=>Boolean(onlineAccount),
  rewards:filter=>itemWorkspace.open('rewards',filter),
  exchange:filter=>itemWorkspace.open('exchange',filter)
};
bindLootPanel(document.querySelector('[data-loot-dungeon]'),{...activityLoot,sources:['ice-bat','ice-boss','van-moc','xich-diem','thien-loi','kiem-trung'],filter:'ice'});
bindLootPanel(document.querySelector('[data-loot-kun]'),{...activityLoot,sources:['kun-boss'],filter:'boss'});
// Quái vùng tự trả đồ vào túi. Gói không nhận được vẫn còn trong Thưởng chờ nhận.
const huntClaims=[];
let claimingHunts=false;
// Nhiều gói rơi cùng lúc gửi chung một yêu cầu (tối đa huntClaimBatch gói): máy chủ chỉ lưu tiến độ một lần.
const huntClaimBatch=10;
async function claimHuntLoot() {
  if (claimingHunts || playBlocked) return;
  claimingHunts=true;
  try {
    for (let busy=0;huntClaims.length && busy<40;) {
      // Nhóm thưởng (group:…) nhận riêng; các gói lẻ liền nhau gom chung.
      const single=huntClaims.findIndex(({event})=>event.startsWith('group:'));
      const batch=huntClaims.slice(0,single===0 ? 1 : Math.min(huntClaimBatch,single<0 ? huntClaims.length : single));
      const [claim]=batch;
      let result;
      try {
        result=await submitLoot(batch.length>1 ? {action:'claim',id:claim.event,ids:batch.map(({event})=>event)} : {action:'claim',id:claim.event});
      } catch (error) {
        if ((!error.status || error.status>=500) && (claim.retries??0)<3) {
          claim.retries=(claim.retries??0)+1;
          busy++;
          await new Promise(resolve=>setTimeout(resolve,650*claim.retries));
          continue;
        }
        huntClaims.splice(0,batch.length);
        if (error.message==='Phần thưởng đã nhận hoặc chưa có.') continue;
        for (const {gifts,name} of batch) {
          rewards.show(gifts.map(({id,name:label,count})=>({id,label:`${label} · chờ nhận`,amount:count,icon:materialIconUrl(id)})));
          showStatus(`${error.message} Đồ của ${name} đang ở Thưởng chờ nhận.`);
        }
        continue;
      }
      if (result===null || result===undefined) { busy++; await new Promise(resolve=>setTimeout(resolve,500)); continue; }
      // Gói không có trong danh sách đã nhận là gói đã nhận trước đó. Máy chủ cũ chưa trả danh sách thì chỉ bỏ gói đầu.
      const done=Array.isArray(result.claimed) ? batch : [claim];
      huntClaims.splice(0,done.length);
      // Đồ đã vào túi: bộ thông báo nhận đồ tự hiện theo số lượng tăng thêm.
    }
  } finally {
    claimingHunts=false;
    if (huntClaims.length && !playBlocked) setTimeout(()=>void claimHuntLoot(),1000);
    void itemWorkspace.refresh();
  }
}
function queueLootClaim(event,gifts,name) {
  if (!event || !gifts?.length || huntClaims.some(claim=>claim.event===event)) return;
  huntClaims.push({event,gifts,name});
  void claimHuntLoot();
}
// Đồ rơi từ quái vùng, dơi Băng Mạch, rương bí cảnh và Côn Tổ: nhận thẳng vào túi.
presence.onHuntDefeat(({t,kind,event,gifts,limited,damage,ineligible})=>{
  if (t!=='hunt-loot') return;
  const source=lootSources[kind];
  const name=source?.name ?? huntSpecies.get(kind)?.name ?? 'quái';
  const contribution=Number.isFinite(damage)?` · ${damage.toLocaleString('vi-VN')} sát thương`:'';
  if (ineligible) showStatus(`${name}${contribution} · Chưa đủ ${source.minDamage} sát thương để nhận thưởng.`);
  else if (limited) {
    const period=source?.window==='hour'?'trong giờ':source?.window==='run'?'trong lượt bí cảnh':'hôm nay';
    showStatus(`${name}${contribution} · Đã hết lượt thưởng ${period}.`);
  } else if (!gifts?.length) showStatus(`${name} không rơi vật phẩm lần này.`);
  else {
    if (contribution) showStatus(`${name}${contribution} · Đủ điều kiện nhận thưởng.`);
    queueLootClaim(event,gifts,name);
  }
});
// Đồ phát khi người chơi đang thoát game (ví dụ rương bí cảnh chốt sau khi rời): nhận khi vào lại.
async function sweepPendingLoot() {
  const view=await accounts.loadLoot().catch(()=>undefined);
  for (const {id,source,gifts} of view?.receipts ?? []) queueLootClaim(id,gifts,lootSources[source]?.name ?? 'Phần thưởng');
}
// Receipts may arrive after the combat event or while another screen is open.
setInterval(()=>{ if (onlineAccount) void itemWorkspace.refresh(); },12000);
const updateTrial=bindTrialProgress(document.querySelector('#trial-progress'),async()=>{
  const data=presence.trial();
  if(!data || data.id!==activeMap || !game || !liveHero || pendingMap)return;
  const goals=data.goals?.length?data.goals:data.dots;
  if(!goals.length)return;
  const distance=([x,y])=>Math.hypot(x-liveHero.x,y-liveHero.y);
  const [x,y]=goals.reduce((a,b)=>distance(a)<distance(b)?a:b);
  stopAutoForManualMove();
  const layout=geography(activeMap);
  const bank=layout.waterAt?.(x,y)?layout.shorePoint(x,y):null;
  if(!await game.goTo(bank?.x??x,bank?.y??y,{nearest:true,arrivalRadius:data.ritual?8:bank?6:32}))showStatus('Đã ở gần mục tiêu hoặc chưa thể di chuyển.');
});
const dungeonPanel=bindDungeons(dungeonDialog,{
  points:()=>cultivationPoints(player?.tier),
  presence,showStatus,showMember:member=>socialUI?.showMember(member),
  openDialog,inviteDialog:partyInviteDialog,invite:()=>socialUI?.invite(),activeMap:()=>activeMap,online:()=>Boolean(onlineAccount),
  load:accounts.loadDungeons,updateParty:accounts.updateParty,
  enter:enterDungeon,
  leave:leaveIceDungeon
});
async function enterDungeon(id,mode,solo=false) {
  if (!liveHero || liveHero.hp<=0 || pendingMap) throw new Error('Chưa thể vào bí cảnh lúc này.');
  const result=await accounts.enterDungeon(id,mode,solo);
  if (result.items.some(item=>item.id===id && item.active)) {
    dungeonReturnMap=activeMap;
    dungeonAdmission=id;
    if (await showMap(id)) rememberMapInUrl(id);
  }
  return result;
}
// Cả đội tự vào sau khi máy chủ nhận đủ xác nhận.
bindDungeonFollow({presence,showStatus,
  known:id=>dungeons.has(id) && Boolean(onlineAccount),
  inside:id=>activeMap===id || pendingMap===id,
  enter:enterDungeon});
// Nút "Rời bí cảnh" luôn hiện trên HUD và trong bản đồ khi đang ở trong bí cảnh.
function syncDungeonLeave() {
  const inside=sharedPveMaps.has(activeMap);
  for (const button of document.querySelectorAll('.dungeon-leave')) {
    button.hidden=!inside;
    button.textContent=activeMap===tideId?'Rời Trấn uyên':activeMap===seaMapId ? 'Rời Bắc Minh' : 'Rời bí cảnh';
  }
}
for (const button of document.querySelectorAll('.dungeon-leave')) {
  button.addEventListener('click',async()=>{
    if (pendingMap || button.disabled) return;
    button.disabled=true;
    try {
      if (mapDialog.open) mapDialog.close();
      if (dungeons.has(activeMap)) return await leaveIceDungeon();
      // Rời biển: về bản đồ lúc vào (máy chủ cũng chỉ cho về đó); tải lại trang thì về Vọng Triều.
      const destination=presence.me()?.returnMap ?? dungeonReturnMap ?? (activeMap===tideId?defaultMap:'vong-trieu');
      if (await showMap(destination)) {
        dungeonReturnMap=undefined;
        rememberMapInUrl(destination);
      }
    } finally { button.disabled=false; syncDungeonLeave(); }
  });
}
const openTide=bindTide({
  presence,openDialog,inside:()=>activeMap===tideId&&!pendingMap,
  issue:()=>mapEntryIssue(tideId),
  async enter(){
    if(pendingMap||!liveHero||liveHero.hp<=0)return;
    if(activeMap===tideId){document.querySelector('#dungeon-leave-button').click();return;}
    const previous=activeMap;
    if(await showMap(tideId)){dungeonReturnMap=previous;rememberMapInUrl(tideId);}
  },
  async go(x,y){
    if(activeMap!==tideId||pendingMap||!liveHero?.hp)return;
    stopAutoForManualMove();
    if(!await game.goTo(x,y,{nearest:true,arrivalRadius:28}))showStatus('Chưa tìm được lối đến tuyến phòng thủ.');
  }
});
document.querySelector('#tide-button').onclick=()=>{if(liveHero&&!pendingMap&&!isDialogOpen())openTide();};
const worldBossPanel=bindWorldBoss(worldBossDialog,{
  rankingHud:document.querySelector('#boss-ranking-hud'),
  openDialog,boss:{name:kunBoss.name,maxHp:kunBoss.maxHp,art:new URL('../assets/ui/world-boss/kun.webp',import.meta.url).href},
  online:()=>Boolean(onlineAccount),info:()=>presence.worldBossInfo(),inside:()=>activeMap===seaMapId,
  ranking:presence.kunRanking, watchRanking:presence.watchKunRanking,
  async enter() {
    if (!liveHero || liveHero.hp<=0 || pendingMap) throw new Error('Chưa thể vào lúc này.');
    // Boss thế giới: vào thẳng Biển Bắc Minh từ mọi bản đồ thường, rời biển thì về lại bản đồ lúc vào.
    if (dungeons.has(activeMap)) throw new Error('Hãy rời bí cảnh trước khi ra Biển Bắc Minh.');
    dungeonReturnMap=activeMap;
    worldBossEntry=true;
    if (await showMap(seaMapId)) rememberMapInUrl(seaMapId);
    else worldBossEntry=false;
  },
  async leave() {
    const destination=presence.me()?.returnMap ?? dungeonReturnMap ?? (activeMap===tideId?defaultMap:'vong-trieu');
    if (await showMap(destination)) {
      dungeonReturnMap=undefined;
      rememberMapInUrl(destination);
    }
  }
});
document.querySelector('#world-boss-button').addEventListener('click',()=>{
  if (liveHero && !pendingMap && !isDialogOpen()) worldBossPanel.open();
});
// Chấm xanh trên nút khi boss đang mở.
setInterval(()=>{
  const info=presence.worldBossInfo();
  const button=document.querySelector('#world-boss-button');
  button.toggleAttribute('data-open',Boolean(info?.open && !info.defeated));
},1000);
document.querySelector('#dungeons-button').addEventListener('click',()=>{
  if (liveHero && !pendingMap && !isDialogOpen()) dungeonPanel.open();
});
// Nhật Vụ Tông Môn: bảng 7 việc hằng ngày và Điểm danh tháng. Máy chủ giữ tiến độ, trình duyệt chỉ vẽ.
const dailyDialog=document.querySelector('#daily-dialog');
const dailyButton=document.querySelector('#daily-button');
const checkinDialog=document.querySelector('#checkin-dialog');
const checkinButton=document.querySelector('#checkin-button');
// Hai bảng dùng chung một lượt tải: bảng nào tải xong cũng cập nhật bảng kia.
const loadDaily=async()=>{
  const result=await accounts.loadDaily();
  for (const panel of [dailyPanel,checkinPanel]) panel?.accept(result.view);
  return result;
};
const dailyOptions={
  openDialog,online:()=>Boolean(onlineAccount),load:loadDaily,
  async act(command) {
    let response;
    const result=await accounts.forge('daily',command,reply=>{
      response=reply;
      if (reply.cultivation) Object.assign(player.cultivation,reply.cultivation);
      applyForgeSave(reply);
    });
    if (result===null) throw new Error('Đang lưu thao tác khác. Hãy thử lại sau giây lát.');
    if (response?.view) for (const panel of [dailyPanel,checkinPanel]) panel.accept(response.view);
    return {view:response?.view,message:result?.message};
  },
  async go(quest) {
    if (!liveHero || pendingMap) return 'Chưa thể di chuyển lúc này.';
    const leave=()=>dailyDialog.close();
    if (quest.kind==='hunt') {
      const camp=huntSpecies.get(quest.targets[0]);
      leave();
      await guideToItemPoint({map:camp.area,name:camp.name},camp);
      return;
    }
    if (quest.kind==='harvest') {
      // Ưu tiên điểm thu thập trên bản đồ đang đứng, rồi tới điểm gần nhất trong danh sách.
      const sites=quest.targets.map(id=>harvestSites.find(item=>item.id===id)).filter(Boolean);
      const gap=item=>Math.hypot(item.x-liveHero.x,item.y-liveHero.y);
      const site=sites.filter(item=>item.map===activeMap).sort((a,b)=>gap(a)-gap(b))[0] ?? sites[0];
      leave();
      await guideToItemPoint(site);
      return;
    }
    if (quest.kind==='herb') {
      const [herb]=herbs;
      leave();
      await guideToItemPoint({map:defaultMap,x:herb.x,y:herb.y,name:'Linh Dược Các'});
      return;
    }
    if (quest.kind==='wolf') { leave(); await guideToItemPoint(snowWolfDen,snowWolfDen); return; }
    if (quest.kind==='brew' || quest.kind==='pill') { leave(); openItemFeature('alchemy'); return; }
    if (quest.kind==='smith') { leave(); openItemFeature('enhancement'); return 'Chọn mục Vật tư và chuyển rèn để rèn vật tư.'; }
    if (quest.kind==='practice') {
      leave();
      if (activeMap===retreatMapId) return void await hud.openRetreatPractice();
      if (canEnterRetreat(player)) {
        const result=await goToChapterObjective(cultivationDestination);
        if (typeof result==='string') return result;
        return;
      }
      return 'Mở bảng Tu Vi và bấm Vận công ở nơi không giao tranh.';
    }
    if (quest.kind==='tower') { leave(); document.querySelector('#tower-button')?.click(); return; }
    if (['ice-bat','ice-clear'].includes(quest.kind)) { leave(); dungeonPanel.open(); return; }
    if (quest.kind==='kun-boss') { leave(); worldBossPanel.open(); return; }
    return quest.kind==='practice' ? 'Mở bảng Tu Vi và bấm Vận công, đứng trong Linh Trì sẽ nhanh hơn.' : `Việc này làm ở ${dailyMapName(quest.map)}.`;
  }
};
const dailyPanel=bindDailyPanel(dailyDialog,dailyOptions);
const checkinPanel=bindDailyPanel(checkinDialog,dailyOptions);
for (const [button,panel] of [[dailyButton,dailyPanel],[checkinButton,checkinPanel]]) {
  button.addEventListener('click',()=>{
    if (!liveHero || pendingMap || isDialogOpen()) return;
    void panel.open().then(message=>{ if (message) showStatus(message); });
  });
}
// Nút chỉ hiện khi đăng nhập và đã mở Nhật Vụ; chấm đỏ khi có quà chờ nhận.
let dailyPeekAt=0;
setInterval(()=>{
  const available=Boolean(onlineAccount && player && dailyUnlocked(player));
  for (const button of [dailyButton,checkinButton]) if (button.hidden===available) button.hidden=!available;
  if (!available) return;
  if (Date.now()-dailyPeekAt>60_000 && !dailyDialog.open && !checkinDialog.open && !playBlocked) {
    dailyPeekAt=Date.now();
    void loadDaily().catch(()=>{});
  }
  dailyButton.toggleAttribute('data-pending',dailyPanel.pending());
  checkinButton.toggleAttribute('data-pending',checkinPanel.pending());
},1000);
const iceVeinShortcut=document.querySelector('#settings-ice-vein');
async function previewBoss(id){
  if(!onlineAccount?.localAdmin || !dungeons.has(id) || pendingMap)return;
  if(dungeons.has(activeMap)||activeMap===seaMapId){
    showStatus('Hãy rời khu chiến đấu hiện tại trước khi thử boss.');
    return;
  }
  localDungeonEntry='boss';
  dungeonAdmission=id;
  dungeonReturnMap=activeMap;
  if(await showMap(id))rememberMapInUrl(id);
  else {
    localDungeonEntry=false;
    dungeonAdmission=dungeonReturnMap=undefined;
  }
}
const localDungeonPreview=Boolean(document.querySelector('meta[name="luyen-kiem-dungeon-preview"]'));
if (localDungeonPreview) iceVeinShortcut.firstChild.textContent='Vào thẳng Động Băng Mạch ';
iceVeinShortcut.addEventListener('click',async()=>{
  if (!liveHero || pendingMap || dungeonDialog.open) return;
  settingsDialog.close();
  if (!localDungeonPreview || !onlineAccount) {
    dungeonPanel.open(iceVeinMapId);
    return;
  }
  if (activeMap===iceVeinMapId) return;
  localDungeonEntry=true;
  dungeonAdmission=iceVeinMapId;
  dungeonReturnMap=activeMap;
  if (await showMap(iceVeinMapId)) rememberMapInUrl(iceVeinMapId);
  else {
    localDungeonEntry=false;
    dungeonAdmission=undefined;
    dungeonReturnMap=undefined;
  }
});
presence.onDungeonDenied(async (id,to=defaultMap)=>{
  if (activeMap!==id) return;
  const settled=dungeonResult.pending;
  dungeonAdmission=undefined;
  localDungeonEntry=false;
  worldBossEntry=false;
  if (await showMap(to)) {
    rememberMapInUrl(to,true);
    dungeonResult.outside();
    showStatus(settled?'Đã rời bí cảnh, về '+placeName(to)+'.':id===tideId?'Trấn uyên đã khép lại. Bạn đã về Tông Môn.':id===seaMapId ? 'Biển Bắc Minh đã đóng. Mở Boss thế giới để xem giờ mở tiếp theo.'
      : 'Lượt vào bí cảnh đã hết hiệu lực. Mở Bí cảnh để vào lại.');
  }
});
async function approachTower(item){
  if(!tower || !liveHero || !game || tower.active || activeMap!=='tong-mon' || pendingMap || isDialogOpen()) return;
  if(Math.hypot(liveHero.x-item.x,liveHero.y-item.y)<54) return hud.onTower(item);
  if(flyingCrane || followingRequiredTrainingRoute()) return;
  towerApproach=undefined;
  autoCombat.interrupt();
  if(chapterRoute) clearChapterRoute();
  const current=game;
  const found=await game.goTo(item.x-(item.rank?0:38),item.y+(item.rank?18:12),{arrivalRadius:6});
  if(game!==current) return;
  if(found) towerApproach=item;
  else showStatus('Không tìm thấy đường đến Thông Thiên Tháp.');
}
document.querySelector('#tower-button')?.addEventListener('click',()=>void approachTower(towerKeeper));
hud.onTower=item=>{
  if(tower?.active || activeMap!=='tong-mon' || pendingMap || isDialogOpen() || !liveHero?.hp) return;
  towerApproach=undefined;
  game.cancelRun();
  game.stopMeditation();
  autoCombat.interrupt();
  tower.open(item);
};

function initTower(){
  const shell=view.closest('.game-shell');
  return createTowerClient({player,online:Boolean(onlineAccount),presence,accounts,saveGuest:saveGuestJourney,openDialog,
    mapTransition,returnMapName:()=>maps.get(activeMap).name,
    sessionOptions:()=>({ctx,atlases:currentAtlases,input,hud,reducedEffects}),
    announce({name,weekly,floor,ms}){
      if(forgeNewsQueue.length>=8) forgeNewsQueue.shift();
      forgeNewsQueue.push({towerText:name+' lập kỷ lục '+(weekly?'Thí Luyện Tuần':'Thông Thiên Tháp')+
        ' · Tầng '+floor+' · '+(ms/1000).toFixed(2)+' giây'});
      showNextForgeNews();
    },
    onTrialChange:()=>updateSwordBook(true),renewEncounters,
    onStory(found){
      hud.onChapterProgress();
      for(const {event,gifts} of found) queueLootClaim(event,gifts,'cơ duyên');
    },
    enter(session,{auto=true,title='Thanh Mộc Cảnh',mode=''}={}){
      autoCombat.interrupt();
      input.clear();
      game.cancelRun();
      // Each floor owns a fresh hero. Clear the suspended gate character as
      // well, so restoring it cannot bring its old cooldowns back.
      if(!towerReturn){
        game.suspendForTower();
        towerReturn={game,practicePath,autoAllowed:autoAllowedHere};
      }
      skillCasting.reset(player);
      presence.clearTowerEntryEffects();
      game=session;
      // Nút nói chuyện của bản đồ vừa rời đi không theo vào trận.
      hud.interactButton.hidden=true;
      hud.journeySpeech.hidden=true;
      showPracticePath('sword');
      autoAllowedHere=auto;
      syncAutoButton();
      shell.setAttribute('data-tower-battle',mode);
      locationNotice.arrive(title);
      resetFrameSampling();
    },
    leave(){
      autoCombat.interrupt();
      input.clear();
      if(!towerReturn) return;
      game=towerReturn.game;
      showPracticePath(towerReturn.practicePath);
      autoAllowedHere=towerReturn.autoAllowed;
      syncAutoButton();
      towerReturn=undefined;
      shell.removeAttribute('data-tower-battle');
      game.start();
      announceMap(maps.get(activeMap).name);
      resetFrameSampling();
    }
  });
}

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
    const retreat=claimRetreat(player,Date.now());
    if (retreat) {
      settleFusion(player);
      savePlayerData('journey',player,{...guest,...snapshotPlayer(player)});
      lastRetreat=retreat;
    }
  } else if (account) {
    onlineAccount = account;
    if (account.localAdmin) {
      const {bindLocalAdmin}=await import('./ui/local-admin.js');
      bindLocalAdmin(settingsDialog,openDialog,accounts,()=>!pendingMap && liveHero,previewBoss);
    }
    playBlocked=false;
    presence.configurePlay({session:account.session,tab:accounts.tab}, accounts.acceptPlay, accounts.playRefused);
    const appearance = account.character ?? await chooseCharacter(accounts.createCharacter, accounts.signOut);
    const restored = restorePlayer(account.progress, undefined, {
      character:playerCharacter(appearance),
      onSpiritRootsAwakened:() => {
        refreshQuestTracker();
        void saveProgressNow();
      }
    });
    player = restored.player;
    bindGuide({player:()=>player,account:account.username,status:showStatus,loot:accounts.loadLoot,
      inspect:id=>openItemDetail(id,player),name:itemName,go:action=>goToMaterial(action).catch(error=>showStatus(error.message))});
    bindMarket(marketDialog,{accounts,openDialog,showStatus,level:()=>realmLevel(player.tier),
      enabled:()=>game && liveHero?.hp>0 && !pendingMap && !playBlocked && !tower?.active && !advancingCultivation && !isDialogOpen(),
      apply:reply=>{
        Object.assign(player.cultivation,reply.cultivation);
        applyForgeSave(reply);
      }});
    bindRankings(rankingDialog,{getPlayer:()=>player,presence,openDialog,enabled:()=>game && liveHero?.hp>0 && !pendingMap && !playBlocked && !tower?.active && !advancingCultivation && !isDialogOpen()});
    socialUI=bindSocial({presence,showStatus,openLobby:(key,id)=>dungeonPanel.lobby(key,id),player,getHero:()=>liveHero,openDialog,isDialogOpen,
      refreshMap:()=>{if (liveHero && !tower?.active) minimap.draw(liveHero,mapDialog.open);},
      enabled:()=>game && liveHero?.hp>0 && !pendingMap && !playBlocked && !tower?.active && !advancingCultivation,
      fighting:()=>game?.combatRecovery?.()>0,maps,
      approach:async m=>{
        if (activeMap!==m.map || pendingMap || !game?.goTo || followingRequiredTrainingRoute()) return;
        stopAutoForManualMove();
        if (!await game.goTo(m.x,m.y,{nearest:true,arrivalRadius:26})) showStatus('Chưa tìm được lối đến '+m.name+'.');
      }});
    useOnlineSwordIntent(player);
    applyOnlinePractice(onlinePractice?.view);
    initialPosition = restored.location;
    if (initialPosition?.map===seaMapId) {
      // Server vẫn kiểm tra lại giờ mở; ở đây chỉ để khỏi bị chặn bởi cổng nhập cảnh của máy khách.
      if (worldBossSchedule(Date.now()).open) worldBossEntry=true;
      else initialPosition=undefined;
    }
    if (dungeons.has(initialPosition?.map)) {
      const id=initialPosition.map;
      const {items}=await accounts.loadDungeons().catch(()=>({items:[]}));
      if (items.some(item=>item.id===id && item.active)) dungeonAdmission=id;
      else initialPosition=undefined;
    }
    if (dungeons.has(resumeAfterUpdate?.map) && resumeAfterUpdate.map!==dungeonAdmission) {
      // Vừa vào bí cảnh thì game cập nhật: vé vào vẫn còn trên máy chủ, đi thẳng vào lại.
      const id=resumeAfterUpdate.map;
      const {items}=await accounts.loadDungeons().catch(()=>({items:[]}));
      if (items.some(item=>item.id===id && item.active)) {
        dungeonAdmission=id;
        dungeonReturnMap=resumeAfterUpdate.returnMap;
      } else resumeAfterUpdate=undefined;
    }
  }
  if (!player) return;
  tower=initTower();
  if (onlineAccount) setTimeout(()=>void sweepPendingLoot(),3000);
  if (onlinePractice?.view.active && onlineAccount) {
    resumingPractice=true;
    try {
      await showMapFromHash();
      if (game.toggleMeditation()) {
        liveHero.cultivationIntent = true;
        practiceKeeper.forget();
      } else await accounts.play('stop');
    } finally { resumingPractice=false; }
  } else await showMapFromHash();
  rewards.scan(player);
  retreatWaiting=Boolean(lastRetreat);
  reportRetreat();
  if (onlineAccount) void itemWorkspace.refresh();
}).catch(error => {
  console.error(error);
  showStatus('Lỗi tải nhân vật');
  loadError.textContent = 'Chưa thể tải nhân vật. Hãy tải lại trang để thử lại.';
  loadError.hidden = false;
});
setInterval(() => rewards.scan(player), 120);
setInterval(createOmenNotice(document.querySelector('#omen-line'),{
  player:()=>game && player, renew:renewEncounters,
  clock:()=>onlinePractice ? onlinePractice.view.at+performance.now()-onlinePractice.at : Date.now(),
  calm:()=>liveHero && !pendingMap && !document.hidden && !tower?.active && !isDialogOpen() && !(game.combatRecovery?.()>0)
}),1000);
requestAnimationFrame(frame);
setInterval(tickWithoutFrames, 33);
