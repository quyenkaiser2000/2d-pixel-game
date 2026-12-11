import {craneProfile} from './crane.js';

export const conMount = Object.freeze({
  id: 'con-bac-minh',
  name: 'Côn Bắc Minh',
  speedMultiplier: 1.5,
  portrait: new URL('../../assets/mounts/con-portrait.webp', import.meta.url).href
});

export const craneMounts = [
  {id:'da-hac',name:'Dã Hạc',speedMultiplier:1.12},
  {id:'linh-hac',name:'Linh Hạc',speedMultiplier:1.16}
].map(mount=>Object.freeze({...mount,portrait:new URL(`../../assets/mounts/${mount.id==='linh-hac'?'linh-':''}crane-portrait.webp`,import.meta.url).href}));

export const isCrane=id=>craneMounts.some(mount=>mount.id===id);
export const getMount=id=>craneMounts.find(mount=>mount.id===id)??conMount;

export const mountFiles = {
  linhCraneBody: new URL('../../assets/mounts/linh-crane-body.webp', import.meta.url).href,
  craneBody: new URL('../../assets/mounts/crane-body.webp', import.meta.url).href,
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
  return getMount(hero.mounted).speedMultiplier+(crane?.trait===1?.02:0);
}
