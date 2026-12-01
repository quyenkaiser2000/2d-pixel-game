export const defaultMap = 'rung-tuyet';

export const maps = new Map([
  ['rung-tuyet', {
    name: 'Rừng Tuyết',
    load: () => import('./snow-session.js'),
    assets: {
      diagonalUp: new URL('../../assets/characters/kiem-khach-chem-cheo-len.png', import.meta.url).href,
      diagonalDown: new URL('../../assets/characters/kiem-khach-chem-cheo-xuong.png', import.meta.url).href,
      diagonalWalk: new URL('../../assets/characters/kiem-khach-di-cheo.png', import.meta.url).href,
      wolf: new URL('../../assets/npcs/tuyet-lang/tuyet-lang.png', import.meta.url).href,
      wolfWalk: new URL('../../assets/npcs/tuyet-lang/tuyet-lang-di-bo.png', import.meta.url).href,
      wolfMotion: new URL('../../assets/npcs/tuyet-lang/tuyet-lang-chuyen-dong.png', import.meta.url).href,
      wolfTween: new URL('../../assets/npcs/tuyet-lang/tuyet-lang-khung-trung-gian.png', import.meta.url).href
    }
  }],
  ['khe-truc', {
    name: 'Võ Quán Khê Trúc',
    load: () => import('./khe-truc.js'),
    assets: {
      hall: new URL('../../assets/maps/khe-truc/hall.png', import.meta.url).href,
      gate: new URL('../../assets/maps/khe-truc/gate.png', import.meta.url).href
    }
  }]
]);
