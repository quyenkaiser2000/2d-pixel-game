import {craneMountIds,craneNames,craneProfile,craneSpeedBonus} from './crane.js';
import {deerMountIds,deerNames,deerProfile,deerSpeedBonus} from './deer.js';

export const conMount = Object.freeze({
  id: 'con-bac-minh',
  name: 'Côn Bắc Minh',
  speedMultiplier: 1.5,
  portrait: new URL('../../assets/mounts/con-portrait.webp', import.meta.url).href
});

export const craneAtlasNames=['craneBody','linhCraneBody','bachCraneBody','vanCraneBody','tienCraneBody'];
const craneArt=['crane','linh-crane','bach-crane','van-crane','tien-crane'];
export const craneMounts=craneMountIds.map((id,index)=>Object.freeze({
  id,name:craneNames[index],speedMultiplier:1.12+.04*index,
  portrait:new URL(`../../assets/mounts/${craneArt[index]}-portrait.webp?density=2`,import.meta.url).href
}));

export const deerAtlasNames=['sonDeer','linhDeer','bachDeer','vanDeer','tienDeer'];
export const deerMounts=deerMountIds.map((id,index)=>Object.freeze({
  id,name:deerNames[index],speedMultiplier:[1.15,1.21,1.27,1.33,1.39][index],
  portrait:new URL(`../../assets/mounts/${id}-portrait.webp`,import.meta.url).href
}));
export const isDeer=id=>deerMountIds.includes(id);
export const isCrane=id=>craneMounts.some(mount=>mount.id===id);
export const getMount=id=>craneMounts.find(mount=>mount.id===id)??deerMounts.find(mount=>mount.id===id)??conMount;

export const mountFiles = {
  ...Object.fromEntries(craneAtlasNames.map((name,index)=>[
    name,new URL(`../../assets/mounts/${craneArt[index]}-body.webp?v=${index<2?'diagonal':'evolution'}`,import.meta.url).href
  ])),
  ...Object.fromEntries(deerAtlasNames.map((name,index)=>[
    name,new URL(`../../assets/mounts/${deerMountIds[index]}-body.webp`,import.meta.url).href
  ])),
  deerEffects:new URL('../../assets/mounts/deer-effects.webp',import.meta.url).href,
  deerFormations:new URL('../../assets/mounts/deer-formations.webp',import.meta.url).href,
  deerIdleRiders:new URL('../../assets/mounts/deer-idle-riders.webp',import.meta.url).href,
  craneRiders:new URL('../../assets/mounts/crane-riders.webp?v=diagonal',import.meta.url).href,
  craneDiagonalRiders:new URL('../../assets/mounts/crane-diagonal-riders.webp',import.meta.url).href,
  craneEffects:new URL('../../assets/mounts/crane-effects.webp?v=luminous-rings',import.meta.url).href,
  conSwim: new URL('../../assets/mounts/con-swim.webp', import.meta.url).href,
  conRiders: new URL('../../assets/mounts/con-riders.webp', import.meta.url).href,
  conCrest: new URL('../../assets/mounts/con-crest.webp', import.meta.url).href
};

export function isMounted(appearance) {
  return appearance === conMount.id || isCrane(appearance) || isDeer(appearance);
}

export function mountTravelRate(hero) {
  if (!isMounted(hero.mounted)) return 1;
  if (isDeer(hero.mounted)) return getMount(hero.mounted).speedMultiplier+deerSpeedBonus(hero.player?.deer??deerProfile(hero.player));
  const crane=isCrane(hero.mounted) ? (hero.player?.crane??craneProfile(hero.player)) : undefined;
  return getMount(hero.mounted).speedMultiplier+craneSpeedBonus(crane);
}
