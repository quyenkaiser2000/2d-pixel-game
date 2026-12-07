import {loadAtlases} from '../engine/assets.js';

const skins = new Map([
  ['lam-phong','lam-phong'],
  ['nguyet-hoa','nguyet-hoa'],
  ['truc-anh','truc-anh']
]);
const art = new Map();
export const conPairIds = Object.freeze(['thanh-van','nu-kiem-tu',...skins.keys()]);

function entryFor(player) {
  const id = skins.get(player.skin) ?? (player.appearance === 'female' ? 'nu-kiem-tu' : 'thanh-van');
  if (!art.has(id)) {
    art.set(id,{url:new URL(`../../assets/mounts/${id}-cuoi-con.webp`,import.meta.url).href,retryAfter:0});
  }
  return art.get(id);
}

export function preloadConPair(player) {
  const entry = entryFor(player);
  if (!entry.pending && Date.now() >= entry.retryAfter) {
    entry.pending = loadAtlases({mounted:entry.url}).then(({mounted}) => {
      entry.image = mounted;
      return mounted;
    }).catch(() => {
      entry.pending = undefined;
      entry.retryAfter = Date.now()+10000;
    });
  }
  return entry.pending;
}

export function conPairImage(player) {
  const entry = entryFor(player);
  if (!entry.image) preloadConPair(player);
  return entry.image;
}
