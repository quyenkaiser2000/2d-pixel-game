import {kunBranch} from './kun.js';
import {tigerJourney,restoreTigerRoster} from './tiger.js';
import {craneJourney,restoreCraneRoster} from './crane.js';
import {deerJourney,restoreDeerRoster} from './deer.js';
import {huntCosmetics,huntLookKey} from './hunt-cosmetics.js';
import {studyPlans,learnedPlanKey} from './collections.js';
import {restoreArtifacts,restoreFlightGear} from './artifact-catalog.js';
import {forgeBoosters} from './equipment-crafting.js';
import {restoreIntroCultivation, syncCultivationRealm} from './intro-cultivation.js';
import {cultivationBaseStats} from './spirit-root-stats.js';
import {bagBaseSize, bagMaxSize, canUseEquipment, bagSlotsPerPurchase, collectEquipmentStats, equipmentSlots, getEquipmentItem} from './equipment.js';
import {cultivationTiers, legacyTierIds, mortalTier} from './cultivation-tiers.js';
import {createPlayer} from './player.js';
import {createSpiritRootProfile} from './spirit-roots.js';
import {restoreTower} from '../tower/progress.js';
import {comprehensionJourney, restoreComprehension} from '../skills/comprehension.js';
import {restoreTuyetHoc, tuyetHocJourney} from '../skills/tuyet-hoc.js';
import {maps} from '../maps/index.js';
import {encounterJourney, restoreEncounterDraw} from '../quests/encounters.js';
import {chapterOneKey, restoreRealm, markGuidedStart, recoverTrainingForgeItem, restoreChapterOne} from '../quests/chapter-one.js';

const count = value => Number.isSafeInteger(value) && value >= 0 ? value : 0;
const fraction = value => Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
// Số ô túi mua thêm được lưu như một dòng nguyên liệu để không phải đổi cấu trúc bảng lưu.
export const bagExtraKey = 'bag-extra';
export const sectJourneyFlags = ['guided', 'shownStone', 'revealed', 'reachedCourt', 'drilled', 'elder', 'library', 'trialReady', 'warden', 'sealed'];

function entries(values, allowed) {
  return Array.isArray(values) ? [...new Set(values.filter(value => allowed.includes(value)))] : [];
}

export function snapshotPlayer(player, location) {
  return {
    tier: player.tier.id,
    ...(player.tower && {tower:restoreTower(player.tower)}),
    cultivation: player.cultivation,
    currency: player.currency,
    skills: player.skillProgress,
    spiritRoots: createSpiritRootProfile(player.spiritRoots),
    equipment: {
      ...player.equipment,
      artifacts:restoreArtifacts(player.equipment.artifacts),
      flightGear:restoreFlightGear(player.equipment.flightGear),
      materials:{...player.equipment.materials, [bagExtraKey]:player.equipment.bagExtra ?? 0}
    },
    journeys: JSON.parse(JSON.stringify(player.journeys ?? {}, (_, value) =>
      value instanceof Set ? [...value] : value)),
    location
  };
}

export function restorePlayer(save, legacySkills, {character, onSpiritRootsAwakened} = {}) {
  const savedTier = legacyTierIds[save?.tier] ?? save?.tier;
  const tier = savedTier === mortalTier.id ? mortalTier : cultivationTiers.find(tier => tier.id === savedTier);
  const player = createPlayer(tier, {
    character,
    savedSkills:save?.skills ?? legacySkills,
    savedSpiritRoots:save?.spiritRoots,
    onSpiritRootsAwakened
  });
  const {equipment, cultivation, currency} = player;
  if(save?.tower) player.tower=restoreTower(save.tower);
  const savedEquipment = save?.equipment;
  equipment.flightGear = restoreFlightGear(savedEquipment?.flightGear);
  equipment.artifacts = restoreArtifacts(savedEquipment?.artifacts);
  equipment.inventory = Array.isArray(savedEquipment?.inventory)
    ? [...new Set(savedEquipment.inventory.filter(id => getEquipmentItem(id)))] : [];
  for (const id of [...Object.keys(equipment.materials), ...forgeBoosters.map(booster=>booster.id), ...studyPlans.map(plan=>learnedPlanKey(plan.id)), ...huntCosmetics.map(look=>huntLookKey(look.id))]) {
    const amount = count(savedEquipment?.materials?.[id]);
    if (amount || id in equipment.materials) equipment.materials[id] = amount;
  }
  const extra = count(savedEquipment?.materials?.[bagExtraKey] ?? savedEquipment?.bagExtra);
  equipment.bagExtra = Math.min(bagMaxSize - bagBaseSize, Math.floor(extra / bagSlotsPerPurchase) * bagSlotsPerPurchase);
  for (const id of equipment.inventory) {
    const level = count(savedEquipment?.enhancements?.[id]);
    if (level) equipment.enhancements[id] = Math.min(10000, level);
  }
  for (const {id:slot} of equipmentSlots) {
    const id = savedEquipment?.equipped?.[slot];
    const item=getEquipmentItem(id);
    if (equipment.inventory.includes(id) && item?.slot === slot && canUseEquipment(player.tier,item)) equipment.equipped[slot] = id;
  }
  cultivation.progress = fraction(save?.cultivation?.progress);
  cultivation.breakthroughCount = count(save?.cultivation?.breakthroughCount);
  cultivation.breakthroughPills = count(save?.cultivation?.breakthroughPills);
  cultivation.initiation = restoreIntroCultivation(save?.cultivation?.initiation ?? save?.journeys?.['tu-luyen'], player.spiritRoots, cultivation.progress, player.tier, save?.tier);
  cultivation.progress = cultivation.initiation.rootProgress[cultivation.initiation.element] ?? 0;
  // Cảnh giới Luyện Khí lấy theo tầng cao nhất của các Linh căn.
  if (player.spiritRoots.awakened) syncCultivationRealm(player);
  currency.linhThach = count(save?.currency?.linhThach);
  player.stats = collectEquipmentStats(player.tier, equipment.equipped, equipment.enhancements, equipment.artifacts, cultivationBaseStats(player), player.equipment.flightGear);

  const sect = save?.journeys?.['tong-mon'];
  const desert = save?.journeys?.['sa-mac'];
  const market = save?.journeys?.['vong-trieu'];
  const chapter = save?.journeys?.[chapterOneKey];
  player.journeys = {};
  const stable=restoreCraneRoster(save?.journeys?.[craneJourney],savedEquipment?.materials);
  if (stable) player.journeys[craneJourney]=stable;
  const deer=restoreDeerRoster(save?.journeys?.[deerJourney],stable);
  if (deer) player.journeys[deerJourney]=deer;
  const tiger=restoreTigerRoster(save?.journeys?.[tigerJourney],stable,deer);
  if (tiger) player.journeys[tigerJourney]=tiger;
  const input=save?.journeys?.kun;
  const kun=kunBranch.restoreRoster(input,stable,deer,tiger);
  // Pre-taming accounts owned a permanent Côn, in addition to four capture slots.
  if (kun && input.legacy===true && !kun.slots[4]) {
    const gift=kunBranch.restoreRoster({slots:[{id:'00000000-0000-0000-0000-000000000005',tier:5}]}).slots[0];
    kun.slots[4]=gift;
    kun.activeId??=gift.id;
  }
  if (kun) player.journeys.kun={...kun,legacy:save.journeys.kun.legacy===true};
  if (sect) player.journeys['tong-mon'] = {
    ...Object.fromEntries(sectJourneyFlags.map(key => [key, sect[key] === true])),
    herbs: entries(sect.herbs, ['thanh-diep', 'ngoc-lo', 'xich-chi']),
    trainingHits: entries(sect.trainingHits, [0, 1, 2]),
    runeHits: entries(sect.runeHits, [0, 1, 2])
  };
  if (desert) player.journeys['sa-mac'] = {explored:entries(desert.explored, ['oasis', 'gate', 'ruin'])};
  if (market && ['ferry','sluice','draining','bell','done'].includes(market.stage)) {
    const stage = market.stage === 'draining' ? 'bell' : market.stage;
    player.journeys['vong-trieu'] = {stage, drain:stage === 'bell' || stage === 'done' ? 1 : 0, resonance:0};
  }
  if (chapter && typeof chapter === 'object' && !Array.isArray(chapter)) {
    player.journeys[chapterOneKey] = restoreChapterOne(chapter);
    recoverTrainingForgeItem(player);
  }
  markGuidedStart(player);
  const realm = restoreRealm(player,save?.journeys?.realm);
  if (realm) player.journeys.realm = realm;
  const wolfReward = save?.journeys?.['tuyet-lang-reward'];
  if (wolfReward && typeof wolfReward === 'object') player.journeys['tuyet-lang-reward'] = wolfReward;
  // Tham Ngộ: ngộ tính, Tâm Đắc và tẩu hỏa. Chỉ máy chủ ghi khi chơi online.
  const insight = restoreComprehension(save?.journeys?.[comprehensionJourney]);
  if (insight) player.journeys[comprehensionJourney] = insight;
  const arts = restoreTuyetHoc(save?.journeys?.[tuyetHocJourney]);
  if (Object.keys(arts).length) player.journeys[tuyetHocJourney] = arts;
  const encounters = restoreEncounterDraw(save?.journeys?.[encounterJourney]);
  if (encounters) player.journeys[encounterJourney] = encounters;
  const location = save?.location;
  return {player, location:maps.has(location?.map) && Number.isFinite(location.x) && Number.isFinite(location.y)
    ? {map:location.map, x:location.x, y:location.y} : undefined};
}
