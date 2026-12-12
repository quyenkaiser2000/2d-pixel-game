import {craneMountIds,craneNames,craneProfile,craneSpeedBonus} from './crane.js';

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

export const isCrane=id=>craneMounts.some(mount=>mount.id===id);
export const getMount=id=>craneMounts.find(mount=>mount.id===id)??conMount;

export const mountFiles = {
  ...Object.fromEntries(craneAtlasNames.map((name,index)=>[
    name,new URL(`../../assets/mounts/${craneArt[index]}-body.webp?v=${index<2?'diagonal':'evolution'}`,import.meta.url).href
  ])),
  craneRiders:new URL('../../assets/mounts/crane-riders.webp?v=diagonal',import.meta.url).href,
  craneDiagonalRiders:new URL('../../assets/mounts/crane-diagonal-riders.webp',import.meta.url).href,
  craneEffects:new URL('../../assets/mounts/crane-effects.webp?v=luminous-rings',import.meta.url).href,
  conSwim: new URL('../../assets/mounts/con-swim.webp', import.meta.url).href,
  conRiders: new URL('../../assets/mounts/con-riders.webp', import.meta.url).href,
  conCrest: new URL('../../assets/mounts/con-crest.webp', import.meta.url).href
};

export function isMounted(appearance) {
  return appearance === conMount.id || isCrane(appearance);
}

export function mountTravelRate(hero) {
  if (!isMounted(hero.mounted)) return 1;
  const crane=isCrane(hero.mounted) ? (hero.player?.crane??craneProfile(hero.player)) : undefined;
  return getMount(hero.mounted).speedMultiplier+craneSpeedBonus(crane);
}
