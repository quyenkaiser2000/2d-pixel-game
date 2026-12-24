import {robePrefix} from './robe-prefix.js';
import {loadAtlases} from '../engine/assets.js';
import {maleCosmeticSkin} from './appearance.js';
import {costumeArtFiles,lotusFiles} from './atlas.js';

// Costume sheets load like mount sheets: only for looks someone on the map
// wears. Until a look's sheets arrive its wearer is drawn in the plain swordsman
// look. Every actor on a map shares one request per sheet.
const requests=new WeakMap();

export function costumeArtKeys(player) {
  if (!player) return [];
  const prefix=robePrefix(player);
  if (prefix) return ['Walk','Fight','Action','Magic','Ride','Flight','LotusSeat'].map(part=>prefix+part);
  if (player.appearance==='male') return player.skin===maleCosmeticSkin ? ['azureMotion','azureAttack','azureIdle','azureMove','azureExtra','azureReaction','azureRide','azureFlight','azureLotusSeat'] : [];
  if (player.appearance!=='female') return [];
  if (player.skin==='thanh-lien') return Object.keys(lotusFiles);
  if (player.skin==='truc-anh') return ['heroineBamboo','heroineBambooAttack','heroineBambooIdle','heroineBambooMove','heroineBambooExtra','heroineBambooReaction','heroineBambooRide','heroineBambooFlight','heroineBambooLotusSeat'];
  return ['heroine','heroineAttack'];
}

function request(atlases,keys) {
  let pending=requests.get(atlases);
  if (!pending) requests.set(atlases,pending=new Set());
  for (const key of keys) {
    if (atlases[key] || pending.has(key) || !costumeArtFiles[key]) continue;
    pending.add(key);
    loadAtlases({[key]:costumeArtFiles[key]}).then(images=>{
      Object.assign(atlases,images);
      pending.delete(key);
    }).catch(()=>setTimeout(()=>pending.delete(key),5000));
  }
}

// True once these sheets are in `atlases`; starts loading them otherwise.
function ready(atlases,keys) {
  if (keys.every(key=>atlases[key])) return true;
  request(atlases,keys);
  return false;
}

export function costumeArtReady(atlases,player) {
  return ready(atlases,costumeArtKeys(player));
}

export function talismanArtReady(atlases) {
  return ready(atlases,['talisman']);
}

export function bodyArtReady(atlases) {
  return ready(atlases,['body']);
}

// Sheets to bring with a map for the player's own look and practice path.
export function ownCostumeFiles(player,practicePath) {
  const keys=costumeArtKeys(player);
  if (practicePath==='talisman' || practicePath==='body') keys.push(practicePath);
  return Object.fromEntries(keys.map(key=>[key,costumeArtFiles[key]]));
}

// Wait for sheets, for example before the player changes look or practice path.
export async function loadCostumeArt(atlases,files) {
  const missing=Object.entries(files).filter(([key])=>!atlases[key]);
  if (!missing.length) return;
  Object.assign(atlases,await loadAtlases(Object.fromEntries(missing)));
}

// Mount previews only need the seated pose, never the full combat set.
export function riderFiles(player) {
  const key=costumeArtKeys(player).find(name=>name.endsWith('Ride'));
  return key ? {[key]:costumeArtFiles[key]} : {};
}
