import {kunBranch,kunMountIds,kunNames} from './kun.js';
import {tigerMountIds,tigerNames,tigerProfile,tigerSpeedBonus} from './tiger.js';
import {craneMountIds,craneNames,craneProfile,craneSpeedBonus} from './crane.js';
import {deerMountIds,deerNames,deerProfile,deerSpeedBonus} from './deer.js';

export const conMount = Object.freeze({
  id: 'con-bac-minh',
  name: 'Côn Bắc Minh',
  speedMultiplier: 1.5,
  portrait: new URL('../../assets/mounts/con-portrait.webp', import.meta.url).href
});

export const kunMounts=kunMountIds.map((id,i)=>({
  id,name:kunNames[i],speedMultiplier:[1.12,1.18,1.26,1.36,1.5][i],
  portrait:i===4?conMount.portrait:new URL(`../../assets/mounts/${id}-portrait.webp`,import.meta.url).href
}));
export const craneAtlasNames=['craneBody','linhCraneBody','bachCraneBody','vanCraneBody','tienCraneBody'];
const craneArt=['crane','linh-crane','bach-crane','van-crane','tien-crane'];
export const craneMounts=craneMountIds.map((id,index)=>Object.freeze({
  id,name:craneNames[index],speedMultiplier:1.12+.04*index,
  portrait:new URL(`../../assets/mounts/${craneArt[index]}-portrait.webp?density=2`,import.meta.url).href
}));

export const tigerAtlasNames=['sonTiger','linhTiger','huyenTiger','bachTiger','thanTiger'];
export const tigerMounts=tigerMountIds.map((id,index)=>Object.freeze({
  id,name:tigerNames[index],speedMultiplier:[1.14,1.20,1.26,1.32,1.38][index],
  portrait:new URL(`../../assets/mounts/${id}-portrait.webp`,import.meta.url).href
}));
export const isTiger=id=>tigerMountIds.includes(id);
export const deerAtlasNames=['sonDeer','linhDeer','bachDeer','vanDeer','tienDeer'];
export const deerMounts=deerMountIds.map((id,index)=>Object.freeze({
  id,name:deerNames[index],speedMultiplier:[1.15,1.21,1.27,1.33,1.39][index],
  portrait:new URL(`../../assets/mounts/${id}-portrait.webp`,import.meta.url).href
}));
export const isDeer=id=>deerMountIds.includes(id);
export const isCrane=id=>craneMounts.some(mount=>mount.id===id);
export const getMount=id=>kunMounts.find(m=>m.id===id)??craneMounts.find(mount=>mount.id===id)??deerMounts.find(mount=>mount.id===id)??tigerMounts.find(mount=>mount.id===id)??conMount;

export const tigerFiles={
  ...Object.fromEntries(tigerAtlasNames.map((name,index)=>[
    name,new URL(`../../assets/mounts/${tigerMountIds[index]}-body.webp`,import.meta.url).href
  ])),
  tigerRiders:new URL('../../assets/mounts/tiger-riders.webp',import.meta.url).href,
  tigerEffects:new URL('../../assets/mounts/tiger-effects.webp',import.meta.url).href,
};

export const kunFiles=Object.fromEntries(kunMountIds.slice(0,4).map(id=>[
  id,new URL(`../../assets/mounts/${id}-body.webp?v=tail9`,import.meta.url).href
]));

// Large mount sheets (each 20-40 MB once decoded). They load when someone on
// the map actually rides or shows that mount (see mount-art.js), not with every map.
export const mountArtFiles = {
  ...Object.fromEntries(craneAtlasNames.map((name,index)=>[
    name,new URL(`../../assets/mounts/${craneArt[index]}-body.webp?v=${index<2?'diagonal':'evolution'}`,import.meta.url).href
  ])),
  ...Object.fromEntries(deerAtlasNames.map((name,index)=>[
    name,new URL(`../../assets/mounts/${deerMountIds[index]}-body.webp`,import.meta.url).href
  ])),
  moonDeer:new URL('../../assets/mounts/nguyet-loc.webp',import.meta.url).href,
  tienDeerDown:new URL('../../assets/mounts/tien-loc-down.webp',import.meta.url).href,
  deerFormations:new URL('../../assets/mounts/deer-formations.webp',import.meta.url).href,
  craneEffects:new URL('../../assets/mounts/crane-effects.webp?v=luminous-rings',import.meta.url).href,
  conSwim: new URL('../../assets/mounts/con-swim.webp', import.meta.url).href
};

// Small shared sheets that every map still loads up front.
export const mountBaseFiles = {
  branchRegalia:new URL('../../assets/mounts/linh-trang.webp',import.meta.url).href,
  deerEffects:new URL('../../assets/mounts/deer-effects.webp',import.meta.url).href,
  deerIdleRiders:new URL('../../assets/mounts/deer-idle-riders.webp',import.meta.url).href,
  craneRiders:new URL('../../assets/mounts/crane-riders.webp?v=diagonal',import.meta.url).href,
  craneDiagonalRiders:new URL('../../assets/mounts/crane-diagonal-riders.webp',import.meta.url).href,
  conCrest: new URL('../../assets/mounts/con-crest.webp', import.meta.url).href
};

export const mountFiles = {...mountArtFiles, ...mountBaseFiles};

export function isMounted(appearance) {
  return kunMountIds.includes(appearance) || appearance === conMount.id || isCrane(appearance) || isDeer(appearance) || isTiger(appearance);
}

export function mountTravelRate(hero) {
  if (!isMounted(hero.mounted)) return 1;
  if (kunMountIds.includes(hero.mounted)) return getMount(hero.mounted).speedMultiplier+kunBranch.speedBonus(hero.player?.kun??kunBranch.profile(hero.player));
  if (isTiger(hero.mounted)) return getMount(hero.mounted).speedMultiplier+tigerSpeedBonus(hero.player?.tiger??tigerProfile(hero.player));
  if (isDeer(hero.mounted)) return getMount(hero.mounted).speedMultiplier+deerSpeedBonus(hero.player?.deer??deerProfile(hero.player));
  const crane=isCrane(hero.mounted) ? (hero.player?.crane??craneProfile(hero.player)) : undefined;
  return getMount(hero.mounted).speedMultiplier+craneSpeedBonus(crane);
}
