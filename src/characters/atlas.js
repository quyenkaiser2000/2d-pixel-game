import {mountBaseFiles} from './mounts.js';
import {bodyAtlas} from './body-poses.js';
import { costumeSwordVisuals, swordVisuals } from './sword-visuals.js';

export const swordsmanFiles = {
  swordSilk:new URL('../../assets/characters/kiem-tu-silk.webp', import.meta.url).href,
  ...mountBaseFiles,
  daoKhi: new URL('../../assets/effects/kiem-tu/dao-khi.webp',import.meta.url).href,
  khiPixel: new URL('../../assets/effects/kiem-tu/khi-pixel.webp',import.meta.url).href,
  daoAnh: new URL('../../assets/effects/kiem-tu/dao-anh.webp?v=2',import.meta.url).href,
  daoCuong: new URL('../../assets/effects/kiem-tu/dao-cuong.webp?v=2',import.meta.url).href,
  swordImpactAtlas: new URL('../../assets/effects/kiem-tu/kiem-tran.webp',import.meta.url).href,
  swordArtAtlas: new URL('../../assets/effects/kiem-tu/tuyet-ky.webp',import.meta.url).href,
  goldenWolfArt: new URL('../../assets/effects/kim-lang-phe/wolf.webp',import.meta.url).href,
  goldenWolfSeal: new URL('../../assets/effects/kim-lang-phe/seal.png',import.meta.url).href,
  goldenWolfImpact: new URL('../../assets/effects/kim-lang-phe/impact.png',import.meta.url).href,
  ...Object.fromEntries(Object.keys(costumeSwordVisuals).map(id =>
    [id,new URL(`../../assets/characters/costume-swords/${id.slice(5)}.png`,import.meta.url).href])),
  hitPoses: new URL('../../assets/characters/pvp-hit-poses.webp', import.meta.url).href,
  body:bodyAtlas,
  hero: new URL('../../assets/characters/hero.png', import.meta.url).href,
  heroDash: new URL('../../assets/characters/thanh-van-luot.png', import.meta.url).href,
  heroWalk: new URL('../../assets/characters/thanh-van-di-bo.webp', import.meta.url).href,
  heroMeditation: new URL('../../assets/characters/thanh-van-ngoi-thien.png', import.meta.url).href,
  side: new URL('../../assets/characters/sword-side.png', import.meta.url).href,
  vertical: new URL('../../assets/characters/sword-vertical.png', import.meta.url).href,
  swordWood: new URL('../../assets/characters/sword-wood-overlay.png', import.meta.url).href,
  diagonalUp: new URL('../../assets/characters/kiem-khach-chem-cheo-len.png', import.meta.url).href,
  diagonalDown: new URL('../../assets/characters/kiem-khach-chem-cheo-xuong.png', import.meta.url).href,
  diagonalWalk: new URL('../../assets/characters/kiem-khach-di-cheo.png', import.meta.url).href,
  ...Object.fromEntries(Object.keys(swordVisuals).map(id =>
    [id, new URL(`../../assets/ui/equipment/${id}.png?v=regalia1`, import.meta.url).href]))
};

// Costume and talisman sheets are 10-19 MB each once decoded, so a map only
// loads the ones someone there wears. costume-art.js loads them on demand.
export const lotusFiles = {
  'lien-guard8': new URL('../../assets/characters/thanh-lien/guard8.webp',import.meta.url).href,
  'lien-run': new URL('../../assets/characters/thanh-lien/run.webp',import.meta.url).href,
  'lien-se': new URL('../../assets/characters/thanh-lien/se.webp',import.meta.url).href,
  'lien-sw': new URL('../../assets/characters/thanh-lien/sw.webp',import.meta.url).href,
  'lien-west': new URL('../../assets/characters/thanh-lien/west.webp',import.meta.url).href,
  'lien-nw': new URL('../../assets/characters/thanh-lien/nw.webp',import.meta.url).href,
  'lien-ns': new URL('../../assets/characters/thanh-lien/ns.webp',import.meta.url).href,
  'lien-northEast': new URL('../../assets/characters/thanh-lien/northEast.webp',import.meta.url).href,
  'lien-transition': new URL('../../assets/characters/thanh-lien/transition.webp',import.meta.url).href,
  'lien-high': new URL('../../assets/characters/thanh-lien/high.webp',import.meta.url).href,
  'lien-fight-e': new URL('../../assets/characters/thanh-lien/fight-e.webp',import.meta.url).href,
  'lien-fight-se': new URL('../../assets/characters/thanh-lien/fight-se.webp',import.meta.url).href,
  'lien-fight-s': new URL('../../assets/characters/thanh-lien/fight-s.webp',import.meta.url).href,
  'lien-fight-sw': new URL('../../assets/characters/thanh-lien/fight-sw.webp',import.meta.url).href,
  'lien-fight-w': new URL('../../assets/characters/thanh-lien/fight-w.webp',import.meta.url).href,
  'lien-fight-nw': new URL('../../assets/characters/thanh-lien/fight-nw.webp',import.meta.url).href,
  'lien-fight-n': new URL('../../assets/characters/thanh-lien/fight-n.webp',import.meta.url).href,
  'lien-fight-ne': new URL('../../assets/characters/thanh-lien/fight-ne.webp',import.meta.url).href
};
export const costumeArtFiles = {
  cloudWalk: new URL('../../assets/characters/thanh-van/walk-288.webp', import.meta.url).href,
  cloudFight: new URL('../../assets/characters/thanh-van/fight-288.webp', import.meta.url).href,
  cloudAction: new URL('../../assets/characters/thanh-van/action-288.webp', import.meta.url).href,
  cloudMagic: new URL('../../assets/characters/thanh-van/magic-288.webp', import.meta.url).href,
  cloudRide: new URL('../../assets/characters/thanh-van/ride-288.webp?v=2', import.meta.url).href,
  jadeWalk: new URL('../../assets/characters/nu-kiem-tu/mac-dinh-walk-288.webp', import.meta.url).href,
  jadeFight: new URL('../../assets/characters/nu-kiem-tu/mac-dinh-fight-288.webp', import.meta.url).href,
  jadeAction: new URL('../../assets/characters/nu-kiem-tu/mac-dinh-action-288.webp', import.meta.url).href,
  jadeMagic: new URL('../../assets/characters/nu-kiem-tu/mac-dinh-magic-288.webp', import.meta.url).href,
  jadeRide: new URL('../../assets/characters/nu-kiem-tu/mac-dinh-ride-288.webp?v=2', import.meta.url).href,
  moonWalk: new URL('../../assets/characters/nu-kiem-tu/nguyet-hoa-walk-288.webp', import.meta.url).href,
  moonFight: new URL('../../assets/characters/nu-kiem-tu/nguyet-hoa-fight-288.webp', import.meta.url).href,
  moonAction: new URL('../../assets/characters/nu-kiem-tu/nguyet-hoa-action-288.webp', import.meta.url).href,
  moonMagic: new URL('../../assets/characters/nu-kiem-tu/nguyet-hoa-magic-288.webp', import.meta.url).href,
  moonRide: new URL('../../assets/characters/nu-kiem-tu/nguyet-hoa-ride-288.webp?v=2', import.meta.url).href,
  ...lotusFiles,
  talisman: new URL('../../assets/characters/phu-tu.webp', import.meta.url).href,
  azureMove: new URL('../../assets/characters/lam-phong/move-288.webp', import.meta.url).href,
  azureReaction: new URL('../../assets/characters/lam-phong/reaction-288.webp', import.meta.url).href,
  azureRide: new URL('../../assets/characters/lam-phong/ride-288.webp?v=2', import.meta.url).href,
  azureExtra: new URL('../../assets/characters/lam-phong/extra-288.webp?v=4', import.meta.url).href,
  azureFlight: new URL('../../assets/characters/lam-phong/flight-288.webp?v=2', import.meta.url).href,
  azureIdle: new URL('../../assets/characters/lam-phong/dung-288.webp', import.meta.url).href,
  azureMotion: new URL('../../assets/characters/lam-phong/walk-288.webp', import.meta.url).href,
  azureAttack: new URL('../../assets/characters/lam-phong/fight-288.webp', import.meta.url).href,
  heroine: new URL('../../assets/characters/nu-kiem-tu/mac-dinh.webp', import.meta.url).href,
  heroineMoon: new URL('../../assets/characters/nu-kiem-tu/nguyet-hoa.webp', import.meta.url).href,
  heroineBambooMove: new URL('../../assets/characters/nu-kiem-tu/truc-anh-move-288.webp', import.meta.url).href,
  heroineBambooReaction: new URL('../../assets/characters/nu-kiem-tu/truc-anh-reaction-288.webp', import.meta.url).href,
  heroineBambooRide: new URL('../../assets/characters/nu-kiem-tu/truc-anh-ride-288.webp?v=2', import.meta.url).href,
  heroineBambooExtra: new URL('../../assets/characters/nu-kiem-tu/truc-anh-extra-288.webp?v=4', import.meta.url).href,
  heroineBambooIdle: new URL('../../assets/characters/nu-kiem-tu/truc-anh-dung-288.webp', import.meta.url).href,
  heroineBamboo: new URL('../../assets/characters/nu-kiem-tu/truc-anh-walk-288.webp', import.meta.url).href,
  heroineAttack: new URL('../../assets/characters/nu-kiem-tu/mac-dinh-chem.webp', import.meta.url).href,
  heroineMoonAttack: new URL('../../assets/characters/nu-kiem-tu/nguyet-hoa-chem.webp', import.meta.url).href,
  heroineBambooAttack: new URL('../../assets/characters/nu-kiem-tu/truc-anh-fight-288.webp', import.meta.url).href
};
