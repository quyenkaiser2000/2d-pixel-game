export const conMount = Object.freeze({
  id: 'con-bac-minh',
  name: 'Côn Bắc Minh',
  speedMultiplier: 1.25,
  portrait: new URL('../../assets/mounts/con-portrait.webp', import.meta.url).href
});

export const mountFiles = {
  conSwim: new URL('../../assets/mounts/con-swim.webp', import.meta.url).href,
  conRiders: new URL('../../assets/mounts/con-riders.webp', import.meta.url).href,
  conCrest: new URL('../../assets/mounts/con-crest.webp', import.meta.url).href
};

export function isMounted(appearance) {
  return appearance === conMount.id;
}

export function mountTravelRate(hero) {
  return isMounted(hero.mounted) ? conMount.speedMultiplier : 1;
}
