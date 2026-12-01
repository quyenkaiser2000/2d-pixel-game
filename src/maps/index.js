export const defaultMap = 'rung-tuyet';

export const maps = new Map([
  ['rung-tuyet', {
    name: 'Rừng Tuyết',
    load: () => import('./snow-forest.js')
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
