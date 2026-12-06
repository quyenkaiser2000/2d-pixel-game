import {snowWolfFiles} from './snow-wolf-motion.js';
import {bodyAtlas} from './body-poses.js';
import { swordVisuals } from './sword-visuals.js';

export const swordsmanFiles = {
  body:bodyAtlas,
  ...snowWolfFiles,
  wolfDirections: new URL('../../assets/mounts/tuyet-lang-buoc-cheo.webp', import.meta.url).href,
  wolfDiagonalRiders: new URL('../../assets/mounts/tuyet-lang-ky-si-cheo.webp', import.meta.url).href,
  longLanRider: new URL('../../assets/mounts/long-lan-ky-si-tam-huong.webp', import.meta.url).href,
  longLan: new URL('../../assets/mounts/long-lan-sau-nhip.webp', import.meta.url).href,
  talisman: new URL('../../assets/characters/phu-tu.webp', import.meta.url).href,
  hero: new URL('../../assets/characters/hero.png', import.meta.url).href,
  heroDash: new URL('../../assets/characters/thanh-van-luot.png', import.meta.url).href,
  heroWalk: new URL('../../assets/characters/thanh-van-di-bo.webp', import.meta.url).href,
  heroMeditation: new URL('../../assets/characters/thanh-van-ngoi-thien.png', import.meta.url).href,
  azureMotion: new URL('../../assets/characters/lam-phong/chuyen-dong.webp', import.meta.url).href,
  azureAttack: new URL('../../assets/characters/lam-phong/chem.webp', import.meta.url).href,
  heroine: new URL('../../assets/characters/nu-kiem-tu/mac-dinh.webp', import.meta.url).href,
  heroineMoon: new URL('../../assets/characters/nu-kiem-tu/nguyet-hoa.webp', import.meta.url).href,
  heroineBamboo: new URL('../../assets/characters/nu-kiem-tu/truc-anh.webp', import.meta.url).href,
  heroineAttack: new URL('../../assets/characters/nu-kiem-tu/mac-dinh-chem.webp', import.meta.url).href,
  heroineMoonAttack: new URL('../../assets/characters/nu-kiem-tu/nguyet-hoa-chem.webp', import.meta.url).href,
  heroineBambooAttack: new URL('../../assets/characters/nu-kiem-tu/truc-anh-chem.webp', import.meta.url).href,
  side: new URL('../../assets/characters/sword-side.png', import.meta.url).href,
  vertical: new URL('../../assets/characters/sword-vertical.png', import.meta.url).href,
  swordWood: new URL('../../assets/characters/sword-wood-overlay.png', import.meta.url).href,
  diagonalUp: new URL('../../assets/characters/kiem-khach-chem-cheo-len.png', import.meta.url).href,
  diagonalDown: new URL('../../assets/characters/kiem-khach-chem-cheo-xuong.png', import.meta.url).href,
  diagonalWalk: new URL('../../assets/characters/kiem-khach-di-cheo.png', import.meta.url).href,
  ...Object.fromEntries(Object.keys(swordVisuals).map(id =>
    [id, new URL(`../../assets/ui/equipment/${id}.png`, import.meta.url).href]))
};
