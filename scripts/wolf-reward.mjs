import {restorePlayer, snapshotPlayer} from '../src/characters/player-save.js';
import {rollEquipmentDrops} from '../src/characters/equipment-crafting.js';
import {applyWolfReward, wolfRewardKey} from '../src/characters/wolf-reward.js';
import {wolfEncounterExtras,wolfFactor} from '../src/characters/loot-catalog.js';

export {wolfRewardKey};

export function awardWolf(saved, encounter, rank=0) {
  const factor=wolfFactor(rank);
  if (!saved.progress) return;
  const {player,location} = restorePlayer(saved.progress);
  const previous = player.journeys[wolfRewardKey];
  if (previous?.encounter === encounter) return {receipt:previous};
  // Tuyết Lang là quái tinh anh dùng chung, không còn là mốc nhiệm vụ Chương 1.
  const materials = {...previous?.materials};
  for (const [id,amount] of Object.entries(rollEquipmentDrops('tuyet-lang'))) {
    materials[id] = (materials[id] ?? 0) + amount*factor;
  }
  // Totals let a save captured before a WebSocket update receive each award exactly once.
  const receipt = {encounter, rank, count:(previous?.count ?? 0) + 1, materials,
    stones:(previous?.stones ?? 0) + factor*wolfEncounterExtras.stones, chapter:Boolean(previous?.chapter)};
  applyWolfReward(player, receipt);
  player.cultivation.initiation.alchemy.materials.core+=factor*wolfEncounterExtras.core;
  player.cultivation.initiation.alchemy.materials.frost+=factor*wolfEncounterExtras.frost;
  player.cultivation.initiation.rootFragments+=factor*wolfEncounterExtras.fragments;
  return {receipt, progress:snapshotPlayer(player,location)};
}

export function preserveWolfReward(saved, incoming) {
  const receipt = saved?.journeys?.[wolfRewardKey];
  const claim = incoming?.journeys?.[wolfRewardKey];
  if (!receipt) {
    if (!claim) return incoming;
    const journeys = {...incoming.journeys};
    delete journeys[wolfRewardKey];
    return {...incoming,journeys};
  }
  if (claim?.count === receipt.count) return {...incoming,journeys:{...incoming.journeys,[wolfRewardKey]:receipt}};
  const previous = claim?.count < receipt.count && claim?.count > 0 ? claim : undefined;
  const {player,location} = restorePlayer({...incoming,journeys:{...incoming.journeys,[wolfRewardKey]:previous}});
  applyWolfReward(player, receipt);
  return snapshotPlayer(player,location);
}
