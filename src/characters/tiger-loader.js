import {loadAtlases} from '../engine/assets.js';
import {tigerAtlasNames,tigerFiles} from './mounts.js';
import {tigerMountIds} from './tiger.js';

const requests=new WeakMap();

// Render the character on foot while its mount loads. Other actors on the
// same map share the request and the engine caches decoded images across maps.
export function tigerReady(atlases,mountOrTier,riding,path=0) {
  const rank=riding?tigerMountIds.indexOf(mountOrTier):mountOrTier-1;
  const name=tigerAtlasNames[path && rank>=3 ? 1 : rank];
  if (!name) return false;
  if (atlases[name] && atlases.tigerEffects && (!riding || atlases.tigerRiders)) return true;
  let pending=requests.get(atlases);
  if (!pending) requests.set(atlases,pending=new Set());
  for (const key of riding?[name,'tigerRiders','tigerEffects']:[name,'tigerEffects']) {
    if (atlases[key] || pending.has(key)) continue;
    pending.add(key);
    loadAtlases({[key]:tigerFiles[key]}).then(images=>{
      Object.assign(atlases,images);
      pending.delete(key);
    }).catch(()=>setTimeout(()=>pending.delete(key),5000));
  }
  return Boolean(atlases[name] && (!riding || atlases.tigerRiders));
}
