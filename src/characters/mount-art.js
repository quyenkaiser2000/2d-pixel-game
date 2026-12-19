import {loadAtlases} from '../engine/assets.js';
import {conMount,craneAtlasNames,craneMounts,deerAtlasNames,mountArtFiles} from './mounts.js';
import {deerMountIds} from './deer.js';
import {kunMountIds} from './kun.js';

// The crane, deer and Côn sheets are 20-40 MB each once decoded, so a map only
// loads the ones someone there rides. Until a sheet arrives the rider is drawn
// on foot, as tiger-loader.js already does for tigers. Every actor on a map
// shares one request.
const requests=new WeakMap();

// Sheets a mount cannot be drawn without, then sheets it draws when present.
export function mountArtKeys(mountId,path) {
  const crane=craneMounts.findIndex(mount=>mount.id===mountId);
  if (crane>=0) return {required:[craneAtlasNames[crane]],optional:crane>=2?['craneEffects']:[]};
  const deer=deerMountIds.indexOf(mountId);
  if (deer>=0) {
    if (deer>=3 && path===2) return {required:['moonDeer'],optional:['deerFormations']};
    const optional=deer>=2?['deerFormations']:[];
    if (mountId==='tien-loc') optional.push('tienDeerDown');
    return {required:[deerAtlasNames[deer]],optional};
  }
  if (mountId===conMount.id || mountId===kunMountIds[4]) return {required:['conSwim'],optional:[]};
  return {required:[],optional:[]};
}

function request(atlases,keys) {
  let pending=requests.get(atlases);
  if (!pending) requests.set(atlases,pending=new Set());
  for (const key of keys) {
    if (atlases[key] || pending.has(key) || !mountArtFiles[key]) continue;
    pending.add(key);
    loadAtlases({[key]:mountArtFiles[key]}).then(images=>{
      Object.assign(atlases,images);
      pending.delete(key);
    }).catch(()=>setTimeout(()=>pending.delete(key),5000));
  }
}

// True once the sheets this mount needs are in `atlases`; starts loading them otherwise.
export function mountArtReady(atlases,mountId,path) {
  const {required,optional}=mountArtKeys(mountId,path);
  if (required.every(key=>atlases[key]) && optional.every(key=>atlases[key])) return true;
  request(atlases,[...required,...optional]);
  return required.every(key=>atlases[key]);
}

// Wait for a mount's sheets, for example before the player boards it.
export async function loadMountArt(atlases,mountId,path) {
  const {required,optional}=mountArtKeys(mountId,path);
  const missing=[...required,...optional].filter(key=>!atlases[key] && mountArtFiles[key]);
  if (!missing.length) return;
  const images=await loadAtlases(Object.fromEntries(missing.map(key=>[key,mountArtFiles[key]])));
  Object.assign(atlases,images);
}
