import {mountBaseFiles} from './mounts.js';
import {bodyAtlas} from './body-poses.js';
import { costumeSwordVisuals, swordVisuals } from './sword-visuals.js';

export const swordsmanFiles = {
  swordSilk:new URL('../../assets/characters/kiem-tu-silk.webp', import.meta.url).href,
  ...mountBaseFiles,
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
export const costumeArtFiles = {
  jadeMale:new URL('../../assets/characters/thanh-ngoc/male-idle.webp',import.meta.url).href,
  jadeMaleWalk:new URL('../../assets/characters/thanh-ngoc/male-walk.webp?v=2',import.meta.url).href,
  jadeFemale:new URL('../../assets/characters/thanh-ngoc/female-idle.webp',import.meta.url).href,
  jadeFemaleWalk:new URL('../../assets/characters/thanh-ngoc/female-walk.webp?v=2',import.meta.url).href,
  talisman: new URL('../../assets/characters/phu-tu.webp', import.meta.url).href,
  azureMotion: new URL('../../assets/characters/lam-phong/chuyen-dong.webp', import.meta.url).href,
  azureAttack: new URL('../../assets/characters/lam-phong/chem.webp', import.meta.url).href,
  heroine: new URL('../../assets/characters/nu-kiem-tu/mac-dinh.webp', import.meta.url).href,
  heroineMoon: new URL('../../assets/characters/nu-kiem-tu/nguyet-hoa.webp', import.meta.url).href,
  heroineBamboo: new URL('../../assets/characters/nu-kiem-tu/truc-anh.webp', import.meta.url).href,
  heroineAttack: new URL('../../assets/characters/nu-kiem-tu/mac-dinh-chem.webp', import.meta.url).href,
  heroineMoonAttack: new URL('../../assets/characters/nu-kiem-tu/nguyet-hoa-chem.webp', import.meta.url).href,
  heroineBambooAttack: new URL('../../assets/characters/nu-kiem-tu/truc-anh-chem.webp', import.meta.url).href
};
