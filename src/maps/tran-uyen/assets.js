import {enemyAssets} from './enemies.js';
export const assets={
  ...enemyAssets,
  basalt:new URL('../../../assets/maps/tran-uyen/basalt.png',import.meta.url).href,
  huyetPhong:new URL('../../../assets/maps/tong-mon/huyet-phong-tran-mach.webp',import.meta.url).href};
